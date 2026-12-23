import "server-only";
import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import { AppError, isAppError } from "@/lib/errors";
import { cacheKey, dataCache } from "@/lib/cache";
import { mapLimit } from "@/lib/concurrency";
import { log, logError } from "@/lib/logger";
import { usernameSchema, yearSchema } from "@/lib/validation";
import { GitHubClient } from "@/lib/github/http";
import { GitHubUnavailableError, RateLimitError, UserNotFoundError } from "@/lib/github/errors";
import {
  githubEventsSchema,
  githubRepoSchema,
  githubUserSchema,
  graphqlContributionsSchema,
  languageBytesSchema,
  searchCountSchema,
  type GithubEvent,
  type GithubRepo,
  type GithubUser,
} from "@/lib/github/schemas";
import { parsePublicCalendar } from "@/lib/github/calendar";
import { fetchPublicHtmlProfile, fetchPublicHtmlRepos } from "@/lib/github/public-html";
import { assembleWrappedData } from "@/lib/wrapped/build";
import { isoDate, levelForCount } from "@/lib/stats";
import type { ContributionDay, WrappedData } from "@/lib/types";

const MAX_REPO_PAGES = 3;
const MAX_LANGUAGE_REPOS = 12;
const MAX_EVENT_PAGES = 3;

const CONTRIBUTIONS_QUERY = /* GraphQL */ `
  query Wrapped($login: String!, $from: DateTime!, $to: DateTime!) {
    user(login: $login) {
      login
      name
      avatarUrl
      bio
      location
      company
      url
      createdAt
      followers(first: 0) {
        totalCount
      }
      following(first: 0) {
        totalCount
      }
      repositories(first: 0) {
        totalCount
      }
      contributionsCollection(from: $from, to: $to) {
        totalCommitContributions
        totalIssueContributions
        totalPullRequestContributions
        totalPullRequestReviewContributions
        restrictedContributionsCount
        contributionCalendar {
          totalContributions
          weeks {
            contributionDays {
              date
              contributionCount
            }
          }
        }
        commitContributionsByRepository(maxRepositories: 25) {
          repository {
            name
            nameWithOwner
            url
            stargazerCount
            forkCount
            description
            isFork
            createdAt
            pushedAt
            primaryLanguage {
              name
              color
            }
          }
          contributions {
            totalCount
          }
        }
      }
    }
  }
`;

export interface FetchWrappedOptions {
  token?: string;
  includePrivate?: boolean;
}

function rangeFor(year: number): { from: string; to: string } {
  const now = new Date();
  const isCurrent = year === now.getUTCFullYear();
  return {
    from: `${year}-01-01T00:00:00Z`,
    to: isCurrent ? `${isoDate(now)}T23:59:59Z` : `${year}-12-31T23:59:59Z`,
  };
}

async function fetchRepos(
  client: GitHubClient,
  login: string,
  maxPages: number,
): Promise<{ repos: GithubRepo[]; truncated: boolean }> {
  const seen = new Set<number>();
  const repos: GithubRepo[] = [];
  for (let page = 1; page <= maxPages; page += 1) {
    const { data } = await client.rest(
      `/users/${encodeURIComponent(login)}/repos?type=owner&sort=pushed&direction=desc&per_page=100&page=${page}`,
      z.array(githubRepoSchema),
    );
    for (const repo of data) {
      if (seen.has(repo.id)) continue;
      seen.add(repo.id);
      repos.push(repo);
    }
    if (data.length < 100) {
      return { repos, truncated: false };
    }
  }
  return { repos, truncated: repos.length >= maxPages * 100 };
}

async function fetchLanguageBytes(
  client: GitHubClient,
  repos: GithubRepo[],
): Promise<Record<string, Record<string, number>>> {
  const candidates = repos
    .filter((repo) => !repo.fork && !repo.archived)
    .sort((a, b) => Math.log10(b.stargazers_count + 1) - Math.log10(a.stargazers_count + 1))
    .slice(0, MAX_LANGUAGE_REPOS);

  const results = await mapLimit(candidates, 4, async (repo) => {
    try {
      const { data } = await client.rest(`/repos/${repo.full_name}/languages`, languageBytesSchema);
      return [repo.full_name, data] as const;
    } catch (error) {
      if (error instanceof RateLimitError) throw error;
      return null;
    }
  });

  const map: Record<string, Record<string, number>> = {};
  for (const result of results) {
    if (result) map[result[0]] = result[1];
  }
  return map;
}

