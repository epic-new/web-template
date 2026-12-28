"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createNoteMutation } from "./create-note.mutation";

export function useCreateNote(actorId: string) {
  const mutation = useMutation(createNoteMutation(useQueryClient(), actorId));
  return {
    handleCreateNote: (title: string) => mutation.mutateAsync({ title }),
    refusedTitle: mutation.isError ? mutation.variables.title : "",
    isLoading: mutation.isPending,
    error: mutation.error?.message ?? null,
  };
}
