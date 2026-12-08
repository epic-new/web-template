import { describe, expect, it } from "vitest";

import { db } from "@/db";
import * as schema from "@/db/schema";
import { auth } from "@/lib/auth";
import { verifyCredentials } from "@/lib/auth/credentials";
import { PostDB, PreDB } from "@/lib/db-test";
import { eq } from "drizzle-orm";
import { changeAdminPassword } from "../change-admin-password";

async function seedAdmin(password: string): Promise<string> {
  await PreDB(db, schema, { user: [], account: [], session: [] });
  await auth.api.signUpEmail({
    body: { email: "admin@example.com", password, name: "Admin" },
  });
  const [admin] = await db
    .update(schema.user)
    .set({ role: "admin" })
    .where(eq(schema.user.email, "admin@example.com"))
    .returning({ id: schema.user.id });
  return admin.id;
}

describe("changeAdminPassword", () => {
  it("replaces the admin password when the old one is right", async () => {
    const adminId = await seedAdmin("old-password-1");

    const result = await changeAdminPassword({
      oldPassword: "old-password-1",
      newPassword: "new-password-1",
    });

    expect(result).toEqual({ success: true });
    expect(await verifyCredentials(adminId, "new-password-1")).toBe(true);
    expect(await verifyCredentials(adminId, "old-password-1")).toBe(false);
    // Signing up signed the admin in; rotating the password signs them out.
    await PostDB(db, schema, { session: [] });
  });

  it("refuses a wrong old password and keeps the current one", async () => {
    const adminId = await seedAdmin("old-password-1");

    const result = await changeAdminPassword({
      oldPassword: "not-the-password",
      newPassword: "new-password-1",
    });

    expect(result).toEqual({ success: false, error: "INVALID_PASSWORD" });
    expect(await verifyCredentials(adminId, "old-password-1")).toBe(true);
  });
});