async function fetchEvents(client: GitHubClient, login: string, maxPages: number): Promise<GithubEvent[]> {
  const events: GithubEvent[] = [];
  for (let page = 1; page <= maxPages; page += 1) {
    const { data } = await client.rest(
      `/users/${encodeURIComponent(login)}/events/public?per_page=100&page=${page}`,
      githubEventsSchema,
    );
    events.push(...data);
    if (data.length < 100) break;
  }
  return events;
}

async function fetchMergedPullRequests(client: GitHubClient, login: string, year: number): Promise<number | null> {
  const query = `author:${login} type:pr is:merged merged:${year}-01-01..${year}-12-31`;
  try {
    const { data } = await client.rest(
      `/search/issues?q=${encodeURIComponent(query)}&per_page=1`,
      searchCountSchema,
      { headers: { Accept: "application/vnd.github+json" } },
    );
    return data.total_count;
  } catch (error) {
    log("warn", "github.merged_prs_unavailable", {
      login,
      year,
      reason: error instanceof Error ? error.message : "unknown",
    });
    return null;
  }
}

async function fetchClosedIssues(client: GitHubClient, login: string, year: number): Promise<number | null> {
  const query = `author:${login} type:issue is:closed closed:${year}-01-01..${year}-12-31`;
  try {
    const { data } = await client.rest(
      `/search/issues?q=${encodeURIComponent(query)}&per_page=1`,
      searchCountSchema,
      { headers: { Accept: "application/vnd.github+json" } },
    );
    return data.total_count;
  } catch (error) {
    log("warn", "github.closed_issues_unavailable", {
      login,
      year,
      reason: error instanceof Error ? error.message : "unknown",
    });
    return null;
  }
}

async function loadPublicCalendar(
  client: GitHubClient,
  login: string,
  year: number,
): Promise<{ days: ContributionDay[]; source: "public-calendar" } | null> {
  const { from, to } = rangeFor(year);
  const fromDate = from.slice(0, 10);
  const toDate = to.slice(0, 10);
  try {
    const html = await client.fetchHtml(
      `/users/${encodeURIComponent(login)}/contributions?from=${fromDate}&to=${toDate}`,
    );
    const parsed = parsePublicCalendar(html, year);
    if (!parsed) return null;
    return { days: parsed.days, source: "public-calendar" };
  } catch (error) {
    if (error instanceof UserNotFoundError) throw error;
    log("warn", "github.public_calendar_failed", {
      login,
      year,
      reason: error instanceof Error ? error.message : "unknown",
    });
    return null;
  }
}

