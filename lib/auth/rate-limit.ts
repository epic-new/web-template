import "server-only";

import { RateLimitModel, type RateLimitRule } from "@/shared/models/rate-limit";

// The sign-in and sign-up actions call Better Auth in-process, which skips
// its HTTP rate limiter, so they count attempts here. Per email stops password
// guessing against one account; per IP stops spraying many accounts.
const rules = {
  "sign-in": {
    email: { windowMs: 60_000, max: 5 },
    ip: { windowMs: 60_000, max: 20 },
  },
  "sign-up": {
    ip: { windowMs: 60_000, max: 5 },
  },
} satisfies Record<string, { email?: RateLimitRule; ip: RateLimitRule }>;

export type AuthAttempt = keyof typeof rules;

export const TOO_MANY_ATTEMPTS = "Too many attempts. Please wait a minute and try again.";

/** False once this IP, or this email for sign-in, has used up its attempts. */
export async function allowAuthAttempt(
  attempt: AuthAttempt,
  requestHeaders: Headers,
  email?: string,
): Promise<boolean> {
  const rule: { email?: RateLimitRule; ip: RateLimitRule } = rules[attempt];
  const checks: Promise<boolean>[] = [];

  const ip = clientIp(requestHeaders);
  // No IP (a local script, a test) is not one shared bucket for everyone.
  if (ip) checks.push(RateLimitModel.consume(`${attempt}:ip:${ip}`, rule.ip));
  if (rule.email && email) {
    checks.push(
      RateLimitModel.consume(`${attempt}:email:${email.trim().toLowerCase()}`, rule.email),
    );
  }

  return (await Promise.all(checks)).every(Boolean);
}

function clientIp(requestHeaders: Headers): string | null {
  const forwarded = requestHeaders.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || requestHeaders.get("x-real-ip")?.trim() || null;
}
