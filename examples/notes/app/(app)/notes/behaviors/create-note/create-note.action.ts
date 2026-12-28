"use server";

import { getUser } from "@/lib/auth";
import { actionError } from "@/shared/actions/action-error";
import type { ActionResponse } from "@/shared/actions/action-response";
import {
  CreateNote,
  type CreateNoteInput,
  type CreateNoteResult,
} from "./create-note.service";

export type { CreateNoteInput, CreateNoteResult } from "./create-note.service";

export async function createNote(
  input: CreateNoteInput,
): Promise<ActionResponse<CreateNoteResult>> {
  try {
    const { user } = await getUser();
    if (!user) return { success: false, error: "Unauthorized - please sign in" };

    return {
      success: true,
      data: await CreateNote.execute({ actor: { id: user.id }, input }),
    };
  } catch (error) {
    return { success: false, error: actionError(error, "Failed to add the note") };
  }
}
