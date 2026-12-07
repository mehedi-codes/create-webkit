export type ErrorCode = "validation" | "coming-soon" | "abort";

export class WebkitError extends Error {
  constructor(
    message: string,
    readonly code: ErrorCode = "validation",
  ) {
    super(message);
    this.name = "WebkitError";
  }
}

export const isWebkitError = (error: unknown): error is WebkitError =>
  error instanceof WebkitError;
