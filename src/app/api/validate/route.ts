import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { usernameSchema } from "@/lib/validation";
import { GitHubClient } from "@/lib/github/http";
import { RateLimitError } from "@/lib/github/errors";
import { fetchPublicHtmlProfile } from "@/lib/github/public-html";
import { githubUserSchema } from "@/lib/github/schemas";
import { dataCache } from "@/lib/cache";
import { enforceRateLimit } from "@/lib/rate-limit";
import { errorResponse } from "@/lib/api";
import { AppError } from "@/lib/errors";

export const runtime = "nodejs";

const querySchema = z.object({ username: usernameSchema });

export async function GET(request: NextRequest) {
  try {
    enforceRateLimit(request);
    const parsed = querySchema.safeParse({ username: request.nextUrl.searchParams.get("username") ?? "" });
    if (!parsed.success) {
      throw new AppError("invalid_username", parsed.error.issues[0]?.message ?? "Invalid username.");
    }

    const login = parsed.data.username;
    const token = process.env.GITHUB_TOKEN?.trim() || undefined;
    const client = new GitHubClient({ token });

    // Share the exact cache key with fetch-wrapped.ts so validating doesn't spend a second API call.
    const profileKey = `profile:${login.toLowerCase()}:${token ? "auth" : "public"}`;
    const rawUser = await dataCache().wrap(profileKey, 20 * 60_000, async () => {
      try {
        const { data } = await client.rest(`/users/${encodeURIComponent(login)}`, githubUserSchema);
        return data;
      } catch (error) {
        if (error instanceof RateLimitError && !token) {
          return fetchPublicHtmlProfile(login);
        }
        throw error;
      }
    });
    const profile = {
      login: rawUser.login,
      name: rawUser.name ?? null,
      avatarUrl: rawUser.avatar_url,
      publicRepos: rawUser.public_repos,
      followers: rawUser.followers,
    };

    return NextResponse.json(
      { valid: true, ...profile },
      { headers: { "Cache-Control": "public, max-age=60, stale-while-revalidate=300" } },
    );
  } catch (error) {
    return errorResponse(error, { route: "validate" });
  }
}

export async function POST() {
  return NextResponse.json(
    { error: { code: "bad_request", message: "Use GET /api/validate?username=…" } },
    { status: 405, headers: { Allow: "GET" } },
  );
}

