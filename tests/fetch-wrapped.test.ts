import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { dataCache } from "@/lib/cache";

vi.mock("server-only", () => ({}));
// Keeps the public disk cache out of the way
vi.mock("node:fs/promises", () => {
  const fs = {
    readFile: vi.fn().mockRejectedValue(new Error("miss")),
    writeFile: vi.fn().mockResolvedValue(undefined),
    mkdir: vi.fn().mockResolvedValue(undefined),
  };
  return { ...fs, default: fs };
});

const { getWrappedData } = await import("@/lib/github/fetch-wrapped");

const YEAR = 2025;
const PUBLIC_PER_DAY = 1;
const SEEN_BY_TOKEN_PER_DAY = 3;

const dates = Array.from({ length: 365 }, (_, i) => new Date(Date.UTC(YEAR, 0, 1 + i)).toISOString().slice(0, 10));
const publicCalendarHtml = dates
  .map((date, i) => `<td data-date="${date}" id="c-${i}"></td><tool-tip for="c-${i}">${PUBLIC_PER_DAY} contribution</tool-tip>`)
  .join("");

const repo = (id: number, extra: object = {}) => ({
  id,
  name: `repo-${id}`,
  full_name: `octo/repo-${id}`,
  html_url: `https://github.com/octo/repo-${id}`,
  fork: false,
  created_at: `${YEAR}-02-01T00:00:00Z`,
  pushed_at: `${YEAR}-03-01T00:00:00Z`,
  stargazers_count: 10,
  forks_count: 1,
  language: "Go",
  ...extra,
});

interface World {
  type: "User" | "Organization";
  privateIn: "commits" | "pullRequests" | null;
  restricted: number;
  rejectedTokens: string[];
  rateLimited: boolean;
  repos: object[];
}
let world: World;
let requests: { url: string; token: string | null }[];

function contributionsResponse() {
  if (world.type === "Organization") {
    return { data: { user: null }, errors: [{ message: "Could not resolve to a User with the login of 'octo'." }] };
  }
  const visibility = (isPrivate: boolean) => [{ repository: { isPrivate } }];
  return {
    data: {
      user: {
        login: "octo",
        avatarUrl: "https://avatars.githubusercontent.com/u/1",
        url: "https://github.com/octo",
        createdAt: "2015-01-01T00:00:00Z",
        followers: { totalCount: 1 },
        following: { totalCount: 1 },
        repositories: { totalCount: 1 },
        contributionsCollection: {
          totalCommitContributions: 900,
          totalIssueContributions: 1,
          totalPullRequestContributions: 2,
          totalPullRequestReviewContributions: 3,
          restrictedContributionsCount: world.restricted,
          contributionCalendar: {
            totalContributions: 365 * SEEN_BY_TOKEN_PER_DAY,
            weeks: [{ contributionDays: dates.map((date) => ({ date, contributionCount: SEEN_BY_TOKEN_PER_DAY })) }],
          },
          commitContributionsByRepository: [
            {
              repository: {
                name: "repo-1",
                nameWithOwner: "octo/repo-1",
                url: "https://github.com/octo/repo-1",
                stargazerCount: 10,
                forkCount: 1,
                isPrivate: world.privateIn === "commits",
                createdAt: "2020-01-01T00:00:00Z",
              },
              contributions: { totalCount: 900 },
            },
          ],
          issueContributionsByRepository: [],
          pullRequestContributionsByRepository: visibility(world.privateIn === "pullRequests"),
          pullRequestReviewContributionsByRepository: [],
          repositoryContributions: { nodes: [] },
        },
      },
    },
  };
}

function github(url: string, token: string | null): Response {
  if (token && world.rejectedTokens.includes(token)) return Response.json({ message: "Bad credentials" }, { status: 401 });
  const { hostname, pathname } = new URL(url);
  if (hostname === "github.com") {
    if (pathname.endsWith("/contributions")) {
      return world.type === "User" ? new Response(publicCalendarHtml) : new Response("", { status: 404 });
    }
    return new Response(`<span itemprop="additionalName">octo</span>
      <li itemprop="owns"><a itemprop="name codeRepository">a&amp;lt;b</a><relative-time datetime="${YEAR}-05-01T00:00:00Z"></relative-time></li>`);
  }
  if (world.rateLimited) return Response.json({ message: "API rate limit exceeded" }, { status: 403 });
  if (pathname === "/graphql") return Response.json(contributionsResponse());
  if (pathname === "/users/octo") {
    return Response.json({
      login: "octo",
      id: 1,
      avatar_url: "https://avatars.githubusercontent.com/u/1",
      html_url: "https://github.com/octo",
      followers: 1,
      following: 1,
      public_repos: world.repos.length,
      created_at: "2015-01-01T00:00:00Z",
    });
  }
  if (pathname === "/users/octo/repos") return Response.json(world.repos);
  if (pathname.endsWith("/languages")) return Response.json({ Go: 100 });
  if (pathname === "/search/issues") return Response.json({ total_count: 5 });
  return Response.json([]);
}

