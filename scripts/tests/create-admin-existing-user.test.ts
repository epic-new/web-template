import { describe, expect, it } from "vitest";

import { db } from "@/db";
import * as schema from "@/db/schema";
import { auth } from "@/lib/auth";
import { verifyCredentials } from "@/lib/auth/credentials";
import { PostDB, PreDB } from "@/lib/db-test";
import { eq } from "drizzle-orm";
import { createAdmin } from "../create-admin";

describe("createAdmin with an email someone already registered", () => {
  it("takes the account over before making it an admin", async () => {
    await PreDB(db, schema, { user: [], account: [], session: [] });
    const email = "owner@example.com";
    await auth.api.signUpEmail({
      body: { email, password: "squatter-password-1", name: "Squatter" },
    });
    const [squatter] = await db
      .select({ id: schema.user.id })
      .from(schema.user)
      .where(eq(schema.user.email, email));
    // Signing up signed the squatter in.
    await PostDB(db, schema, { session: [{ userId: squatter.id }] });

    const result = await createAdmin({ email, password: "operator-password-1" });

    expect(result).toEqual({ success: true });
    await PostDB(db, schema, {
      user: [{ id: squatter.id, email, role: "admin" }],
      session: [],
    });
    expect(await verifyCredentials(squatter.id, "squatter-password-1")).toBe(false);
    expect(await verifyCredentials(squatter.id, "operator-password-1")).toBe(true);
  });
});
