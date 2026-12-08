import { describe, expect, it } from "vitest";

import { db } from "@/db";
import * as schema from "@/db/schema";
import { auth } from "@/lib/auth";
import { PostDB, PreDB } from "@/lib/db-test";
import { eq } from "drizzle-orm";
import { generateMagicLink } from "../generate-magic-link";

describe("generateMagicLink", () => {
  it("returns a link that signs the user in", async () => {
    await PreDB(db, schema, { user: [], account: [], session: [], verification: [] });
    const email = "admin@example.com";
    await auth.api.signUpEmail({ body: { email, password: "admin-password-1", name: "Admin" } });
    await PreDB(db, schema, { session: [] });
    const [admin] = await db
      .select({ id: schema.user.id })
      .from(schema.user)
      .where(eq(schema.user.email, email));

    const result = await generateMagicLink({ email, callbackURL: "/admin" });
    expect(result.success).toBe(true);

    const baseURL = process.env.NEXT_PUBLIC_BASE_URL ?? "http://localhost:8080";
    const response = await auth.handler(new Request(baseURL + result.magicLinkPath));

    expect(response.headers.get("location")).not.toContain("error=");
    await PostDB(db, schema, { session: [{ userId: admin.id }] });
  });
});
