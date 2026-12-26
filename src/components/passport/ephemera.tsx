"use client";

import { useId, type CSSProperties } from "react";
import { ArrowUpRight, Star } from "lucide-react";
import type { RepoSummary } from "@/lib/types";
import { cn, formatCompact, initials, monthName, plural } from "@/lib/utils";

/** Clean numbered passport marker (`Nº 01 YOUR YEAR`). */
export function PassportBadge({
  number,
  label,
  tone = "dark",
  className,
}: {
  number: string;
  label: string;
  tone?: "dark" | "light" | "yellow";
  className?: string;
}) {
  return (
    <div className={cn("inline-flex items-center gap-2.5", className)}>
      <span
        className={cn(
          "inline-flex items-center justify-center rounded-full px-2 py-[3px] font-mono text-[8.5px] font-bold leading-none tracking-[0.06em]",
          tone === "light" ? "bg-[#f3eee5] text-[#1a1917]" : "bg-[#1a1917] text-[#f3eee5]",
        )}
      >
        N&#186; {number}
      </span>
      <span
        className={cn(
          "font-mono text-[9.5px] uppercase tracking-[0.16em]",
          tone === "light" ? "text-[#f3eee5]/88" : "text-[#1a1917]/82",
        )}
      >
        {label}
      </span>
    </div>
  );
}

/** Subtle vertical perforated letter edge down the right margin. */
export function PerforatedEdge({
  text = "GITHUB",
  tone = "dark",
  className,
}: {
  text?: string;
  tone?: "dark" | "light";
  className?: string;
}) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "pointer-events-none hidden select-none flex-col items-center justify-center gap-1.5 font-mono text-[9px] font-bold tracking-widest lg:flex",
        tone === "light" ? "text-white/24" : "text-[#1a1917]/20",
        className,
      )}
    >
      {text.split("").map((char, idx) => (
        <span
          key={`${char}-${idx}`}
          className={cn(
            "inline-flex size-[15px] items-center justify-center rounded-full border border-dotted leading-none",
            tone === "light" ? "border-white/24" : "border-[#1a1917]/22",
          )}
        >
          {char}
        </span>
      ))}
    </div>
  );
}

/** Authentic 5 white saddle-stitch binding dashes along the spine. */
export function SpineStitches({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn("pointer-events-none flex flex-col items-center justify-between py-10", className)}
    >
      {[0, 1, 2, 3, 4].map((i) => (
        <span
          key={i}
          className="block h-[21px] w-[2px] rounded-full bg-[#f8f5ee]/90 shadow-[0_1px_2px_rgba(0,0,0,0.28)]"
        />
      ))}
    </div>
  );
}

/** Risograph two-ink misregistered passport display name (no cheap CSS shadow glow). */
export function StylizedPassportName({ name, className }: { name: string; className?: string }) {
  return (
    <div className={cn("relative inline-block select-none", className)}>
      <p
        aria-hidden="true"
        className="arrive-register font-display text-[clamp(1.65rem,2.6vw,2.15rem)] uppercase leading-[0.94] tracking-[0.025em] text-[#ee6a6e]"
        style={{ transform: "translate(2px, 2px)" }}
      >
        {name}
      </p>
      <p
        className="absolute inset-0 font-display text-[clamp(1.65rem,2.6vw,2.15rem)] uppercase leading-[0.94] tracking-[0.025em] text-[#3c4fd6]"
        style={{ mixBlendMode: "multiply" }}
      >
        {name}
      </p>
    </div>
  );
}

