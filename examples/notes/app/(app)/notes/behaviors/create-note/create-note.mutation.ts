import { mutationOptions, type QueryClient } from "@tanstack/react-query";
import { listNotesQuery, notesKeys, type Note } from "../../notes.query";
import { createNote, type CreateNoteInput } from "./create-note.action";

export function createNoteMutation(queryClient: QueryClient, actorId: string) {
  const { queryKey } = listNotesQuery(actorId);

  return mutationOptions({
    mutationFn: async (input: CreateNoteInput) => {
      const response = await createNote(input);
      if (!response.success) throw new Error(response.error);
      return response.data;
    },
    onMutate: async (input) => {
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData(queryKey);
      const optimistic: Note = {
        id: `temp-${Date.now()}`,
        userId: actorId,
        title: input.title,
        createdAt: new Date(),
        pending: true,
      };
      queryClient.setQueryData(queryKey, (notes = []) => [optimistic, ...notes]);
      return { previous, temporaryId: optimistic.id };
    },
    onSuccess: (created, _input, context) => {
      queryClient.setQueryData(queryKey, (notes) =>
        notes?.map((note) => (note.id === context.temporaryId ? created : note)),
      );
    },
    onError: (_error, _input, context) => {
      if (context) queryClient.setQueryData(queryKey, context.previous);
    },
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: notesKeys.all(actorId) }),
  });
}
