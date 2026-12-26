"use client";

import { useEffect, useId, useMemo, useRef, useState, type CSSProperties } from "react";
import type { ContributionDay, WrappedData } from "@/lib/types";
import { buildAchievements } from "@/lib/achievements";
import { Avatar } from "@/components/ui/avatar";
import {
  ArchivalVolumeSticker,
  GreetingsPostcard,
  HelloSticker,
  IsometricStacks,
  MiniBrowserCard,
  MonthStamp,
  PassportBadge,
  PerforatedEdge,
  SpineStitches,
  StylizedPassportName,
  VisaStampTile,
} from "@/components/passport/ephemera";
import { cn, formatDay, formatNumber, monthName, plural } from "@/lib/utils";

/* ---------- GitHub mark as a halftone foil stamp ---------- */
/** The mark sampled on a dot grid: how much of each cell it covers, 0 to 9. */
const GITHUB_MARK = [
  "00000000000000135789998753100000000000000",
  "00000000000037999999999999973000000000000",
  "00000000004899999999999999999840000000000",
  "00000000179999999999999999999997100000000",
  "00000003999999999999999999999999930000000",
  "00000049999999999999999999999999994000000",
  "00000499999999999999999999999999999400000",
  "00003999999999999999999999999999999930000",
  "00019999984689999999999999999647999991000",
  "00079999940004899998889999941003999997000",
  "00499999920000143100000134100001999999400",
  "00899999920000000000000000000001999999800",
  "03999999920000000000000000000001999999930",
  "07999999940000000000000000000003999999970",
  "19999999910000000000000000000001899999991",
  "39999999400000000000000000000000399999993",
  "59999999000000000000000000000000089999995",
  "79999996000000000000000000000000059999997",
  "89999995000000000000000000000000049999998",
  "99999994000000000000000000000000039999999",
  "99999995000000000000000000000000049999999",
  "99999996000000000000000000000000059999999",
  "89999997000000000000000000000000069999998",
  "79999999100000000000000000000000089999997",
  "59999999400000000000000000000000399999995",
  "39999999800000000000000000000000799999993",
  "19999999960000000000000000000005999999991",
  "07999999996100000000000000000169999999970",
  "03999757999851000000000000014899999999930",
  "00899710499999863000000026799999999999800",
  "00499982059999991000000018999999999999400",
  "00079997007999960000000005999999999997000",
  "00019999300477620000000004999999999991000",
  "00003999800000000000000003999999999930000",
  "00000499971000000000000003999999999400000",
  "00000049999766630000000003999999994000000",
  "00000003999999940000000003999999930000000",
  "00000000179999940000000003999997100000000",
  "00000000004899940000000003999840000000000",
  "00000000000037820000000002873000000000000",
  "00000000000000000000000000000000000000000",
];
const MARK_PITCH = 5;
const MARK_SIZE = GITHUB_MARK.length * MARK_PITCH;
/** All dots as one path: a cover full of separate circles would be a thousand DOM nodes. */
const MARK_PATH = GITHUB_MARK.flatMap((row, y) =>
  [...row].map((cell, x) => {
    const coverage = Number(cell) / 9;
    if (coverage < 0.3) return "";
    const r = (2.15 * Math.sqrt(coverage)).toFixed(2);
    const d = (2 * Number(r)).toFixed(2);
    return `M${(x + 0.5) * MARK_PITCH - Number(r)} ${(y + 0.5) * MARK_PITCH}a${r} ${r} 0 1 0 ${d} 0a${r} ${r} 0 1 0 -${d} 0`;
  }),
).join("");

export function CoverFoilEmblem({ debossed = false, className }: { debossed?: boolean; className?: string }) {
  const gradId = useId();

  if (debossed) {
    return (
      <svg viewBox={`0 0 ${MARK_SIZE} ${MARK_SIZE}`} className={cn("w-[96px]", className)} aria-hidden="true">
        <path d={MARK_PATH} fill="#141e4d" fillOpacity={0.55} />
      </svg>
    );
  }

  return (
    <svg viewBox={`0 0 ${MARK_SIZE} ${MARK_SIZE}`} className={cn("w-full drop-shadow-[0_1px_1px_rgba(10,16,46,0.5)]", className)} aria-hidden="true">
      <defs>
        <linearGradient id={gradId} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2={MARK_SIZE} y2={MARK_SIZE}>
          <stop offset="0%" stopColor="#e3e9ff" />
          <stop offset="48%" stopColor="#b8c4ea" />
          <stop offset="100%" stopColor="#909ec8" />
        </linearGradient>
      </defs>
      <path d={MARK_PATH} fill={`url(#${gradId})`} />
    </svg>
  );
}

