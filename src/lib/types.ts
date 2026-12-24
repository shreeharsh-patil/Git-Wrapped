export type ContributionLevel = 0 | 1 | 2 | 3 | 4;

export interface ContributionDay {
  date: string;
  count: number;
  level: ContributionLevel;
}

export interface ContributionStats {
  total: number;
  days: ContributionDay[];
  partialYear: boolean;
  bestDay: { date: string; count: number } | null;
  bestMonth: { index: number; count: number } | null;
  longestStreak: { start: string; end: string; length: number } | null;
  activeDays: number;
  weekdayTotals: number[];
  monthTotals: number[];
  weekendShare: number | null;
}

export interface RepoSummary {
  name: string;
  fullName: string;
  url: string;
  description: string | null;
  stars: number;
  forks: number;
  language: string | null;
  createdAt: string;
  pushedAt: string | null;
  archived: boolean;
  topics: string[];
  commitsInYear: number | null;
}

export type LanguageMethod = "bytes" | "primary-repo-language";

export interface LanguageSlice {
  name: string;
  value: number;
  percent: number;
  color: string;
  repoCount: number;
  unit: "bytes" | "repos";
}

export type PersonalityId =
  | "architect"
  | "night-coder"
  | "mastermind"
  | "ghost"
  | "open-source-kingpin"
  | "bug-hunter"
  | "code-machine"
  | "solo-operator"
  | "polyglot";

export interface PersonalityAxis {
  id: "consistency" | "volume" | "collaboration" | "craft" | "exploration" | "reach";
  label: string;
  value: number;
}

export interface Personality {
  id: PersonalityId;
  title: string;
  tagline: string;
  description: string;
  accent: string;
  axes: PersonalityAxis[];
  evidence: { label: string; value: string }[];
  rationale: string;
}

export interface WrappedProfile {
  login: string;
  name: string | null;
  avatarUrl: string;
  bio: string | null;
  location: string | null;
  company: string | null;
  followers: number;
  following: number;
  publicRepos: number;
  createdAt: string;
  url: string;
}

export interface ImpactStats {
  commits: number | null;
  pullRequests: number | null;
  mergedPullRequests: number | null;
  issues: number | null;
  issuesClosed: number | null;
  reviews: number | null;
  privateContributions: number | null;
  starsOnYearRepos: number;
  forksOnYearRepos: number;
  activeRepos: number;
  externalRepos: number | null;
}

export interface HabitStats {
  hours: number[] | null;
  hourSampleSize: number;
  hourNote: string | null;
  weekdayTotals: number[];
  monthTotals: number[];
  mostActiveMonth: number | null;
  mostActiveWeekday: number | null;
  weekendShare: number | null;
}

export interface DataSources {
  contributions: "graphql" | "public-calendar" | "unavailable";
  languages: LanguageMethod | "unavailable";
  /** The public web page lists repositories without creation dates; the API includes them. */
  repositories: "api" | "public-page";
  events: "public-events" | "unavailable" | "not-applicable";
  mergedPullRequests: "search" | "unavailable";
  authenticated: boolean;
  privateContributions: boolean;
}

export interface WrappedData {
  version: 1;
  username: string;
  year: number;
  generatedAt: string;
  profile: WrappedProfile;
  sources: DataSources;
  contributions: ContributionStats | null;
  repos: {
    totalPublic: number;
    createdCount: number;
    activeCount: number;
    totalStars: number;
    totalForks: number;
    mostStarred: RepoSummary | null;
    mostForked: RepoSummary | null;
    createdInYear: RepoSummary[];
    activeInYear: RepoSummary[];
    top: RepoSummary[];
    universe: RepoSummary[];
  };
  languages: {
    method: LanguageMethod | "unavailable";
    slices: LanguageSlice[];
    reposAnalyzed: number;
    note: string;
  };
  impact: ImpactStats;
  habits: HabitStats;
  personality: Personality;
  warnings: string[];
}
