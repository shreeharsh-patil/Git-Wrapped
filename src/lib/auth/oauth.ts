import "server-only";
import { AppError } from "@/lib/errors";
import { GITHUB_API_BASE, USER_AGENT } from "@/lib/github/http";

export function oauthAuthorizationUrl(state: string, redirectUri: string): string {
  const params = new URLSearchParams({
    client_id: process.env.GITHUB_CLIENT_ID ?? "",
    redirect_uri: redirectUri,
    scope: "read:user",
    state,
    allow_signup: "true",
  });
  return `https://github.com/login/oauth/authorize?${params.toString()}`;
}

interface TokenResponse {
  access_token?: string;
  token_type?: string;
  scope?: string;
  error?: string;
  error_description?: string;
}

export async function exchangeCodeForToken(code: string, redirectUri: string): Promise<string> {
  const clientId = process.env.GITHUB_CLIENT_ID;
  const clientSecret = process.env.GITHUB_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    throw new AppError("auth_unconfigured", "GitHub sign-in isn't configured on this deployment.", { status: 503 });
  }

  let response: Response;
  try {
    response = await fetch("https://github.com/login/oauth/access_token", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json", "User-Agent": USER_AGENT },
      body: JSON.stringify({ client_id: clientId, client_secret: clientSecret, code, redirect_uri: redirectUri }),
      cache: "no-store",
      signal: AbortSignal.timeout(12_000),
    });
  } catch (error) {
    throw new AppError("github_unavailable", "GitHub sign-in could not be completed.", { cause: error });
  }

  if (!response.ok) {
    throw new AppError("github_unavailable", "GitHub rejected the sign-in request. Please try again.");
  }

  const payload = (await response.json()) as TokenResponse;
  if (!payload.access_token) {
    throw new AppError("unauthorized", payload.error_description ?? "GitHub did not grant access.");
  }
  return payload.access_token;
}

export async function fetchViewer(token: string): Promise<{ login: string; id: number }> {
  let response: Response;
  try {
    response = await fetch(`${GITHUB_API_BASE}/user`, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github+json",
        "User-Agent": USER_AGENT,
        "X-GitHub-Api-Version": "2022-11-28",
      },
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
  } catch (error) {
    throw new AppError("github_unavailable", "GitHub could not confirm your session.", { cause: error });
  }

  if (!response.ok) {
    throw new AppError("unauthorized", "GitHub rejected the session. Please sign in again.");
  }

  const viewer = (await response.json()) as { login?: string; id?: number };
  if (!viewer.login || typeof viewer.id !== "number") {
    throw new AppError("github_unavailable", "GitHub returned an incomplete session.");
  }
  return { login: viewer.login, id: viewer.id };
}
