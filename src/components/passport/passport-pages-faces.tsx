"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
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
import { cn, formatDay, formatNumber, monthName } from "@/lib/utils";

/* ---------- Refined Balanced High-Density Halftone Cover Mark ---------- */
export function CoverFoilEmblem({ debossed = false, className }: { debossed?: boolean; className?: string }) {
  const rows = 15;
  const cols = 17;
  const dots: { cx: number; cy: number; r: number; o: number }[] = [];

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = (c / (cols - 1)) * 2 - 1;
      const y = (r / (rows - 1)) * 2 - 1;

      // Balanced geometric double-parallelogram passport glyph (clean symmetry, soft edge falloff)
      const inUpper =
        y >= -0.92 &&
        y <= -0.06 &&
        x >= -0.8 + (y + 0.92) * 0.12 &&
        x <= 0.82 - (y + 0.92) * 0.16 &&
        !(x > 0.36 && y > -0.26) &&
        !(x < -0.56 && y < -0.68) &&
        !(x + (y + 0.5) * 1.15 > 0.82);

      const inLower =
        y >= 0.06 &&
        y <= 0.92 &&
        x <= 0.8 - (0.92 - y) * 0.12 &&
        x >= -0.82 + (0.92 - y) * 0.16 &&
        !(x < -0.36 && y < 0.26) &&
        !(x > 0.56 && y > 0.68) &&
        !(x + (y - 0.5) * 1.15 < -0.82);

      const gap = Math.abs(y + x * 0.32) < 0.145;

      if ((inUpper || inLower) && !gap) {
        const edge = Math.hypot(x * 0.86, y * 0.86);
        const radius = debossed ? 3.2 : 3.7 + (1 - Math.min(1, edge)) * 0.65;
        dots.push({
          cx: 15 + c * 11.8,
          cy: 13 + r * 11.4,
          r: radius,
          o: debossed ? 0.55 : 0.78 + (1 - r / rows) * 0.2,
        });
      }
    }
  }

  if (debossed) {
    return (
      <svg viewBox="0 0 220 186" className={cn("w-[96px]", className)} aria-hidden="true">
        {dots.map((d, idx) => (
          <circle
            key={idx}
            cx={d.cx}
            cy={d.cy}
            r={d.r}
            fill="#141e4d"
            fillOpacity={d.o}
            style={{ filter: "drop-shadow(0 0.8px 0 rgba(164,182,248,0.16))" }}
          />
        ))}
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 220 186" className={cn("w-full drop-shadow-[0_1px_1px_rgba(10,16,46,0.5)]", className)} aria-hidden="true">
      <defs>
        <linearGradient id="cover-foil-grad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#e3e9ff" />
          <stop offset="48%" stopColor="#b8c4ea" />
          <stop offset="100%" stopColor="#909ec8" />
        </linearGradient>
      </defs>
      {dots.map((d, idx) => (
        <circle key={idx} cx={d.cx} cy={d.cy} r={d.r} fill="url(#cover-foil-grad)" fillOpacity={d.o} />
      ))}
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
        className="pointer-events-none absolute -top-6 right-[16%] h-[42px] w-[104px] rounded-[2px] bg-[#faf7f0] shadow-[0_6px_14px_-6px_rgba(8,20,12,0.4)]"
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
  const peakIdx = data.habits.mostActiveMonth;
  const peakShort = peakIdx !== null ? monthName(peakIdx, "short").toUpperCase() : "RDY";
  const monthsActive = (data.contributions?.monthTotals ?? []).filter((n) => n > 0).length;
  const mrz1 = `P<GHB<<${cleanLogin}<<BUILD<YEAR<${data.year}`.padEnd(40, "<").slice(0, 40);
  const mrz2 =
    `GHB${data.year}<<${activeDays}D<<${monthsActive}M${reposCount}R<<${peakShort}`.padEnd(38, "<").slice(0, 38) +
    String(data.year).slice(-2);

  return (
    <div className="paper-cream spine-gutter-left relative flex size-full flex-col justify-between overflow-hidden rounded-l-[14px] p-6 sm:p-7">
      <div className="relative z-10">
        <PassportBadge number="01" label="YOUR YEAR" />

        <div className="mt-5 grid grid-cols-[minmax(0,1.05fr)_minmax(0,0.8fr)] items-start gap-4">
          {/* Authentic duotone cobalt Risograph passport portrait */}
          <div className="relative pb-2 pr-2">
            <div aria-hidden="true" className="absolute bottom-0 left-2.5 right-0 top-2.5 bg-[#ee6a6e]" />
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
                {data.contributions ? formatNumber(data.contributions.activeDays) : "0"}
              </p>
            </div>
            <div>
              <p className="font-mono text-[7.5px] uppercase tracking-[0.15em] text-[#666159]">
                Repos created
              </p>
              <p className="mt-1 font-grotesk text-[32px] font-semibold leading-none tabular-nums text-[#1a1917]">
                {formatNumber(reposCount)}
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
      ? `Started in ${monthName(monthStats.activeIndices[0]!)}. Active ${formatNumber(data.contributions.activeDays)} days across ${monthStats.activeIndices.length} months.`
      : `No public contributions recorded in ${data.year}.`;

  return (
    <div className="paper-cream spine-gutter-right relative flex size-full flex-col justify-between overflow-visible rounded-r-[14px] p-6 sm:p-7">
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
            <MonthStamp
              key={idx}
              monthIndex={idx}
              count={monthStats.totals[idx] ?? 0}
              activeDays={monthStats.activeByMonth[idx] ?? 0}
              isPeak={idx === monthStats.peakIndex}
              selected={idx === selectedMonth}
              onSelect={() => setSelectedMonth((cur) => (cur === idx ? null : idx))}
            />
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
                ? `${formatNumber(monthStats.totals[selectedMonth] ?? 0)} contribs · ${monthStats.activeByMonth[selectedMonth] ?? 0}d`
                : "Unavailable"}
            </span>
          </div>
        ) : null}
      </div>

      <HelloSticker
        name={shortName}
        year={data.year}
        className="pointer-events-none absolute -bottom-8 -right-8 z-30"
      />
    </div>
  );
}

