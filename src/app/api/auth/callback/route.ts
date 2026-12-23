import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { exchangeCodeForToken, fetchViewer } from "@/lib/auth/oauth";
import { STATE_COOKIE, readOAuthState, writeSession } from "@/lib/auth/session";
import { logError } from "@/lib/logger";
import { maxYear } from "@/lib/site";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const origin = request.nextUrl.origin;
  const code = request.nextUrl.searchParams.get("code");
  const state = request.nextUrl.searchParams.get("state");
  const stored = await readOAuthState();
  const [nonce, encodedNext] = (stored ?? "").split(".");
  const store = await cookies();

  if (!code || !state || !nonce || state !== nonce) {
    store.delete(STATE_COOKIE);
    return NextResponse.redirect(new URL("/?auth=invalid_state", origin));
  }

  store.delete(STATE_COOKIE);

  try {
    const redirectUri = new URL("/api/auth/callback", origin).toString();
    const token = await exchangeCodeForToken(code, redirectUri);
    const viewer = await fetchViewer(token);
    await writeSession({ token, login: viewer.login, createdAt: Date.now() });

    let next = "/";
    if (encodedNext) {
      try {
        const decoded = Buffer.from(encodedNext, "base64url").toString("utf8");
        if (decoded.startsWith("/") && !decoded.startsWith("//")) next = decoded;
      } catch {
        next = "/";
      }
    }

    if (next === "/") {
      next = `/wrapped/${encodeURIComponent(viewer.login)}/${maxYear()}`;
    }

    return NextResponse.redirect(new URL(next, origin));
  } catch (error) {
    logError("auth.callback_failed", error, { route: "auth.callback" });
    return NextResponse.redirect(new URL("/?auth=failed", origin));
  }
}
