import type { GithubEvent, GithubRepo, GithubUser } from "@/lib/github/schemas";
import type { ContributionDay, RepoSummary, WrappedData } from "@/lib/types";
import {
  aggregateLanguages,
  buildContributionStats,
  buildHabitStats,
  rankRepos,
  sumForks,
  sumStars,
} from "@/lib/stats";
import { determinePersonality } from "@/lib/personality";
import { clamp } from "@/lib/utils";

export interface AssembleInput {
  profile: GithubUser;
  year: number;
  repos: GithubRepo[];
  reposTruncated: boolean;
  contributions: { days: ContributionDay[]; source: "graphql" | "public-calendar" } | null;
  breakdown: {
    commits: number;
    pullRequests: number;
    issues: number;
    reviews: number;
    privateContributions: number;
  } | null;
  commitCounts: Map<string, number> | null;
  languageBytes: Record<string, Record<string, number>>;
  events: GithubEvent[] | null;
  reposSource: WrappedData["sources"]["repositories"];
  mergedPullRequests: number | null;
  issuesClosed: number | null;
  externalRepos: number | null;
  authenticated: boolean;
  privateIncluded: boolean;
  warnings: string[];
}

function toRepoSummary(repo: GithubRepo): RepoSummary {
  return {
    name: repo.name,
    fullName: repo.full_name,
    url: repo.html_url,
    description: repo.description ?? null,
    stars: repo.stargazers_count,
    forks: repo.forks_count,
    language: repo.language ?? null,
    createdAt: repo.created_at,
    pushedAt: repo.pushed_at ?? repo.updated_at ?? null,
    archived: repo.archived,
    topics: repo.topics.slice(0, 6),
    commitsInYear: null,
  };
}

