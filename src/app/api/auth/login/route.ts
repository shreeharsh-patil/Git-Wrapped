import crypto from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { authConfigured, writeOAuthState } from "@/lib/auth/session";
import { oauthAuthorizationUrl } from "@/lib/auth/oauth";

export const runtime = "nodejs";

function safeNext(value: string | null): string {
  if (!value || !value.startsWith("/") || value.startsWith("//")) return "/";
  return value.slice(0, 300);
}

export async function GET(request: NextRequest) {
  const origin = request.nextUrl.origin;
  const next = safeNext(request.nextUrl.searchParams.get("next"));

  if (!authConfigured()) {
    return NextResponse.redirect(new URL("/?auth=unconfigured", origin));
  }

  const state = crypto.randomBytes(24).toString("base64url");
  const encodedNext = Buffer.from(next, "utf8").toString("base64url");
  await writeOAuthState(`${state}.${encodedNext}`);

  const redirectUri = new URL("/api/auth/callback", origin).toString();
  return NextResponse.redirect(oauthAuthorizationUrl(state, redirectUri));
}