/* ---------- Leaf 1 Back: Page 2 Left (Coral Speckled Repo Hero) ---------- */
export function Page2LeftFace({ data }: { data: WrappedData }) {
  const showCreated = data.repos.createdCount > 0;
  const heroCount = showCreated ? data.repos.createdCount : data.repos.activeCount;
  const heroLabel = showCreated ? "repos built." : "repos active.";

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

export function Page2RightFace({
  data,
  wallOpen,
  onToggleWall,
}: {
  data: WrappedData;
  wallOpen: boolean;
  onToggleWall: () => void;
}) {
  const [hovered, setHovered] = useState<ContributionDay | null>(null);
  const [flapPulse, setFlapPulse] = useState(0);
  const [prevWallOpen, setPrevWallOpen] = useState(wallOpen);
  if (prevWallOpen !== wallOpen) {
    setPrevWallOpen(wallOpen);
    setFlapPulse((n) => n + 1);
  }
  const repos = useMemo(() => {
    const src =
      data.repos.createdInYear.length > 0
        ? data.repos.createdInYear
        : data.repos.activeInYear.length > 0
          ? data.repos.activeInYear
          : data.repos.top;
    return src.slice(0, 5);
  }, [data.repos]);

  const months = useMemo(() => {
    const groups: ContributionDay[][] = Array.from({ length: 12 }, () => []);
    for (const day of data.contributions?.days ?? []) {
      const m = Number(day.date.slice(5, 7)) - 1;
      if (m >= 0 && m < 12) groups[m]!.push(day);
    }
    return groups;
  }, [data.contributions]);

  const tilts = [-3.5, 2.8, -1.2, 2.6, -2.8];

  return (
    <div className="paper-coral spine-gutter-right relative flex size-full flex-col justify-between overflow-visible rounded-r-[14px] p-6 sm:p-7">
      <PerforatedEdge text="GITHUB" className="absolute bottom-8 right-2 top-8 z-10" />

      {/* Soft cast shadow on coral base fading smoothly as the gatefold flap opens */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-0 z-[15] w-[76%] rounded-r-[14px] transition-opacity duration-[720ms] ease-[cubic-bezier(0.42,0.04,0.24,1)]"
        style={{
          opacity: wallOpen ? 0 : 0.44,
          background:
            "linear-gradient(270deg, rgba(38,12,12,0.42) 0%, rgba(38,12,12,0.16) 52%, transparent 100%)",
        }}
      />

      {/* Repo cards settle gracefully into full clarity as the flap clears them */}
      <div
        className={cn(
          "relative z-10 my-auto transition-[opacity,transform] duration-500 ease-[cubic-bezier(0.23,1,0.32,1)]",
          wallOpen ? "translate-y-0 opacity-100 delay-[160ms]" : "translate-y-1 opacity-30 delay-0",
        )}
      >
        {repos.length > 0 ? (
          <div className="grid grid-cols-2 gap-3 pr-5">
            {repos.map((repo, idx) => (
              <div
                key={repo.fullName}
                className={cn(repos.length === 5 && idx === 2 && "col-span-2 mx-auto w-[58%]")}
              >
                <MiniBrowserCard repo={repo} index={idx} tilt={tilts[idx] ?? 0} />
              </div>
            ))}
          </div>
        ) : (
          <div className="pr-5">
            <div className="h-px w-full bg-[#1a1917]/28" />
            <p className="mt-4 font-grotesk text-[46px] font-light leading-none text-[#1a1917]">0</p>
            <p className="mt-1 font-serif text-[14px] text-[#1a1917]/78">public repositories</p>
          </div>
        )}
      </div>

      {/* Hide the click hint when flap is closed so nothing ever gets sliced */}
      <p
        className={cn(
          "relative z-10 font-hand text-[17px] leading-none text-[#1a1917] transition-opacity duration-300",
          wallOpen && repos.length > 0 ? "opacity-100 delay-[340ms]" : "opacity-0 delay-0",
        )}
        style={{ transform: "rotate(-2deg)" }}
      >
        Click one to open it &#8599;
      </p>

      {/* Rigid 180° hinged THE WALL gatefold flap */}
      <div
        className="gatefold-hinge absolute bottom-0 right-0 top-0 z-30 w-[68%]"
        style={{ transform: wallOpen ? "rotateY(180deg) translateZ(0.4px)" : "rotateY(0deg) translateZ(0.4px)" }}
      >
        <button
          type="button"
          onClick={onToggleWall}
          aria-expanded={wallOpen}
          aria-label="Open The Wall contribution calendar"
          className="book-face book-face-front paper-speckled-dark group flex flex-col justify-between overflow-hidden rounded-r-[14px] rounded-l-[4px] p-6 text-left shadow-[-10px_0_24px_-12px_rgba(12,10,8,0.55)]"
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
          {flapPulse > 0 ? (
            <span aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-r-[14px] rounded-l-[4px]">
              <span
                key={`gfs-${flapPulse}`}
                className="gatefold-sweep-front"
                style={{
                  backgroundImage:
                    "linear-gradient(90deg, rgba(255,253,245,0.2) 0%, transparent 45%, rgba(0,0,0,0.42) 100%)",
                }}
              />
            </span>
          ) : null}
        </button>

        <div className="book-face book-face-back paper-cream flex flex-col justify-between overflow-hidden rounded-r-[14px] rounded-l-[4px] border border-[#1a1917]/10 p-4 text-[#1a1917] shadow-[14px_0_34px_-16px_rgba(8,20,12,0.48)]">
          <div>
            <div className="flex items-center justify-between">
              <span className="font-mono text-[9.5px] font-bold tracking-[0.12em]">{data.year}</span>
              <button
                type="button"
                onClick={onToggleWall}
                aria-label="Close The Wall gatefold"
                className="inline-flex size-5 items-center justify-center rounded-full border border-[#1a1917]/20 text-[#1a1917]/65 transition-colors hover:bg-[#1a1917] hover:text-white"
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
                          aria-label={`${formatDay(day.date)}: ${formatNumber(day.count)} contributions`}
                          onMouseEnter={() => setHovered(day)}
                          onMouseLeave={() => setHovered(null)}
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
              {hovered ? `${formatDay(hovered.date)}: ${formatNumber(hovered.count)} contribs` : "Hover a square to inspect."}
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
                {data.contributions ? `${formatNumber(data.contributions.activeDays)} days built` : "0 days built"}
              </span>
            </div>
          </div>
          {flapPulse > 0 ? (
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-r-[14px] rounded-l-[4px]">
              <div
                key={`gbs-${flapPulse}`}
                className="gatefold-sweep-back"
                style={{
                  backgroundImage:
                    "linear-gradient(270deg, rgba(16,14,10,0.28) 0%, rgba(255,253,245,0.34) 50%, rgba(16,14,10,0.24) 100%)",
                }}
              />
            </div>
          ) : null}
        </div>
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
    pct: Math.min(100, Math.round((miles / target.miles) * 100)),
  };
}

export function Page3LeftFace({ data }: { data: WrappedData }) {
  const total = data.contributions?.total ?? 0;
  const activeDays = data.contributions?.activeDays ?? 0;
  const commits = data.impact.commits;
  const hero = commits ?? total;
  const avg = activeDays > 0 ? Math.round(total / activeDays) : 0;

  return (
    <div className="paper-cream spine-gutter-left relative flex size-full flex-col justify-between overflow-hidden rounded-l-[14px] p-6 sm:p-7">
      <div className="relative z-10">
        <PassportBadge number="03" label="HOW YOU BUILT IT" />

        <div className="mt-6">
          <p className="font-grotesk text-[clamp(3.8rem,7vw,5.4rem)] font-light leading-[0.86] text-[#3c4fd6] tabular-nums">
            {formatNumber(hero)}
          </p>
          <p className="mt-2 font-serif text-[22px] leading-none text-[#1a1917]">
            {commits !== null ? "commits recorded." : "contributions logged."}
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
              {formatNumber(bibCount)}
            </p>
            <p className="mt-2 font-mono text-[8px] font-bold uppercase tracking-[0.18em] text-[#666159]">
              Contributions total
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
            ? `of code across ${formatNumber(data.languages.reposAnalyzed)} public repos.`
            : "repositories analyzed for languages."}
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
          stars collected across your analyzed repositories.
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
    <div className="paper-cream spine-gutter-right relative flex size-full flex-col justify-between overflow-visible rounded-r-[14px] p-6 sm:p-7">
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
        centerValue={`${formatNumber(data.languages.slices.length)} LANGS`}
        bottomLabel={`${formatNumber(data.languages.reposAnalyzed)} REPOS`}
        className="pointer-events-none absolute -right-10 bottom-[13%] z-30"
      />
    </div>
  );
}

/* ---------- Helper Export for Page 5 Postcard (GPU-only curved draw/tuck, constant size) ---------- */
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
