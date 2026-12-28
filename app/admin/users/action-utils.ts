import "server-only";

import { getUser } from "@/lib/auth";

export { actionError } from "@/shared/actions/action-error";

interface AdminUserActionContext {
  actor: {
    id: string;
    role?: string | null;
    impersonatedBy?: string | null;
  };
  credential: {
    sessionToken: string;
    impersonationCredential: string | null;
  };
}

export async function getAdminUserActionContext(): Promise<AdminUserActionContext | null> {
  const session = await getUser();
  if (!session.user || !session.sessionToken) return null;

  return {
    actor: {
      id: session.user.id,
      role: session.user.role,
      impersonatedBy: session.impersonatedBy,
    },
    credential: {
      sessionToken: session.sessionToken,
      impersonationCredential: session.impersonationCredential,
    },
  };
}
