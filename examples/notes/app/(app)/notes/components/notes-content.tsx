"use client";

import { CreateNoteForm } from "./create-note-form";
import { NotesList } from "./notes-list";

export function NotesContent({ actorId }: { actorId: string }) {
  return (
    <main className="mx-auto max-w-2xl space-y-6 py-8">
      <h1 className="text-2xl font-semibold tracking-tight">Notes</h1>
      <CreateNoteForm actorId={actorId} />
      <NotesList actorId={actorId} />
    </main>
  );
}
