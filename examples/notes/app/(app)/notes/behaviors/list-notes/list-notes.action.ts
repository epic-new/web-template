"use server";

import { getUser } from "@/lib/auth";
import { actionError } from "@/shared/actions/action-error";
import type { ActionResponse } from "@/shared/actions/action-response";
import {
  ListNotes,
  type ListNotesResult,
} from "./list-notes.service";

export type { ListNotesResult } from "./list-notes.service";

export async function listNotes(): Promise<ActionResponse<ListNotesResult>> {
  try {
    const { user } = await getUser();
    if (!user) return { success: false, error: "Unauthorized - please sign in" };

    return {
      success: true,
      data: await ListNotes.execute({ actor: { id: user.id } }),
    };
  } catch (error) {
    return { success: false, error: actionError(error, "Failed to load notes") };
  }
}
