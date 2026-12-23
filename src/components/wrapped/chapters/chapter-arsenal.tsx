"use client";

import { useRef, useState, type CSSProperties } from "react";
import { AnimatePresence, motion, useInView } from "motion/react";
import type { WrappedData } from "@/lib/types";
import { ChapterShell, EmptyState, Note } from "@/components/wrapped/chapter-shell";
import { cn, formatCompact, formatNumber } from "@/lib/utils";

const RADIUS = 66;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

const BENTO_COLORS = ["#ef5d44", "#fcdd71", "#9fd5f7", "#151515", "#7a7974"];

/** Chapter 04 — Language composition wheel & breakdown. */
export function ChapterArsenal({ data }: { data: WrappedData }) {
  const slices = data.languages.slices.map((slice, idx) => ({
    ...slice,
    displayColor: BENTO_COLORS[idx % BENTO_COLORS.length]!,
  }));
  const [active, setActive] = useState(0);
  const wheelRef = useRef<HTMLDivElement>(null);
  const wheelInView = useInView(wheelRef, { once: true, amount: "some" });
  const current = slices[Math.min(active, Math.max(0, slices.length - 1))];
  const topFive = slices.slice(0, 5);

  if (!current) {
    return (
      <ChapterShell index={4} label="Language Profile">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <p className="case-tag"><span className="size-1.5 rounded-full bg-acid" aria-hidden="true" />Composition</p>
            <h3 className="display-lg mt-5 text-bone">Language profile</h3>
          </div>
          <EmptyState
            className="lg:col-span-6"
            title="No language data."
            body={`GitHub didn't expose language data for the repositories analyzed from ${data.year}.`}
          />
        </div>
      </ChapterShell>
    );
  }

  const segments = slices.reduce<{ slice: (typeof slices)[number]; length: number; offset: number; index: number }[]>(
    (accumulator, slice, index) => {
      const previous = accumulator[accumulator.length - 1];
      const start = previous ? previous.offset + previous.length : 0;
      const length = (slice.percent / 100) * CIRCUMFERENCE;
      accumulator.push({ slice, length, offset: start, index });
      return accumulator;
    },
    [],
  );
  // Paint the selected slice last so it always sits above its neighbours.
  const orderedSegments = [...segments].sort(
    (a, b) => Number(a.slice.name === current.name) - Number(b.slice.name === current.name),
  );

  return (
    <ChapterShell index={4} label="Language Profile">
      <div className="grid gap-9 lg:grid-cols-12 lg:items-center lg:gap-10">
        <div className="lg:col-span-5">
          <h3 className="display-lg text-[#0f0f0e]">
            Language profile
          </h3>

          <p className="mt-4 text-base font-medium leading-snug text-[#0f0f0e]">
            Primary language: {current.name} ({current.percent < 1 ? "<1" : Math.round(current.percent)}%).
          </p>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-bone/70">
            {current.percent < 1 ? "<1" : Math.round(current.percent)}% of the language composition in the repositories
            analysed, spread across {formatNumber(current.repoCount)} {current.repoCount === 1 ? "repository" : "repositories"}.
            Select a language in the wheel to inspect it.
          </p>

          <dl className="mt-7 grid grid-cols-3 gap-4 border-t border-bone/20 pt-4">
            <div>
              <dt className="font-mono text-[9px] uppercase tracking-[0.16em] text-bone/55">Share</dt>
              <dd className="mt-1 font-display text-3xl leading-none tracking-[0.03em] text-acid tabular-nums">
                {current.percent < 1 ? "<1" : Math.round(current.percent)}%
              </dd>
            </div>
            <div>
              <dt className="font-mono text-[9px] uppercase tracking-[0.16em] text-bone/55">Volume</dt>
              <dd className="mt-1 font-display text-3xl leading-none tracking-[0.03em] tabular-nums">
                {formatCompact(current.value)}
              </dd>
              <dd className="mt-1 font-mono text-[8px] uppercase tracking-[0.12em] text-bone/50">
                {current.unit === "bytes" ? "bytes of code" : "repositories"}
              </dd>
            </div>
            <div>
              <dt className="font-mono text-[9px] uppercase tracking-[0.16em] text-bone/55">Repos analysed</dt>
              <dd className="mt-1 font-display text-3xl leading-none tracking-[0.03em] tabular-nums">
                {formatNumber(data.languages.reposAnalyzed)}
              </dd>
              <dd className="mt-1 font-mono text-[8px] uppercase tracking-[0.12em] text-bone/50">
                {data.languages.method === "bytes" ? "byte totals" : "primary language"}
              </dd>
            </div>
          </dl>

          <Note className="mt-6">
            This is repository composition — bytes of code, or repositories by primary language —{" "}
            <strong className="font-normal text-bone/95">not time spent coding</strong>. GitHub does not expose
            per-language typing time. {data.languages.note}
          </Note>
        </div>

        <div className="lg:col-span-7">
          <div className="surface-panel p-6">
            <div className="flex items-center justify-between gap-3 border-b border-[#0f0f0e]/[0.08] pb-3.5">
              <span className="text-xs font-medium text-[#62615d]">Select a language</span>
              <span className="font-mono text-[11px] text-[#62615d]">
                {data.languages.method === "bytes" ? "Byte share" : "Repo share"}
              </span>
            </div>

            <div className="mt-5 flex flex-col items-center gap-6 sm:flex-row sm:items-center sm:gap-8">
              <div ref={wheelRef} className="relative aspect-square w-[min(60vw,15.5rem)] shrink-0">
                <svg viewBox="0 0 180 180" className="size-full" aria-hidden="true">
                  <circle cx="90" cy="90" r={RADIUS} fill="none" stroke="rgba(15,15,14,0.08)" strokeWidth="26" />
                  <circle cx="90" cy="90" r={RADIUS} fill="none" stroke="rgba(15,15,14,0.06)" strokeWidth="18" />
                  {orderedSegments.map(({ slice, length, offset, index }) => {
                    const isActive = slice.name === current.name;
                    return (
                      <circle
                        key={slice.name}
                        className="wheel-seg"
                        cx="90"
                        cy="90"
                        r={RADIUS}
                        fill="none"
                        stroke={slice.displayColor}
                        strokeWidth={isActive ? 24 : 15}
                        strokeDasharray={
                          wheelInView
                            ? `${Math.max(0.8, length - 2.4)} ${CIRCUMFERENCE}`
                            : `0 ${CIRCUMFERENCE}`
                        }
                        strokeDashoffset={-offset}
                        transform="rotate(-90 90 90)"
                        opacity={isActive ? 1 : 0.72}
                        style={
                          {
                            "--seg-delay": `${index * 75}ms`,
                            cursor: "pointer",
                            filter: isActive ? "drop-shadow(0 4px 10px rgba(15,15,14,0.18))" : undefined,
                          } as CSSProperties
                        }
                        onPointerEnter={() => setActive(index)}
                        onClick={() => setActive(index)}
                      />
                    );
                  })}
                </svg>
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={current.name}
                    initial={{ opacity: 0, scale: 0.94, y: 4 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.96, y: -4 }}
                    transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                    className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-8 text-center"
                  >
                    <span className="font-mono text-[9px] uppercase tracking-[0.18em] text-bone/65">{current.name}</span>
                    <span className="mt-1 font-display text-6xl leading-none tracking-[0.02em] tabular-nums">
                      {current.percent < 1 ? "<1" : Math.round(current.percent)}
                      <span className="text-2xl text-bone/60">%</span>
                    </span>
                    <span className="mt-1.5 font-mono text-[8px] uppercase tracking-[0.14em] text-bone/55">of listed share</span>
                  </motion.div>
                </AnimatePresence>
              </div>

              <ul className="flex w-full min-w-0 flex-col" aria-label="Top five languages">
                {topFive.map((slice, index) => {
                  const isActive = slice.name === current.name;
                  return (
                    <li key={slice.name}>
                      <button
                        type="button"
                        onClick={() => setActive(index)}
                        onPointerEnter={() => setActive(index)}
                        onFocus={() => setActive(index)}
                        aria-pressed={isActive}
                        className={cn(
                          "group relative grid w-full grid-cols-[auto_1fr_auto] items-center gap-3.5 border-b border-[#0f0f0e]/10 px-2.5 py-3 text-left transition-colors",
                          isActive ? "text-bone" : "text-bone/75 hover:bg-bone/5 hover:text-bone",
                        )}
                      >
                        {isActive ? (
                          <motion.span
                            layoutId="arsenal-active-slot"
                            transition={{ type: "spring", stiffness: 360, damping: 32 }}
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 bg-bone/10"
                          />
                        ) : null}
                        <span
                          className="relative z-10 inline-flex size-3.5 shrink-0 rounded-[4px]"
                          style={{ backgroundColor: slice.displayColor }}
                          aria-hidden="true"
                        />
                        <span className="relative z-10 min-w-0">
                          <span className="block truncate font-display text-lg font-extrabold leading-none tracking-[-0.02em]">
                            {slice.name}
                          </span>
                          <span className="mt-1.5 block h-1.5 w-full max-w-[10rem] overflow-hidden rounded-full bg-[#0f0f0e]/10">
                            <span
                              className="block h-full rounded-full transition-[width] duration-500"
                              style={{ width: `${Math.max(5, slice.percent)}%`, backgroundColor: slice.displayColor }}
                            />
                          </span>
                        </span>
                        <span className="relative z-10 text-right">
                          <span className="block font-mono text-[11px] tabular-nums text-bone">{slice.percent < 1 ? "<1" : Math.round(slice.percent)}%</span>
                          <span className="mt-0.5 block font-mono text-[8px] uppercase tracking-[0.1em] text-bone/50">
                            {slice.repoCount} {slice.repoCount === 1 ? "repo" : "repos"}
                          </span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>

            {slices.length > 5 ? (
              <p className="mt-4 font-mono text-[9px] uppercase leading-relaxed tracking-[0.14em] text-bone/55">
                Also in the rack · {slices.slice(5).map((slice) => `${slice.name} ${slice.percent < 1 ? "<1" : Math.round(slice.percent)}%`).join(" · ")}
              </p>
            ) : null}
          </div>
        </div>
      </div>
    </ChapterShell>
  );
}
