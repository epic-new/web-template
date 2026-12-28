import { z } from "zod";

/** The message a Controller answers with when its Service refuses. */
export function actionError(error: unknown, fallback: string): string {
  if (error instanceof z.ZodError) {
    return error.issues.map((issue) => issue.message).join(", ");
  }
  return error instanceof Error ? error.message : fallback;
}
