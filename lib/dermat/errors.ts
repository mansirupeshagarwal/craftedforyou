import { ZodError } from "zod";

/** An error whose message is safe to show to the caller. */
export class DermatError extends Error {
  constructor(
    message: string,
    readonly status = 400,
  ) {
    super(message);
  }
}

export function describeError(error: unknown) {
  if (error instanceof ZodError) {
    const text = error.issues.map((issue) => `${issue.path.join(".") || "input"}: ${issue.message}`).join("; ");
    return { message: `Validation failed. ${text}`, status: 400 };
  }
  if (error instanceof DermatError) return { message: error.message, status: error.status };
  console.error("Dermat request failed", error);
  return { message: "The dermat panel could not complete that. Nothing is confirmed as saved.", status: 500 };
}
