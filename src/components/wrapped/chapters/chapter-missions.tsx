import type { WrappedData } from "@/lib/types";
import { ChapterShell, Note } from "@/components/wrapped/chapter-shell";
import { Counter } from "@/components/motion/counter";
import { StaggerBentoItem } from "@/components/motion/stagger-bento";
import { cn, formatNumber } from "@/lib/utils";

const TILE_CLASSES = [
  "tile-red",
  "tile-yellow",
  "tile-blue",
  "tile-dark",
  "tile-cream",
  "tile-white",
] as const;

/** Chapter 03 — Shipping Log styled as archival museum color blocks. */
export function ChapterMissions({ data }: { data: WrappedData }) {
  const { impact, repos } = data;
  const mergeRate =
    impact.pullRequests && impact.pullRequests > 0 && impact.mergedPullRequests !== null
      ? Math.min(100, Math.round((impact.mergedPullRequests / impact.pullRequests) * 100))
      : null;

  const missions = [
    { label: "Repositories created", value: repos.createdCount, note: `Public, non-fork in ${data.year}` },
    { label: "Pull requests opened", value: impact.pullRequests, note: `Opened in ${data.year}` },
    { label: "Pull requests merged", value: impact.mergedPullRequests, note: mergeRate !== null ? `${mergeRate}% merge rate` : "GitHub search API" },
    { label: "Issues opened", value: impact.issues, note: `Opened in ${data.year}` },
    { label: "Issues closed", value: impact.issuesClosed, note: "Authored & closed this year" },
    { label: "Code reviews", value: impact.reviews, note: "Pull request reviews submitted" },
  ];

  const completed = missions.filter((m) => m.value !== null && m.value > 0).length;
  const available = missions.filter((m) => m.value !== null).length;

  return (
    <ChapterShell index={3} label="Shipping Log">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <h3 className="display-lg text-[#0f0f0e]">
            Shipping log
          </h3>
          <p className="mt-2 max-w-lg text-sm text-[#62615d]">
            {available === 0
              ? "Collaboration counts were not exposed for this request."
              : `${completed} of ${available} measurable signals showed activity in ${data.year}.`}
          </p>
        </div>
        <span className="inline-flex w-fit rounded-full bg-[#0f0f0e] px-4 py-1.5 font-mono text-xs font-semibold text-white">
          {formatNumber(impact.activeRepos)} active repos
        </span>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {missions.map((mission, idx) => {
          const cls = TILE_CLASSES[idx % TILE_CLASSES.length]!;
          const isDark = cls === "tile-dark";
          return (
            <StaggerBentoItem key={mission.label} index={idx} maxTilt={3}>
              <div className={cn("tile-grain flex h-full min-h-[11rem] flex-col justify-between rounded-[22px] p-6", cls)}>
                <div className="relative z-10 flex items-center justify-between gap-2">
                  <span className={cn("text-xs font-bold uppercase tracking-[0.06em]", isDark ? "text-[#f5f4ef]/70" : "text-[#0f0f0e]/70")}>
                    {mission.label}
                  </span>
                  <span
                    className={cn(
                      "rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold",
                      isDark ? "bg-white/15 text-[#f5f4ef]" : "bg-[#0f0f0e]/12 text-[#0f0f0e]",
                    )}
                  >
                    {mission.value === null ? "N/A" : mission.value > 0 ? "Active" : "0"}
                  </span>
                </div>
                <div className="relative z-10 mt-5">
                  <p className="font-display text-[clamp(2.4rem,4.2vw,3.8rem)] font-black leading-none tracking-[-0.055em] tabular-nums">
                    {mission.value === null ? <span className="font-normal opacity-35">—</span> : <Counter value={mission.value} duration={1.35} />}
                  </p>
                  <p className={cn("mt-2 text-xs font-medium", isDark ? "text-[#f5f4ef]/70" : "text-[#0f0f0e]/70")}>
                    {mission.note}
                  </p>
                </div>
              </div>
            </StaggerBentoItem>
          );
        })}
      </div>

      <Note className="mt-6">
        Opened pull requests, issues, and reviews require authorized GraphQL access. Merged PRs and closed issues come
        from the GitHub search API.
      </Note>
    </ChapterShell>
  );
}
