import { auth } from "./index";

/**
 * Sets a user's email-and-password credential and signs them out everywhere.
 *
 * For scripts that take over an account by email (create-admin, db:seed):
 * whoever registered that email first must not keep a password or a session
 * on an account that is about to become an admin.
 */
export async function resetCredentials(userId: string, password: string): Promise<void> {
  const ctx = await auth.$context;
  const hash = await ctx.password.hash(password);
  const credential = await ctx.internalAdapter.findCredentialAccount(userId);

  if (credential) {
    await ctx.internalAdapter.updatePassword(userId, hash);
  } else {
    await ctx.internalAdapter.createAccount({
      userId,
      providerId: "credential",
      accountId: userId,
      password: hash,
    });
  }

  await ctx.internalAdapter.deleteUserSessions(userId);
}

/** Whether `password` is the user's current email-and-password credential. */
export async function verifyCredentials(userId: string, password: string): Promise<boolean> {
  const ctx = await auth.$context;
  const credential = await ctx.internalAdapter.findCredentialAccount(userId);
  if (!credential?.password) return false;
  return ctx.password.verify({ hash: credential.password, password });
}