async function loadWrappedData(login: string, year: number, options: FetchWrappedOptions): Promise<WrappedData> {
  const token = options.token || process.env.GITHUB_TOKEN?.trim() || undefined;
  const client = new GitHubClient({ token });

  let profile: GithubUser;
  let usedHtmlFallback = false;
  try {
    const profileKey = cacheKey("profile", login.toLowerCase(), token ? "auth" : "public");
    profile = await dataCache().wrap(profileKey, 20 * 60_000, async () => {
      const { data } = await client.rest(`/users/${encodeURIComponent(login)}`, githubUserSchema);
      return data;
    });
  } catch (error) {
    if (error instanceof RateLimitError && !token) {
      log("warn", "github.profile_rate_limit_html_fallback", { login });
      profile = await fetchPublicHtmlProfile(login);
      usedHtmlFallback = true;
    } else if (isAppError(error)) {
      throw error;
    } else {
      throw new GitHubUnavailableError("Your GitHub profile couldn't be loaded.", error);
    }
  }

  const warnings: string[] = [];
  if (usedHtmlFallback) {
    warnings.push(
      "GitHub REST API rate limit reached — loaded available public profile, repository, and contribution calendar data directly from github.com.",
    );
  }
  let contributions: { days: ContributionDay[]; source: "graphql" | "public-calendar" } | null = null;
  let breakdown: {
    commits: number;
    pullRequests: number;
    issues: number;
    reviews: number;
    privateContributions: number;
  } | null = null;
  let commitCounts: Map<string, number> | null = null;
  let externalRepos: number | null = null;

  if (token) {
    const { from, to } = rangeFor(year);
    try {
      const response = await client.graphql(CONTRIBUTIONS_QUERY, { login, from, to }, graphqlContributionsSchema);
      const gqlErrors = [...(response.errors ?? []), ...(response.data?.errors ?? [])];
      if (gqlErrors.length > 0) {
        const notFound = gqlErrors.some((entry) => /could not resolve to a user/i.test(entry.message));
        if (notFound) throw new UserNotFoundError(login);
        throw new GitHubUnavailableError(gqlErrors[0]?.message ?? "Contribution query failed.");
      }

      const user = response.data?.user;
      if (!user) throw new UserNotFoundError(login);

      const days: ContributionDay[] = user.contributionsCollection.contributionCalendar.weeks
        .flatMap((week) => week.contributionDays)
        .filter((day) => day.date.startsWith(`${year}-`))
        .map((day) => ({ date: day.date, count: day.contributionCount, level: levelForCount(day.contributionCount) }));

      contributions = { days, source: "graphql" };
      breakdown = {
        commits: user.contributionsCollection.totalCommitContributions,
        pullRequests: user.contributionsCollection.totalPullRequestContributions,
        issues: user.contributionsCollection.totalIssueContributions,
        reviews: user.contributionsCollection.totalPullRequestReviewContributions,
        privateContributions: user.contributionsCollection.restrictedContributionsCount,
      };

      commitCounts = new Map(
        user.contributionsCollection.commitContributionsByRepository.map((entry) => [
          entry.repository.nameWithOwner.toLowerCase(),
          entry.contributions.totalCount,
        ]),
      );
      externalRepos = user.contributionsCollection.commitContributionsByRepository.filter(
        (entry) => entry.repository.nameWithOwner.split("/")[0]?.toLowerCase() !== login.toLowerCase(),
      ).length;
    } catch (error) {
      if (error instanceof UserNotFoundError) throw error;
      log("warn", "github.graphql_contributions_failed", {
        login,
        year,
        reason: error instanceof Error ? error.message : "unknown",
      });
      warnings.push(
        "GitHub's GraphQL contribution data wasn't available, so public contribution data was used instead.",
      );
    }
  }

  if (!contributions) {
    contributions = await loadPublicCalendar(client, login, year);
    if (!contributions) {
      warnings.push(
        "GitHub did not expose a public contribution calendar for this year. Chapters that depend on daily contributions are omitted.",
      );
    }
  }

  let repoResult: { repos: GithubRepo[]; truncated: boolean };
  if (usedHtmlFallback) {
    try {
      const htmlRepos = await fetchPublicHtmlRepos(profile.login);
      repoResult = { repos: htmlRepos, truncated: false };
    } catch (error) {
      log("warn", "github.html_repos_failed", {
        login,
        reason: error instanceof Error ? error.message : "unknown",
      });
      repoResult = { repos: [], truncated: false };
    }
  } else {
    try {
      // Cap unauthenticated repo fetch to 1 page (100 repos) with early exit to conserve the 60 req/hr quota.
      repoResult = await fetchRepos(client, login, token ? MAX_REPO_PAGES : 1);
    } catch (error) {
      if (error instanceof RateLimitError && !token) {
        log("warn", "github.repos_rate_limit_html_fallback", { login });
        usedHtmlFallback = true;
        warnings.push(
          "GitHub REST API rate limit reached — repository list loaded from public github.com page.",
        );
        try {
          repoResult = { repos: await fetchPublicHtmlRepos(profile.login), truncated: false };
        } catch {
          repoResult = { repos: [], truncated: false };
        }
      } else if (isAppError(error)) {
        throw error;
      } else {
        throw new GitHubUnavailableError("Your repositories couldn't be loaded.", error);
      }
    }
  }

  let languageBytes: Record<string, Record<string, number>> = {};
  // Per-repo /languages costs up to 12 API calls; skip when unauthenticated and rely on primary repo language.
  if (token && !usedHtmlFallback) {
    try {
      languageBytes = await fetchLanguageBytes(client, repoResult.repos);
    } catch (error) {
      if (error instanceof RateLimitError) {
        log("warn", "github.languages_rate_limited", { login });
      } else {
        logError("github.languages_failed", error, { login });
      }
    }
  }

  const isCurrentYear = year === new Date().getFullYear();
  let events: GithubEvent[] | null = null;
  if (isCurrentYear && !usedHtmlFallback) {
    try {
      events = await fetchEvents(client, login, token ? MAX_EVENT_PAGES : 1);
    } catch (error) {
      log("warn", "github.events_unavailable", {
        login,
        reason: error instanceof Error ? error.message : "unknown",
      });
    }
  }

  // Search API has strict per-minute limits unauthenticated; only query when a token is configured.
  const [mergedPullRequests, issuesClosed] = token
    ? await Promise.all([
        fetchMergedPullRequests(client, login, year),
        fetchClosedIssues(client, login, year),
      ])
    : [null, null];

  const privateIncluded = Boolean(
    options.includePrivate && breakdown && breakdown.privateContributions > 0,
  );

  return assembleWrappedData({
    profile,
    year,
    repos: repoResult.repos,
    reposTruncated: repoResult.truncated,
    contributions,
    breakdown,
    commitCounts,
    languageBytes,
    events,
    mergedPullRequests,
    issuesClosed,
    externalRepos,
    authenticated: Boolean(token),
    privateIncluded,
    warnings,
  });
}

