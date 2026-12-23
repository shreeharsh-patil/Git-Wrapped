import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { usernameSchema } from "@/lib/validation";
import { GitHubClient } from "@/lib/github/http";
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
    const client = new GitHubClient({ token: process.env.GITHUB_TOKEN?.trim() || undefined });

    const profile = await dataCache().wrap(`validate:${login.toLowerCase()}`, 10 * 60_000, async () => {
      const { data } = await client.rest(`/users/${encodeURIComponent(login)}`, githubUserSchema);
      return {
        login: data.login,
        name: data.name ?? null,
        avatarUrl: data.avatar_url,
        publicRepos: data.public_repos,
        followers: data.followers,
      };
    });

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

