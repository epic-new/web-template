"use client";

import { SIGNIN_URL } from "@/app.config";
import { untilRedirect } from "@/lib/auth/redirect";
import { signOut } from "@/shared/actions/sign-out.action";
import { useMutation, useQueryClient } from "@tanstack/react-query";

export function useSignOut(redirectURL: string = SIGNIN_URL) {
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: () => untilRedirect(signOut(true, redirectURL)),
    // The redirect keeps this client alive for whoever signs in next.
    onSuccess: () => queryClient.removeQueries(),
  });

  return {
    handleSignOut: () => mutation.mutate(),
    isLoading: mutation.isPending,
    error: mutation.error?.message ?? null,
  };
}
