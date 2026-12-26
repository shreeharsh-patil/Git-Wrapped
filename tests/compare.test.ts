import { describe, expect, it } from "vitest";
import { comparePassports } from "@/lib/compare";
import type { WrappedData } from "@/lib/types";

const person = (total: number, activeDays: number, stars: number, pullRequests: number | null = null) =>
  ({
    contributions: { total, activeDays, longestStreak: null },
    impact: { pullRequests },
    sources: { repositories: "api" },
    repos: { createdCount: 1, totalStars: stars },
    languages: { method: "bytes", slices: [] },
  }) as unknown as WrappedData;

describe("comparePassports", () => {
  it("gives each category's points to the higher figure", () => {
    const result = comparePassports(person(500, 100, 2), person(400, 90, 50));
    expect(result.score).toEqual({ a: 6, b: 1 });
    expect(result.winner).toBe("a");
  });

  it("does not score a figure that one side lacks", () => {
    const result = comparePassports(person(1, 1, 0, 9), person(1, 1, 0, null));
    expect(result.rows.find((row) => row.label === "Pull requests")?.winner).toBeNull();
    expect(result.winner).toBeNull();
  });
});
