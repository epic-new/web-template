"use server";

import { getUser } from "@/lib/auth";
import { actionError } from "@/shared/actions/action-error";
import type { ActionResponse } from "@/shared/actions/action-response";
import {
  DeleteNote,
  type DeleteNoteInput,
  type DeleteNoteResult,
} from "./delete-note.service";

export type { DeleteNoteInput, DeleteNoteResult } from "./delete-note.service";

export async function deleteNote(
  input: DeleteNoteInput,
): Promise<ActionResponse<DeleteNoteResult>> {
  try {
    const { user } = await getUser();
    if (!user) return { success: false, error: "Unauthorized - please sign in" };

    return {
      success: true,
      data: await DeleteNote.execute({ actor: { id: user.id }, input }),
    };
  } catch (error) {
    return { success: false, error: actionError(error, "Failed to delete the note") };
  }
}
