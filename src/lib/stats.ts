import type {
  ContributionDay,
  ContributionLevel,
  ContributionStats,
  HabitStats,
  LanguageSlice,
  RepoSummary,
} from "@/lib/types";
import { languageColor } from "@/lib/language-colors";
import { formatNumber } from "@/lib/utils";

export function levelForCount(count: number): ContributionLevel {
  if (count <= 0) return 0;
  if (count < 5) return 1;
  if (count < 10) return 2;
  if (count < 20) return 3;
  return 4;
}

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function daysInYear(year: number): number {
  return isLeapYear(year) ? 366 : 365;
}

export function isoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function addDays(date: string, amount: number): string {
  const parsed = new Date(`${date}T00:00:00Z`);
  parsed.setUTCDate(parsed.getUTCDate() + amount);
  return isoDate(parsed);
}

/**
 * Normalizes a year of GitHub days, filling only genuinely absent calendar cells.
 * GitHub pads the current year out to December with empty cells; days that have not
 * happened yet are dropped rather than reported as days without activity.
 */
export function normalizeContributionDays(
  days: ContributionDay[],
  year: number,
  today: string = isoDate(new Date()),
): {
  days: ContributionDay[];
  partialYear: boolean;
} {
  const start = `${year}-01-01`;
  const lastOfYear = `${year}-12-31`;
  const valid = days.filter((day) => day.date.startsWith(`${year}-`) && Number.isFinite(day.count) && day.count >= 0);
  // GitHub dates activity in the author's time zone, which can be a day ahead of UTC.
  const lastActive = valid.reduce((latest, day) => (day.count > 0 && day.date > latest ? day.date : latest), start);
  const latest = lastActive > today ? lastActive : today;
  const end = latest < lastOfYear ? latest : lastOfYear;
  const inYear = valid.filter((day) => day.date <= end);

  if (inYear.length === 0) return { days: [], partialYear: true };

  const expected = Math.round((Date.parse(end) - Date.parse(start)) / 86_400_000) + 1;
  const partialYear = end < lastOfYear;
  const byDate = new Map<string, ContributionDay>();
  for (const day of inYear) {
    const existing = byDate.get(day.date);
    if (!existing || day.count > existing.count) {
      byDate.set(day.date, day);
    }
  }
  const uniqueDays = [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));
  const filled: ContributionDay[] = [];
  let cursor = start;
  let guard = 0;

  // GitHub returns every calendar cell, so filling gaps inside a near-complete
  // calendar is reconstruction of a zero-activity day, not invented activity.
  const nearComplete = uniqueDays.length >= expected - 15;
  if (!nearComplete) {
    return { days: uniqueDays, partialYear: true };
  }

  while (cursor <= end && guard < expected + 1) {
    filled.push(byDate.get(cursor) ?? { date: cursor, count: 0, level: 0 });
    cursor = addDays(cursor, 1);
    guard += 1;
  }

  return { days: filled, partialYear };
}

export function buildContributionStats(days: ContributionDay[], year: number): ContributionStats {
  const { days: normalized, partialYear } = normalizeContributionDays(days, year);
  const weekdayTotals = Array.from({ length: 7 }, () => 0);
  const monthTotals = Array.from({ length: 12 }, () => 0);

  let total = 0;
  let activeDays = 0;
  let bestDay: ContributionStats["bestDay"] = null;
  let longestStreak: ContributionStats["longestStreak"] = null;
  let streakStart: string | null = null;
  let streakLength = 0;
  let previous: string | null = null;
  let weekendTotal = 0;

  for (const day of normalized) {
    total += day.count;
    const date = new Date(`${day.date}T00:00:00Z`);
    if (day.count > 0) {
      activeDays += 1;
      weekdayTotals[date.getUTCDay()]! += day.count;
      monthTotals[date.getUTCMonth()]! += day.count;
      if (date.getUTCDay() === 0 || date.getUTCDay() === 6) weekendTotal += day.count;
      if (!bestDay || day.count > bestDay.count) bestDay = { date: day.date, count: day.count };
    }

    // An incomplete calendar can have holes, and a streak must not jump across one.
    if (previous !== null && addDays(previous, 1) !== day.date) {
      streakStart = null;
      streakLength = 0;
    }
    previous = day.date;

    if (day.count > 0) {
      streakLength += 1;
      streakStart ??= day.date;
      if (!longestStreak || streakLength > longestStreak.length) {
        longestStreak = { start: streakStart, end: day.date, length: streakLength };
      }
    } else {
      streakStart = null;
      streakLength = 0;
    }
  }

  let bestMonth: ContributionStats["bestMonth"] = null;
  monthTotals.forEach((count, index) => {
    if (count > 0 && (!bestMonth || count > bestMonth.count)) bestMonth = { index, count };
  });

  return {
    total,
    days: normalized,
    partialYear,
    bestDay,
    bestMonth,
    longestStreak,
    activeDays,
    weekdayTotals,
    monthTotals,
    weekendShare: total > 0 ? (weekendTotal / total) * 100 : null,
  };
}

