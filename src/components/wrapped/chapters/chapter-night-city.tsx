"use client";

import { useMemo, useRef, useState, type CSSProperties } from "react";
import { motion, useInView } from "motion/react";
import type { ContributionDay, WrappedData } from "@/lib/types";
import { ChapterShell, EmptyState, Note } from "@/components/wrapped/chapter-shell";
import { SpotlightCard } from "@/components/motion/spotlight-card";
import { cn, formatDay, formatNumber, monthName } from "@/lib/utils";

function buildCalendar(days: ContributionDay[], year: number) {
  const start = new Date(`${year}-01-01T00:00:00Z`);
  const startDow = start.getUTCDay();
  const byDate = new Map(days.map((day) => [day.date, day]));
  const cells: (ContributionDay | null)[] = Array.from({ length: startDow }, () => null);
  const totalDays = (Date.UTC(year, 11, 31) - start.getTime()) / 86_400_000 + 1;
  for (let index = 0; index < totalDays; index += 1) {
    const date = new Date(start.getTime() + index * 86_400_000).toISOString().slice(0, 10);
    cells.push(byDate.get(date) ?? { date, count: 0, level: 0 });
  }
  while (cells.length % 7 !== 0) cells.push(null);
  const weeks: (ContributionDay | null)[][] = [];
  for (let index = 0; index < cells.length; index += 7) weeks.push(cells.slice(index, index + 7));

  const labels: { month: number; week: number }[] = [];
  let lastWeek = -3;
  for (let month = 0; month < 12; month += 1) {
    const dayOfYear = Math.floor((Date.UTC(year, month, 1) - start.getTime()) / 86_400_000);
    const week = Math.floor((startDow + dayOfYear) / 7);
    if (week - lastWeek < 2) continue;
    labels.push({ month, week });
    lastWeek = week;
  }
  return { weeks, labels };
}

