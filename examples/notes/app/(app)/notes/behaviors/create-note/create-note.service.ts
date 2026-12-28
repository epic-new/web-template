import "server-only";

import { NoteModel, type NoteRecord } from "@/shared/models/note";
import { z } from "zod";
import { NotePolicy, type NoteActor } from "../../shared/policies/note.policy";

const createNoteInputSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Title is required")
    .max(200, "Title must be at most 200 characters"),
});

export type CreateNoteInput = z.input<typeof createNoteInputSchema>;
export type CreateNoteResult = NoteRecord;

export class CreateNote {
  static async execute(command: {
    actor: NoteActor;
    input: CreateNoteInput;
  }): Promise<CreateNoteResult> {
    const input = createNoteInputSchema.parse(command.input);
    this.authorize(command.actor);
    return NoteModel.create({ userId: command.actor.id, title: input.title });
  }

  private static authorize(actor: NoteActor): void {
    if (!NotePolicy.create(actor)) throw new Error("Unauthorized - please sign in");
  }
}
