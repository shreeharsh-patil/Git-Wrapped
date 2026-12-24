import "server-only";
import type { z } from "zod";
import { GitHubUnavailableError, RateLimitError, UserNotFoundError } from "@/lib/github/errors";
import { AppError } from "@/lib/errors";
import { log } from "@/lib/logger";

export const GITHUB_API_BASE = (process.env.GITHUB_API_BASE_URL || "https://api.github.com").replace(/\/$/, "");
export const GITHUB_WEB_BASE = (process.env.GITHUB_WEB_BASE_URL || "https://github.com").replace(/\/$/, "");
export const USER_AGENT = "github-wrapped/1.0 (+https://github.com)";

const REQUEST_TIMEOUT_MS = 12_000;
const RETRY_DELAYS_MS = [300, 900];

export interface RateInfo {
  remaining: number | null;
  reset: number | null;
  limit: number | null;
}

const globalForRate = globalThis as unknown as { __githubRate?: RateInfo };
globalForRate.__githubRate ??= { remaining: null, reset: null, limit: null };

export function lastRateInfo(): RateInfo {
  return globalForRate.__githubRate ?? { remaining: null, reset: null, limit: null };
}

function readRate(headers: Headers): RateInfo {
  const num = (key: string) => {
    const raw = headers.get(key);
    if (raw === null) return null;
    const parsed = Number(raw);
    return Number.isFinite(parsed) ? parsed : null;
  };
  const info: RateInfo = {
    remaining: num("x-ratelimit-remaining"),
    reset: num("x-ratelimit-reset"),
    limit: num("x-ratelimit-limit"),
  };
  globalForRate.__githubRate = info;
  return info;
}

function retryAfterSeconds(headers: Headers): number | undefined {
  const retryAfter = headers.get("retry-after");
  if (retryAfter) {
    const seconds = Number(retryAfter);
    if (Number.isFinite(seconds)) return Math.max(1, Math.ceil(seconds));
  }
  const reset = headers.get("x-ratelimit-reset");
  if (reset) {
    const resetMs = Number(reset) * 1000;
    if (Number.isFinite(resetMs)) return Math.max(1, Math.ceil((resetMs - Date.now()) / 1000));
  }
  return undefined;
}

function messageFromBody(body: string): string | null {
  try {
    const parsed = JSON.parse(body) as { message?: unknown; errors?: unknown };
    if (typeof parsed.message === "string") return parsed.message;
  } catch {
    // GitHub occasionally returns an HTML error page.
  }
  return null;
}

