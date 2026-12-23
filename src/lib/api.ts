import { NextResponse } from "next/server";
import { publicErrorMessage } from "@/lib/errors";
import { isAppError } from "@/lib/errors";
import { logError } from "@/lib/logger";

export function errorResponse(error: unknown, context: Record<string, unknown> = {}): NextResponse {
  const { code, message, retryAfter } = publicErrorMessage(error);
  if (!isAppError(error) || error.status >= 500) {
    logError("api.request_failed", error, context);
  }
  return NextResponse.json(
    { error: { code, message, ...(retryAfter ? { retryAfter } : {}) } },
    {
      status: isAppError(error) ? error.status : 500,
      headers: retryAfter ? { "Retry-After": String(retryAfter) } : undefined,
    },
  );
}
