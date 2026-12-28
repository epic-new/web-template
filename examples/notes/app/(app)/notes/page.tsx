import { SIGNIN_URL } from "@/app.config";
import { getUser } from "@/lib/auth";
import { getQueryClient } from "@/lib/get-query-client";
import { dehydrate, HydrationBoundary } from "@tanstack/react-query";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { NotesContent } from "./components/notes-content";
import { listNotesQuery } from "./notes.query";

export const metadata: Metadata = { title: "Notes" };

export default async function NotesPage() {
  // The layout checks too, but Next renders both at once.
  const { user } = await getUser();
  if (!user) redirect(SIGNIN_URL);

  const queryClient = getQueryClient();
  await queryClient.prefetchQuery(listNotesQuery(user.id));

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <NotesContent actorId={user.id} />
    </HydrationBoundary>
  );
}
