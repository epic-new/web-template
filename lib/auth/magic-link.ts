// Better Auth stores a magic link as verification.identifier =
// "magic-link:<token>" and adds that prefix again when it verifies, so the
// link must carry the bare token. Passing the identifier made every link
// fail with INVALID_TOKEN.
const IDENTIFIER_PREFIX = "magic-link:";

/** The verify path for a magic link, from its `verification.identifier`. */
export function magicLinkVerifyPath(identifier: string, callbackURL: string): string {
  const token = identifier.startsWith(IDENTIFIER_PREFIX)
    ? identifier.slice(IDENTIFIER_PREFIX.length)
    : identifier;
  return `/api/auth/magic-link/verify?token=${encodeURIComponent(token)}&callbackURL=${encodeURIComponent(callbackURL)}`;
}