function extractLoginFromUrl(url: string): string {
  const raw = url.split("/users/")[1]?.split(/[/?]/)[0];
  if (!raw) return "that account";
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

function isTimeoutError(error: unknown): boolean {
  return error instanceof DOMException && (error.name === "TimeoutError" || error.name === "AbortError");
}

async function request(
  url: string,
  init: RequestInit & { token?: string },
  schema?: z.ZodType,
  attempt = 0,
): Promise<{ data: unknown; headers: Headers }> {
  const { token, ...rest } = init;
  const headers = new Headers(rest.headers);
  headers.set("Accept", "application/vnd.github+json");
  headers.set("User-Agent", USER_AGENT);
  headers.set("X-GitHub-Api-Version", "2022-11-28");
  if (token) headers.set("Authorization", `Bearer ${token}`);

  let response: Response;
  try {
    response = await fetch(url, {
      ...rest,
      headers,
      cache: "no-store",
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (error) {
    if (!isTimeoutError(error) && attempt < RETRY_DELAYS_MS.length) {
      await new Promise((resolve) => setTimeout(resolve, RETRY_DELAYS_MS[attempt]));
      return request(url, init, schema, attempt + 1);
    }
    throw new GitHubUnavailableError("GitHub couldn't be reached. Check your connection and try again.", error);
  }

  const rate = readRate(response.headers);

  if (response.status === 404) {
    throw new UserNotFoundError(extractLoginFromUrl(url));
  }

  if (response.status === 401) {
    throw new AppError("unauthorized", "Your GitHub session has expired. Sign in again to include private contributions.", {
      status: 401,
    });
  }

  if (response.status === 403 || response.status === 429) {
    const body = await response.text();
    const remaining = rate.remaining;
    if (response.status === 429 || remaining === 0 || /rate limit/i.test(body)) {
      throw new RateLimitError(retryAfterSeconds(response.headers) ?? 60);
    }
    throw new GitHubUnavailableError("GitHub declined the request. Please try again.", messageFromBody(body));
  }

  if (response.status >= 500) {
    if (attempt < RETRY_DELAYS_MS.length) {
      await new Promise((resolve) => setTimeout(resolve, RETRY_DELAYS_MS[attempt]));
      return request(url, init, schema, attempt + 1);
    }
    throw new GitHubUnavailableError("GitHub is having a moment. Please retry in a few seconds.");
  }

  if (!response.ok) {
    const body = await response.text();
    log("warn", "github.unexpected_status", { status: response.status, url: url.replace(/\?.*$/, "") });
    throw new GitHubUnavailableError(messageFromBody(body) ?? "GitHub returned an unexpected response.");
  }

  const text = await response.text();
  let json: unknown = null;
  if (text) {
    try {
      json = JSON.parse(text);
    } catch (error) {
      throw new GitHubUnavailableError("GitHub returned a malformed response.", error);
    }
  }

  if (schema) {
    const parsed = schema.safeParse(json);
    if (!parsed.success) {
      log("warn", "github.schema_mismatch", { url: url.replace(/\?.*$/, ""), issues: parsed.error.issues.slice(0, 4) });
      throw new GitHubUnavailableError("GitHub returned data in an unexpected shape.");
    }
    return { data: parsed.data, headers: response.headers };
  }

  return { data: json, headers: response.headers };
}

export interface GitHubClientOptions {
  token?: string;
  signal?: AbortSignal;
}

export class GitHubClient {
  private readonly token?: string;

  constructor(options: GitHubClientOptions = {}) {
    this.token = options.token;
  }

  get authenticated(): boolean {
    return Boolean(this.token);
  }

  async rest<T>(path: string, schema: z.ZodType<T>, init: RequestInit = {}): Promise<{ data: T; headers: Headers }> {
    const url = path.startsWith("http") ? path : `${GITHUB_API_BASE}${path}`;
    const { data, headers } = await request(url, { ...init, token: this.token }, schema);
    return { data: data as T, headers };
  }

  async graphql<T>(query: string, variables: Record<string, unknown>, schema: z.ZodType<T>): Promise<T> {
    const url = `${GITHUB_API_BASE}/graphql`;
    const { data } = await request(
      url,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query, variables }),
        token: this.token,
      },
      undefined,
    );

    const parsed = schema.safeParse(data);
    if (!parsed.success) {
      log("warn", "github.graphql_schema_mismatch", { issues: parsed.error.issues.slice(0, 4) });
      throw new GitHubUnavailableError("GitHub returned contribution data in an unexpected shape.");
    }
    return parsed.data;
  }

  async fetchHtml(path: string, init: RequestInit = {}): Promise<string> {
    const url = path.startsWith("http") ? path : `${GITHUB_WEB_BASE}${path}`;
    let response: Response;
    try {
      response = await fetch(url, {
        ...init,
        headers: {
          "User-Agent": USER_AGENT,
          Accept: "text/html,application/xhtml+xml",
          ...(init.headers ?? {}),
        },
        cache: "no-store",
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
    } catch (error) {
      throw new GitHubUnavailableError("GitHub's contribution calendar couldn't be reached.", error);
    }
    if (response.status === 404) {
      throw new UserNotFoundError(extractLoginFromUrl(url));
    }
    if (response.status === 429) {
      throw new RateLimitError(60);
    }
    if (!response.ok) {
      throw new GitHubUnavailableError("GitHub didn't return the public contribution calendar.");
    }
    return response.text();
  }
}