/** Chapter 07 — contribution calendar as an illuminated night city. */
export function ChapterNightCity({ data }: { data: WrappedData }) {
  const { contributions, habits } = data;
  const [hovered, setHovered] = useState<ContributionDay | null>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const gridInView = useInView(gridRef, { once: true, amount: "some" });
  const hoursRef = useRef<HTMLDivElement>(null);
  const hoursInView = useInView(hoursRef, { once: true, amount: "some" });

  const calendar = useMemo(
    () => (contributions ? buildCalendar(contributions.days, data.year) : null),
    [contributions, data.year],
  );
  const calendarDays = useMemo(() => {
    const map = new Map<string, ContributionDay>();
    if (calendar) {
      for (const day of calendar.weeks.flat()) {
        if (day) map.set(day.date, day);
      }
    }
    return map;
  }, [calendar]);

  const now = new Date();
  const todayIso = now.toISOString().slice(0, 10);
  const currentYear = now.getUTCFullYear();

  const peakHour =
    habits.hours && habits.hourSampleSize > 0 ? habits.hours.indexOf(Math.max(...habits.hours)) : null;

  const readout = hovered
    ? `${formatDay(hovered.date, { weekday: "short", year: "numeric" })} · ${formatNumber(hovered.count)} contribution${hovered.count === 1 ? "" : "s"}`
    : contributions
      ? `${formatNumber(contributions.total)} contributions · ${formatNumber(contributions.activeDays)} active days in ${data.year}`
      : "No calendar available";

  return (
    <ChapterShell index={7} label="Contribution Calendar">
      <div className="grid gap-6 lg:grid-cols-12 lg:items-end">
        <div className="lg:col-span-8">
          <h3 className="display-lg text-[#0f0f0e]">
            Contribution calendar
          </h3>
        </div>
        <p className="max-w-md text-sm leading-relaxed text-[#62615d] lg:col-span-4">
          {contributions
            ? `Every square represents a day in ${data.year}, scaled from deep slate to sky cyan and gold on peak days.`
            : "GitHub did not return a contribution calendar for this year."}
        </p>
      </div>

      {!contributions || !calendar ? (
        <EmptyState
          className="mt-8"
          title="The lights are out."
          body={`No public contribution calendar was exposed for ${data.username} in ${data.year}. Daily streaks, active dates and monthly blocks are omitted rather than estimated. Repository chapters still use verified data.`}
        />
      ) : (
        <>
          <SpotlightCard
            className="surface-panel mt-7 p-5 sm:p-6"
            spotlightColor="rgba(159, 213, 247, 0.16)"
            borderColor="rgba(15, 15, 14, 0.2)"
            radius={420}
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-bone/85" aria-live="polite">
                {readout}
              </p>
              <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-bone/50">
                Hover or tap a block · {data.year}
              </span>
            </div>

            <div
              className="mt-3 hidden font-mono text-[9px] uppercase tracking-[0.1em] text-bone/55 sm:grid"
              style={{ gridTemplateColumns: `repeat(${calendar.weeks.length}, minmax(0, 1fr))` }}
              aria-hidden="true"
            >
              {calendar.labels.map(({ month, week }) => (
                <span key={month} style={{ gridColumnStart: week + 1 }}>
                  {monthName(month, "short")}
                </span>
              ))}
            </div>

            <div
              ref={gridRef}
              className={cn("night-grid mt-2 h-[12.5rem] w-full gap-[2px] sm:h-[15rem] sm:gap-[3px]", gridInView && "is-in")}
              role="img"
              aria-label={`Contribution calendar for ${data.year}: ${formatNumber(contributions.total)} contributions across ${formatNumber(contributions.activeDays)} active days.`}
              onPointerOver={(event) => {
                const date = (event.target as HTMLElement).dataset?.date;
                if (!date) return;
                const found = calendarDays.get(date);
                if (found) setHovered(found);
              }}
              onPointerLeave={() => setHovered(null)}
            >
              {calendar.weeks.flatMap((week, weekIndex) =>
                week.map((day, dayIndex) => {
                  if (!day) return <span key={`empty-${weekIndex}-${dayIndex}`} aria-hidden="true" />;
                  const future = data.year === currentYear && day.date > todayIso;
                  return (
                    <span
                      key={day.date}
                      data-date={future ? undefined : day.date}
                      data-level={day.level}
                      data-future={future ? "true" : undefined}
                      data-hover={hovered?.date === day.date ? "true" : undefined}
                      title={future ? undefined : `${formatDay(day.date)}: ${formatNumber(day.count)} contributions`}
                      className="night-block night-power min-w-0"
                      style={{ "--i": Math.min(weekIndex * 7 + dayIndex, 52) } as CSSProperties}
                    />
                  );
                }),
              )}
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 font-mono text-[9px] uppercase tracking-[0.14em] text-bone/55">
              <span className="inline-flex items-center gap-1.5">
                <span className="night-block inline-block size-2.5" data-level="0" /> Quiet
                <span className="night-block ml-3 inline-block size-2.5" data-level="2" /> Lit
                <span className="night-block ml-3 inline-block size-2.5" data-level="3" /> Busy
                <span className="night-block ml-3 inline-block size-2.5" data-level="4" /> Golden
              </span>
              <span>Public contributions only{contributions.partialYear ? " · year to date" : ""}</span>
            </div>
          </SpotlightCard>

          <div className="mt-6 grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <div className="flex items-baseline justify-between gap-3">
                <p className="font-mono text-[9px] uppercase tracking-[0.2em] text-bone/65">Monthly power grid</p>
                <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-acid">
                  Peak · {habits.mostActiveMonth !== null ? monthName(habits.mostActiveMonth) : "—"}
                </span>
              </div>
              <div className="mt-3 flex h-28 items-end gap-1.5 sm:h-32">
                {habits.monthTotals.map((value, index) => {
                  const max = Math.max(1, ...habits.monthTotals);
                  const peak = index === habits.mostActiveMonth;
                  return (
                    <div key={index} className="group flex h-full min-w-0 flex-1 flex-col justify-end" title={`${monthName(index)}: ${formatNumber(value)} contributions`}>
                      <motion.span
                        className={cn("block w-full origin-bottom rounded-t-[5px]", peak ? "bg-[#ef5d44]" : "bg-[#0f0f0e]/22 group-hover:bg-[#9fd5f7]")}
                        style={{ height: `${Math.max(4, (value / max) * 100)}%` }}
                        initial={{ scaleY: 0 }}
                        whileInView={{ scaleY: 1 }}
                        viewport={{ once: true, amount: "some" }}
                        transition={{ duration: 0.85, delay: index * 0.04, ease: [0.16, 1, 0.3, 1] }}
                      />
                      <span className={cn("mt-2 text-center font-mono text-[8px] uppercase tracking-wide", peak ? "text-acid" : "text-bone/55")}>
                        {monthName(index, "short").slice(0, 1)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-6">
              <dl className="grid grid-cols-2 gap-x-6 gap-y-4 border-t border-bone/20 pt-4 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
                <div>
                  <dt className="font-mono text-[9px] uppercase tracking-[0.16em] text-bone/60">Longest streak</dt>
                  <dd className="mt-1 font-display text-3xl leading-none tracking-[0.03em] tabular-nums">
                    {contributions.longestStreak ? `${formatNumber(contributions.longestStreak.length)} days` : "—"}
                  </dd>
                  <dd className="mt-1 font-mono text-[8px] uppercase tracking-[0.12em] text-bone/55">
                    {contributions.longestStreak
                      ? `${formatDay(contributions.longestStreak.start, { month: "short", day: "numeric" })} — ${formatDay(contributions.longestStreak.end, { month: "short", day: "numeric" })}`
                      : "No active run"}
                  </dd>
                </div>
                <div>
                  <dt className="font-mono text-[9px] uppercase tracking-[0.16em] text-bone/60">Biggest night</dt>
                  <dd className="mt-1 font-display text-3xl leading-none tracking-[0.03em] tabular-nums">
                    {contributions.bestDay ? formatNumber(contributions.bestDay.count) : "—"}
                  </dd>
                  <dd className="mt-1 font-mono text-[8px] uppercase tracking-[0.12em] text-bone/55">
                    {contributions.bestDay ? formatDay(contributions.bestDay.date) : "No activity recorded"}
                  </dd>
                </div>
                <div className="col-span-2">
                  <dt className="font-mono text-[9px] uppercase tracking-[0.16em] text-bone/60">Most active dates</dt>
                  <dd className="mt-1.5 flex flex-wrap gap-x-5 gap-y-1.5">
                    {[...contributions.days]
                      .filter((day) => day.count > 0)
                      .sort((a, b) => b.count - a.count || a.date.localeCompare(b.date))
                      .slice(0, 3)
                      .map((day) => (
                        <span key={day.date} className="font-mono text-[10px] uppercase tracking-[0.1em] text-bone/85">
                          {formatDay(day.date, { month: "short", day: "numeric" })} · {formatNumber(day.count)}
                        </span>
                      ))}
                    {contributions.activeDays === 0 ? (
                      <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-bone/55">No active dates recorded</span>
                    ) : null}
                  </dd>
                </div>
              </dl>
            </div>
          </div>

          {habits.hours && habits.hourSampleSize > 0 ? (
            <div className="mt-5 flex flex-col gap-3 border-t border-bone/20 pt-4 sm:flex-row sm:items-center sm:gap-6">
              <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-bone/65">
                Event sample · {formatNumber(habits.hourSampleSize)} recent public events · UTC
              </p>
              <div
                ref={hoursRef}
                className={cn("hour-chart flex h-9 flex-1 items-end gap-[3px]", hoursInView && "is-in")}
                aria-hidden="true"
              >
                {habits.hours.map((value, hour) => {
                  const max = Math.max(1, ...habits.hours!);
                  return (
                    <span
                      key={hour}
                      className={cn(
                        "hour-bar block min-w-[3px] flex-1",
                        hour === peakHour ? "bg-acid" : hour >= 22 || hour < 5 ? "bg-orange/80" : "bg-bone/30",
                      )}
                      style={{ height: `${Math.max(6, (value / max) * 100)}%`, "--i": hour } as CSSProperties}
                      title={`${String(hour).padStart(2, "0")}:00 UTC — ${formatNumber(value)} events`}
                    />
                  );
                })}
              </div>
              <span className="shrink-0 font-mono text-[9px] uppercase tracking-[0.14em] text-bone/55">
                {peakHour !== null ? `Peak ${String(peakHour).padStart(2, "0")}:00 UTC` : "No events sampled"}
              </span>
            </div>
          ) : null}

          <Note className="mt-5">
            Blocks show public contributions reported by GitHub&apos;s calendar. {contributions.partialYear ? "This year is still in progress. " : ""}
            Empty blocks are days GitHub recorded as zero, not missing data. {habits.hourNote}
          </Note>
        </>
      )}
    </ChapterShell>
  );
}
