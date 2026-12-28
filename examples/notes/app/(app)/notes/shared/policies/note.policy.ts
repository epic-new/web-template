import type { NoteRecord } from "@/shared/models/note";

export interface NoteActor {
  id: string;
}

export class NotePolicy {
  static list(actor: NoteActor, notes: readonly NoteRecord[]): boolean {
    return notes.every((note) => note.userId === actor.id);
  }

  /** Anyone signed in keeps notes of their own. */
  static create(actor: NoteActor): boolean {
    return actor.id !== "";
  }

  static delete(actor: NoteActor, note: NoteRecord): boolean {
    return note.userId === actor.id;
  }
}