const DISK_CACHE_DIR = path.join(process.cwd(), ".next", "cache", "wrapped-public");

async function readPublicDiskCache(key: string): Promise<WrappedData | null> {
  try {
    const file = path.join(DISK_CACHE_DIR, `${crypto.createHash("sha256").update(key).digest("hex").slice(0, 24)}.json`);
    const raw = JSON.parse(await fs.readFile(file, "utf8")) as { expiresAt: number; data: WrappedData };
    if (typeof raw?.expiresAt === "number" && raw.expiresAt > Date.now() && raw.data) {
      return raw.data;
    }
  } catch {
    // Miss or unreadable cache file — fall through to live fetch.
  }
  return null;
}

async function writePublicDiskCache(key: string, data: WrappedData, ttlMs: number): Promise<void> {
  try {
    await fs.mkdir(DISK_CACHE_DIR, { recursive: true });
    const file = path.join(DISK_CACHE_DIR, `${crypto.createHash("sha256").update(key).digest("hex").slice(0, 24)}.json`);
    await fs.writeFile(file, JSON.stringify({ expiresAt: Date.now() + ttlMs, data }), "utf8");
  } catch {
    // Best-effort disk cache.
  }
}

/**
 * Returns a fully assembled, JSON-serializable Wrapped report.
 * Results are cached per login/year/auth-scope for a short window, and
 * concurrent requests for the same key share one upstream fetch.
 */
export async function getWrappedData(
  loginInput: string,
  yearInput: number,
  options: FetchWrappedOptions = {},
): Promise<WrappedData> {
  const loginParsed = usernameSchema.safeParse(loginInput);
  if (!loginParsed.success) {
    throw new AppError("invalid_username", loginParsed.error.issues[0]?.message ?? "Invalid GitHub username.");
  }
  const yearParsed = yearSchema.safeParse(yearInput);
  if (!yearParsed.success) {
    throw new AppError("invalid_year", yearParsed.error.issues[0]?.message ?? "Invalid year.", { status: 400 });
  }

  const login = loginParsed.data;
  const year = yearParsed.data;
  const token = options.token || process.env.GITHUB_TOKEN?.trim() || undefined;
  const scope = token
    ? `auth-${crypto.createHash("sha256").update(token).digest("hex").slice(0, 12)}`
    : "public";

  const key = cacheKey("wrapped", login.toLowerCase(), year, scope);
  const ttl = year === new Date().getFullYear() ? 20 * 60_000 : 60 * 60_000;

  return dataCache().wrap(key, ttl, async () => {
    if (scope === "public") {
      const cached = await readPublicDiskCache(key);
      if (cached) return cached;
    }
    const fresh = await loadWrappedData(login, year, options);
    const isFallback = fresh.warnings.some((warning) => /rate limit/i.test(warning));
    if (scope === "public" && !isFallback) {
      void writePublicDiskCache(key, fresh, ttl);
    }
    return fresh;
  });
}
