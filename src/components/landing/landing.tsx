"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { Logo } from "@/components/ui/logo";
import { WrappedForm } from "@/components/landing/wrapped-form";
import { LoadingScreen } from "@/components/wrapped/loading-screen";
import { SoundToggle } from "@/components/audio/sound-provider";
import { BlurWordReveal } from "@/components/motion/blur-word-reveal";
import { ScrollProgress } from "@/components/motion/scroll-progress";
import { CHAPTERS } from "@/lib/chapters";
import { wrappedPath } from "@/lib/site";
import { cn } from "@/lib/utils";

type PosterKind = "solid" | "arch" | "bars" | "dots" | "split" | "circle" | "grid";

interface MosaicTileSpec {
  tone: "tile-red" | "tile-yellow" | "tile-blue" | "tile-cream" | "tile-dark";
  kind: PosterKind;
}

const MOSAIC_COLS: { dir: "down" | "up"; offset: string; tiles: MosaicTileSpec[] }[] = [
  {
    dir: "down",
    offset: "-mt-[160px]",
    tiles: [
      { tone: "tile-red", kind: "solid" },
      { tone: "tile-cream", kind: "bars" },
      { tone: "tile-dark", kind: "circle" },
      { tone: "tile-blue", kind: "solid" },
      { tone: "tile-cream", kind: "dots" },
    ],
  },
  {
    dir: "up",
    offset: "-mt-[260px]",
    tiles: [
      { tone: "tile-yellow", kind: "solid" },
      { tone: "tile-dark", kind: "arch" },
      { tone: "tile-cream", kind: "grid" },
      { tone: "tile-blue", kind: "split" },
      { tone: "tile-red", kind: "solid" },
    ],
  },
  {
    dir: "down",
    offset: "-mt-[100px]",
    tiles: [
      { tone: "tile-blue", kind: "solid" },
      { tone: "tile-cream", kind: "solid" },
      { tone: "tile-yellow", kind: "circle" },
      { tone: "tile-red", kind: "arch" },
      { tone: "tile-dark", kind: "solid" },
    ],
  },
];

const DOT_LEVELS = [
  0, 1, 0, 2, 3, 1, 0,
  1, 2, 4, 2, 1, 0, 2,
  0, 3, 2, 4, 3, 2, 1,
  1, 0, 3, 1, 2, 4, 0,
  2, 1, 0, 2, 1, 3, 2,
];

function MosaicTile({ tile }: { tile: MosaicTileSpec }) {
  return (
    <div
      className={cn(
        "tile-grain relative h-[230px] w-full shrink-0 rounded-[22px] sm:h-[260px]",
        tile.tone,
      )}
    >
      {tile.kind === "bars" ? (
        <svg viewBox="0 0 180 220" className="relative z-10 size-full p-6" aria-hidden="true">
          {[36, 68, 52, 110, 84, 152, 96, 126].map((h, i) => (
            <rect
              key={i}
              x={8 + i * 21}
              y={192 - h}
              width="14"
              height={h}
              rx="2"
              fill={i === 5 ? "#ef5d44" : "#0f0f0e"}
              fillOpacity={i === 5 ? 1 : 0.16}
            />
          ))}
        </svg>
      ) : null}

      {tile.kind === "dots" ? (
        <div className="relative z-10 grid size-full grid-cols-7 place-content-center gap-2 p-6" aria-hidden="true">
          {DOT_LEVELS.map((lvl, i) => (
            <span
              key={i}
              className="aspect-square rounded-[3px]"
              style={{
                backgroundColor:
                  lvl === 0
                    ? "rgba(15,15,14,0.08)"
                    : lvl === 1
                      ? "#9fd5f7"
                      : lvl === 2
                        ? "#5daee4"
                        : lvl === 3
                          ? "#fcdd71"
                          : "#ef5d44",
              }}
            />
          ))}
        </div>
      ) : null}

      {tile.kind === "arch" ? (
        <svg viewBox="0 0 180 220" className="relative z-10 size-full" aria-hidden="true">
          <path
            d="M36 220V116a54 54 0 0 1 108 0v104Z"
            fill={tile.tone === "tile-dark" ? "#f9f6f1" : "#151515"}
            fillOpacity={tile.tone === "tile-dark" ? 0.92 : 0.88}
          />
          <circle cx="90" cy="116" r="22" fill={tile.tone === "tile-dark" ? "#ef5d44" : "#fcdd71"} />
        </svg>
      ) : null}

      {tile.kind === "circle" ? (
        <svg viewBox="0 0 180 220" className="relative z-10 size-full" aria-hidden="true">
          <circle
            cx="90"
            cy="110"
            r="56"
            fill={tile.tone === "tile-dark" ? "#fcdd71" : "#0f0f0e"}
            fillOpacity={tile.tone === "tile-dark" ? 0.95 : 0.9}
          />
          <rect
            x="34"
            y="110"
            width="112"
            height="56"
            fill={tile.tone === "tile-dark" ? "#151515" : "#fcdd71"}
          />
        </svg>
      ) : null}

      {tile.kind === "split" ? (
        <svg viewBox="0 0 180 220" className="relative z-10 size-full" aria-hidden="true">
          <rect x="0" y="132" width="180" height="88" fill="#151515" fillOpacity="0.92" />
          <circle cx="132" cy="70" r="28" fill="#ef5d44" />
        </svg>
      ) : null}

      {tile.kind === "grid" ? (
        <svg viewBox="0 0 180 220" className="relative z-10 size-full p-6" aria-hidden="true">
          {[0, 1, 2].map((r) =>
            [0, 1, 2].map((c) => (
              <rect
                key={`${r}-${c}`}
                x={12 + c * 54}
                y={22 + r * 60}
                width="42"
                height="48"
                rx="4"
                fill={
                  r === 0 && c === 0
                    ? "#ef5d44"
                    : r === 1 && c === 2
                      ? "#fcdd71"
                      : r === 2 && c === 1
                        ? "#9fd5f7"
                        : "#0f0f0e"
                }
                fillOpacity={
                  (r === 0 && c === 0) || (r === 1 && c === 2) || (r === 2 && c === 1) ? 1 : 0.08
                }
              />
            )),
          )}
        </svg>
      ) : null}
    </div>
  );
}

