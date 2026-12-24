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
        commitContributionsByRepository(maxRepositories: 100) {
          repository {
            name
            nameWithOwner
            url
            stargazerCount
            forkCount
            description
            isFork
            isPrivate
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
        issueContributionsByRepository(maxRepositories: 100) {
          repository {
            isPrivate
          }
        }
        pullRequestContributionsByRepository(maxRepositories: 100) {
          repository {
            isPrivate
          }
        }
        pullRequestReviewContributionsByRepository(maxRepositories: 100) {
          repository {
            isPrivate
          }
        }
        repositoryContributions(first: 100) {
          nodes {
            repository {
              isPrivate
            }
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

async function fetchMergedPullRequests(
  client: GitHubClient,
  login: string,
  year: number,
  scope: string,
): Promise<number | null> {
  const query = `author:${login} type:pr is:merged merged:${year}-01-01..${year}-12-31${scope}`;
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

async function fetchClosedIssues(
  client: GitHubClient,
  login: string,
  year: number,
  scope: string,
): Promise<number | null> {
  const query = `author:${login} type:issue is:closed closed:${year}-01-01..${year}-12-31${scope}`;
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

/** Null when GitHub has no calendar to show; organizations, for example, have none. Throws when it can't be read. */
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
    if (error instanceof UserNotFoundError) return null;
    log("warn", "github.public_calendar_failed", {
      login,
      year,
      reason: error instanceof Error ? error.message : "unknown",
    });
    throw error;
  }
}

/** `degraded` marks a report that is missing something GitHub would normally provide. */
interface Report {
  data: WrappedData;
  degraded: boolean;
}

async function loadWrappedData(
  login: string,
  year: number,
  { token, includePrivate }: FetchWrappedOptions,
): Promise<Report> {
  let degraded = false;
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
  const isCurrentYear = year === new Date().getUTCFullYear();

  const publicCalendar = async () => {
    try {
      return await loadPublicCalendar(client, login, year);
    } catch {
      degraded = true;
      return null;
    }
  };

  type ContributionsOutcome = {
    contributions: { days: ContributionDay[]; source: "graphql" | "public-calendar" } | null;
    breakdown: {
      commits: number;
      pullRequests: number;
      issues: number;
      reviews: number;
      privateContributions: number;
    } | null;
    commitCounts: Map<string, number> | null;
    externalRepos: number | null;
    warnings: string[];
  };

  const loadContributionsTask = async (): Promise<ContributionsOutcome> => {
    const taskWarnings: string[] = [];
    let contributions: ContributionsOutcome["contributions"] = null;
    let breakdown: ContributionsOutcome["breakdown"] = null;
    let commitCounts: Map<string, number> | null = null;
    let externalRepos: number | null = null;

    if (token && !usedHtmlFallback) {
      const { from, to } = rangeFor(year);
      try {
        const response = await client.graphql(CONTRIBUTIONS_QUERY, { login, from, to }, graphqlContributionsSchema);
        const gqlErrors = [...(response.errors ?? []), ...(response.data?.errors ?? [])];
        if (gqlErrors.length > 0) {
          const notFound = gqlErrors.some((entry) => /could not resolve to a user/i.test(entry.message));
          // The profile was found a moment ago, so this is an organization rather than a missing account.
          if (notFound) throw new UserNotFoundError(login);
          throw new GitHubUnavailableError(gqlErrors[0]?.message ?? "Contribution query failed.");
        }

        const user = response.data?.user;
        if (!user) throw new UserNotFoundError(login);

        const activity = user.contributionsCollection;
        const restricted = activity.restrictedContributionsCount;
        // Never leak private activity to non-owner views. `restricted` only counts what the token can NOT
        // see; when the token does have access, private work is mixed into every total without a trace.
        const seesPrivateWork = [
          ...activity.commitContributionsByRepository,
          ...activity.issueContributionsByRepository,
          ...activity.pullRequestContributionsByRepository,
          ...activity.pullRequestReviewContributionsByRepository,
          ...(activity.repositoryContributions.nodes ?? []),
        ].some((entry) => entry?.repository.isPrivate);
        if (!includePrivate && (restricted > 0 || seesPrivateWork)) {
          const publicCal = await publicCalendar();
          if (!publicCal) {
            taskWarnings.push(
              "GitHub did not expose a public contribution calendar for this year; private activity was withheld.",
            );
          }
          return { contributions: publicCal, breakdown: null, commitCounts: null, externalRepos: null, warnings: taskWarnings };
        }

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
          privateContributions: includePrivate ? restricted : 0,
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
        if (!(error instanceof UserNotFoundError)) degraded = true;
        log("warn", "github.graphql_contributions_failed", {
          login,
          year,
          reason: error instanceof Error ? error.message : "unknown",
        });
        taskWarnings.push(
          "GitHub's GraphQL contribution data wasn't available, so public contribution data was used instead.",
        );
      }
    }

    if (!contributions) {
      contributions = await publicCalendar();
      if (!contributions) {
        taskWarnings.push(
          "GitHub did not expose a public contribution calendar for this year. Chapters that depend on daily contributions are omitted.",
        );
      }
    }

    return { contributions, breakdown, commitCounts, externalRepos, warnings: taskWarnings };
  };

  const loadReposAndLanguagesTask = async (): Promise<{
    repoResult: { repos: GithubRepo[]; truncated: boolean };
    languageBytes: Record<string, Record<string, number>>;
    fromPublicPage: boolean;
    warnings: string[];
  }> => {
    const taskWarnings: string[] = [];
    if (usedHtmlFallback) {
      try {
        return {
          repoResult: { repos: await fetchPublicHtmlRepos(profile.login), truncated: false },
          languageBytes: {},
          fromPublicPage: true,
          warnings: taskWarnings,
        };
      } catch (error) {
        log("warn", "github.html_repos_failed", {
          login,
          reason: error instanceof Error ? error.message : "unknown",
        });
        return {
          repoResult: { repos: [], truncated: false },
          languageBytes: {},
          fromPublicPage: true,
          warnings: taskWarnings,
        };
      }
    }

    let repoResult: { repos: GithubRepo[]; truncated: boolean };
    let reposFallback = false;
    try {
      // Cap unauthenticated repo fetch to 1 page (100 repos) with early exit to conserve the 60 req/hr quota.
      repoResult = await fetchRepos(client, login, token ? MAX_REPO_PAGES : 1);
    } catch (error) {
      if (error instanceof RateLimitError && !token) {
        log("warn", "github.repos_rate_limit_html_fallback", { login });
        reposFallback = true;
        taskWarnings.push(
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

    let languageBytes: Record<string, Record<string, number>> = {};
    // Per-repo /languages costs up to 12 API calls; skip when unauthenticated and rely on primary repo language.
    if (token && !reposFallback) {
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

    return { repoResult, languageBytes, fromPublicPage: reposFallback, warnings: taskWarnings };
  };

  const loadEventsTask = async (): Promise<GithubEvent[] | null> => {
    if (!isCurrentYear || usedHtmlFallback) return null;
    try {
      return await fetchEvents(client, login, token ? MAX_EVENT_PAGES : 1);
    } catch (error) {
      log("warn", "github.events_unavailable", {
        login,
        reason: error instanceof Error ? error.message : "unknown",
      });
      return null;
    }
  };

  const loadSearchTask = async (): Promise<[number | null, number | null]> => {
    // Search API has strict per-minute limits unauthenticated; only query when a token is configured.
    if (!token || usedHtmlFallback) return [null, null];
    const scope = includePrivate ? "" : " is:public";
    return Promise.all([
      fetchMergedPullRequests(client, login, year, scope),
      fetchClosedIssues(client, login, year, scope),
    ]);
  };

  const [contributionsOutcome, reposOutcome, events, [mergedPullRequests, issuesClosed]] = await Promise.all([
    loadContributionsTask(),
    loadReposAndLanguagesTask(),
    loadEventsTask(),
    loadSearchTask(),
  ]);

  warnings.push(...contributionsOutcome.warnings, ...reposOutcome.warnings);
  const { contributions, breakdown, commitCounts, externalRepos } = contributionsOutcome;
  const { repoResult, languageBytes } = reposOutcome;

  const privateIncluded = Boolean(
    includePrivate && breakdown && breakdown.privateContributions > 0,
  );

  const data = assembleWrappedData({
    profile,
    year,
    repos: repoResult.repos,
    reposSource: reposOutcome.fromPublicPage ? "public-page" : "api",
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
  return { data, degraded: degraded || reposOutcome.fromPublicPage };
}

/** How long a report that is missing data is kept before GitHub is asked again. */
const DEGRADED_TTL_MS = 2 * 60_000;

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
  const serverToken = process.env.GITHUB_TOKEN?.trim() || undefined;

  // An expired sign-in or a revoked server token must not take public reports down with it.
  const attempts: FetchWrappedOptions[] = [
    ...(options.token ? [options] : []),
    ...(serverToken ? [{ token: serverToken }] : []),
    {},
  ];
  for (const attempt of attempts) {
    try {
      return (await cachedReport(login, year, attempt)).data;
    } catch (error) {
      if (!attempt.token || !isAppError(error) || error.code !== "unauthorized") throw error;
      log("warn", "github.token_rejected", { login, year, source: attempt === options ? "session" : "server" });
    }
  }
  throw new AppError("internal", "No report could be loaded.");
}

function cachedReport(login: string, year: number, { token, includePrivate }: FetchWrappedOptions): Promise<Report> {
  const scope = token
    ? `auth-${crypto.createHash("sha256").update(token).digest("hex").slice(0, 12)}-${includePrivate ? "priv" : "pub"}`
    : "public";
  const key = cacheKey("report", login.toLowerCase(), year, scope);
  const ttl = year === new Date().getUTCFullYear() ? 20 * 60_000 : 60 * 60_000;

  return dataCache().wrap(key, (fresh) => (fresh.degraded ? DEGRADED_TTL_MS : ttl), async (): Promise<Report> => {
    if (scope === "public") {
      const cached = await readPublicDiskCache(key);
      if (cached) return { data: cached, degraded: false };
    }
    const fresh = await loadWrappedData(login, year, { token, includePrivate });
    if (scope === "public" && !fresh.degraded) {
      void writePublicDiskCache(key, fresh.data, ttl);
    }
    return fresh;
  });
}
