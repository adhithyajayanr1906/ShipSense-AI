export class AppError extends Error {
  public readonly code: string;
  public readonly statusCode?: number;
  public readonly details?: string;

  constructor(code: string, message: string, options?: { statusCode?: number; details?: string; cause?: unknown }) {
    super(message, options?.cause ? { cause: options.cause } : undefined);
    this.name = "AppError";
    this.code = code;
    this.statusCode = options?.statusCode;
    this.details = options?.details;
  }
}

export function sanitizeErrorMessage(err: unknown): { code: string; message: string; details?: string } {
  if (err instanceof AppError) {
    return {
      code: err.code,
      message: err.message,
      details: err.details
    };
  }
  if (err instanceof Error) {
    // Avoid leaking tokens, stack traces, or raw internal payloads.
    const msg = err.message
      .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, "Bearer [REDACTED]")
      .replace(/Basic\s+[A-Za-z0-9+/=]+/gi, "Basic [REDACTED]")
      .slice(0, 260);
    return {
      code: "INTERNAL_ERROR",
      message: msg || "An unexpected error occurred while processing the request."
    };
  }
  return {
    code: "INTERNAL_ERROR",
    message: "An unexpected error occurred while processing the request."
  };
}
