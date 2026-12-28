"use client";

import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useCreateNote } from "../behaviors/create-note/use-create-note.hook";

export function CreateNoteForm({ actorId }: { actorId: string }) {
  const { handleCreateNote, refusedTitle, isLoading, error } = useCreateNote(actorId);

  const handleSubmit = async (formData: FormData) => {
    try {
      await handleCreateNote(String(formData.get("title") ?? ""));
    } catch {
      // The hook exposes the refusal, shown below.
    }
  };

  return (
    <form action={handleSubmit}>
      <Field data-invalid={!!error}>
        <FieldLabel htmlFor="title">Title</FieldLabel>
        <div className="flex gap-2">
          {/* React resets the form after its action: a refused title comes back. */}
          <Input
            id="title"
            name="title"
            defaultValue={refusedTitle}
            autoComplete="off"
            aria-invalid={!!error}
            aria-describedby={error ? "title-error" : undefined}
          />
          <Button type="submit" disabled={isLoading}>
            Add note
          </Button>
        </div>
        <FieldError id="title-error">{error}</FieldError>
      </Field>
    </form>
  );
}
