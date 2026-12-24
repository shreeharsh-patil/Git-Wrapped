"use client";

import { useState } from "react";
import type { WrappedData } from "@/lib/types";
import { PassportBadge, PerforatedEdge } from "@/components/passport/ephemera";
import { useSound } from "@/components/audio/sound-provider";
import { formatCompact, formatNumber } from "@/lib/utils";

export function ExitLeftPage({ data }: { data: WrappedData }) {
  const rows = [
    {
      value: formatNumber(data.repos.createdCount || data.repos.activeCount),
      label: data.repos.createdCount > 0 ? "repos built" : "repos active",
      bg: "#ee6a6e",
    },
    {
      value: formatCompact(data.repos.totalStars),
      label: "stars collected",
      bg: "#f4cb46",
    },
    {
      value: data.contributions ? formatNumber(data.contributions.total) : "—",
      label: "contributions",
      bg: "#6fd7b0",
    },
  ];

  return (
    <div className="paper-cream spine-gutter-left relative flex size-full flex-col justify-between overflow-hidden rounded-l-[14px] p-6 sm:p-7">
      <div className="relative z-10">
        <PassportBadge number="06" label={`EXIT ${data.year}`} />
        <h2 className="mt-5 font-serif text-[25px] font-normal leading-[1.12] text-[#1a1917] sm:text-[27px]">
          Your year,
          <br />
          by the numbers.
        </h2>
      </div>

      <div className="relative z-10 my-auto divide-y divide-[#1a1917]/10 border-y border-[#1a1917]/10">
        {rows.map((row) => (
          <div key={row.label} className="flex items-center justify-between gap-4 py-4">
            <span className="font-grotesk text-[clamp(2.9rem,5.2vw,4rem)] font-light leading-[0.9] tracking-[-0.04em] text-[#1a1917] tabular-nums">
              {row.value}
            </span>
            <span
              className="shrink-0 rounded-full px-3 py-1 font-sans text-[11px] font-semibold tracking-[-0.01em] text-[#1a1917]"
              style={{ backgroundColor: row.bg }}
            >
              {row.label}
            </span>
          </div>
        ))}
      </div>

      <p className="relative z-10 font-mono text-[8px] uppercase tracking-[0.12em] text-[#666159]">
        @{data.profile.login} &middot; {data.personality.title}
      </p>
    </div>
  );
}

/** Realistic scalloped metallic gold embossed seal with subtle metallic glint sweep. */
function GoldScallopedSeal({
  year,
  active,
  className,
}: {
  year: number;
  active?: boolean;
  className?: string;
}) {
  const teeth = 36;
  const cx = 60;
  const cy = 60;
  const points: string[] = [];
  for (let i = 0; i < teeth * 2; i++) {
    const angle = (i * Math.PI) / teeth;
    const r = i % 2 === 0 ? 52 : 48;
    points.push(`${(cx + r * Math.cos(angle)).toFixed(2)},${(cy + r * Math.sin(angle)).toFixed(2)}`);
  }
  return (
    <div className={`relative overflow-hidden rounded-full ${className ?? ""}`} aria-label={`Renewed for ${year}`}>
      <svg viewBox="0 0 120 120" className="size-[86px] drop-shadow-[0_6px_12px_rgba(64,46,10,0.3)] sm:size-[94px]">
        <defs>
          <radialGradient id="gold-foil-seal" cx="36%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#f9e8a8" />
            <stop offset="38%" stopColor="#dfbc5d" />
            <stop offset="76%" stopColor="#b08728" />
            <stop offset="100%" stopColor="#856317" />
          </radialGradient>
        </defs>
        <polygon points={points.join(" ")} fill="url(#gold-foil-seal)" stroke="#926f1e" strokeWidth="0.9" />
        <circle cx="60" cy="60" r="40" fill="none" stroke="rgba(255,248,214,0.62)" strokeWidth="0.9" />
        <circle cx="60" cy="60" r="36" fill="none" stroke="rgba(76,54,10,0.34)" strokeWidth="0.8" strokeDasharray="1.8 2.2" />
        <text
          x="60"
          y="49"
          textAnchor="middle"
          fill="#4a3408"
          fontSize="7"
          fontFamily="var(--font-space-mono), monospace"
          fontWeight="700"
          letterSpacing="1.8"
        >
          RENEWED
        </text>
        <text
          x="60"
          y="71"
          textAnchor="middle"
          fill="#332204"
          fontSize="21"
          fontFamily="var(--font-anton), Impact, sans-serif"
          letterSpacing="0.8"
        >
          {year}
        </text>
      </svg>
      {active ? (
        <span
          aria-hidden="true"
          className="seal-glint-sweep pointer-events-none absolute inset-y-1 left-0 w-7"
          style={{
            background: "linear-gradient(90deg, transparent, rgba(255,250,224,0.85), transparent)",
          }}
        />
      ) : null}
    </div>
  );
}

