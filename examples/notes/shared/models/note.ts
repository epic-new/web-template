import "server-only";

import { db } from "@/db";
import { note } from "@/db/schema";
import { desc, eq } from "drizzle-orm";

export type NoteRecord = typeof note.$inferSelect;
export type NewNoteRecord = Pick<NoteRecord, "userId" | "title">;

export class NoteModel {
  static async find(id: string): Promise<NoteRecord | null> {
    const [record] = await db.select().from(note).where(eq(note.id, id)).limit(1);
    return record ?? null;
  }

  static async listByUser(userId: string): Promise<NoteRecord[]> {
    return db
      .select()
      .from(note)
      .where(eq(note.userId, userId))
      .orderBy(desc(note.createdAt), desc(note.id));
  }

  static async create(values: NewNoteRecord): Promise<NoteRecord> {
    const [record] = await db
      .insert(note)
      .values({ ...values, id: crypto.randomUUID(), createdAt: new Date() })
      .returning();
    return record;
  }

  static async delete(id: string): Promise<boolean> {
    const [record] = await db
      .delete(note)
      .where(eq(note.id, id))
      .returning({ id: note.id });
    return !!record;
  }
}
