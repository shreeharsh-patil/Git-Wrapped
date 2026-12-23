"use client";

import { useState, type CSSProperties } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, GitFork, Star } from "lucide-react";
import type { WrappedData } from "@/lib/types";
import { ChapterShell, EmptyState, Note } from "@/components/wrapped/chapter-shell";
import { cn, formatCompact, formatNumber, truncate } from "@/lib/utils";

const BUILDING_COLORS = ["#ef5d44", "#fcdd71", "#9fd5f7", "#151515", "#f9f6f1", "#7a7974"];

/** Chapter 05 — repository portfolio as an interactive architectural skyline. */
export function ChapterEmpire({ data }: { data: WrappedData }) {
  const { repos } = data;
  const [selected, setSelected] = useState(0);
  const buildings = repos.top.slice(0, 6);
  const active = buildings[Math.min(selected, Math.max(0, buildings.length - 1))];

  const maxScore = Math.max(
    1,
    ...buildings.map((repo, index) => Math.log10(repo.stars + 1) * 30 + Math.log10(repo.forks + 1) * 18 + Math.log10((repo.commitsInYear ?? 0) + 1) * 12 + 34 - index * 2),
  );

  return (
    <ChapterShell index={5} label="Repositories">
      <div className="grid gap-6 lg:grid-cols-12 lg:items-end">
        <div className="lg:col-span-7">
          <h3 className="display-lg text-[#0f0f0e]">
            Repositories
          </h3>
        </div>
        <p className="max-w-md text-sm leading-relaxed text-bone/80 lg:col-span-5">
          {repos.totalPublic > 0
            ? "Every public project is a building on the skyline. Pick a tower to read its file. Height is a visual index of stars, forks and commits this year — not a quality score."
            : "No public repositories are visible for this account. The skyline stays empty rather than borrowed."}
        </p>
      </div>

      <dl className="mt-7 grid grid-cols-2 gap-x-6 gap-y-4 border-y border-bone/25 py-4 sm:grid-cols-5">
        <div>
          <dt className="font-mono text-[9px] uppercase tracking-[0.16em] text-bone/65">Most starred</dt>
          <dd className="mt-1 truncate font-display text-2xl uppercase leading-none tracking-[0.03em]">
            {repos.mostStarred ? repos.mostStarred.name : "—"}
          </dd>
          <dd className="mt-1 font-mono text-[8px] uppercase tracking-[0.12em] text-bone/60">
            {repos.mostStarred ? `${formatNumber(repos.mostStarred.stars)} stars` : "No public repos"}
          </dd>
        </div>
        <div>
          <dt className="font-mono text-[9px] uppercase tracking-[0.16em] text-bone/65">Most forked</dt>
          <dd className="mt-1 truncate font-display text-2xl uppercase leading-none tracking-[0.03em]">
            {repos.mostForked ? repos.mostForked.name : "—"}
          </dd>
          <dd className="mt-1 font-mono text-[8px] uppercase tracking-[0.12em] text-bone/60">
            {repos.mostForked ? `${formatNumber(repos.mostForked.forks)} forks` : "No public repos"}
          </dd>
        </div>
        <div>
          <dt className="font-mono text-[9px] uppercase tracking-[0.16em] text-bone/65">Total stars</dt>
          <dd className="mt-1 font-display text-3xl leading-none tracking-[0.03em] tabular-nums">{formatCompact(repos.totalStars)}</dd>
          <dd className="mt-1 font-mono text-[8px] uppercase tracking-[0.12em] text-bone/60">current · analysed repos</dd>
        </div>
        <div>
          <dt className="font-mono text-[9px] uppercase tracking-[0.16em] text-bone/65">Total forks</dt>
          <dd className="mt-1 font-display text-3xl leading-none tracking-[0.03em] tabular-nums">{formatCompact(repos.totalForks)}</dd>
          <dd className="mt-1 font-mono text-[8px] uppercase tracking-[0.12em] text-bone/60">current · analysed repos</dd>
        </div>
        <div>
          <dt className="font-mono text-[9px] uppercase tracking-[0.16em] text-bone/65">Public repos</dt>
          <dd className="mt-1 font-display text-3xl leading-none tracking-[0.03em] tabular-nums">{formatNumber(data.profile.publicRepos)}</dd>
          <dd className="mt-1 font-mono text-[8px] uppercase tracking-[0.12em] text-bone/60">on the account</dd>
        </div>
      </dl>

      {buildings.length === 0 || !active ? (
        <EmptyState
          className="mt-7"
          title="An empty skyline."
          body={`No non-fork public repositories were active in ${data.year}. Older repositories and private projects do not enter this scene.`}
        />
      ) : (
        <div className="mt-6 grid gap-5 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div
              className="surface-panel relative h-[16rem] overflow-hidden sm:h-[19rem]"
            >
              <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-8 bg-[#e8e7e2]" />
              <div className="absolute inset-x-0 bottom-7 top-8 flex items-end justify-center gap-2 px-4 sm:gap-3 sm:px-6">
                {buildings.map((repo, index) => {
                  const score = Math.log10(repo.stars + 1) * 30 + Math.log10(repo.forks + 1) * 18 + Math.log10((repo.commitsInYear ?? 0) + 1) * 12 + 34 - index * 2;
                  const height = Math.max(36, Math.min(94, (score / maxScore) * 94));
                  const color = BUILDING_COLORS[index % BUILDING_COLORS.length]!;
                  const isActive = index === selected;
                  return (
                    <button
                      key={repo.fullName}
                      type="button"
                      onClick={() => setSelected(index)}
                      aria-pressed={isActive}
                      aria-label={`${repo.name}: ${formatNumber(repo.stars)} stars, ${formatNumber(repo.forks)} forks. Show repository details.`}
                      className={cn(
                        "tower-rise group relative flex w-full max-w-[6.5rem] flex-1 flex-col justify-start overflow-hidden rounded-t-[18px] text-left transition-[transform,filter,opacity] duration-500 ease-[var(--ease-out-expo)] focus-visible:outline-[#0f0f0e]",
                        isActive ? "-translate-y-2 ring-2 ring-[#0f0f0e]" : "opacity-80 hover:-translate-y-1 hover:opacity-100",
                      )}
                      style={{
                        height: `${height}%`,
                        "--i": index,
                        backgroundColor: color,
                        boxShadow: color === "#f9f6f1" ? "inset 0 0 0 1px #e9e6df" : undefined,
                      } as CSSProperties}
                    >
                      <span
                        className="relative z-10 m-2 hidden w-[calc(100%-1rem)] truncate rounded-full bg-[#0f0f0e]/12 px-2 py-1 text-center font-mono text-[9px] font-bold sm:block"
                        style={{ color: color === "#151515" || color === "#7a7974" ? "#f5f4ef" : "#0f0f0e" }}
                      >
                        {repo.name}
                      </span>
                      <span
                        className="relative z-10 m-1.5 block rounded-full bg-[#0f0f0e]/12 px-1.5 py-0.5 text-center font-mono text-[9px] font-bold sm:hidden"
                        style={{ color: color === "#151515" || color === "#7a7974" ? "#f5f4ef" : "#0f0f0e" }}
                        aria-hidden="true"
                      >
                        {String(index + 1).padStart(2, "0")}
                      </span>
                    </button>
                  );
                })}
              </div>
              <span className="pointer-events-none absolute left-4 top-3 text-xs text-[#69758a]">
                Select a repository
              </span>
            </div>
            <p className="mt-2 font-mono text-[9px] uppercase tracking-[0.16em] text-bone/65">
              {buildings.length} featured {buildings.length === 1 ? "tower" : "towers"} · use Tab and Enter to explore
            </p>
          </div>

          <aside className="lg:col-span-5" aria-live="polite">
            <div className="surface-panel h-full p-6">
              <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={active.fullName}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                className="flex h-full flex-col"
              >
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="font-mono text-[9px] uppercase tracking-[0.2em] text-bone/60">
                    Tower {String(selected + 1).padStart(2, "0")} / {String(buildings.length).padStart(2, "0")}
                  </p>
                  <h4 className="mt-2 break-words font-display text-3xl uppercase leading-none tracking-[0.03em] text-bone sm:text-4xl">
                    {active.name}
                  </h4>
                </div>
                <span
                  className="mt-1 inline-block size-3 shrink-0 rotate-45"
                  style={{ backgroundColor: BUILDING_COLORS[selected % BUILDING_COLORS.length] }}
                  aria-hidden="true"
                />
              </div>

              <p className="mt-4 min-h-[3rem] text-sm leading-relaxed text-bone/80">
                {active.description ? truncate(active.description, 190) : "No description on file. The code will have to introduce itself."}
              </p>

              <div className="mt-4 flex flex-wrap items-center gap-2">
                {active.language ? (
                  <span className="border border-bone/30 px-2 py-1 font-mono text-[9px] uppercase tracking-[0.14em] text-bone/85">
                    {active.language}
                  </span>
                ) : null}
                {active.createdAt.startsWith(`${data.year}-`) ? (
                  <span className="border border-acid/60 bg-acid/15 px-2 py-1 font-mono text-[9px] uppercase tracking-[0.14em] text-acid">
                    New in {data.year}
                  </span>
                ) : null}
                {active.pushedAt?.startsWith(`${data.year}-`) ? (
                  <span className="border border-bone/30 px-2 py-1 font-mono text-[9px] uppercase tracking-[0.14em] text-bone/85">
                    Active in {data.year}
                  </span>
                ) : null}
              </div>

              <div className="mt-auto grid grid-cols-3 gap-3 border-t border-bone/20 pt-4">
                <div>
                  <p className="flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.14em] text-bone/60">
                    <Star className="size-3" aria-hidden="true" /> Stars
                  </p>
                  <p className="mt-1 font-display text-2xl leading-none tracking-[0.03em] tabular-nums">{formatNumber(active.stars)}</p>
                </div>
                <div>
                  <p className="flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.14em] text-bone/60">
                    <GitFork className="size-3" aria-hidden="true" /> Forks
                  </p>
                  <p className="mt-1 font-display text-2xl leading-none tracking-[0.03em] tabular-nums">{formatNumber(active.forks)}</p>
                </div>
                <div>
                  <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-bone/60">Commits {data.year}</p>
                  <p className="mt-1 font-display text-2xl leading-none tracking-[0.03em] tabular-nums">
                    {active.commitsInYear === null ? "—" : formatNumber(active.commitsInYear)}
                  </p>
                </div>
              </div>

              <a
                href={active.url}
                target="_blank"
                rel="noopener noreferrer"
                className="cta-sheen group mt-5 inline-flex h-11 items-center justify-between gap-3 rounded-full bg-[#0f0f0e] px-5 text-sm font-semibold text-white transition-opacity hover:opacity-88"
              >
                Open repository on GitHub
                <ArrowUpRight className="size-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
              </a>
              </motion.div>
              </AnimatePresence>
            </div>
          </aside>
        </div>
      )}

      <Note className="mt-5">
        Star and fork totals are current values across public, non-fork repositories analysed — not stars gained during{" "}
        {data.year}. &ldquo;Top projects&rdquo; are ranked from stars, forks, annual commits and recent activity.
      </Note>
    </ChapterShell>
  );
}
