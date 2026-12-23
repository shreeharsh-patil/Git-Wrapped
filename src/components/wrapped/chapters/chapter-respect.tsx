"use client";

import { motion } from "motion/react";
import { GitFork, GitMerge, GitPullRequest, Globe2, MessageSquare, Star } from "lucide-react";
import type { WrappedData } from "@/lib/types";
import { ChapterShell, Note } from "@/components/wrapped/chapter-shell";
import { Counter } from "@/components/motion/counter";
import { SpotlightCard } from "@/components/motion/spotlight-card";
import { formatNumber } from "@/lib/utils";

function signalStrength(value: number, ceiling: number): number {
  if (value <= 0) return 0;
  return Math.max(3, Math.min(100, (Math.log10(value + 1) / Math.log10(ceiling + 1)) * 100));
}

/** Chapter 08 — community impact with reputation bars. */
export function ChapterRespect({ data }: { data: WrappedData }) {
  const { impact, profile } = data;

  const bars: { label: string; value: number | null; display: string; bar: number; note: string }[] = [
    {
      label: "Followers",
      value: profile.followers,
      display: formatNumber(profile.followers),
      bar: signalStrength(profile.followers, 5000),
      note: "people following your public work",
    },
    {
      label: "Stars",
      value: impact.starsOnYearRepos,
      display: formatNumber(impact.starsOnYearRepos),
      bar: signalStrength(impact.starsOnYearRepos, 5000),
      note: `current stars on repositories touched in ${data.year}`,
    },
    {
      label: "Forks",
      value: impact.forksOnYearRepos,
      display: formatNumber(impact.forksOnYearRepos),
      bar: signalStrength(impact.forksOnYearRepos, 1000),
      note: `current forks on repositories touched in ${data.year}`,
    },
    {
      label: "Contributions beyond your repos",
      value: impact.externalRepos,
      display: impact.externalRepos === null ? "—" : formatNumber(impact.externalRepos),
      bar: impact.externalRepos === null ? 0 : signalStrength(impact.externalRepos, 100),
      note: impact.externalRepos === null ? "external repository count unavailable" : "repositories outside your own where you committed",
    },
    {
      label: "Pull requests",
      value: impact.pullRequests,
      display: impact.pullRequests === null ? "—" : formatNumber(impact.pullRequests),
      bar: impact.pullRequests === null ? 0 : signalStrength(impact.pullRequests, 300),
      note: impact.pullRequests === null ? "needs authorised GraphQL" : `${formatNumber(impact.mergedPullRequests ?? 0)} merged · annual`,
    },
    {
      label: "Code reviews",
      value: impact.reviews,
      display: impact.reviews === null ? "—" : formatNumber(impact.reviews),
      bar: impact.reviews === null ? 0 : signalStrength(impact.reviews, 300),
      note: impact.reviews === null ? "needs authorised GraphQL" : "pull request reviews submitted",
    },
  ];

  const smallStats = [
    { icon: <Globe2 className="size-3.5" aria-hidden="true" />, label: "External repos", value: impact.externalRepos },
    { icon: <GitMerge className="size-3.5" aria-hidden="true" />, label: "Merged PRs", value: impact.mergedPullRequests },
    { icon: <MessageSquare className="size-3.5" aria-hidden="true" />, label: "Issues opened", value: impact.issues },
    { icon: <GitPullRequest className="size-3.5" aria-hidden="true" />, label: "Issues closed", value: impact.issuesClosed },
  ];

  return (
    <ChapterShell index={8} label="Community Impact">
      <div className="grid gap-8 lg:grid-cols-12 lg:items-end">
        <div className="lg:col-span-8">
          <h3 className="display-lg text-[#0f0f0e]">
            Community impact
          </h3>
        </div>
        <p className="max-w-md text-sm leading-relaxed text-[#62615d] lg:col-span-4">
          Signals other developers left behind: followers, stars, forks, merged pull requests, and external repositories.
        </p>
      </div>

      <div className="mt-8 grid gap-7 lg:grid-cols-12 lg:gap-8">
        <div className="lg:col-span-5">
          <div className="grid grid-cols-2 gap-3.5">
            <div className="surface-panel-accent tile-grain col-span-2 p-6">
              <p className="relative z-10 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.08em] text-[#0f0f0e]/70">
                <Star className="size-3.5" aria-hidden="true" /> Stars on repositories touched in {data.year}
              </p>
              <Counter
                value={impact.starsOnYearRepos}
                duration={1.6}
                className="relative z-10 mt-2 block font-display text-[clamp(2.8rem,5.4vw,4.4rem)] font-black leading-[0.88] tracking-[-0.05em] text-[#0f0f0e] tabular-nums"
              />
              <p className="relative z-10 mt-2 text-xs font-medium text-[#0f0f0e]/70">
                Current totals &middot; not stars gained in {data.year}
              </p>
            </div>
            <div className="surface-panel-warm tile-grain p-5">
              <p className="relative z-10 text-xs font-bold uppercase tracking-[0.08em] text-[#0f0f0e]/70">Followers</p>
              <p className="relative z-10 mt-2 font-display text-3xl font-black leading-none tracking-[-0.04em] text-[#0f0f0e] tabular-nums sm:text-4xl">
                <Counter value={profile.followers} duration={1.4} />
              </p>
            </div>
            <div className="surface-panel-blue tile-grain p-5">
              <p className="relative z-10 flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.08em] text-[#0f0f0e]/70">
                <GitFork className="size-3" aria-hidden="true" /> Forks
              </p>
              <p className="relative z-10 mt-2 font-display text-3xl font-black leading-none tracking-[-0.04em] text-[#0f0f0e] tabular-nums sm:text-4xl">
                <Counter value={impact.forksOnYearRepos} duration={1.4} />
              </p>
            </div>
          </div>

          <dl className="respect-aside mt-5 grid grid-cols-2 gap-x-5 gap-y-3 border-t border-bone/20 pt-4">
            {smallStats.map((item) => (
              <div key={item.label} className="flex items-baseline justify-between gap-2 border-b border-bone/12 pb-2">
                <dt className="flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.14em] text-bone/65">
                  <span className="text-acid">{item.icon}</span>
                  {item.label}
                </dt>
                <dd className="font-display text-xl leading-none tabular-nums text-bone">
                  {item.value === null ? "—" : formatNumber(item.value)}
                </dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="lg:col-span-7">
          <SpotlightCard
            className="surface-panel respect-panel p-6"
            spotlightColor="rgba(159, 213, 247, 0.14)"
            borderColor="rgba(15, 15, 14, 0.22)"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-bone/15 pb-3">
              <p className="font-mono text-[9px] uppercase tracking-[0.2em] text-bone/65">Reputation signal bars</p>
              <span className="font-mono text-[8px] uppercase tracking-[0.14em] text-bone/50">Log scale · not a percentile</span>
            </div>

            <ul className="mt-1">
              {bars.map((bar, index) => {
                const available = bar.value !== null;
                return (
                  <li key={bar.label} className="border-b border-bone/12 py-3.5 last:border-b-0">
                    <div className="flex items-baseline justify-between gap-4">
                      <span className="respect-title font-display text-xl uppercase leading-none tracking-[0.03em] text-bone sm:text-2xl">{bar.label}</span>
                      <span className="font-display text-2xl leading-none tabular-nums text-acid">{bar.display}</span>
                    </div>
                    <div className="respect-bar mt-2 h-2.5 overflow-hidden rounded-full bg-[#0f0f0e]/10">
                      {available ? (
                        <motion.span
                          className="block h-full origin-left rounded-full"
                          style={{
                            width: `${bar.bar}%`,
                            backgroundColor: ["#ef5d44", "#fcdd71", "#9fd5f7", "#151515", "#7a7974", "#0f0f0e"][index % 6],
                          }}
                          initial={{ scaleX: 0 }}
                          whileInView={{ scaleX: 1 }}
                          viewport={{ once: true, amount: "some" }}
                          transition={{ duration: 0.95, delay: index * 0.06, ease: [0.16, 1, 0.3, 1] }}
                        />
                      ) : null}
                    </div>
                    <p className="respect-bar-note mt-1.5 text-[11px] leading-relaxed text-bone/65">{bar.note}</p>
                  </li>
                );
              })}
            </ul>
          </SpotlightCard>
        </div>
      </div>

      <div className="mt-7 grid gap-4 border-t border-bone/25 pt-5 md:grid-cols-12">
        <Note className="md:col-span-9">
          Bars show signal strength on a log scale so large and small accounts can both be read; they are not percentiles.
          Star and fork totals are live values on public repositories touched in {data.year}, not historical gains. Reviews
          and opened PRs count as collaboration signals only when GitHub provides them.
        </Note>
        <p className="font-mono text-[9px] uppercase leading-relaxed tracking-[0.16em] text-bone/60 md:col-span-3 md:text-right">
          {data.sources.authenticated ? "Authorised view" : "Public view"} · {data.year}
        </p>
      </div>
    </ChapterShell>
  );
}