/** Circular monthly passport rubber stamp (`JAN`–`DEC`). */
export function MonthStamp({
  monthIndex,
  count,
  activeDays,
  isPeak,
  selected,
  onSelect,
  order,
}: {
  monthIndex: number;
  count: number;
  activeDays: number;
  isPeak: boolean;
  selected: boolean;
  onSelect: () => void;
  /** Place in the run of stamps coming down when the page is first opened */
  order: number;
}) {
  const short = monthName(monthIndex, "short").toUpperCase();
  const active = count > 0;
  const tilt = ((monthIndex * 19) % 11) - 5;

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-label={`${monthName(monthIndex)}: ${plural(count, "contribution")} across ${plural(activeDays, "active day")}`}
      aria-pressed={selected}
      className={cn(
        active && "arrive-stamp",
        "group relative flex aspect-square w-full max-w-[60px] flex-col items-center justify-center rounded-full transition-transform duration-200 hover:scale-[1.06] focus-visible:scale-[1.06]",
        isPeak
          ? "bg-[#3c4fd6] text-white shadow-[0_6px_16px_-6px_rgba(60,79,214,0.62)]"
          : active
            ? "border-[1.6px] border-[#3c4fd6]/90 bg-[#3c4fd6]/[0.04] text-[#3c4fd6]"
            : "border border-dashed border-[#1a1917]/14 text-[#1a1917]/28",
        selected && !isPeak && active && "ring-1 ring-[#1a1917]/45 ring-offset-2 ring-offset-[#f0ebe1]",
      )}
      style={
        {
          transform: active ? `rotate(${tilt}deg)` : undefined,
          "--i": order,
          "--from": isPeak ? 2.1 : undefined,
        } as CSSProperties
      }
    >
      {active && !isPeak ? (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-[3.5px] rounded-full border border-[#3c4fd6]/32"
        />
      ) : null}
      <span className="font-display text-[12px] leading-none tracking-[0.04em]">{short}</span>
      <span
        className={cn(
          "mt-0.5 font-mono text-[6.5px] font-bold uppercase leading-none",
          isPeak ? "text-white/88" : active ? "text-[#3c4fd6]/82" : "text-[#1a1917]/24",
        )}
      >
        {active ? formatCompact(count) : "OFF"}
      </span>
    </button>
  );
}

/** Tactile red "HELLO my name is" sticker using Permanent Marker. */
export function HelloSticker({
  name,
  year,
  className,
}: {
  name: string;
  year: number;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "select-none rounded-[9px] bg-[#fdfcfa] p-[4px] shadow-[0_14px_26px_-10px_rgba(12,22,16,0.44)]",
        className,
      )}
      style={{ transform: "rotate(-9.5deg)" }}
    >
      <div className="overflow-hidden rounded-[6px]">
        <div className="bg-[#e95b62] px-5 pb-1.5 pt-2 text-center text-white">
          <p className="font-display text-[18px] leading-none tracking-[0.045em]">HELLO</p>
          <p className="mt-0.5 font-serif text-[9.5px] italic leading-none opacity-92">my name is</p>
        </div>
        <div className="bg-[#fdfcfa] px-4 py-2 text-center">
          <p className="max-w-[124px] truncate font-hand text-[19px] leading-none text-[#1c1b18]">
            {name}
          </p>
        </div>
        <div className="bg-[#e95b62] px-3 py-[4px] text-center">
          <p className="font-mono text-[5.8px] font-bold uppercase tracking-[0.15em] text-white/92">
            BUILDER &middot; CLASS OF {year}
          </p>
        </div>
      </div>
    </div>
  );
}

