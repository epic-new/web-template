import "server-only";

import { NoteModel, type NoteRecord } from "@/shared/models/note";
import { NotePolicy, type NoteActor } from "../../shared/policies/note.policy";

export type ListNotesResult = NoteRecord[];

export class ListNotes {
  static async execute(command: { actor: NoteActor }): Promise<ListNotesResult> {
    const notes = await NoteModel.listByUser(command.actor.id);
    this.authorize(command.actor, notes);
    return notes;
  }

  private static authorize(actor: NoteActor, notes: readonly NoteRecord[]): void {
    if (!NotePolicy.list(actor, notes)) throw new Error("Notes not found");
  }
}
