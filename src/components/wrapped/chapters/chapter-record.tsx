import type { WrappedData } from "@/lib/types";
import { ChapterShell, EmptyState, Note } from "@/components/wrapped/chapter-shell";
import { Counter } from "@/components/motion/counter";
import { StaggerBentoItem } from "@/components/motion/stagger-bento";
import { formatDay, formatNumber, monthName } from "@/lib/utils";

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] as const;

/** Chapter 02 — Activity Ledger rendered as museum-grade archival color tiles. */
export function ChapterRecord({ data }: { data: WrappedData }) {
  const { contributions, impact, habits } = data;
  const total = contributions?.total ?? null;
  const bestMonth = contributions?.bestMonth ?? null;
  const bestWeekday = habits.mostActiveWeekday;
  const weekdayCount = bestWeekday !== null ? habits.weekdayTotals[bestWeekday] ?? null : null;

  return (
    <ChapterShell index={2} label="Activity Ledger">
      <div className="grid gap-4 lg:grid-cols-12 lg:items-stretch">
        <div className="lg:col-span-6">
          {contributions ? (
            <StaggerBentoItem index={0} maxTilt={3}>
              <div className="surface-panel-accent tile-grain flex h-full min-h-[20rem] flex-col justify-between p-7 sm:p-9">
                <div className="relative z-10">
                  <p className="text-xs font-bold uppercase tracking-[0.08em] text-[#0f0f0e]/70">
                    Total contributions &middot; {data.year}
                  </p>
                  <Counter value={total} duration={1.6} className="stat-xl mt-3 block text-[#0f0f0e]" />
                </div>
                <div className="relative z-10">
                  <p className="font-display text-xl font-extrabold tracking-[-0.03em] text-[#0f0f0e] sm:text-2xl">
                    {total === 0
                      ? "Quiet on the public record."
                      : `~${formatNumber(Math.round((total ?? 0) / 365))} per day on average.`}
                  </p>
                  {impact.privateContributions ? (
                    <span className="mt-4 inline-flex rounded-full bg-[#0f0f0e] px-3 py-1 text-xs font-semibold text-white">
                      Includes {formatNumber(impact.privateContributions)} private
                    </span>
                  ) : null}
                </div>
              </div>
            </StaggerBentoItem>
          ) : (
            <EmptyState
              title="No annual calendar."
              body={`GitHub did not expose a contribution calendar for ${data.username} in ${data.year}. No day-level numbers were estimated.`}
            />
          )}
        </div>

        <div className="grid grid-cols-2 gap-4 lg:col-span-6">
          <StaggerBentoItem index={1} maxTilt={3}>
            <div className="surface-panel-warm tile-grain flex h-full flex-col justify-between p-5 sm:p-6">
              <span className="relative z-10 text-xs font-bold uppercase tracking-[0.08em] text-[#0f0f0e]/70">Commits</span>
              <div className="relative z-10">
                <p className="font-display text-[clamp(2rem,3.6vw,3.2rem)] font-black leading-none tracking-[-0.05em] tabular-nums text-[#0f0f0e]">
                  {impact.commits === null ? <span className="font-normal opacity-35">—</span> : <Counter value={impact.commits} duration={1.4} />}
                </p>
                <p className="mt-2 text-xs font-medium text-[#0f0f0e]/70">
                  {impact.commits === null ? "Requires GraphQL" : `${data.year} total`}
                </p>
              </div>
            </div>
          </StaggerBentoItem>

          <StaggerBentoItem index={2} maxTilt={3}>
            <div className="surface-panel-blue tile-grain flex h-full flex-col justify-between p-5 sm:p-6">
              <span className="relative z-10 text-xs font-bold uppercase tracking-[0.08em] text-[#0f0f0e]/70">Active days</span>
              <div className="relative z-10">
                <p className="font-display text-[clamp(2rem,3.6vw,3.2rem)] font-black leading-none tracking-[-0.05em] tabular-nums text-[#0f0f0e]">
                  {contributions ? <Counter value={contributions.activeDays} duration={1.4} /> : <span className="font-normal opacity-35">—</span>}
                </p>
                <p className="mt-2 text-xs font-medium text-[#0f0f0e]/70">
                  {contributions?.partialYear ? "Year to date" : `In ${data.year}`}
                </p>
              </div>
            </div>
          </StaggerBentoItem>

          <StaggerBentoItem index={3} maxTilt={3}>
            <div className="surface-panel-dark tile-grain flex h-full flex-col justify-between p-5 sm:p-6">
              <span className="relative z-10 text-xs font-bold uppercase tracking-[0.08em] text-[#f5f4ef]/65">Peak month</span>
              <div className="relative z-10">
                <p className="font-display text-[clamp(1.6rem,2.6vw,2.4rem)] font-black uppercase leading-none tracking-[-0.04em] text-[#f5f4ef]">
                  {bestMonth ? monthName(bestMonth.index, "short") : <span className="font-normal opacity-35">—</span>}
                </p>
                <p className="mt-2 text-xs text-[#f5f4ef]/70">
                  {bestMonth ? `${formatNumber(bestMonth.count)} contribs` : "No data"}
                </p>
              </div>
            </div>
          </StaggerBentoItem>

          <StaggerBentoItem index={4} maxTilt={3}>
            <div className="surface-panel-cream tile-grain flex h-full flex-col justify-between p-5 sm:p-6">
              <span className="relative z-10 text-xs font-bold uppercase tracking-[0.08em] text-[#62615d]">Peak weekday</span>
              <div className="relative z-10">
                <p className="font-display text-[clamp(1.4rem,2.4vw,2.1rem)] font-black uppercase leading-none tracking-[-0.04em] text-[#0f0f0e]">
                  {bestWeekday !== null ? WEEKDAYS[bestWeekday] : <span className="font-normal opacity-35">—</span>}
                </p>
                <p className="mt-2 text-xs text-[#62615d]">
                  {bestWeekday !== null && weekdayCount !== null ? `${formatNumber(weekdayCount)} total` : "No data"}
                </p>
              </div>
            </div>
          </StaggerBentoItem>

          <StaggerBentoItem index={5} className="col-span-2" maxTilt={2.5}>
            <div className="surface-panel flex h-full flex-wrap items-end justify-between gap-3 p-5 sm:p-6">
              <div>
                <span className="text-xs font-bold uppercase tracking-[0.08em] text-[#62615d]">Longest streak</span>
                <p className="mt-1 font-display text-3xl font-black uppercase leading-none tracking-[-0.04em] tabular-nums text-[#0f0f0e] sm:text-4xl">
                  {contributions?.longestStreak ? `${formatNumber(contributions.longestStreak.length)} days` : <span className="font-normal opacity-35">—</span>}
                </p>
              </div>
              <p className="font-mono text-xs text-[#62615d]">
                {contributions?.longestStreak
                  ? `${formatDay(contributions.longestStreak.start, { month: "short", day: "numeric" })} – ${formatDay(contributions.longestStreak.end, { month: "short", day: "numeric" })}`
                  : "No active run"}
              </p>
            </div>
          </StaggerBentoItem>
        </div>
      </div>

      <Note className="mt-6">
        Annual metrics cover {data.year} only — never lifetime totals.
        {data.sources.contributions === "public-calendar"
          ? " Commit breakdowns remain unavailable without authorized GraphQL access."
          : ""}
      </Note>
    </ChapterShell>
  );
}