/** Refined vintage mountain travel postcard (Page 5 + top-edge peek on Pages 0..4). */
export function GreetingsPostcard({
  dayLabel = "TUESDAY",
  periodLabel = "MORNINGS",
  subLabel = "EARLY BIRD",
  compact = false,
  className,
}: {
  dayLabel?: string;
  periodLabel?: string;
  subLabel?: string;
  compact?: boolean;
  className?: string;
}) {
  return (
    <div
      aria-hidden={compact ? "true" : undefined}
      className={cn(
        "select-none rounded-[3px] bg-[#faf7f0] p-[3.5px] shadow-[0_12px_26px_-10px_rgba(8,24,14,0.46)]",
        className,
      )}
    >
      <div
        className={cn(
          "relative flex flex-col justify-between overflow-hidden rounded-[1.5px]",
          compact ? "h-[46px] w-[104px] p-2" : "h-[146px] w-[112px] p-2.5",
        )}
        style={{
          background: "linear-gradient(180deg, #a7cbd1 0%, #dce6dc 40%, #f1dec0 70%, #243b36 100%)",
        }}
      >
        <svg
          viewBox="0 0 120 150"
          preserveAspectRatio="xMidYMax slice"
          className="pointer-events-none absolute inset-0 size-full"
        >
          <circle cx="80" cy="64" r="18" fill="#eda351" opacity="0.92" />
          <path d="M0 98 L28 66 L54 90 L86 58 L120 88 L120 150 L0 150 Z" fill="#6d8d88" opacity="0.68" />
          <path d="M0 112 L34 78 L66 102 L102 72 L120 96 L120 150 L0 150 Z" fill="#3f615b" opacity="0.84" />
          <path d="M0 126 L26 98 L58 118 L92 92 L120 116 L120 150 L0 150 Z" fill="#1c302c" />
        </svg>

        <span className="relative z-10 font-serif text-[10px] font-semibold italic leading-none text-[#1e3836]">
          Greetings from
        </span>

        {!compact ? (
          <div className="relative z-10 text-center text-[#f7f2e8]">
            <p className="font-display text-[19px] uppercase leading-[0.88] tracking-[0.02em] drop-shadow">
              {dayLabel}
            </p>
            <p className="mt-0.5 font-mono text-[6.5px] font-bold uppercase tracking-[0.16em] text-[#f4cb46]">
              {periodLabel}
            </p>
            <p className="mt-0.5 font-mono text-[5.5px] uppercase tracking-[0.14em] opacity-78">
              {subLabel}
            </p>
          </div>
        ) : null}
      </div>
    </div>
  );
}

/**
 * Taste-forward mid-century risograph monograph die-cut sticker (NO googly eyes or clip-art!).
 * Crisp typographic luggage / archive label with kiss-cut matte white border.
 */
export function ArchivalVolumeSticker({
  topLabel,
  centerValue,
  bottomLabel,
  className,
}: {
  topLabel: string;
  centerValue: string;
  bottomLabel: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "select-none drop-shadow-[0_12px_20px_rgba(12,24,16,0.42)]",
        className,
      )}
      style={{ transform: "rotate(7deg)" }}
      aria-hidden="true"
    >
      <div className="rounded-[12px] border-[4px] border-[#fdfcfa] bg-[#fdfcfa]">
        <div className="overflow-hidden rounded-[8px] border border-[#1a1917]/15 bg-[#f3eee5] text-center">
          <div className="bg-[#2a3a82] px-3 py-1.5">
            <p className="font-mono text-[6.5px] font-bold uppercase tracking-[0.16em] text-[#f4cb46]">
              {topLabel}
            </p>
          </div>
          <div className="flex flex-col items-center px-3.5 py-2.5">
            {/* Minimal isometric folio mark */}
            <svg viewBox="0 0 64 34" className="mb-1.5 h-[26px] w-[52px]">
              <path d="M6 25 L32 16 L58 25 L32 33 Z" fill="#ee6a6e" />
              <path d="M6 19 L32 10 L58 19 L32 27 Z" fill="#f4cb46" />
              <path d="M6 13 L32 4 L58 13 L32 21 Z" fill="#2a3a82" />
            </svg>
            <p className="font-display text-[17px] leading-none tracking-[0.02em] text-[#1a1917]">
              {centerValue}
            </p>
            <p className="mt-1 font-mono text-[6.5px] font-bold uppercase tracking-[0.12em] text-[#666159]">
              {bottomLabel}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

const CARD_SWATCHES = ["#b84b34", "#7eb09a", "#9892ba", "#d9be5b", "#cf7f81", "#7ea7c7"];

