"use client";

import { useMemo, useRef, useState } from "react";
import { useInView } from "motion/react";
import type { ContributionDay } from "@/lib/types";
import { cn, formatDay, formatNumber, monthName } from "@/lib/utils";

const LEVEL_CLASS: Record<number, string> = {
  0: "bg-bone/[0.055]",
  1: "bg-acid/25",
  2: "bg-acid/45",
  3: "bg-acid/70",
  4: "bg-acid",
};

export function Heatmap({
  days,
  year,
  total,
  className,
  compact = false,
}: {
  days: ContributionDay[];
  year: number;
  total: number;
  className?: string;
  compact?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: "some" });
  const [hovered, setHovered] = useState<ContributionDay | null>(null);

  const { weeks, monthLabels } = useMemo(() => {
    const start = new Date(`${year}-01-01T00:00:00Z`);
    const startDow = start.getUTCDay();
    const byDate = new Map(days.map((day) => [day.date, day]));
    const cells: (ContributionDay | null)[] = Array.from({ length: startDow }, () => null);

    const totalDays = (new Date(Date.UTC(year, 11, 31)).getTime() - start.getTime()) / 86_400_000 + 1;
    for (let index = 0; index < totalDays; index += 1) {
      const date = new Date(start.getTime() + index * 86_400_000).toISOString().slice(0, 10);
      cells.push(byDate.get(date) ?? { date, count: 0, level: 0 });
    }
    while (cells.length % 7 !== 0) cells.push(null);

    const grouped: (ContributionDay | null)[][] = [];
    for (let index = 0; index < cells.length; index += 7) {
      grouped.push(cells.slice(index, index + 7));
    }

    const labels: { month: number; week: number }[] = [];
    let lastWeek = -3;
    for (let month = 0; month < 12; month += 1) {
      const first = new Date(Date.UTC(year, month, 1));
      const dayOfYear = Math.floor((first.getTime() - start.getTime()) / 86_400_000);
      const week = Math.floor((startDow + dayOfYear) / 7);
      if (week - lastWeek < 2) continue;
      labels.push({ month, week });
      lastWeek = week;
    }

    return { weeks: grouped, monthLabels: labels };
  }, [days, year]);

  const activeDay = hovered
    ? `${formatDay(hovered.date, { weekday: "short", year: "numeric" })} · ${formatNumber(hovered.count)} contribution${hovered.count === 1 ? "" : "s"}`
    : `${formatNumber(total)} contributions in ${year}`;

  return (
    <div ref={ref} className={cn("w-full", className)}>
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-bone-dim" aria-live="polite">
          {activeDay}
        </p>
        {!compact && <span className="hidden font-mono text-[10px] uppercase tracking-[0.16em] text-bone/35 sm:block">{year}</span>}
      </div>

      <div
        className="relative w-full"
        onPointerOver={(event) => {
          const date = (event.target as HTMLElement).dataset?.date;
          if (!date) return;
          const found = days.find((day) => day.date === date);
          if (found) setHovered(found);
        }}
        onPointerLeave={() => setHovered(null)}
      >
        <div
          className="mb-1 hidden font-mono text-[9px] uppercase tracking-[0.1em] text-bone/35 sm:grid"
          style={{ gridTemplateColumns: `repeat(${weeks.length}, minmax(0, 1fr))` }}
          aria-hidden="true"
        >
          {monthLabels.map(({ month, week }) => (
            <span key={month} style={{ gridColumnStart: week + 1 }}>
              {monthName(month, "short").slice(0, 1)}
            </span>
          ))}
        </div>

        <div
          className={cn(
            "grid w-full gap-[2px] transition-opacity duration-700 sm:gap-[3px]",
            inView ? "opacity-100" : "opacity-0",
          )}
          style={{
            gridAutoFlow: "column",
            gridTemplateRows: "repeat(7, minmax(0, 1fr))",
            gridAutoColumns: "minmax(0, 1fr)",
            aspectRatio: `${weeks.length} / 7`,
          }}
          aria-hidden="true"
        >
          {weeks.flatMap((week, weekIndex) =>
            week.map((day, dayIndex) => {
              if (!day) {
                return <span key={`empty-${weekIndex}-${dayIndex}`} className="rounded-[1px]" />;
              }
              return (
                <span
                  key={day.date}
                  data-date={day.date}
                  title={`${formatDay(day.date)}: ${day.count} contributions`}
                  className={cn(
                    "heat-cell rounded-[1px]",
                    LEVEL_CLASS[day.level] ?? LEVEL_CLASS[0],
                    hovered?.date === day.date && "outline outline-1 outline-offset-1 outline-bone/70",
                  )}
                  style={{ ["--d" as string]: `${weekIndex * 9}ms` }}
                />
              );
            }),
          )}
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between gap-4">
        <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-bone/30">
          {compact ? "Sample year" : "Public contributions"}
        </p>
        <div className="flex items-center gap-1.5">
          <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-bone/35">Less</span>
          {[0, 1, 2, 3, 4].map((level) => (
            <span key={level} className={cn("size-2 rounded-[1px]", LEVEL_CLASS[level])} />
          ))}
          <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-bone/35">More</span>
        </div>
      </div>
    </div>
  );
}
