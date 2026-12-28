import { describe, expect, it } from "vitest";
import { db } from "@/db";
import * as schema from "@/db/schema";
import { PostDB, PreDB } from "@/lib/db-test";
import { DeleteNote } from "../delete-note.service";

const now = new Date("2026-01-01T00:00:00.000Z");
const owner = { id: "owner", email: "owner@example.com", emailVerified: true, createdAt: now, updatedAt: now };
const other = { ...owner, id: "other", email: "other@example.com" };
const note = { id: "note", userId: owner.id, title: "Buy milk", createdAt: now };

describe("DeleteNote service scenarios", () => {
  it("deletes the actor's own note", async () => {
    await PreDB(db, schema, { user: [owner], note: [note] });

    await expect(
      DeleteNote.execute({ actor: owner, input: { noteId: note.id } }),
    ).resolves.toEqual({ noteId: note.id });

    await PostDB(db, schema, { note: [] });
  });

  it("refuses another person's note like one that does not exist", async () => {
    await PreDB(db, schema, { user: [owner, other], note: [note] });

    await expect(
      DeleteNote.execute({ actor: other, input: { noteId: note.id } }),
    ).rejects.toThrow("Note not found");
    await expect(
      DeleteNote.execute({ actor: other, input: { noteId: "missing" } }),
    ).rejects.toThrow("Note not found");

    await PostDB(db, schema, { note: [{ id: note.id }] });
  });
});
