import "server-only";

import { NoteModel, type NoteRecord } from "@/shared/models/note";
import { z } from "zod";
import { NotePolicy, type NoteActor } from "../../shared/policies/note.policy";

const deleteNoteInputSchema = z.object({
  noteId: z.string().min(1, "Note ID is required"),
});

export type DeleteNoteInput = z.input<typeof deleteNoteInputSchema>;
export type DeleteNoteResult = { noteId: string };

export class DeleteNote {
  static async execute(command: {
    actor: NoteActor;
    input: DeleteNoteInput;
  }): Promise<DeleteNoteResult> {
    const input = deleteNoteInputSchema.parse(command.input);
    const note = await NoteModel.find(input.noteId);
    this.authorize(command.actor, note);
    if (!(await NoteModel.delete(note.id))) throw new Error("Note not found");
    return { noteId: note.id };
  }

  // One message for both refusals: another person's note must read as absent.
  private static authorize(
    actor: NoteActor,
    note: NoteRecord | null,
  ): asserts note is NoteRecord {
    if (!note || !NotePolicy.delete(actor, note)) throw new Error("Note not found");
  }
}