/** Minimal polaroid browser preview card linking to real GitHub repositories. */
export function MiniBrowserCard({
  repo,
  index,
  tilt,
  className,
}: {
  repo: RepoSummary;
  index: number;
  tilt: number;
  className?: string;
}) {
  const bg = CARD_SWATCHES[index % CARD_SWATCHES.length]!;
  return (
    <a
      href={repo.url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Open ${repo.name} on GitHub`}
      className={cn(
        "group block rounded-[4px] border-[3px] border-[#faf7f0] bg-[#faf7f0] shadow-[0_12px_22px_-12px_rgba(38,12,12,0.5)] transition-transform duration-200 hover:z-20 hover:scale-[1.05] focus-visible:z-20 focus-visible:scale-[1.05]",
        className,
      )}
      style={{ transform: `rotate(${tilt}deg)` }}
    >
      <div className="flex items-center justify-between px-1.5 py-[3px]">
        <div className="flex items-center gap-[3px]" aria-hidden="true">
          <span className="size-[3.5px] rounded-full bg-[#1a1917]/20" />
          <span className="size-[3.5px] rounded-full bg-[#1a1917]/20" />
          <span className="size-[3.5px] rounded-full bg-[#1a1917]/20" />
        </div>
        <span className="flex items-center gap-0.5 font-mono text-[7px] tabular-nums text-[#666159]">
          <Star className="size-[7px] fill-current text-[#b8921e]" aria-hidden="true" />
          {formatCompact(repo.stars)}
        </span>
      </div>
      <div
        className="flex h-[56px] w-full items-center justify-center rounded-[2px]"
        style={{ backgroundColor: bg }}
      >
        <span className="font-display text-[22px] tracking-[0.02em] text-[#fdfcfa]/92">
          {initials(repo.name.replace(/[-_]/g, " "))}
        </span>
      </div>
      <div className="flex items-center justify-between gap-1 px-1 pb-0.5 pt-1">
        <span className="truncate font-serif text-[10px] leading-none text-[#1a1917]">
          {repo.name}
        </span>
        <ArrowUpRight
          className="size-2.5 shrink-0 text-[#3c4fd6] opacity-70 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
          aria-hidden="true"
        />
      </div>
    </a>
  );
}

/**
 * Authentic SVG serrated postage stamp tile for Page 4 (no clunky dashed borders or truncated lines!).
 */
export function VisaStampTile({
  title,
  tag,
  subtitle,
  bg,
  detail,
  index = 0,
}: {
  title: string;
  tag: string;
  subtitle: string;
  bg: string;
  detail: string;
  index?: number;
}) {
  const uid = useId();
  return (
    <div
      title={detail}
      className="arrive-stamp group relative h-[96px] w-full transition-transform duration-200 hover:-translate-y-0.5"
      style={{ "--i": index, "--step": "130ms", "--from": 1.35 } as CSSProperties}
    >
      <svg viewBox="0 0 148 96" className="size-full drop-shadow-[0_3px_8px_rgba(26,25,23,0.16)]" aria-hidden="true">
        <defs>
          <mask id={uid}>
            <rect width="148" height="96" fill="white" />
            {/* Perforated scallop holes along top & bottom */}
            {Array.from({ length: 13 }, (_, i) => (
              <g key={`tb-${i}`}>
                <circle cx={6 + i * 11.3} cy="0" r="2.6" fill="black" />
                <circle cx={6 + i * 11.3} cy="96" r="2.6" fill="black" />
              </g>
            ))}
            {/* Perforated scallop holes along left & right */}
            {Array.from({ length: 9 }, (_, i) => (
              <g key={`lr-${i}`}>
                <circle cx="0" cy={6 + i * 10.5} r="2.6" fill="black" />
                <circle cx="148" cy={6 + i * 10.5} r="2.6" fill="black" />
              </g>
            ))}
          </mask>
        </defs>
        <rect x="0" y="0" width="148" height="96" fill={bg} mask={`url(#${uid})`} />
        {/* Delicate inner postal border */}
        <rect
          x="8"
          y="8"
          width="132"
          height="80"
          fill="none"
          stroke="rgba(26,25,23,0.16)"
          strokeWidth="0.8"
        />
        {/* Subtle postal postmark arc on top-right stamp */}
        {index % 2 === 1 ? (
          <g stroke="rgba(26,25,23,0.16)" strokeWidth="0.8" fill="none">
            <circle cx="122" cy="24" r="14" />
            <circle cx="122" cy="24" r="10" strokeDasharray="2 2" />
          </g>
        ) : null}
      </svg>

      <div className="pointer-events-none absolute inset-0 flex flex-col justify-between p-3.5 text-[#1a1917]">
        <span className="font-mono text-[6.5px] font-bold uppercase tracking-[0.14em] text-[#1a1917]/58">
          {tag}
        </span>
        <div>
          <p className="font-display text-[15.5px] uppercase leading-[0.94] tracking-[0.015em] text-[#1a1917]">
            {title}
          </p>
          <p className="mt-1 truncate font-mono text-[6.5px] uppercase tracking-[0.1em] text-[#1a1917]/56">
            {subtitle}
          </p>
        </div>
      </div>
    </div>
  );
}

/** Crisp isometric 3-column paper stack scaled to top 3 languages. */
export function IsometricStacks({
  stacks,
}: {
  stacks: { label: string; percent: number; color: string }[];
}) {
  if (stacks.length === 0) {
    return (
      <div className="py-4">
        <svg viewBox="0 0 180 48" className="h-[44px] w-[160px]" aria-hidden="true">
          <polygon points="32,32 148,32 162,14 48,14" fill="#fbfaf5" stroke="#ded6c1" strokeWidth="1.1" />
          <polygon points="32,32 148,32 148,36 32,36" fill="#e2dccb" />
        </svg>
      </div>
    );
  }
  const normalized = stacks.slice(0, 3);
  const maxPct = Math.max(...normalized.map((s) => s.percent), 1);

  return (
    <div className="relative flex items-end justify-start gap-4 pt-2">
      {normalized.map((stack, idx) => {
        const layers = Math.max(3, Math.round((stack.percent / maxPct) * 7) + 2);
        return (
          <div key={stack.label} className="flex flex-col items-center">
            <svg viewBox="0 0 88 92" className="h-[78px] w-[72px] overflow-visible">
              {idx === 1 ? (
                <g opacity="0.92">
                  <polygon className="arrive-drop" style={{ "--i": layers + 3 } as CSSProperties} points="30,10 54,4 70,11 46,17" fill="#fbfaf5" stroke="#ddd4bf" strokeWidth="0.9" />
                  <polygon className="arrive-drop" style={{ "--i": layers + 5 } as CSSProperties} points="62,22 80,16 94,23 76,29" fill="#fbfaf5" stroke="#ddd4bf" strokeWidth="0.9" />
                </g>
              ) : null}
              {Array.from({ length: layers }, (_, i) => {
                const y = 78 - i * 6;
                const isTop = i === layers - 1;
                return (
                  <g key={i} className="arrive-drop" style={{ "--i": i + idx * 2 } as CSSProperties}>
                    <polygon
                      points={`8,${y} 44,${y - 10} 80,${y} 44,${y + 10}`}
                      fill={isTop ? "#ffffff" : "#f1ede2"}
                      stroke="#d7cfb9"
                      strokeWidth="0.85"
                    />
                    <polygon points={`8,${y} 44,${y + 10} 44,${y + 15} 8,${y + 5}`} fill="#e4decb" />
                    <polygon points={`80,${y} 44,${y + 10} 44,${y + 15} 80,${y + 5}`} fill="#cfc7b1" />
                    {isTop ? (
                      <polygon
                        points={`16,${y} 44,${y - 7.5} 72,${y} 44,${y + 7.5}`}
                        fill={stack.color}
                        opacity="0.2"
                      />
                    ) : null}
                  </g>
                );
              })}
            </svg>
            <span className="mt-0.5 max-w-[72px] truncate font-mono text-[8px] font-bold uppercase tracking-[0.06em] text-[#1a1917]/82">
              {stack.label}
            </span>
            <span className="font-mono text-[7.5px] tabular-nums text-[#1a1917]/55">
              {Math.round(stack.percent)}%
            </span>
          </div>
        );
      })}
    </div>
  );
}
