"use client";

import { useQuery } from "@tanstack/react-query";
import { listNotesQuery } from "../../notes.query";

export function useListNotes(actorId: string) {
  const query = useQuery(listNotesQuery(actorId));
  return {
    notes: query.data ?? [],
    isLoading: query.isPending,
    error: query.error?.message ?? null,
  };
}
