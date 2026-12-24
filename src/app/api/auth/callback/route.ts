import crypto from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { exchangeCodeForToken, fetchViewer } from "@/lib/auth/oauth";
import { STATE_COOKIE, readOAuthState, writeSession } from "@/lib/auth/session";
import { logError } from "@/lib/logger";
import { maxYear } from "@/lib/site";

export const runtime = "nodejs";

function statesMatch(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  return bufA.length === bufB.length && crypto.timingSafeEqual(bufA, bufB);
}

function safeRedirectPath(encodedNext: string | undefined, origin: string, fallbackLogin: string): string {
  let next = "/";
  if (encodedNext) {
    try {
      const decoded = Buffer.from(encodedNext, "base64url").toString("utf8");
      if (decoded.startsWith("/") && !decoded.startsWith("//") && !decoded.startsWith("/\\")) {
        const target = new URL(decoded, origin);
        if (target.origin === origin) {
          next = `${target.pathname}${target.search}${target.hash}`;
        }
      }
    } catch {
      next = "/";
    }
  }
  return next === "/" ? `/wrapped/${encodeURIComponent(fallbackLogin)}/${maxYear()}` : next;
}

export async function GET(request: NextRequest) {
  const origin = request.nextUrl.origin;
  const code = request.nextUrl.searchParams.get("code");
  const state = request.nextUrl.searchParams.get("state");
  const stored = await readOAuthState();
  const [nonce, encodedNext] = (stored ?? "").split(".");
  const store = await cookies();

  if (!code || !state || !nonce || !statesMatch(state, nonce)) {
    store.delete(STATE_COOKIE);
    return NextResponse.redirect(new URL("/?auth=invalid_state", origin));
  }

  store.delete(STATE_COOKIE);

  try {
    const redirectUri = new URL("/api/auth/callback", origin).toString();
    const token = await exchangeCodeForToken(code, redirectUri);
    const viewer = await fetchViewer(token);
    await writeSession({ token, login: viewer.login, createdAt: Date.now() });

    const next = safeRedirectPath(encodedNext, origin, viewer.login);
    return NextResponse.redirect(new URL(next, origin));
  } catch (error) {
    logError("auth.callback_failed", error, { route: "auth.callback" });
    return NextResponse.redirect(new URL("/?auth=failed", origin));
  }
}
