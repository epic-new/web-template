import { describe, expect, it } from "vitest";
import { db } from "@/db";
import * as schema from "@/db/schema";
import { PostDB, PreDB } from "@/lib/db-test";
import { CreateNote } from "../create-note.service";

const now = new Date("2026-01-01T00:00:00.000Z");
const owner = { id: "owner", email: "owner@example.com", emailVerified: true, createdAt: now, updatedAt: now };

describe("CreateNote service scenarios", () => {
  it("stores the trimmed title as the actor's note", async () => {
    await PreDB(db, schema, { user: [owner], note: [] });

    const created = await CreateNote.execute({ actor: owner, input: { title: "  Buy milk " } });

    await PostDB(db, schema, {
      note: [{ id: created.id, userId: owner.id, title: "Buy milk" }],
    });
  });

  it("refuses a blank title or one over 200 characters and stores nothing", async () => {
    await PreDB(db, schema, { user: [owner], note: [] });

    await expect(
      CreateNote.execute({ actor: owner, input: { title: "   " } }),
    ).rejects.toThrow("Title is required");
    await expect(
      CreateNote.execute({ actor: owner, input: { title: "a".repeat(201) } }),
    ).rejects.toThrow("Title must be at most 200 characters");

    await PostDB(db, schema, { note: [] });
  });
});