const CHAPTER_BLURBS: Record<number, string> = {
  1: "Full year summary sheet.",
  2: "Contributions, commits, streaks, and peak dates.",
  3: "Created repos, pull requests, issues, and reviews.",
  4: "Language share across analyzed repositories.",
  5: "Top public repositories side by side.",
  6: "Weighted 1–5 score with disclosed criteria.",
  7: "Full-year daily contribution grid.",
  8: "Followers, stars, forks, and external repos.",
  9: "Deterministic profile based on public signals.",
  10: "Highlights, milestones, and PNG posters.",
};

const DATA_ROWS: { label: string; source: string; status: string }[] = [
  { label: "Contributions", source: "GraphQL collection / public calendar", status: "Verified" },
  { label: "Languages", source: "REST language byte totals", status: "Verified" },
  { label: "Projects & stars", source: "REST repositories", status: "Current" },
  { label: "Pull requests & reviews", source: "GraphQL (authorized)", status: "Conditional" },
  { label: "Merged PRs & closed issues", source: "GitHub search API", status: "Conditional" },
  { label: "Hourly activity", source: "Recent public events (≤ 300)", status: "Sample" },
  { label: "Coding hours", source: "Not exposed by GitHub", status: "Omitted" },
  { label: "Private activity", source: "Encrypted owner session only", status: "Never shared" },
];

const EASE_OUT = [0.16, 1, 0.3, 1] as const;

