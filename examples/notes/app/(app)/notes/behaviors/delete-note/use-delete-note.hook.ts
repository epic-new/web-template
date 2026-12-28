"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { deleteNoteMutation } from "./delete-note.mutation";

export function useDeleteNote(actorId: string) {
  const mutation = useMutation(deleteNoteMutation(useQueryClient(), actorId));
  return {
    handleDeleteNote: (noteId: string) => mutation.mutate(noteId),
    isLoading: mutation.isPending,
    error: mutation.error?.message ?? null,
  };
}
