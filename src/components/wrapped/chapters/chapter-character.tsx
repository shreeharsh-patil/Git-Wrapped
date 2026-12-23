import type { WrappedData } from "@/lib/types";
import { ChapterShell, Note } from "@/components/wrapped/chapter-shell";
import { BentoSummary } from "@/components/wrapped/bento-summary";
import { computeWantedLevel } from "@/lib/wanted";
import { monthName } from "@/lib/utils";

const WEEKDAYS_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

/** Chapter 01 — Executive Annual Summary dossier backed by live GitHub data. */
export function ChapterCharacter({ data }: { data: WrappedData }) {
  const { profile, contributions, impact, habits, languages, personality, year } = data;
  const wanted = computeWantedLevel(data);

  const primaryLabel = impact.commits !== null ? "Commits" : "Contributions";
  const primaryValue = impact.commits !== null ? impact.commits : contributions?.total ?? null;

  const bestMonth = contributions?.bestMonth ? monthName(contributions.bestMonth.index, "long") : null;
  const bestDay =
    habits.mostActiveWeekday !== null ? (WEEKDAYS_SHORT[habits.mostActiveWeekday] ?? null) : null;

  const recentDays = contributions ? contributions.days.slice(-252) : [];
  const heatmapLevels = Array.from({ length: 252 }, (_, i) => recentDays[i]?.level ?? 0);

  return (
    <ChapterShell index={1} label="Year Overview">
      <div className="my-auto">
        <BentoSummary
          year={year}
          username={profile.login}
          name={profile.name}
          avatarUrl={profile.avatarUrl}
          badgeText={data.sources.privateContributions ? `${wanted.stars}/5 Score · Private incl.` : `${wanted.stars}/5 Activity Score`}
          primaryLabel={primaryLabel}
          primaryValue={primaryValue}
          monthlyTotals={habits.monthTotals}
          streakDays={contributions?.longestStreak?.length ?? null}
          bestMonth={bestMonth}
          bestDay={bestDay}
          activeDays={contributions?.activeDays ?? null}
          archetypeLabel={personality.title.replace(/^The\s+/i, "")}
          languages={languages.slices.map((s) => ({ name: s.name, percent: s.percent }))}
          heatmapLevels={heatmapLevels}
        />

        <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
          <Note>
            {contributions
              ? `Live GitHub data for ${year}. ${impact.commits === null ? "Showing total public contributions (commit breakdown requires authorized GraphQL access)." : "Commit count retrieved from GraphQL contributions collection."}`
              : `No public contribution calendar was exposed for @${profile.login} in ${year}. Unavailable fields remain marked rather than estimated.`}
          </Note>
          <span className="text-xs text-[#69758a]">
            Scroll to continue &darr;
          </span>
        </div>
      </div>
    </ChapterShell>
  );
}