/* ---------- Leaf 0 Front: Royal-Blue Pebbled Leather Cover with Zero-Rerender Foil Sheen ---------- */
export function FrontCoverFace({ data }: { data: WrappedData }) {
  const sheenRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number | null>(null);
  const pointRef = useRef<{ x: number; y: number } | null>(null);
  const fullName = (data.profile.name?.trim() || data.profile.login).toUpperCase();

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  return (
    <div
      className="passport-leather relative flex size-full flex-col items-center justify-between overflow-hidden rounded-l-[6px] rounded-r-[18px] px-7 pb-7 pt-6"
      onMouseMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        pointRef.current = {
          x: ((e.clientX - rect.left) / rect.width) * 100,
          y: ((e.clientY - rect.top) / rect.height) * 100,
        };
        if (rafRef.current !== null) return;
        rafRef.current = requestAnimationFrame(() => {
          rafRef.current = null;
          const sheen = sheenRef.current;
          const pt = pointRef.current;
          if (!sheen || !pt) return;
          sheen.style.opacity = "1";
          sheen.style.setProperty("--lx", `${pt.x.toFixed(1)}%`);
          sheen.style.setProperty("--ly", `${pt.y.toFixed(1)}%`);
        });
      }}
      onMouseLeave={() => {
        if (rafRef.current !== null) {
          cancelAnimationFrame(rafRef.current);
          rafRef.current = null;
        }
        if (sheenRef.current) sheenRef.current.style.opacity = "0.45";
      }}
    >
      {/* Pointer-reactive soft window-light sheen (CSS variables — zero React re-renders) */}
      <div
        ref={sheenRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-500"
        style={
          {
            opacity: 0.45,
            ["--lx" as string]: "32%",
            ["--ly" as string]: "20%",
            background:
              "radial-gradient(circle 240px at var(--lx) var(--ly), rgba(190, 206, 255, 0.22), transparent 68%)",
          } as CSSProperties
        }
      />

      {/* Spine crease groove on left */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 w-[26px]"
        style={{
          background:
            "linear-gradient(90deg, rgba(12,18,52,0.5) 0%, rgba(120,142,235,0.12) 55%, rgba(8,14,42,0.44) 84%, transparent 100%)",
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-[25px] w-[7px]"
        style={{
          background: "linear-gradient(90deg, rgba(6,10,32,0.52) 0%, rgba(255,255,255,0.12) 48%, transparent 100%)",
        }}
      />

      {/* Top row */}
      <div className="relative z-10 flex w-full flex-col pl-4">
        <div className="flex items-center justify-between font-mono text-[8.5px] font-bold uppercase tracking-[0.16em] text-[#cdd6f2]/82">
          <span>GitHub</span>
          <span className="tabular-nums">{data.year}</span>
        </div>
        <h1 className="foil-emboss mt-2.5 text-center font-display text-[36px] uppercase leading-[0.86] tracking-[0.025em]">
          Builder
          <br />
          Passport
        </h1>
      </div>

      {/* Center foil mark */}
      <div className="relative z-10 my-auto w-[78%] pl-4">
        <CoverFoilEmblem />
      </div>

      {/* Bottom embossed holder name */}
      <p className="foil-emboss relative z-10 pl-4 text-center font-grotesk text-[11px] font-semibold uppercase tracking-[0.24em] opacity-90">
        {fullName.slice(0, 22)}
      </p>
    </div>
  );
}

/* ---------- Leaf 6 Back: Organic Leather Back Cover ---------- */
export function BackCoverFace() {
  return (
    <div className="relative size-full overflow-visible">
      {/* Blank cream postcard edge peeking above the closed back cover */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-[25px] right-[185px] h-[42px] w-[119px] rounded-[2px] bg-[#faf7f0] shadow-[0_6px_14px_-6px_rgba(8,20,12,0.4)]"
        style={{ transform: "rotate(2deg) translateZ(-1px)" }}
      />
      <div className="passport-leather relative flex size-full flex-col items-center justify-between overflow-hidden rounded-l-[18px] rounded-r-[6px] px-7 pb-7 pt-7">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 w-[28px]"
          style={{
            background:
              "linear-gradient(270deg, rgba(12,18,52,0.5) 0%, rgba(120,142,235,0.1) 56%, rgba(8,14,42,0.44) 84%, transparent 100%)",
          }}
        />
        <div className="h-4" />
        <div className="relative z-20 my-auto pr-4">
          <CoverFoilEmblem debossed />
        </div>
        <p className="relative z-10 pr-4 font-mono text-[7.5px] font-bold uppercase tracking-[0.22em] text-[#cdd6f2]/72">
          GitHub Wrapped Builder Passport
        </p>
      </div>
    </div>
  );
}

/* ---------- Leaf 0 Back: Page 1 Left (ID + Risograph Portrait + MRZ) ---------- */
export function Page1LeftFace({ data }: { data: WrappedData }) {
  const fullName = data.profile.name?.trim() || data.profile.login;
  const cleanLogin = data.profile.login.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 12);
  const activeDays = data.contributions?.activeDays ?? 0;
  const reposCount = data.repos.createdCount;
  // GitHub's public repository page, used when the API is rate limited, has no creation dates.
  const createdKnown = data.sources.repositories !== "public-page";
  const peakIdx = data.habits.mostActiveMonth;
  const peakShort = peakIdx !== null ? monthName(peakIdx, "short").toUpperCase() : "RDY";
  const monthsActive = (data.contributions?.monthTotals ?? []).filter((n) => n > 0).length;
  const mrz1 = `P<GHB<<${cleanLogin}<<BUILD<YEAR<${data.year}`.padEnd(40, "<").slice(0, 40);
  const mrz2 =
    `GHB${data.year}<<${data.contributions ? `${activeDays}D<<${monthsActive}M` : ""}${createdKnown ? `${reposCount}R` : ""}<<${peakShort}`.padEnd(38, "<").slice(0, 38) +
    String(data.year).slice(-2);

  return (
    <div className="paper-cream spine-gutter-left relative flex size-full flex-col justify-between overflow-hidden rounded-l-[14px] p-6 sm:p-7">
      <div className="relative z-10">
        <PassportBadge number="01" label="YOUR YEAR" />

        <div className="mt-5 grid grid-cols-[minmax(0,1.05fr)_minmax(0,0.8fr)] items-start gap-4">
          {/* Authentic duotone cobalt Risograph passport portrait */}
          <div className="relative pb-2 pr-2">
            <div aria-hidden="true" className="arrive-register absolute bottom-0 left-2.5 right-0 top-2.5 bg-[#ee6a6e]" />
            <div className="relative aspect-[0.82] w-full overflow-hidden border-[3px] border-[#3c4fd6] bg-[#e6eafb]">
              <Avatar
                src={data.profile.avatarUrl}
                name={fullName}
                preload
                sizes="200px"
                className="size-full rounded-none bg-[#e6eafb] text-[#3c4fd6] grayscale contrast-[1.18] brightness-[1.06]"
              />
              {/* Cobalt ink screen overlay for genuine printed duotone look */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[#3c4fd6]/32 mix-blend-screen"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[#2a3a82]/22 mix-blend-multiply"
              />
              <span aria-hidden="true" className="pointer-events-none absolute left-1.5 top-1.5 size-2.5 border-l-[1.5px] border-t-[1.5px] border-white/85" />
              <span aria-hidden="true" className="pointer-events-none absolute right-1.5 top-1.5 size-2.5 border-r-[1.5px] border-t-[1.5px] border-white/85" />
              <span aria-hidden="true" className="pointer-events-none absolute bottom-1.5 left-1.5 size-2.5 border-b-[1.5px] border-l-[1.5px] border-white/85" />
              <span aria-hidden="true" className="pointer-events-none absolute bottom-1.5 right-1.5 size-2.5 border-b-[1.5px] border-r-[1.5px] border-white/85" />
            </div>
          </div>

          <div className="flex flex-col gap-4 pt-1">
            <div className="border-b border-[#1a1917]/12 pb-3">
              <p className="font-mono text-[7.5px] uppercase tracking-[0.15em] text-[#666159]">
                Active days
              </p>
              <p className="mt-1 font-grotesk text-[32px] font-semibold leading-none tabular-nums text-[#3c4fd6]">
                {formatNumber(data.contributions?.activeDays)}
              </p>
            </div>
            <div>
              <p className="font-mono text-[7.5px] uppercase tracking-[0.15em] text-[#666159]">
                Repos created
              </p>
              <p className="mt-1 font-grotesk text-[32px] font-semibold leading-none tabular-nums text-[#1a1917]">
                {createdKnown ? formatNumber(reposCount) : "—"}
              </p>
              <p className="mt-1 font-mono text-[7.5px] text-[#666159]">
                {formatNumber(data.repos.activeCount)} active in {data.year}
              </p>
            </div>
          </div>
        </div>

        <div className="mt-5">
          <StylizedPassportName name={fullName.length <= 16 ? fullName : fullName.split(/\s+/)[0] || fullName} />
        </div>
      </div>

      <div className="mrz-strip relative z-10 overflow-hidden rounded-[2px] px-2.5 py-2 text-[8.5px] leading-[1.6]">
        <p className="truncate">{mrz1}</p>
        <p className="truncate">{mrz2}</p>
      </div>
    </div>
  );
}

/* ---------- Leaf 1 Front: Page 1 Right (12 Months Stamped + Attached HELLO Sticker) ---------- */
export function Page1RightFace({ data }: { data: WrappedData }) {
  const fullName = data.profile.name?.trim() || data.profile.login;
  const shortName = fullName.length <= 12 ? fullName : fullName.split(/\s+/)[0] || fullName;

  const monthStats = useMemo(() => {
    const totals = data.contributions?.monthTotals ?? Array.from({ length: 12 }, () => 0);
    const activeByMonth = Array.from({ length: 12 }, () => 0);
    for (const day of data.contributions?.days ?? []) {
      const m = Number(day.date.slice(5, 7)) - 1;
      if (m >= 0 && m < 12 && day.count > 0) activeByMonth[m]! += 1;
    }
    const maxVal = Math.max(...totals, 0);
    const peakIndex = maxVal > 0 ? totals.indexOf(maxVal) : -1;
    const activeIndices = totals.map((val, i) => (val > 0 ? i : -1)).filter((i) => i >= 0);
    return { totals, activeByMonth, peakIndex, activeIndices };
  }, [data.contributions]);

  const [selectedMonth, setSelectedMonth] = useState<number | null>(null);

  const summary =
    data.contributions && monthStats.activeIndices.length > 0
      ? `Started in ${monthName(monthStats.activeIndices[0]!)}. Active ${plural(data.contributions.activeDays, "day")} across ${plural(monthStats.activeIndices.length, "month")}.`
      : data.contributions
        ? `No public contributions recorded in ${data.year}.`
        : `GitHub shared no contribution calendar for ${data.year}.`;

  return (
    <div className="paper-cream spine-gutter-right relative flex size-full flex-col justify-between overflow-visible rounded-r-[14px] p-6 sm:p-7 max-md:pb-28">
      <PerforatedEdge text="GITHUB" className="absolute bottom-8 right-2 top-8 z-20" />

      <div className="relative z-10 pr-5">
        <h2 className="font-display text-[32px] uppercase leading-[0.94] tracking-[0.01em] text-[#1a1917] sm:text-[36px]">
          12 months, stamped
        </h2>
        <p className="mt-2 font-serif text-[14.5px] leading-snug text-[#393732]">
          {summary}
        </p>

        <div className="mt-6 grid grid-cols-4 place-items-center gap-x-2 gap-y-4">
          {Array.from({ length: 12 }, (_, idx) => (
            <div key={idx} className="stamp-guide w-full max-w-[60px]">
              <MonthStamp
                order={monthStats.activeIndices.indexOf(idx)}
                monthIndex={idx}
                count={monthStats.totals[idx] ?? 0}
                activeDays={monthStats.activeByMonth[idx] ?? 0}
                isPeak={idx === monthStats.peakIndex}
                selected={idx === selectedMonth}
                onSelect={() => setSelectedMonth((cur) => (cur === idx ? null : idx))}
              />
            </div>
          ))}
        </div>

        {/* Quiet readout only when a visitor actively clicks a month stamp */}
        {selectedMonth !== null ? (
          <div className="mt-4 flex items-center justify-between border-t border-dashed border-[#1a1917]/14 pt-2 font-mono text-[8.5px] text-[#666159]">
            <span className="font-bold uppercase text-[#1a1917]">
              {monthName(selectedMonth)} {data.year}
            </span>
            <span className="tabular-nums">
              {data.contributions
                ? `${plural(monthStats.totals[selectedMonth] ?? 0, "contrib")} · ${monthStats.activeByMonth[selectedMonth] ?? 0}d`
                : "Unavailable"}
            </span>
          </div>
        ) : null}
      </div>

      <HelloSticker
        name={shortName}
        year={data.year}
        className="pointer-events-none absolute -bottom-8 -right-8 z-30 max-md:right-3"
      />
    </div>
  );
}

/* ---------- Leaf 1 Back: Page 2 Left (Coral Speckled Repo Hero) ---------- */
export function Page2LeftFace({ data }: { data: WrappedData }) {
  const showCreated = data.repos.createdCount > 0;
  const heroCount = showCreated ? data.repos.createdCount : data.repos.activeCount;
  const heroLabel = `${heroCount === 1 ? "repo" : "repos"} ${showCreated ? "built" : "active"}.`;

  return (
    <div className="paper-coral spine-gutter-left relative flex size-full flex-col justify-between overflow-hidden rounded-l-[14px] p-6 sm:p-7">
      <div className="relative z-10">
        <PassportBadge number="02" label="WHAT YOU BUILT" />
      </div>

      <div className="relative z-10 my-auto py-4">
        <p className="font-display text-[clamp(7.2rem,13vw,11.8rem)] leading-[0.8] tracking-[-0.02em] text-[#1a1917] tabular-nums">
          {formatNumber(heroCount)}
        </p>
        <p className="mt-3 font-serif text-[32px] leading-none text-[#1a1917]">
          {heroLabel}
        </p>
        <p className="mt-3 font-serif text-[13.5px] text-[#1a1917]/70">
          {formatNumber(data.repos.activeCount)} active in {data.year}, {formatNumber(data.repos.totalPublic)} public total.
        </p>
      </div>

      <div className="h-2" />
      <SpineStitches className="pointer-events-none absolute inset-y-0 right-0 translate-x-1/2" />
    </div>
  );
}

function levelBg(level: number): string {
  switch (level) {
    case 1: return "#c6bfb0";
    case 2: return "#918b7e";
    case 3: return "#524f47";
    case 4: return "#1a1917";
    default: return "rgba(26,25,23,0.06)";
  }
}

function WallCalendar({ data, onClose }: { data: WrappedData; onClose: () => void }) {
  const [hovered, setHovered] = useState<ContributionDay | null>(null);
  const months = useMemo(() => {
    const groups: (ContributionDay | undefined)[][] = Array.from({ length: 12 }, () =>
      Array.from({ length: 31 }, () => undefined),
    );
    for (const day of data.contributions?.days ?? []) {
      const m = Number(day.date.slice(5, 7)) - 1;
      const d = Number(day.date.slice(8, 10)) - 1;
      if (m >= 0 && m < 12 && d >= 0 && d < 31) groups[m]![d] = day;
    }
    return groups;
  }, [data.contributions]);

  return (
    <>
      <div>
        <div className="flex items-center justify-between">
          <span className="font-mono text-[9.5px] font-bold tracking-[0.12em]">{data.year}</span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close The Wall gatefold"
            className="inline-flex size-6 items-center justify-center rounded-full border border-[#1a1917]/20 text-[#1a1917]/65 transition-colors hover:bg-[#1a1917] hover:text-white md:size-5"
          >
            <span aria-hidden="true" className="text-[11px] leading-none">&times;</span>
          </button>
        </div>
        <div className="mt-3 space-y-[7px]">
          {months.map((days, mIdx) => (
            <div key={mIdx} className="flex items-center gap-1.5">
              <span className="w-6 shrink-0 font-mono text-[7px] font-bold uppercase text-[#666159]">
                {monthName(mIdx, "short").toUpperCase()}
              </span>
              <div className="grid flex-1 gap-[1px]" style={{ gridTemplateColumns: "repeat(31, minmax(0, 1fr))" }}>
                {Array.from({ length: 31 }, (_, dIdx) => {
                  const day = days[dIdx];
                  if (!day) return <span key={dIdx} className="h-[13px]" aria-hidden="true" />;
                  return (
                    <button
                      key={day.date}
                      type="button"
                      aria-label={`${formatDay(day.date)}: ${plural(day.count, "contribution")}`}
                      onMouseEnter={() => setHovered(day)}
                      onMouseLeave={() => setHovered(null)}
                      onClick={() => setHovered((cur) => (cur?.date === day.date ? null : day))}
                      className="h-[13px] w-full rounded-[1px] transition-transform duration-150 hover:scale-y-125"
                      style={{ backgroundColor: levelBg(day.level) }}
                    />
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="border-t border-[#1a1917]/12 pt-2">
        <p className="min-h-[13px] font-mono text-[8px] text-[#1a1917]/75">
          {hovered ? `${formatDay(hovered.date)}: ${plural(hovered.count, "contrib")}` : "Hover or tap a square to inspect."}
        </p>
        <div className="mt-1 flex items-center justify-between font-mono text-[7px] uppercase tracking-[0.08em] text-[#666159]">
          <div className="flex items-center gap-0.5">
            <span>Less</span>
            {[0, 1, 2, 3, 4].map((lvl) => (
              <span key={lvl} className="inline-block size-[7px] rounded-[1px]" style={{ backgroundColor: levelBg(lvl) }} />
            ))}
            <span>More</span>
          </div>
          <span className="font-bold text-[#1a1917]">
            {data.contributions ? `${plural(data.contributions.activeDays, "day")} built` : "Unavailable"}
          </span>
        </div>
      </div>
    </>
  );
}

function WallPanel({ onOpen }: { onOpen: () => void }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-expanded={false}
      aria-label="Open The Wall contribution calendar"
      className="paper-speckled-dark group flex size-full flex-col justify-between overflow-hidden rounded-r-[14px] rounded-l-[4px] p-6 text-left"
    >
      <div className="relative z-10 mt-6">
        <p className="font-display text-[64px] uppercase leading-[0.84] tracking-[0.01em] text-[#ee6a6e]">
          THE
          <br />
          WALL
        </p>
        <p className="mt-4 font-serif text-[16px] leading-snug text-[#f3eee5]">
          Every square is a day of your year.
        </p>
      </div>
      <p className="relative z-10 font-hand text-[19px] text-[#ee6a6e] transition-transform duration-200 group-hover:translate-x-1">
        OPEN ME &rarr;
      </p>
    </button>
  );
}

/**
 * The Wall while it is unfolding or open. It hangs in the book's own 3D space, not inside the
 * page, so it swings up toward the reader; folded, the copy printed on the page takes over.
 */
export function WallFlapFaces({
  data,
  facing,
  onToggleWall,
}: {
  data: WrappedData;
  /** The side that can be used, or null while the flap is out of reach under other pages */
  facing: "front" | "back" | null;
  onToggleWall: () => void;
}) {
  return (
    <>
      <div className="book-face book-face-front" inert={facing !== "front"}>
        <WallPanel onOpen={onToggleWall} />
        <div data-shade="" aria-hidden="true" className="book-shade rounded-r-[14px] rounded-l-[4px]" />
      </div>
      <div className="book-face book-face-back" inert={facing !== "back"}>
        <div className="paper-cream flex size-full flex-col justify-between overflow-hidden rounded-r-[14px] rounded-l-[4px] border border-[#1a1917]/10 p-4 text-[#1a1917]">
          <WallCalendar data={data} onClose={onToggleWall} />
        </div>
        <div data-shade="" aria-hidden="true" className="book-shade rounded-r-[14px] rounded-l-[4px]" />
      </div>
    </>
  );
}

export function Page2RightFace({
  data,
  wallOpen,
  onToggleWall,
}: {
  data: WrappedData;
  wallOpen: boolean;
  onToggleWall: () => void;
}) {
  const repos = useMemo(() => {
    const src =
      data.repos.createdInYear.length > 0
        ? data.repos.createdInYear
        : data.repos.activeInYear.length > 0
          ? data.repos.activeInYear
          : data.repos.top;
    return src.slice(0, 5);
  }, [data.repos]);

  const tilts = [-3.5, 2.8, -1.2, 2.6, -2.8];

  return (
    <div className="paper-coral spine-gutter-right relative flex size-full flex-col justify-between overflow-visible rounded-r-[14px] p-6 sm:p-7">
      <PerforatedEdge text="GITHUB" className="absolute bottom-8 right-2 top-8 z-10" />

      <div className="relative z-10 my-auto">
        {repos.length > 0 ? (
          <div className="grid grid-cols-2 gap-3 pr-5">
            {repos.map((repo, idx) => (
              <div
                key={repo.fullName}
                className={cn("arrive-deal", repos.length === 5 && idx === 2 && "col-span-2 mx-auto w-[58%]")}
                style={{ "--i": idx } as CSSProperties}
              >
                <MiniBrowserCard repo={repo} index={idx} tilt={tilts[idx] ?? 0} />
              </div>
            ))}
          </div>
        ) : (
          <div className="pr-5">
            <div className="h-px w-full bg-[#1a1917]/28" />
            <p className="mt-4 font-grotesk text-[46px] font-light leading-none text-[#1a1917]">0</p>
            <p className="mt-1 font-serif text-[14px] text-[#1a1917]/78">repositories of your own</p>
          </div>
        )}
      </div>

      {/* Hidden while the flap is folded, where the flap edge would cut through it */}
      <p
        data-live=""
        className={cn(
          "relative z-10 font-hand text-[17px] leading-none text-[#1a1917] transition-opacity duration-300",
          repos.length > 0 ? "max-md:opacity-100" : "",
          wallOpen && repos.length > 0 ? "opacity-100 delay-[340ms]" : "opacity-0 delay-0",
        )}
        style={{ transform: "rotate(-2deg)" }}
      >
        Click one to open it &#8599;
      </p>

      {/* Desktop: The Wall folded flat against the page */}
      <div className="wall-folded absolute inset-y-0 right-0 z-30 hidden w-[270px] rounded-r-[14px] rounded-l-[4px] shadow-[-10px_0_24px_-12px_rgba(12,10,8,0.55)] md:block">
        <WallPanel onOpen={onToggleWall} />
      </div>

      {/* Mobile: in-place toggle so the contribution calendar stays inside the card instead of clipping off-screen */}
      <div className="md:hidden">
        {!wallOpen ? (
          <button
            type="button"
            onClick={onToggleWall}
            aria-expanded={false}
            aria-label="Open The Wall contribution calendar"
            className="paper-speckled-dark group -mx-6 -mb-6 flex w-[calc(100%+3rem)] items-end justify-between gap-4 overflow-hidden p-6 text-left shadow-[0_-10px_24px_-12px_rgba(12,10,8,0.55)] sm:-mx-7 sm:-mb-7 sm:w-[calc(100%+3.5rem)]"
          >
            <div className="relative z-10">
              <p className="font-display text-[34px] uppercase leading-[0.84] tracking-[0.01em] text-[#ee6a6e]">
                THE WALL
              </p>
              <p className="mt-2 font-serif text-[14px] leading-snug text-[#f3eee5]">
                Every square is a day of your year.
              </p>
            </div>
            <p className="relative z-10 shrink-0 font-hand text-[17px] text-[#ee6a6e]">
              OPEN ME &rarr;
            </p>
          </button>
        ) : (
          <div
            onClick={(e) => e.stopPropagation()}
            className="paper-cream absolute inset-0 z-30 flex flex-col justify-between overflow-hidden border-t border-[#1a1917]/10 p-4 text-[#1a1917]"
          >
            <WallCalendar data={data} onClose={onToggleWall} />
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------- Leaf 2 Back & Leaf 3 Front: Page 3 (HOW YOU BUILT IT) ---------- */
function footstepAnalogy(count: number) {
  const miles = (count * 2.5) / 5280;
  const targets = [
    { name: "0.2 mi sprint", miles: 0.2 },
    { name: "1 mi walk", miles: 1 },
    { name: "5K run", miles: 3.1 },
    { name: "10K race", miles: 6.2 },
    { name: "Marathon", miles: 26.2 },
  ];
  const target = targets.find((t) => miles <= t.miles) ?? targets[targets.length - 1]!;
  return {
    miles: miles < 0.1 ? miles.toFixed(2) : miles.toFixed(1),
    targetName: target.name,
    pct: Math.round((miles / target.miles) * 100),
  };
}

export function Page3LeftFace({ data }: { data: WrappedData }) {
  const { contributions } = data;
  const commits = data.impact.commits;
  const hero = commits ?? contributions?.total;
  const avg = contributions ? contributions.total / Math.max(1, contributions.activeDays) : null;

  return (
    <div className="paper-cream spine-gutter-left relative flex size-full flex-col justify-between overflow-hidden rounded-l-[14px] p-6 sm:p-7">
      <div className="relative z-10">
        <PassportBadge number="03" label="HOW YOU BUILT IT" />

        <div className="mt-6">
          <p className="font-grotesk text-[clamp(3.8rem,7vw,5.4rem)] font-light leading-[0.86] text-[#3c4fd6] tabular-nums">
            {formatNumber(hero)}
          </p>
          <p className="mt-2 font-serif text-[22px] leading-none text-[#1a1917]">
            {commits !== null
              ? `${hero === 1 ? "commit" : "commits"} recorded.`
              : `${hero === 1 ? "contribution" : "contributions"} logged.`}
          </p>
        </div>

        <div className="mt-8 flex items-end gap-4">
          <p className="font-display text-[48px] leading-[0.82] text-[#3c4fd6] tabular-nums">
            {formatNumber(avg)}
          </p>
          <p className="max-w-[16ch] pb-0.5 font-serif text-[16px] leading-[1.18] text-[#1a1917]">
            contributions per active day, on average.
          </p>
        </div>
      </div>

      {/* Left half of seamless marathon track */}
      <div className="relative z-10 -mr-7 mt-auto pt-4">
        <div className="relative flex min-h-[42px] items-center overflow-hidden rounded-l-full border border-r-0 border-dashed border-[#1a1917]/26 bg-[#e6dfd1]/45 px-4">
          <div className="pointer-events-none absolute inset-y-0 left-0 w-full bg-[#6fd7b0]/42" />
          <span className="relative z-10 font-serif text-[13px] italic text-[#132c21]">
            If each contribution is a footstep&hellip;
          </span>
        </div>
        <div className="mt-1.5 flex justify-between pr-6 font-mono text-[7px] uppercase tracking-[0.08em] text-[#666159]">
          <span>0 mi</span>
          <span>start</span>
        </div>
      </div>
    </div>
  );
}

/** Crisp monoline geometric checkered pennant SVG (replaces emoji flag). */
function PennantFlag() {
  return (
    <svg viewBox="0 0 24 22" className="h-[18px] w-[20px]" aria-hidden="true">
      <line x1="20" y1="2" x2="20" y2="21" stroke="#1a1917" strokeWidth="1.6" strokeLinecap="round" />
      <rect x="4" y="2" width="16" height="10" fill="#f3eee5" stroke="#1a1917" strokeWidth="1.1" />
      <rect x="4" y="2" width="4" height="5" fill="#1a1917" />
      <rect x="12" y="2" width="4" height="5" fill="#1a1917" />
      <rect x="8" y="7" width="4" height="5" fill="#1a1917" />
      <rect x="16" y="7" width="4" height="5" fill="#1a1917" />
    </svg>
  );
}

export function Page3RightFace({ data, active = true }: { data: WrappedData; active?: boolean }) {
  const bibCount = data.contributions?.total ?? data.impact.commits ?? 0;
  const hasCount = data.contributions !== null || data.impact.commits !== null;
  const longest = data.contributions?.longestStreak ?? null;
  const analogy = footstepAnalogy(bibCount);
  const trackRatio = Math.min(1, Math.max(0, (analogy.pct * 0.9) / 100));

  return (
    <div className="paper-cream spine-gutter-right relative flex size-full flex-col justify-between overflow-hidden rounded-r-[14px] p-6 sm:p-7">
      <PerforatedEdge text="GITHUB" className="absolute bottom-8 right-2 top-8 z-20" />

      <div className="relative z-10 my-auto flex items-center justify-center pr-5">
        <div
          className="relative w-full max-w-[292px] overflow-hidden rounded-[4px] border border-[#1a1917]/10 bg-[#fbfaf6] shadow-[0_20px_36px_-18px_rgba(26,25,23,0.34)] transition-transform duration-700 ease-[cubic-bezier(0.23,1,0.32,1)]"
          style={{ transform: active ? "rotate(-2deg) translateY(0)" : "rotate(-0.5deg) translateY(4px)" }}
        >
          {/* Authentic 4-corner safety-pin grommets */}
          <span aria-hidden="true" className="absolute left-2.5 top-2.5 size-1.5 rounded-full border border-[#132c21]/25 bg-[#e6dfd1]" />
          <span aria-hidden="true" className="absolute right-2.5 top-2.5 size-1.5 rounded-full border border-[#132c21]/25 bg-[#e6dfd1]" />
          <span aria-hidden="true" className="absolute bottom-2.5 left-2.5 size-1.5 rounded-full border border-[#1a1917]/20 bg-[#e6dfd1]" />
          <span aria-hidden="true" className="absolute bottom-2.5 right-2.5 size-1.5 rounded-full border border-[#1a1917]/20 bg-[#e6dfd1]" />

          <div className="bg-[#6fd7b0] px-5 py-2.5 text-center">
            <p className="font-mono text-[8.5px] font-bold uppercase tracking-[0.14em] text-[#132c21]">
              GitHub Marathon &middot; {data.year}
            </p>
          </div>
          <div className="px-6 py-6 text-center">
            <p className="font-display text-[56px] leading-[0.86] text-[#1a1917] tabular-nums">
              {hasCount ? formatNumber(bibCount) : "—"}
            </p>
            <p className="mt-2 font-mono text-[8px] font-bold uppercase tracking-[0.18em] text-[#666159]">
              {data.contributions || !hasCount ? "Contributions total" : "Commits total"}
            </p>
          </div>
          <div className="border-t border-dashed border-[#1a1917]/16 bg-[#f4f0e7]/65 px-5 py-2.5 text-center font-mono text-[8.5px] font-bold tracking-[0.1em] text-[#3c4fd6]">
            {longest ? `${formatNumber(longest.length)} DAY STREAK` : "STARTING LINE"}
          </div>
        </div>
      </div>

      {/* Right half of seamless marathon track (GPU scaleX fill on arrival) */}
      <div className="relative z-10 -ml-7 mt-auto pt-4 pr-5">
        <div className="mb-1 flex justify-end pr-1">
          <PennantFlag />
        </div>
        <div className="relative flex min-h-[42px] items-center justify-end overflow-hidden rounded-r-full border border-l-0 border-dashed border-[#1a1917]/26 bg-[#e6dfd1]/45 px-4">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 origin-left bg-[#6fd7b0]/42 transition-transform duration-[880ms] ease-[cubic-bezier(0.23,1,0.32,1)]"
            style={{
              transform: `scaleX(${active ? trackRatio : 0})`,
              transitionDelay: active ? "380ms" : "0ms",
            }}
          />
          <span className="relative z-10 font-serif text-[13px] text-[#1a1917]">
            {bibCount > 0 ? `${analogy.miles} mi (${analogy.pct}% of a ${analogy.targetName}).` : "Ready for the starting line."}
          </span>
        </div>
        <div className="mt-1.5 flex justify-between pl-6 font-mono text-[7px] uppercase tracking-[0.08em] text-[#666159]">
          <span>{analogy.miles} mi</span>
          <span>{analogy.targetName}</span>
        </div>
      </div>
    </div>
  );
}

/* ---------- Leaf 3 Back & Leaf 4 Front: Page 4 (WHAT IT TOOK + Serrated Pastel Visa Stamps) ---------- */
function formatBytesShort(bytes: number): string {
  if (bytes >= 1_000_000_000) return `${(bytes / 1_000_000_000).toFixed(1)}GB`;
  if (bytes >= 1_000_000) return `${(bytes / 1_000_000).toFixed(1)}MB`;
  if (bytes >= 1_000) return `${(bytes / 1_000).toFixed(1)}KB`;
  return `${Math.round(bytes)}B`;
}

export function Page4LeftFace({ data }: { data: WrappedData }) {
  const isBytes = data.languages.method === "bytes";
  const totalBytes = isBytes ? data.languages.slices.reduce((s, x) => s + x.value, 0) : 0;
  const hero = isBytes && totalBytes > 0 ? formatBytesShort(totalBytes) : formatNumber(data.languages.reposAnalyzed);

  return (
    <div className="paper-yellow spine-gutter-left relative flex size-full flex-col justify-between overflow-hidden rounded-l-[14px] p-6 sm:p-7">
      <div className="relative z-10">
        <PassportBadge number="04" label="WHAT IT TOOK" tone="yellow" />
        <p className="mt-5 font-display text-[clamp(3.2rem,6vw,4.8rem)] leading-[0.86] text-[#1a1917] tabular-nums">
          {hero}
        </p>
        <p className="mt-2 font-serif text-[18px] leading-[1.2] text-[#1a1917]">
          {isBytes && totalBytes > 0
            ? `of code across ${plural(data.languages.reposAnalyzed, "public repo")}.`
            : `${data.languages.reposAnalyzed === 1 ? "repository" : "repositories"} analyzed for languages.`}
        </p>
      </div>

      <div className="relative z-10 my-auto">
        <IsometricStacks
          stacks={data.languages.slices.slice(0, 3).map((s) => ({
            label: s.name,
            percent: s.percent,
            color: s.color,
          }))}
        />
      </div>

      <div className="relative z-10 flex items-center gap-3">
        <p className="font-display text-[32px] leading-none text-[#1a1917] tabular-nums">
          {formatNumber(data.repos.totalStars)}
        </p>
        <p className="max-w-[22ch] font-serif text-[13.5px] leading-tight text-[#1a1917]/82">
          {data.repos.totalStars === 1 ? "star" : "stars"} collected across your analyzed repositories.
        </p>
      </div>
    </div>
  );
}

const VISA_PASTELS = ["#c4d8d0", "#d8b4b8", "#d3cfe2", "#e6ddb6"];

function shortVisaSub(id: string, fallback: string): string {
  switch (id) {
    case "account-created": return "ACCOUNT OPENED";
    case "century": return "ANNUAL VOLUME";
    case "streak-keeper": return "7 CONSECUTIVE DAYS";
    case "iron-streak": return "30 CONSECUTIVE DAYS";
    case "prolific": return "COMMIT VELOCITY";
    case "many-tongues": return "STACK BREADTH";
    case "star-maker": return "COMMUNITY REACH";
    case "followers": return "FOLLOWING";
    default: return fallback.split(".")[0]?.slice(0, 22).toUpperCase() || "VERIFIED";
  }
}

export function Page4RightFace({ data }: { data: WrappedData }) {
  const achievements = buildAchievements(data).slice(0, 4);
  const topLang = data.languages.slices[0];

  return (
    <div className="paper-cream spine-gutter-right relative flex size-full flex-col justify-between overflow-visible rounded-r-[14px] p-6 sm:p-7 max-md:pb-32">
      <PerforatedEdge text="GITHUB" className="absolute bottom-8 right-2 top-8 z-20" />

      <div className="relative z-10 pr-6">
        <h2 className="font-serif text-[26px] leading-none text-[#1a1917]">
          Skills &amp; visas earned
        </h2>
        <p className="mt-1.5 font-mono text-[7.5px] uppercase tracking-[0.16em] text-[#666159]">
          Verified milestones from {data.year}
        </p>

        <div className="mt-6 grid grid-cols-2 gap-3.5">
          {achievements.map((item, idx) => (
            <VisaStampTile
              key={item.id}
              index={idx}
              title={item.title}
              tag={`VISA ${data.year}`}
              subtitle={shortVisaSub(item.id, item.detail)}
              bg={VISA_PASTELS[idx % VISA_PASTELS.length]!}
              detail={item.detail}
            />
          ))}
        </div>

        <p className="mt-5 font-serif text-[12.5px] italic text-[#666159]">
          Ship across new languages and streaks to collect additional stamps.
        </p>
      </div>

      {/* Taste-forward risograph die-cut sticker (replaces googly-eyed cartoon!) */}
      <ArchivalVolumeSticker
        topLabel={topLang ? `${Math.round(topLang.percent)}% ${topLang.name.slice(0, 8)}` : `EDITION ${data.year}`}
        centerValue={plural(data.languages.slices.length, "LANG", "LANGS")}
        bottomLabel={plural(data.languages.reposAnalyzed, "REPO", "REPOS")}
        className="pointer-events-none absolute -right-10 bottom-[13%] z-30 max-md:bottom-2 max-md:right-3"
      />
    </div>
  );
}

/* ---------- Helper Export for Page 5 Postcard (drawn up out of the pocket, then laid on the page) ---------- */
export function Page5Postcard({
  data,
  state,
}: {
  data: WrappedData;
  state: "tucked" | "drawing" | "drawn" | "tucking";
}) {
  const days = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
  const peakDay = data.habits.mostActiveWeekday !== null ? days[data.habits.mostActiveWeekday]! : `${data.year}`;
  const fullDay =
    data.habits.mostActiveWeekday !== null
      ? ["SUNDAY", "MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY"][data.habits.mostActiveWeekday]!
      : `YEAR ${data.year}`;

  const stateClass =
    state === "drawing"
      ? "postcard-draw-out"
      : state === "tucking"
        ? "postcard-tuck-in"
        : state === "drawn"
          ? "postcard-revealed"
          : "postcard-tucked";

  return (
    <div
      className={cn(
        "postcard-slot pointer-events-none absolute right-0 top-0",
        stateClass,
      )}
    >
      <GreetingsPostcard
        dayLabel={fullDay}
        periodLabel={data.habits.hours && data.habits.hourSampleSize > 0 ? "UTC SAMPLE" : "PEAK DAY"}
        subLabel={peakDay}
      />
    </div>
  );
}
