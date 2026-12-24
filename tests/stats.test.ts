import { afterEach, describe, expect, it, vi } from "vitest";
import { TtlCache } from "@/lib/cache";
import { parsePublicCalendar } from "@/lib/github/calendar";
import { buildContributionStats, buildHabitStats, normalizeContributionDays } from "@/lib/stats";
import type { ContributionDay } from "@/lib/types";

const day = (date: string, count = 0): ContributionDay => ({ date, count, level: count > 0 ? 1 : 0 });

/** Every day of the year, as GitHub's calendar returns it, with activity on the given dates. */
function calendar(year: number, active: Record<string, number> = {}): ContributionDay[] {
  const days: ContributionDay[] = [];
  for (let t = Date.UTC(year, 0, 1); t < Date.UTC(year + 1, 0, 1); t += 86_400_000) {
    const date = new Date(t).toISOString().slice(0, 10);
    days.push(day(date, active[date] ?? 0));
  }
  return days;
}

afterEach(() => vi.useRealTimers());

describe("normalizeContributionDays", () => {
  it("leaves out days that have not happened yet", () => {
    const { days, partialYear } = normalizeContributionDays(calendar(2026), 2026, "2026-01-05");
    expect(days.map((d) => d.date)).toEqual(["2026-01-01", "2026-01-02", "2026-01-03", "2026-01-04", "2026-01-05"]);
    expect(partialYear).toBe(true);
    expect(normalizeContributionDays(calendar(2026), 2026, "2026-12-24").days).toHaveLength(358);
  });

  it("keeps today's work from someone a time zone ahead of UTC", () => {
    const { days } = normalizeContributionDays(calendar(2026, { "2026-03-02": 4 }), 2026, "2026-03-01");
    expect(days.at(-1)).toMatchObject({ date: "2026-03-02", count: 4 });
  });

  it("returns whole past years, leap days included", () => {
    const { days, partialYear } = normalizeContributionDays(calendar(2024), 2024, "2026-12-24");
    expect(days).toHaveLength(366);
    expect(partialYear).toBe(false);
  });
});

describe("buildContributionStats", () => {
  it("does not join a streak across a hole in the calendar", () => {
    const stats = buildContributionStats([day("2025-03-01", 1), day("2025-03-02", 1), day("2025-05-01", 1)], 2025);
    expect(stats.longestStreak).toEqual({ start: "2025-03-01", end: "2025-03-02", length: 2 });
  });
});

describe("buildHabitStats", () => {
  it("ignores last year's events, which GitHub still lists in January", () => {
    vi.useFakeTimers({ now: new Date("2026-01-04T12:00:00Z") });
    const events = [{ createdAt: "2025-12-30T09:00:00Z" }, { createdAt: "2026-01-02T15:00:00Z" }];
    const habits = buildHabitStats(null, events, 2026);
    expect(habits.hourSampleSize).toBe(1);
    expect(habits.hours?.[15]).toBe(1);
    expect(habits.hours?.[9]).toBe(0);
  });
});

describe("parsePublicCalendar", () => {
  it("reads counts from GitHub's markup", () => {
    const html = calendar(2025, { "2025-06-01": 1234 })
      .map((d, i) => {
        const text = d.count ? `${d.count.toLocaleString("en-US")} contributions on June 1st.` : "No contributions on that day.";
        return `<td data-date="${d.date}" id="c-${i}"></td><tool-tip for="c-${i}">${text}</tool-tip>`;
      })
      .join("");
    const parsed = parsePublicCalendar(html, 2025);
    expect(parsed?.days).toHaveLength(365);
    expect(parsed?.total).toBe(1234);
  });
});

describe("dataCache", () => {
  it("does not push out another entry when refreshing one it already holds", () => {
    const cache = new TtlCache(2);
    cache.set("a", 1, 1000);
    cache.set("b", 2, 1000);
    cache.set("b", 3, 1000);
    expect(cache.get("a")).toBe(1);
    expect(cache.get("b")).toBe(3);
  });
});
