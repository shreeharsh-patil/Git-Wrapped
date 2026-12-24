import crypto from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { authConfigured, writeOAuthState } from "@/lib/auth/session";
import { oauthAuthorizationUrl } from "@/lib/auth/oauth";

export const runtime = "nodejs";

function safeNext(value: string | null, origin: string): string {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return "/";
  try {
    const target = new URL(value, origin);
    if (target.origin !== origin) return "/";
    return `${target.pathname}${target.search}${target.hash}`.slice(0, 300);
  } catch {
    return "/";
  }
}

export async function GET(request: NextRequest) {
  const origin = request.nextUrl.origin;
  const next = safeNext(request.nextUrl.searchParams.get("next"), origin);

  if (!authConfigured()) {
    return NextResponse.redirect(new URL("/?auth=unconfigured", origin));
  }

  const state = crypto.randomBytes(24).toString("base64url");
  const encodedNext = Buffer.from(next, "utf8").toString("base64url");
  await writeOAuthState(`${state}.${encodedNext}`);

  const redirectUri = new URL("/api/auth/callback", origin).toString();
  return NextResponse.redirect(oauthAuthorizationUrl(state, redirectUri));
}
