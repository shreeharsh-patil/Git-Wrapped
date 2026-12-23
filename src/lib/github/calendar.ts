import type { ContributionDay } from "@/lib/types";
import { levelForCount } from "@/lib/stats";

export interface ParsedCalendar {
  days: ContributionDay[];
  total: number;
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function decodeEntities(input: string): string {
  return input
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

/**
 * GitHub's public profile calendar is server-rendered HTML. Each cell carries
 * a `data-date`; counts live in associated `<tool-tip>` elements. We only
 * return data when counts are actually present — levels alone are not a total.
 */
export function parsePublicCalendar(html: string, year?: number): ParsedCalendar | null {
  const idToDate = new Map<string, string>();
  const cells = html.matchAll(/<td\b([^>]*)>/g);

  for (const cell of cells) {
    const attrs = cell[1] ?? "";
    const date = /data-date="(\d{4}-\d{2}-\d{2})"/.exec(attrs)?.[1];
    if (!date) continue;
    const id = /\bid="([^"]+)"/.exec(attrs)?.[1];
    if (id) idToDate.set(id, date);
  }

  if (idToDate.size === 0) {
    // Some renders omit ids; fall back to parsing each cell and its nearby tooltip.
    const loose = html.matchAll(/data-date="(\d{4}-\d{2}-\d{2})"[^>]*data-level="(\d)"/g);
    const fallback: ContributionDay[] = [];
    for (const match of loose) {
      const date = match[1]!;
      if (year && !date.startsWith(`${year}-`)) continue;
      fallback.push({ date, count: 0, level: Number(match[2]) as ContributionDay["level"] });
    }
    return fallback.length > 0 ? null : null;
  }

  const countsById = new Map<string, number>();
  const tooltips = html.matchAll(/<tool-tip\b([^>]*)>([\s\S]*?)<\/tool-tip>/g);
  for (const tip of tooltips) {
    const forId = /\bfor="([^"]+)"/.exec(tip[1] ?? "")?.[1];
    if (!forId) continue;
    const text = decodeEntities((tip[2] ?? "").replace(/<[^>]+>/g, " "));
    const countMatch = /(\d[\d,]*)\s+contributions?/i.exec(text);
    if (countMatch) {
      countsById.set(forId, Number(countMatch[1]!.replace(/,/g, "")));
    } else if (/no contributions/i.test(text)) {
      countsById.set(forId, 0);
    }
  }

  if (countsById.size === 0) return null;

  const days: ContributionDay[] = [];
  for (const [id, date] of idToDate) {
    if (!DATE_RE.test(date)) continue;
    if (year && !date.startsWith(`${year}-`)) continue;
    const count = countsById.get(id);
    if (count === undefined) continue;
    days.push({ date, count, level: levelForCount(count) });
  }

  if (days.length < 28) return null;

  days.sort((a, b) => a.date.localeCompare(b.date));

  return {
    days,
    total: days.reduce((sum, day) => sum + day.count, 0),
  };
}