export function buildHabitStats(
  contributions: ContributionStats | null,
  events: { createdAt: string }[] | null,
  year: number,
): HabitStats {
  const isCurrentYear = year === new Date().getUTCFullYear();
  const hours = Array.from({ length: 24 }, () => 0);
  let hourSampleSize = 0;

  if (events && isCurrentYear) {
    for (const event of events) {
      const parsed = new Date(event.createdAt);
      // The public feed reaches back about 90 days, so in January it still holds last year's events.
      if (Number.isNaN(parsed.getTime()) || parsed.getUTCFullYear() !== year) continue;
      hours[parsed.getUTCHours()]! += 1;
      hourSampleSize += 1;
    }
  }

  let mostActiveMonth: number | null = null;
  if (contributions) {
    let max = 0;
    contributions.monthTotals.forEach((count, index) => {
      if (count > max) {
        max = count;
        mostActiveMonth = index;
      }
    });
    if (max === 0) mostActiveMonth = null;
  }

  let mostActiveWeekday: number | null = null;
  if (contributions) {
    let max = 0;
    contributions.weekdayTotals.forEach((count, index) => {
      if (count > max) {
        max = count;
        mostActiveWeekday = index;
      }
    });
    if (max === 0) mostActiveWeekday = null;
  }

  return {
    hours: events && isCurrentYear && hourSampleSize > 0 ? hours : null,
    hourSampleSize,
    hourNote:
      events && isCurrentYear
        ? "Hourly patterns come from the most recent public events GitHub exposes (up to 300), in UTC. They are a sample, not a complete year of commits."
        : "GitHub only exposes a rolling window of public events, so hourly patterns are shown for the current year only.",
    weekdayTotals: contributions?.weekdayTotals ?? Array.from({ length: 7 }, () => 0),
    monthTotals: contributions?.monthTotals ?? Array.from({ length: 12 }, () => 0),
    mostActiveMonth,
    mostActiveWeekday,
    weekendShare: contributions?.weekendShare ?? null,
  };
}

export interface LanguageAggregate {
  slices: LanguageSlice[];
  method: "bytes" | "primary-repo-language" | "unavailable";
  reposAnalyzed: number;
}

/**
 * Byte totals describe the size of repository source trees — not time spent
 * writing each language. When byte data is unavailable we fall back to counting
 * primary languages and say so explicitly.
 */
export function aggregateLanguages(
  repos: RepoSummary[],
  byteMap: Record<string, Record<string, number>>,
): LanguageAggregate {
  const repoEntries = Object.entries(byteMap).filter(([, languages]) => Object.keys(languages).length > 0);

  if (repoEntries.length > 0) {
    const totals = new Map<string, { bytes: number; repos: number }>();
    for (const [, languages] of repoEntries) {
      for (const [name, bytes] of Object.entries(languages)) {
        if (!Number.isFinite(bytes) || bytes <= 0) continue;
        const existing = totals.get(name) ?? { bytes: 0, repos: 0 };
        existing.bytes += bytes;
        existing.repos += 1;
        totals.set(name, existing);
      }
    }

    const grandTotal = [...totals.values()].reduce((sum, entry) => sum + entry.bytes, 0);
    if (grandTotal > 0) {
      const slices = [...totals.entries()]
        .sort((a, b) => b[1].bytes - a[1].bytes)
        .slice(0, 8)
        .map(([name, entry]) => ({
          name,
          value: entry.bytes,
          percent: (entry.bytes / grandTotal) * 100,
          color: languageColor(name),
          repoCount: entry.repos,
          unit: "bytes" as const,
        }));
      return { slices, method: "bytes", reposAnalyzed: repoEntries.length };
    }
  }

  const counts = new Map<string, number>();
  for (const repo of repos) {
    if (!repo.language) continue;
    counts.set(repo.language, (counts.get(repo.language) ?? 0) + 1);
  }
  const grandTotal = [...counts.values()].reduce((sum, count) => sum + count, 0);

  if (grandTotal === 0) return { slices: [], method: "unavailable", reposAnalyzed: 0 };

  const slices = [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([name, count]) => ({
      name,
      value: count,
      percent: (count / grandTotal) * 100,
      color: languageColor(name),
      repoCount: count,
      unit: "repos" as const,
    }));

  return { slices, method: "primary-repo-language", reposAnalyzed: grandTotal };
}

export function rankRepos(
  repos: RepoSummary[],
  year: number,
  options: { limit?: number; commitCounts?: Map<string, number> } = {},
): RepoSummary[] {
  const limit = options.limit ?? 6;
  const scored = repos
    .filter((repo) => !repo.archived)
    .map((repo) => {
      const commits = options.commitCounts?.get(repo.fullName.toLowerCase()) ?? repo.commitsInYear ?? 0;
      const active = Boolean(repo.pushedAt?.startsWith(`${year}-`));
      const created = repo.createdAt.startsWith(`${year}-`);
      const score =
        Math.log10(repo.stars + 1) * 26 +
        Math.log10(repo.forks + 1) * 12 +
        Math.min(commits, 500) * 0.35 +
        (active ? 22 : 0) +
        (created ? 30 : 0) -
        (repo.description ? 0 : 4);
      return { repo, score, commits };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);

  return scored.map((entry) => ({ ...entry.repo, commitsInYear: entry.commits || null }));
}

export function sumStars(repos: RepoSummary[]): number {
  return repos.reduce((sum, repo) => sum + repo.stars, 0);
}

export function sumForks(repos: RepoSummary[]): number {
  return repos.reduce((sum, repo) => sum + repo.forks, 0);
}

export function describeHourPeak(hours: number[]): string | null {
  let peak = -1;
  let peakValue = 0;
  hours.forEach((value, index) => {
    if (value > peakValue) {
      peakValue = value;
      peak = index;
    }
  });
  if (peak < 0 || peakValue === 0) return null;
  return `${String(peak).padStart(2, "0")}:00 UTC`;
}

export function percentOf(value: number, total: number): number {
  if (total <= 0) return 0;
  return (value / total) * 100;
}

export function contributionSentence(stats: ContributionStats | null): string {
  if (!stats) return "Contribution data wasn't available for this year.";
  if (stats.total === 0) return "No public contributions were recorded this year.";
  return `${formatNumber(stats.total)} contributions across ${formatNumber(stats.activeDays)} active days.`;
}