export function Landing({ authEnabled }: { authEnabled: boolean }) {
  const router = useRouter();
  const wipeTimer = useRef<number | null>(null);
  const loadingTimer = useRef<number | null>(null);
  const [phase, setPhase] = useState<"idle" | "wipe" | "loading">("idle");

  const currentYear = new Date().getFullYear();

  const begin = useCallback(
    (destination: string, year: number) => {
      setPhase("wipe");
      wipeTimer.current = window.setTimeout(() => {
        router.push(wrappedPath(destination, year));
      }, 500);
      loadingTimer.current = window.setTimeout(() => setPhase("loading"), 640);
    },
    [router],
  );

  useEffect(() => {
    return () => {
      if (wipeTimer.current) window.clearTimeout(wipeTimer.current);
      if (loadingTimer.current) window.clearTimeout(loadingTimer.current);
    };
  }, []);

  return (
    <div className="relative min-h-svh overflow-x-clip bg-[#f5f4ef] text-[#0f0f0e]">
      {/* Minimal Floating White Header Card */}
      <header className="fixed inset-x-0 top-0 z-50 px-3 sm:px-6 lg:px-10">
        <motion.div
          initial={{ y: -84, opacity: 0.9 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.72, ease: EASE_OUT }}
          className="atrium-hdr mx-auto max-w-[82rem] overflow-hidden"
        >
          <div className="flex h-[68px] items-center justify-between gap-4 px-5 sm:h-[76px] sm:px-7">
            <Logo />

            <div className="flex items-center gap-3 sm:gap-5">
              <nav aria-label="Primary" className="hidden items-center gap-6 text-sm font-medium text-[#0f0f0e] md:flex">
                <a href="#chapters" className="transition-opacity hover:opacity-55">Chapters</a>
                <a href="#data" className="transition-opacity hover:opacity-55">Sources</a>
              </nav>

              <SoundToggle />

              <a href="#generate" className="group hidden items-center sm:inline-flex">
                <span className="inline-flex h-10 items-center justify-center rounded-[14px] bg-[#0f0f0e] px-5 text-sm font-semibold text-white transition-opacity group-hover:opacity-85">
                  Start
                </span>
                <span className="inline-flex size-10 items-center justify-center rounded-full bg-[#0f0f0e] text-white transition-opacity group-hover:opacity-85">
                  <ArrowUpRight className="size-4" aria-hidden="true" />
                </span>
              </a>
            </div>
          </div>
          <ScrollProgress className="h-[2px]" />
        </motion.div>
      </header>

      <main id="main" className="relative z-10">
        {/* Hero */}
        <section className="relative overflow-hidden bg-[#f5f4ef] pb-12 pt-24 sm:pb-16 sm:pt-28 lg:min-h-[100svh] lg:pb-0 lg:pt-[76px]">
          <div className="shell grid gap-10 lg:min-h-[calc(100svh-76px)] lg:grid-cols-12 lg:items-center lg:gap-12">
            <div id="generate" className="scroll-mt-28 lg:col-span-5 lg:py-12">
              <h1 className="font-display text-[clamp(2.9rem,5.4vw,4.7rem)] font-black uppercase leading-[0.92] tracking-[-0.055em] text-[#0f0f0e]">
                <BlurWordReveal mode="mount" delay={0.05} stagger={0.06} segments={[{ text: "An archive" }]} />
                <br />
                <BlurWordReveal mode="mount" delay={0.16} stagger={0.06} segments={[{ text: "of your" }]} />
                <br />
                <BlurWordReveal mode="mount" delay={0.27} stagger={0.06} segments={[{ text: "year in" }]} />
                <br />
                <BlurWordReveal mode="mount" delay={0.38} stagger={0.06} segments={[{ text: "code" }]} />
              </h1>

              <motion.p
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.65, delay: 0.45, ease: EASE_OUT }}
                className="mt-6 max-w-[38ch] text-base leading-[1.55] text-[#2a2a28]"
              >
                Enter a GitHub username to generate a ten-chapter retrospective built from live API data, plus
                downloadable posters.
              </motion.p>

              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.68, delay: 0.55, ease: EASE_OUT }}
                className="mt-8"
              >
                <WrappedForm authEnabled={authEnabled} initialYear={currentYear} onBegin={begin} />
              </motion.div>
            </div>

            {/* Right 3-Column Infinite Scrolling Geometric Poster Mosaic */}
            <div className="relative h-[460px] overflow-hidden sm:h-[580px] lg:col-span-7 lg:h-[calc(100svh-76px)] lg:min-h-[640px]">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 z-10 h-14 bg-gradient-to-b from-[#f5f4ef] to-transparent"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-16 bg-gradient-to-t from-[#f5f4ef] to-transparent"
              />
              <div className="grid h-full grid-cols-3 gap-[13px]" aria-hidden="true">
                {MOSAIC_COLS.map((column, colIdx) => (
                  <div key={colIdx} className={cn("relative", column.offset)}>
                    <div
                      className={cn(
                        "flex flex-col gap-[13px]",
                        column.dir === "down" ? "atrium-col-down" : "atrium-col-up",
                      )}
                    >
                      {[...column.tiles, ...column.tiles].map((tile, idx) => (
                        <MosaicTile key={`${colIdx}-${idx}`} tile={tile} />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Quiet Ten-Chapter Index */}
        <section id="chapters" className="scroll-mt-24 border-t border-[#0f0f0e]/10 py-24 md:py-28">
          <div className="shell">
            <div className="flex flex-col justify-between gap-4 border-b border-[#0f0f0e]/12 pb-8 md:flex-row md:items-end">
              <h2 className="display-lg text-[#0f0f0e]">Contents</h2>
              <p className="max-w-sm text-sm leading-relaxed text-[#62615d]">
                Ten chapters assembled per user and calendar year.
              </p>
            </div>

            <div className="divide-y divide-[#0f0f0e]/10 border-b border-[#0f0f0e]/10">
              {CHAPTERS.map((chapter, idx) => (
                <motion.a
                  key={chapter.index}
                  href="#generate"
                  initial={{ opacity: 0, y: 10 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: "some" }}
                  transition={{ duration: 0.4, delay: Math.min(idx, 9) * 0.025, ease: EASE_OUT }}
                  className="group grid grid-cols-[2.75rem_1fr_auto] items-baseline gap-4 px-1 py-4 transition-colors hover:bg-white/70 md:grid-cols-[3.5rem_18rem_1fr_auto] md:gap-6 md:px-3"
                >
                  <span className="font-mono text-xs tabular-nums text-[#62615d]">
                    {String(chapter.index).padStart(2, "0")}
                  </span>
                  <span className="font-display text-base font-extrabold uppercase tracking-[-0.025em] text-[#0f0f0e] sm:text-lg">
                    {chapter.title}
                  </span>
                  <span className="hidden text-sm text-[#62615d] md:block">
                    {CHAPTER_BLURBS[chapter.index]}
                  </span>
                  <ArrowUpRight
                    className="size-4 self-center text-[#62615d] transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#0f0f0e]"
                    aria-hidden="true"
                  />
                </motion.a>
              ))}
            </div>
          </div>
        </section>

        {/* Data Sources */}
        <section id="data" className="scroll-mt-24 border-t border-[#0f0f0e]/10 py-24 md:py-28">
          <div className="shell grid gap-12 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-5">
              <h2 className="display-lg text-[#0f0f0e]">Data sources</h2>
              <p className="mt-5 max-w-[42ch] text-sm leading-relaxed text-[#62615d]">
                Every number comes directly from GitHub APIs. Missing calendars, language byte totals, or collaboration
                counts stay marked unavailable instead of being estimated.
              </p>

              <dl className="mt-8 space-y-5 border-t border-[#0f0f0e]/12 pt-6 text-sm">
                <div>
                  <dt className="font-semibold text-[#0f0f0e]">No invented metrics</dt>
                  <dd className="mt-1 text-xs leading-relaxed text-[#62615d]">
                    Coding hours and historical star timelines are omitted because GitHub does not expose them.
                  </dd>
                </div>
                <div className="border-t border-[#0f0f0e]/10 pt-5">
                  <dt className="font-semibold text-[#0f0f0e]">Private counts stay private</dt>
                  <dd className="mt-1 text-xs leading-relaxed text-[#62615d]">
                    Optional OAuth sessions use encrypted httpOnly cookies. Private totals are excluded from shared
                    links and exported PNG posters.
                  </dd>
                </div>
              </dl>
            </div>

            <div className="lg:col-span-7">
              <div className="overflow-hidden rounded-[18px] border border-[#0f0f0e]/10 bg-white">
                <dl>
                  {DATA_ROWS.map((row) => (
                    <div
                      key={row.label}
                      className="grid grid-cols-[1fr_auto] items-baseline gap-x-4 gap-y-1 border-b border-[#0f0f0e]/[0.07] px-5 py-3.5 last:border-b-0 lg:grid-cols-[1.05fr_1.4fr_6.5rem]"
                    >
                      <dt className="text-sm font-medium text-[#0f0f0e]">{row.label}</dt>
                      <dd className="order-3 font-mono text-[11px] text-[#62615d] lg:order-2">{row.source}</dd>
                      <dd className="order-2 text-right font-mono text-[11px] text-[#0f0f0e]/70 lg:order-3">
                        {row.status}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>

              <div className="mt-7 flex flex-wrap items-center justify-between gap-4">
                <p className="text-xs text-[#62615d]">
                  Independent project. Not affiliated with GitHub or Microsoft.
                </p>
                <Link
                  href="#generate"
                  className="inline-flex h-11 items-center gap-2 rounded-full bg-[#0f0f0e] px-5 text-sm font-semibold text-white transition-opacity hover:opacity-85"
                >
                  Generate report
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="relative z-10 border-t border-[#0f0f0e]/10 bg-[#f5f4ef]">
        <div className="shell flex flex-col gap-4 py-8 md:flex-row md:items-center md:justify-between">
          <Logo />
          <p className="text-xs text-[#62615d]">&copy; {currentYear} GitHub Wrapped</p>
        </div>
      </footer>

      {phase === "wipe" ? (
        <div className="cinematic-wipe" role="status" aria-live="polite">
          <div className="text-center text-[#f5f4ef]">
            <p className="font-display text-3xl font-black uppercase tracking-[-0.04em] sm:text-5xl">
              Loading report
            </p>
          </div>
        </div>
      ) : null}

      {phase === "loading" ? (
        <div className="fixed inset-0 z-[100] overflow-y-auto bg-[#f5f4ef]">
          <LoadingScreen id={null} />
        </div>
      ) : null}
    </div>
  );
}
