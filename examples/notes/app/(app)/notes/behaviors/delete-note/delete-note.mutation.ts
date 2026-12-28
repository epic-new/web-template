import { mutationOptions, type QueryClient } from "@tanstack/react-query";
import { listNotesQuery, notesKeys } from "../../notes.query";
import { deleteNote } from "./delete-note.action";

export function deleteNoteMutation(queryClient: QueryClient, actorId: string) {
  const { queryKey } = listNotesQuery(actorId);

  return mutationOptions({
    mutationFn: async (noteId: string) => {
      const response = await deleteNote({ noteId });
      if (!response.success) throw new Error(response.error);
      return response.data;
    },
    onMutate: async (noteId) => {
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData(queryKey);
      queryClient.setQueryData(queryKey, (notes) =>
        notes?.filter((note) => note.id !== noteId),
      );
      return { previous };
    },
    onError: (_error, _noteId, context) => {
      if (context) queryClient.setQueryData(queryKey, context.previous);
    },
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: notesKeys.all(actorId) }),
  });
}