beforeEach(() => {
  dataCache().clear();
  requests = [];
  world = { type: "User", privateIn: null, restricted: 0, rejectedTokens: [], rateLimited: false, repos: [repo(1)] };
  vi.spyOn(console, "log").mockImplementation(() => {});
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.stubEnv("GITHUB_TOKEN", "");
  vi.stubGlobal("fetch", async (input: string | URL, init?: RequestInit) => {
    const token = new Headers(init?.headers).get("authorization")?.replace("Bearer ", "") ?? null;
    requests.push({ url: String(input), token });
    return github(String(input), token);
  });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("private activity", () => {
  it("uses the full breakdown when the server token only sees public work", async () => {
    vi.stubEnv("GITHUB_TOKEN", "server");
    const data = await getWrappedData("octo", YEAR);
    expect(data.impact.commits).toBe(900);
    expect(data.contributions?.total).toBe(365 * SEEN_BY_TOKEN_PER_DAY);
  });

  it.each(["commits", "pullRequests"] as const)(
    "withholds everything the server token can see when it has access to private %s",
    async (privateIn) => {
      vi.stubEnv("GITHUB_TOKEN", "server");
      world.privateIn = privateIn;
      const data = await getWrappedData("octo", YEAR);
      expect(data.contributions?.total).toBe(365 * PUBLIC_PER_DAY);
      expect(data.impact.commits).toBeNull();
      expect(data.sources.contributions).toBe("public-calendar");
    },
  );

  it("counts only public pull requests and issues for visitors", async () => {
    vi.stubEnv("GITHUB_TOKEN", "server");
    await getWrappedData("octo", YEAR);
    const searches = requests.filter((r) => r.url.includes("/search/issues"));
    expect(searches).toHaveLength(2);
    for (const { url } of searches) expect(decodeURIComponent(url)).toContain("is:public");
  });

  it("shows the owner their own private work", async () => {
    world.privateIn = "commits";
    world.restricted = 7;
    const data = await getWrappedData("octo", YEAR, { token: "session", includePrivate: true });
    expect(data.impact).toMatchObject({ commits: 900, privateContributions: 7 });
  });
});

describe("rejected tokens", () => {
  it("falls back from an expired sign-in to the server token, without private access", async () => {
    vi.stubEnv("GITHUB_TOKEN", "server");
    world.rejectedTokens = ["expired"];
    world.privateIn = "commits";
    const data = await getWrappedData("octo", YEAR, { token: "expired", includePrivate: true });
    expect(data.impact.commits).toBeNull();
    expect(data.contributions?.total).toBe(365 * PUBLIC_PER_DAY);
  });

  it("falls back to public data when the server token is revoked, and caches it", async () => {
    vi.stubEnv("GITHUB_TOKEN", "revoked");
    world.rejectedTokens = ["revoked"];
    expect((await getWrappedData("octo", YEAR)).contributions?.total).toBe(365);
    requests = [];
    await getWrappedData("octo", YEAR);
    expect(requests.filter((r) => r.token === null)).toHaveLength(0);
  });
});

it.each(["", "server"])("opens an organization's passport without a calendar (token: %j)", async (token) => {
  vi.stubEnv("GITHUB_TOKEN", token);
  world.type = "Organization";
  const data = await getWrappedData("octo", YEAR);
  expect(data.contributions).toBeNull();
  expect(data.repos.createdCount).toBe(1);
});

it("counts stars on every repository of the year, not just the eight listed", async () => {
  world.repos = Array.from({ length: 30 }, (_, i) => repo(i + 1));
  const data = await getWrappedData("octo", YEAR);
  expect(data.repos.createdInYear).toHaveLength(8);
  expect(data.impact).toMatchObject({ starsOnYearRepos: 300, forksOnYearRepos: 30, activeRepos: 30 });
});

it("does not call someone a solo operator just because reviews and pull requests are unknown", async () => {
  const data = await getWrappedData("octo", YEAR);
  expect(data.impact.pullRequests).toBeNull();
  expect(data.personality.id).not.toBe("solo-operator");
});

it("retries a rate-limited report after two minutes instead of keeping it", async () => {
  vi.useFakeTimers({ now: new Date("2026-06-01T00:00:00Z"), toFake: ["Date"] });
  world.rateLimited = true;
  const limited = await getWrappedData("octo", YEAR);
  expect(limited.sources.repositories).toBe("public-page");
  expect(limited.repos.activeInYear[0]?.name).toBe("a&lt;b");
  world.rateLimited = false;
  vi.setSystemTime(new Date("2026-06-01T00:03:00Z"));
  expect((await getWrappedData("octo", YEAR)).sources.repositories).toBe("api");
});
