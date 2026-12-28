"use client";

import { Button } from "@/components/ui/button";
import { useSignOut } from "@/shared/hooks/use-sign-out.hook";
import { LogOut } from "lucide-react";

export function SignOutButton() {
  const { handleSignOut, isLoading, error } = useSignOut();

  // A form action, not onClick: React replays a submit made before hydration.
  return (
    <form action={handleSignOut} className="flex items-center gap-3">
      {error ? (
        <span className="text-sm text-destructive" role="alert">
          {error}
        </span>
      ) : null}
      <Button
        type="submit"
        variant="ghost"
        size="sm"
        disabled={isLoading}
        className="text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-50"
      >
        <LogOut className="mr-2 h-4 w-4" />
        {isLoading ? "Signing out…" : "Sign out"}
      </Button>
    </form>
  );
}
