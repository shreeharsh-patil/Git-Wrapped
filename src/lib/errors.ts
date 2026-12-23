export type AppErrorCode =
  | "invalid_username"
  | "invalid_year"
  | "not_found"
  | "rate_limited"
  | "github_unavailable"
  | "unauthorized"
  | "auth_unconfigured"
  | "bad_request"
  | "internal";

export class AppError extends Error {
  readonly code: AppErrorCode;
  readonly status: number;
  readonly retryAfter?: number;
  readonly details?: Record<string, unknown>;

  constructor(
    code: AppErrorCode,
    message: string,
    options: { status?: number; retryAfter?: number; details?: Record<string, unknown>; cause?: unknown } = {},
  ) {
    super(message, { cause: options.cause });
    this.name = "AppError";
    this.code = code;
    this.status = options.status ?? defaultStatus(code);
    this.retryAfter = options.retryAfter;
    this.details = options.details;
  }
}

function defaultStatus(code: AppErrorCode): number {
  switch (code) {
    case "invalid_username":
    case "invalid_year":
    case "bad_request":
      return 400;
    case "unauthorized":
      return 401;
    case "not_found":
      return 404;
    case "rate_limited":
      return 429;
    case "auth_unconfigured":
      return 503;
    case "github_unavailable":
      return 502;
    default:
      return 500;
  }
}

export function isAppError(error: unknown): error is AppError {
  return error instanceof AppError;
}

export function publicErrorMessage(error: unknown): { code: AppErrorCode; message: string; retryAfter?: number } {
  if (isAppError(error)) {
    return { code: error.code, message: error.message, retryAfter: error.retryAfter };
  }
  return {
    code: "internal",
    message: "Something went wrong while assembling your Wrapped. Please try again in a moment.",
  };
}