export function ExitRightPage({ data, active = true }: { data: WrappedData; active?: boolean }) {
  const { play } = useSound();
  const [restamped, setRestamped] = useState(0);
  const [manualStamp, setManualStamp] = useState(false);
  const [arrivalCount, setArrivalCount] = useState(active ? 1 : 0);
  const [wasActive, setWasActive] = useState(active);
  if (wasActive !== active) {
    setWasActive(active);
    if (active) {
      setArrivalCount((n) => n + 1);
      setManualStamp(false);
    }
  }
  const nextYear = data.year + 1;
  const topLang = data.languages.slices[0]?.name ?? "Unavailable";
  const stampKey = `${arrivalCount}-${restamped}`;

  return (
    <div className="paper-cream spine-gutter-right relative flex size-full flex-col justify-between overflow-hidden rounded-r-[14px] p-6 sm:p-7">
      <PerforatedEdge text="GITHUB" className="absolute bottom-8 right-2 top-8 z-20" />

      <div className="relative z-10 lg:pr-6">
        <h2 className="font-display text-[clamp(3.2rem,6vw,4.3rem)] uppercase leading-[0.86] tracking-[0.01em] text-[#e95b62]">
          Ship
          <br />
          in {nextYear}?
        </h2>

        {/* Tight customs clearance summary rows */}
        <dl className="mt-5 divide-y divide-dashed divide-[#1a1917]/14 border-y border-[#1a1917]/12 font-mono text-[8.5px]">
          <div className="flex items-center justify-between py-2">
            <dt className="uppercase tracking-[0.12em] text-[#666159]">Primary stack</dt>
            <dd className="font-bold text-[#1a1917]">{topLang}</dd>
          </div>
          <div className="flex items-center justify-between py-2">
            <dt className="uppercase tracking-[0.12em] text-[#666159]">Archetype</dt>
            <dd className="font-bold text-[#1a1917]">{data.personality.title.replace(/^The /, "")}</dd>
          </div>
          <div className="flex items-center justify-between py-2">
            <dt className="uppercase tracking-[0.12em] text-[#666159]">Followers</dt>
            <dd className="font-bold tabular-nums text-[#1a1917]">{formatCompact(data.profile.followers)}</dd>
          </div>
        </dl>
      </div>

      {/* Realistic ink-distressed rubber stamp + scalloped gold foil seal */}
      <div className="relative z-10 mt-auto flex items-center justify-between gap-4 pb-1 pt-6 lg:pr-6">
        <button
          type="button"
          onClick={() => {
            setManualStamp(true);
            setRestamped((n) => n + 1);
            play("stamp");
          }}
          title="Press exit stamp"
          className="cursor-pointer transition-transform duration-150 hover:scale-105 active:scale-95 focus-visible:scale-105"
        >
          <div
            key={stampKey}
            className="stamp-slam ink-stamped select-none rounded-[4px] border-[2.2px] border-[#1c1b18] px-3.5 py-2 text-center text-[#1c1b18] ring-1 ring-inset ring-[#1c1b18]/50 ring-offset-2 ring-offset-[#f0ebe1]"
            style={{
              ["--stamp-rot" as string]: "-6deg",
              animationDelay: active && !manualStamp ? "420ms" : "0ms",
            }}
          >
            <p className="font-mono text-[6px] font-bold uppercase tracking-[0.18em]">
              GitHub Wrapped
            </p>
            <p className="mt-0.5 font-display text-[22px] uppercase leading-none tracking-[0.03em]">
              Exit {data.year}
            </p>
            <p className="mt-0.5 font-mono text-[6px] font-bold uppercase tracking-[0.2em]">
              Cleared
            </p>
          </div>
        </button>

        <GoldScallopedSeal year={nextYear} active={active} className="shrink-0" />
      </div>
    </div>
  );
}
