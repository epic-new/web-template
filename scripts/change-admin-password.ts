import { verifyCredentials } from '../lib/auth/credentials';
import { auth } from '../lib/auth';
import { UserModel } from '../shared/models/user';

export interface ChangeAdminPasswordInput {
  oldPassword: string;
  newPassword: string;
}

export interface ChangeAdminPasswordResult {
  success: boolean;
  error?: string;
}

export async function changeAdminPassword(
  input: ChangeAdminPasswordInput
): Promise<ChangeAdminPasswordResult> {
  try {
    if (!process.env.BETTER_AUTH_SECRET) {
      return { success: false, error: 'BETTER_AUTH_SECRET is missing' };
    }

    // 1. Find admin user
    const adminUser = await UserModel.findFirstByRole('admin');

    if (!adminUser) {
      return { success: false, error: 'USER_NOT_FOUND' };
    }

    // 2. Check the old password against the stored hash. Signing in to get a
    // session cookie, as this used to, read the wrong cookie name (the
    // template's prefix is `sandbox-auth`) and always failed.
    if (!(await verifyCredentials(adminUser.id, input.oldPassword))) {
      return { success: false, error: 'INVALID_PASSWORD' };
    }

    // 3. Store the new password. Better Auth's own length rules still apply.
    const ctx = await auth.$context;
    const { minPasswordLength, maxPasswordLength } = ctx.password.config;
    if (input.newPassword.length < minPasswordLength) {
      return { success: false, error: 'PASSWORD_TOO_SHORT' };
    }
    if (input.newPassword.length > maxPasswordLength) {
      return { success: false, error: 'PASSWORD_TOO_LONG' };
    }
    await ctx.internalAdapter.updatePassword(
      adminUser.id,
      await ctx.password.hash(input.newPassword),
    );
    // A rotated password should also end whatever sessions the old one let in.
    await ctx.internalAdapter.deleteUserSessions(adminUser.id);

    return { success: true };
  } catch (error: unknown) {
    return {
      success: false,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

async function main() {
  const [oldPassword, newPassword] = process.argv.slice(2);
  if (!oldPassword || !newPassword) {
    console.error('Usage: bun run scripts/change-admin-password.ts <oldPassword> <newPassword>');
    process.exit(1);
  }

  const result = await changeAdminPassword({ oldPassword, newPassword });

  if (result.success) {
    console.log('SUCCESS');
  } else {
    console.error(`ERROR: ${result.error}`);
    process.exit(1);
  }
}

if (require.main === module) main();
