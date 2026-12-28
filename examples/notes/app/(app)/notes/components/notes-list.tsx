"use client";

import { Button } from "@/components/ui/button";
import { Trash2 } from "lucide-react";
import { useDeleteNote } from "../behaviors/delete-note/use-delete-note.hook";
import { useListNotes } from "../behaviors/list-notes/use-list-notes.hook";

export function NotesList({ actorId }: { actorId: string }) {
  const { notes, isLoading, error: listError } = useListNotes(actorId);
  const { handleDeleteNote, error: deleteError } = useDeleteNote(actorId);
  const error = listError ?? deleteError;

  return (
    <section className="space-y-3">
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
      {!isLoading && !listError && notes.length === 0 ? (
        <p className="text-sm text-muted-foreground">No notes yet.</p>
      ) : null}
      <ul className="divide-y rounded-md border empty:hidden">
        {notes.map((note) => (
          <li key={note.id} className="flex items-center justify-between gap-4 px-4 py-2">
            <span className="min-w-0 break-words text-sm">{note.title}</span>
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Delete ${note.title}`}
              disabled={note.pending}
              onClick={() => handleDeleteNote(note.id)}
            >
              <Trash2 />
            </Button>
          </li>
        ))}
      </ul>
    </section>
  );
}
