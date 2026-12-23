import type { WrappedData } from "@/lib/types";
import { clamp, formatNumber } from "@/lib/utils";

export interface WantedCriterion {
  id: "consistency" | "commits" | "repositories" | "community" | "pull-requests";
  label: string;
  score: number | null;
  weight: number;
  detail: string;
}

export interface WantedLevel {
  stars: 1 | 2 | 3 | 4 | 5;
  score: number;
  levelLabel: string;
  criteria: WantedCriterion[];
  disclaimer: string;
}

function logScore(value: number, ceiling: number): number {
  if (!Number.isFinite(value) || value <= 0) return 0;
  return clamp((Math.log10(value + 1) / Math.log10(ceiling + 1)) * 100, 0, 100);
}

const LEVEL_LABELS = [
  "Emerging Presence",
  "Active Contributor",
  "Consistent Builder",
  "High-Impact Maintainer",
  "Flagship Contributor",
] as const;

/**
 * Entertainment-only activity score. It is a weighted blend of real, available
 * GitHub metrics. It is not a ranking, a percentile or an official GitHub score.
 */
export function computeWantedLevel(data: WrappedData): WantedLevel {
  const { contributions, impact, repos, profile, habits } = data;
  const now = new Date();
  const currentYear = now.getUTCFullYear();
  const expectedDays =
    data.year === currentYear
      ? Math.max(1, Math.ceil((Date.UTC(currentYear, now.getUTCMonth(), now.getUTCDate()) - Date.UTC(currentYear, 0, 1)) / 86_400_000) + 1)
      : 365;

  const contributionTotal = contributions?.total ?? null;
  const commitScore =
    impact.commits !== null
      ? logScore(impact.commits, 2500)
      : contributionTotal !== null
        ? logScore(contributionTotal, 3200)
        : null;
  const repoSignal = repos.activeCount * 12 + repos.createdCount * 8 + Math.log10(repos.totalStars + 1) * 24 + Math.log10(repos.totalForks + 1) * 12;
  const communitySignal = profile.followers + impact.starsOnYearRepos * 2 + impact.forksOnYearRepos * 3 + (impact.externalRepos ?? 0) * 5;
  const prSignalAvailable =
    impact.pullRequests !== null || impact.mergedPullRequests !== null || impact.reviews !== null || impact.issues !== null;
  const prSignal = (impact.pullRequests ?? 0) * 2 + (impact.mergedPullRequests ?? 0) * 3 + (impact.reviews ?? 0) + (impact.issues ?? 0) * 0.5;

  const nightShare =
    habits.hours && habits.hourSampleSize > 0
      ? (habits.hours[22]! + habits.hours[23]! + habits.hours[0]! + habits.hours[1]! + habits.hours[2]! + habits.hours[3]! + habits.hours[4]!) /
        habits.hourSampleSize
      : null;

  const criteria: WantedCriterion[] = [
    {
      id: "consistency",
      label: "Contribution consistency",
      score: contributions ? clamp(Math.round((contributions.activeDays / expectedDays) * 100), 0, 100) : null,
      weight: 0.2,
      detail: contributions
        ? `${formatNumber(contributions.activeDays)} active days out of ${formatNumber(expectedDays)} days in ${data.year}${nightShare !== null ? ` · ${Math.round(nightShare * 100)}% late-night sample` : ""}`
        : "Contribution calendar unavailable",
    },
    {
      id: "commits",
      label: "Commit activity",
      score: commitScore === null ? null : Math.round(commitScore),
      weight: 0.25,
      detail:
        impact.commits !== null
          ? `${formatNumber(impact.commits)} commits in ${data.year}`
          : contributionTotal !== null
            ? `${formatNumber(contributionTotal)} public contributions used as a proxy (commit breakdown unavailable)`
            : "Commit activity unavailable",
    },
    {
      id: "repositories",
      label: "Repository activity",
      score: Math.round(clamp(logScore(repoSignal + 1, 320), 0, 100)),
      weight: 0.2,
      detail: `${formatNumber(repos.createdCount)} created · ${formatNumber(repos.activeCount)} active in ${data.year} · ${formatNumber(repos.totalStars)} stars analysed`,
    },
    {
      id: "community",
      label: "Community engagement",
      score: Math.round(logScore(communitySignal + 1, 8000)),
      weight: 0.2,
      detail: `${formatNumber(profile.followers)} followers · ${formatNumber(impact.starsOnYearRepos)} stars on year repos · ${formatNumber(impact.externalRepos ?? 0)} external repos`,
    },
    {
      id: "pull-requests",
      label: "Pull requests & reviews",
      score: prSignalAvailable ? Math.round(logScore(prSignal + 1, 500)) : null,
      weight: 0.15,
      detail: prSignalAvailable
        ? `${formatNumber(impact.pullRequests ?? 0)} opened · ${formatNumber(impact.mergedPullRequests ?? 0)} merged · ${formatNumber(impact.reviews ?? 0)} reviews`
        : "Collaboration breakdown unavailable",
    },
  ];

  const available = criteria.filter((criterion): criterion is WantedCriterion & { score: number } => criterion.score !== null);
  const totalWeight = available.reduce((sum, criterion) => sum + criterion.weight, 0);
  const rawScore = totalWeight > 0 ? available.reduce((sum, criterion) => sum + criterion.score * criterion.weight, 0) / totalWeight : 0;
  const score = clamp(Math.round(rawScore), 0, 100);

  const stars: WantedLevel["stars"] = score >= 82 ? 5 : score >= 64 ? 4 : score >= 45 ? 3 : score >= 25 ? 2 : 1;

  return {
    stars,
    score,
    levelLabel: LEVEL_LABELS[stars - 1]!,
    criteria,
    disclaimer:
      "Entertainment only. This is a transparent activity score made from the public metrics shown below — not an official GitHub ranking, percentile or reputation measure.",
  };
}