export function assembleWrappedData(input: AssembleInput): WrappedData {
  const { profile, year } = input;
  const warnings = [...input.warnings];

  const publicRepos = input.repos.filter((repo) => !repo.disabled && !repo.private);
  const ownedRepos = publicRepos.filter((repo) => !repo.fork).map(toRepoSummary);

  const createdAll = ownedRepos.filter((repo) => repo.createdAt.startsWith(`${year}-`));
  const activeAll = ownedRepos.filter((repo) => repo.pushedAt?.startsWith(`${year}-`));
  const createdInYear = [...createdAll]
    .sort((a, b) => b.stars - a.stars || a.createdAt.localeCompare(b.createdAt))
    .slice(0, 8);
  const activeInYear = [...activeAll]
    .sort((a, b) => (b.pushedAt ?? "").localeCompare(a.pushedAt ?? ""))
    .slice(0, 8);

  const mostStarred =
    [...ownedRepos].sort(
      (a, b) =>
        b.stars - a.stars ||
        (b.pushedAt ?? "").localeCompare(a.pushedAt ?? "") ||
        a.name.localeCompare(b.name),
    )[0] ?? null;
  const mostForked =
    [...ownedRepos].sort(
      (a, b) =>
        b.forks - a.forks ||
        b.stars - a.stars ||
        (b.pushedAt ?? "").localeCompare(a.pushedAt ?? "") ||
        a.name.localeCompare(b.name),
    )[0] ?? null;
  const totalStars = sumStars(ownedRepos);
  const totalForks = sumForks(ownedRepos);

  const contributions = input.contributions ? buildContributionStats(input.contributions.days, year) : null;
  const isCurrentYear = year === new Date().getUTCFullYear();

  const events = input.events?.map((event) => ({ createdAt: event.created_at })) ?? null;
  const habits = buildHabitStats(contributions, events, year);

  const languagePool = ownedRepos.filter((repo) => repo.language || input.languageBytes[repo.fullName]);
  const languages = aggregateLanguages(languagePool, input.languageBytes);

  const top = rankRepos(ownedRepos, year, { limit: 6, commitCounts: input.commitCounts ?? undefined });
  const universe = [...ownedRepos]
    .filter((repo) => !repo.archived)
    .sort((a, b) => {
      const starDiff = Math.log10(b.stars + 1) * 90 - Math.log10(a.stars + 1) * 90;
      if (starDiff !== 0) return starDiff;
      return (b.pushedAt ?? "").localeCompare(a.pushedAt ?? "");
    })
    .slice(0, 24);

  const touchedInYear = new Map<string, RepoSummary>();
  for (const repo of [...createdAll, ...activeAll]) touchedInYear.set(repo.fullName, repo);
  const yearRepos = [...touchedInYear.values()];

  const nightShare =
    habits.hours && habits.hourSampleSize > 0
      ? (habits.hours[22]! +
          habits.hours[23]! +
          habits.hours[0]! +
          habits.hours[1]! +
          habits.hours[2]! +
          habits.hours[3]! +
          habits.hours[4]!) /
        habits.hourSampleSize
      : null;

  const languagesCount = languages.slices.length;
  const stars = sumStars(yearRepos);

  const personality = determinePersonality({
    login: profile.login,
    year,
    totalContributions: contributions?.total ?? null,
    activeDays: contributions?.activeDays ?? null,
    longestStreak: contributions?.longestStreak?.length ?? null,
    commits: input.breakdown?.commits ?? null,
    pullRequests: input.breakdown?.pullRequests ?? null,
    reviews: input.breakdown?.reviews ?? null,
    issues: input.breakdown?.issues ?? null,
    languages: languagesCount,
    stars,
    externalRepos: input.externalRepos,
    weekendShare: contributions?.weekendShare ?? null,
    nightShare,
    reposCreated: createdAll.length,
    reposActive: activeAll.length,
  });

  if (!input.contributions) {
    warnings.push(
      `GitHub didn't return a public contribution calendar for ${year}. Other chapters use repository and profile data that is available.`,
    );
  }
  if (languages.method === "primary-repo-language") {
    warnings.push("Language shares count primary repository languages; byte-level language data was unavailable.");
  }
  if (languages.method === "unavailable") {
    warnings.push("No language data was available for the repositories analysed.");
  }
  if (input.reposTruncated) {
    warnings.push(
      "Your account has more repositories than the 300 analysed here. Repository-derived numbers cover the most recently pushed public repositories.",
    );
  }
  if (input.mergedPullRequests === null) {
    warnings.push("Merged pull request counts weren't available from GitHub's search API for this request.");
  }
  if (input.issuesClosed === null) {
    warnings.push("Closed issue counts weren't available from GitHub's search API for this request.");
  }
  if (!isCurrentYear && input.events === null) {
    warnings.push("Hourly activity is only available for the current year because GitHub exposes a rolling public events window.");
  }

  const sources: WrappedData["sources"] = {
    contributions: input.contributions?.source ?? "unavailable",
    languages: languages.method,
    repositories: input.reposSource,
    events: !isCurrentYear ? "not-applicable" : input.events && input.events.length > 0 ? "public-events" : "unavailable",
    mergedPullRequests: input.mergedPullRequests === null ? "unavailable" : "search",
    authenticated: input.authenticated,
    privateContributions: input.privateIncluded,
  };

  const languageNote =
    languages.method === "bytes"
      ? `Shares are bytes of code across ${languages.reposAnalyzed} repositories with language data. This measures repository size, not time spent coding.`
      : languages.method === "primary-repo-language"
        ? "Byte-level data wasn't available, so shares count repositories by their primary language. This is not coding time."
        : "GitHub didn't expose language data for these repositories.";

  return {
    version: 1,
    username: profile.login,
    year,
    generatedAt: new Date().toISOString(),
    profile: {
      login: profile.login,
      name: profile.name ?? null,
      avatarUrl: profile.avatar_url,
      bio: profile.bio ?? null,
      location: profile.location ?? null,
      company: profile.company ?? null,
      followers: profile.followers,
      following: profile.following,
      publicRepos: profile.public_repos,
      createdAt: profile.created_at,
      url: profile.html_url,
    },
    sources,
    contributions,
    repos: {
      totalPublic: profile.public_repos,
      createdCount: createdAll.length,
      activeCount: activeAll.length,
      totalStars,
      totalForks,
      mostStarred,
      mostForked,
      createdInYear,
      activeInYear,
      top,
      universe,
    },
    languages: {
      method: languages.method,
      slices: languages.slices,
      reposAnalyzed: languages.reposAnalyzed,
      note: languageNote,
    },
    impact: {
      commits: input.breakdown?.commits ?? null,
      pullRequests: input.breakdown?.pullRequests ?? null,
      mergedPullRequests: input.mergedPullRequests,
      issues: input.breakdown?.issues ?? null,
      issuesClosed: input.issuesClosed,
      reviews: input.breakdown?.reviews ?? null,
      privateContributions: input.privateIncluded ? (input.breakdown?.privateContributions ?? null) : null,
      starsOnYearRepos: stars,
      forksOnYearRepos: sumForks(yearRepos),
      activeRepos: activeAll.length,
      externalRepos: input.externalRepos,
    },
    habits,
    personality,
    warnings: [...new Set(warnings)],
  };
}

export function clampScore(value: number): number {
  return clamp(Math.round(value), 0, 100);
}
