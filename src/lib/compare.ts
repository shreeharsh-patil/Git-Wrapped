import type { WrappedData } from "@/lib/types";

export type Side = "a" | "b";

export interface CompareRow {
  label: string;
  points: number;
  a: number | null;
  b: number | null;
  /** Null when level, or when either figure is unavailable. */
  winner: Side | null;
}

export interface Comparison {
  rows: CompareRow[];
  score: Record<Side, number>;
  winner: Side | null;
}

/** What is scored, and what each category is worth. Showing up counts for more than popularity. */
const CATEGORIES: { label: string; points: number; read: (d: WrappedData) => number | null }[] = [
  { label: "Contributions", points: 3, read: (d) => d.contributions?.total ?? null },
  { label: "Active days", points: 3, read: (d) => d.contributions?.activeDays ?? null },
  {
    label: "Longest streak (days)",
    points: 2,
    read: (d) => (d.contributions ? (d.contributions.longestStreak?.length ?? 0) : null),
  },
  { label: "Pull requests", points: 2, read: (d) => d.impact.pullRequests },
  {
    label: "Repositories created",
    points: 1,
    // The public web page does not say when a repository was created.
    read: (d) => (d.sources.repositories === "public-page" ? null : d.repos.createdCount),
  },
  {
    label: "Languages",
    points: 1,
    read: (d) => (d.languages.method === "unavailable" ? null : d.languages.slices.length),
  },
  { label: "Stars (all time)", points: 1, read: (d) => d.repos.totalStars },
];

const leader = (a: number, b: number): Side | null => (a === b ? null : a > b ? "a" : "b");

export function comparePassports(a: WrappedData, b: WrappedData): Comparison {
  const score = { a: 0, b: 0 };
  const rows = CATEGORIES.map(({ label, points, read }): CompareRow => {
    const [left, right] = [read(a), read(b)];
    const winner = left === null || right === null ? null : leader(left, right);
    if (winner) score[winner] += points;
    return { label, points, a: left, b: right, winner };
  });
  return { rows, score, winner: leader(score.a, score.b) };
}
