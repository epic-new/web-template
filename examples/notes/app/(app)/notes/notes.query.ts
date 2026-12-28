import { queryOptions } from "@tanstack/react-query";
import {
  listNotes,
  type ListNotesResult,
} from "./behaviors/list-notes/list-notes.action";

export type Note = ListNotesResult[number] & { pending?: boolean };

export const notesKeys = {
  all: (actorId: string) => ["notes", actorId] as const,
  list: (actorId: string) => [...notesKeys.all(actorId), "list"] as const,
};

export function listNotesQuery(actorId: string) {
  return queryOptions({
    queryKey: notesKeys.list(actorId),
    // actorId partitions the browser cache; the Action authenticates the request.
    queryFn: async (): Promise<Note[]> => {
      const response = await listNotes();
      if (!response.success) throw new Error(response.error);
      return response.data;
    },
  });
}
