"use client";

import { useState } from "react";
import { motion } from "motion/react";
import { TiltCard } from "@/components/motion/tilt-card";
import { Counter } from "@/components/motion/counter";
import { Avatar } from "@/components/ui/avatar";
import { cn, formatNumber } from "@/lib/utils";

export const BENTO_PALETTE = ["#ef5d44", "#fcdd71", "#9fd5f7", "#151515", "#7a7974"] as const;

export interface BentoSummaryProps {
  year: number;
  username: string;
  name?: string | null;
  avatarUrl?: string | null;
  badgeText: string;
  primaryLabel: string;
  primaryValue: number | null;
  monthlyTotals: number[];
  streakDays: number | null;
  bestMonth: string | null;
  bestDay: string | null;
  activeDays: number | null;
  archetypeLabel: string;
  languages: { name: string; percent: number }[];
  heatmapLevels: number[];
  footerText?: string;
  compact?: boolean;
  previewBadge?: string;
}

const SPRING = { type: "spring" as const, stiffness: 280, damping: 25, mass: 0.72 };

/** Warm-paper museum archive summary composed of red, yellow, blue, cream, and dark grain tiles. */
export function BentoSummary({
  year,
  username,
  name,
  avatarUrl,
  badgeText,
  primaryLabel,
  primaryValue,
  monthlyTotals,
  streakDays,
  bestMonth,
  bestDay,
  activeDays,
  archetypeLabel,
  languages,
  heatmapLevels,
  footerText = "GitHub Wrapped",
  compact = false,
  previewBadge,
}: BentoSummaryProps) {
  const [hoveredLang, setHoveredLang] = useState<string | null>(null);

  const safeMonthly = monthlyTotals.length === 12 ? monthlyTotals : Array.from({ length: 12 }, (_, i) => monthlyTotals[i] ?? 0);
  const maxMonth = Math.max(1, ...safeMonthly);
  const peakIndex = safeMonthly.every((v) => v === 0) ? -1 : safeMonthly.indexOf(Math.max(...safeMonthly));

  const topLangs = languages.slice(0, 5);
  const topLangName = topLangs[0]?.name ?? "Code";

  const anim = (delay: number) => ({
    initial: { opacity: 0, y: 16, scale: 0.96 },
    animate: { opacity: 1, y: 0, scale: 1 },
    transition: { ...SPRING, delay },
  });

  return (
    <div
      className={cn(
        "surface-panel relative overflow-hidden",
        compact ? "p-5 sm:p-6" : "p-6 sm:p-8 lg:p-9",
      )}
    >
      {previewBadge ? (
        <div className="mb-4 flex items-center justify-between border-b border-[#0f0f0e]/[0.08] pb-3">
          <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-[#62615d]">
            Archive sheet &middot; {year}
          </span>
          <span className="rounded-full bg-[#e8e7e2] px-2.5 py-0.5 text-[10px] font-semibold text-[#0f0f0e]">
            {previewBadge}
          </span>
        </div>
      ) : null}

      <div className={cn("grid gap-5 lg:grid-cols-12 lg:items-stretch", compact ? "lg:gap-5" : "lg:gap-7")}>
        {/* Left Identity Column */}
        <div className="flex flex-col justify-between lg:col-span-4">
          <div>
            <motion.div {...anim(0.02)} className="flex items-center gap-3">
              {avatarUrl ? (
                <Avatar
                  src={avatarUrl}
                  name={name ?? username}
                  sizes="96px"
                  preload
                  className={cn(
                    "shrink-0 rounded-[16px] bg-[#f9f6f1] ring-1 ring-[#0f0f0e]/12",
                    compact ? "size-12" : "size-16",
                  )}
                />
              ) : (
                <div
                  aria-hidden="true"
                  className={cn(
                    "flex shrink-0 items-center justify-center rounded-[16px] bg-[#0f0f0e] font-display font-black text-[#f5f4ef]",
                    compact ? "size-12 text-base" : "size-16 text-xl",
                  )}
                >
                  W
                </div>
              )}

              <span className="inline-flex items-center rounded-full bg-[#0f0f0e] px-3 py-1 text-[11px] font-semibold text-white">
                {badgeText}
              </span>
            </motion.div>

            <motion.div {...anim(0.08)} className={compact ? "mt-5" : "mt-7"}>
              <p
                className={cn(
                  "font-display font-black uppercase leading-[0.92] tracking-[-0.05em] text-[#0f0f0e]",
                  compact ? "text-3xl sm:text-4xl" : "text-[clamp(2.4rem,4.6vw,3.9rem)]",
                )}
              >
                {name ? name : "Overview"}
              </p>
              <p className={cn("font-mono text-[#62615d]", compact ? "mt-2 text-xs" : "mt-2.5 text-sm")}>
                @{username} &middot; {year}
              </p>
            </motion.div>
          </div>

          <motion.div {...anim(0.24)} className={compact ? "mt-6" : "mt-8"}>
            <div
              aria-hidden="true"
              className="grid gap-[3px]"
              style={{
                gridAutoFlow: "column",
                gridTemplateRows: "repeat(7, minmax(0, 1fr))",
                gridAutoColumns: "minmax(0, 1fr)",
              }}
            >
              {heatmapLevels.slice(0, compact ? 182 : 252).map((level, idx) => (
                <span
                  key={idx}
                  className={cn(
                    "aspect-square rounded-[3px]",
                    level === 0 && "bg-[#e9e6df]",
                    level === 1 && "bg-[#9fd5f7]",
                    level === 2 && "bg-[#5daee4]",
                    level === 3 && "bg-[#fcdd71]",
                    level >= 4 && "bg-[#ef5d44]",
                  )}
                />
              ))}
            </div>
            <div className="mt-3 flex items-center justify-between text-[11px] text-[#62615d]">
              <span className="font-semibold text-[#0f0f0e]">{footerText}</span>
              <span className="font-mono">{year}</span>
            </div>
          </motion.div>
        </div>

        {/* Right Solid Archival Tiles Grid */}
        <div className="flex flex-col gap-3 lg:col-span-8">
          <div className="grid gap-3 sm:grid-cols-12">
            <motion.div {...anim(0.1)} className="sm:col-span-7">
              <TiltCard maxTilt={3} glareColor="rgba(255,255,255,0.22)" className="h-full">
                <div className={cn("tile-red tile-grain flex h-full flex-col justify-between rounded-[22px]", compact ? "min-h-[11rem] p-5" : "min-h-[13.5rem] p-6")}>
                  <div className="relative z-10">
                    <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#0f0f0e]/70">{primaryLabel}</p>
                    <p className={cn("mt-1 font-display font-black leading-[0.88] tracking-[-0.055em] text-[#0f0f0e] tabular-nums", compact ? "text-5xl sm:text-6xl" : "text-[clamp(3.4rem,6.5vw,5.4rem)]")}>
                      {primaryValue === null ? <span className="font-normal opacity-35">—</span> : <Counter value={primaryValue} duration={1.3} />}
                    </p>
                  </div>
                  <div className={cn("relative z-10 mt-4 flex items-end gap-1.5", compact ? "h-10" : "h-14")} aria-hidden="true">
                    {safeMonthly.map((value, i) => {
                      const pct = Math.max(12, Math.round((value / maxMonth) * 100));
                      const isPeak = i === peakIndex;
                      return (
                        <motion.span
                          key={i}
                          className={cn("block flex-1 origin-bottom rounded-[3px]", isPeak ? "bg-[#0f0f0e]" : "bg-[#0f0f0e]/28")}
                          style={{ height: `${pct}%` }}
                          initial={{ scaleY: 0 }}
                          animate={{ scaleY: 1 }}
                          whileHover={{ scaleY: 1.15 }}
                          transition={{ duration: 0.55, delay: 0.18 + i * 0.03, ease: [0.16, 1, 0.3, 1] }}
                        />
                      );
                    })}
                  </div>
                </div>
              </TiltCard>
            </motion.div>

            <motion.div {...anim(0.16)} className="sm:col-span-5">
              <TiltCard maxTilt={3.5} glareColor="rgba(255,255,255,0.22)" className="h-full">
                <div className={cn("tile-yellow tile-grain flex h-full flex-col justify-between rounded-[22px]", compact ? "min-h-[11rem] p-5" : "min-h-[13.5rem] p-6")}>
                  <p className="relative z-10 text-[11px] font-bold uppercase tracking-[0.08em] text-[#0f0f0e]/70">Longest streak</p>
                  <div className="relative z-10 my-auto pt-2">
                    <p className={cn("font-display font-black leading-[0.88] tracking-[-0.055em] text-[#0f0f0e] tabular-nums", compact ? "text-5xl sm:text-6xl" : "text-[clamp(3.2rem,6vw,5rem)]")}>
                      {streakDays === null ? <span className="font-normal opacity-35">—</span> : <Counter value={streakDays} duration={1.25} />}
                    </p>
                    <p className="mt-2 text-xs font-semibold text-[#0f0f0e]/75">consecutive days</p>
                  </div>
                </div>
              </TiltCard>
            </motion.div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <motion.div {...anim(0.2)}>
              <div className={cn("tile-dark tile-grain flex h-full flex-col justify-between rounded-[22px]", compact ? "min-h-[6.25rem] p-4" : "min-h-[8rem] p-5")}>
                <p className="relative z-10 text-[10px] font-bold uppercase tracking-[0.08em] text-[#f5f4ef]/65">Peak month</p>
                <p className={cn("relative z-10 mt-3 font-display font-black uppercase leading-none tracking-[-0.04em] text-[#f5f4ef]", compact ? "text-2xl" : "text-3xl")}>
                  {bestMonth ?? <span className="font-normal opacity-35">—</span>}
                </p>
              </div>
            </motion.div>

            <motion.div {...anim(0.25)}>
              <div className={cn("tile-blue tile-grain flex h-full flex-col justify-between rounded-[22px]", compact ? "min-h-[6.25rem] p-4" : "min-h-[8rem] p-5")}>
                <p className="relative z-10 text-[10px] font-bold uppercase tracking-[0.08em] text-[#0f0f0e]/65">Peak weekday</p>
                <p className={cn("relative z-10 mt-3 font-display font-black uppercase leading-none tracking-[-0.04em] text-[#0f0f0e]", compact ? "text-2xl" : "text-3xl")}>
                  {bestDay ?? <span className="font-normal opacity-35">—</span>}
                </p>
              </div>
            </motion.div>

            <motion.div {...anim(0.3)}>
              <div className={cn("tile-cream tile-grain flex h-full flex-col justify-between rounded-[22px]", compact ? "min-h-[6.25rem] p-4" : "min-h-[8rem] p-5")}>
                <p className="relative z-10 text-[10px] font-bold uppercase tracking-[0.08em] text-[#62615d]">Active days</p>
                <p className={cn("relative z-10 mt-3 font-display font-black leading-none tracking-[-0.045em] text-[#0f0f0e] tabular-nums", compact ? "text-3xl" : "text-4xl")}>
                  {activeDays === null ? <span className="font-normal opacity-35">—</span> : <Counter value={activeDays} duration={1.2} />}
                </p>
              </div>
            </motion.div>
          </div>
        </div>
      </div>

      {/* Bottom Language Distribution Bar */}
      <motion.div {...anim(0.34)} className={cn("border-t border-[#0f0f0e]/[0.08]", compact ? "mt-5 pt-4" : "mt-7 pt-5")}>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#62615d]">Language share</span>
          <span className={cn("font-display font-extrabold uppercase tracking-[-0.02em] text-[#0f0f0e]", compact ? "text-xs sm:text-sm" : "text-sm sm:text-base")}>
            {topLangName} <span className="text-[#62615d]">&middot;</span>{" "}
            <span className="font-serif normal-case italic text-[#62615d]">{archetypeLabel}</span>
          </span>
        </div>

        <div className="mt-3 flex h-5 w-full overflow-hidden rounded-full bg-[#e8e7e2]">
          {topLangs.length === 0 ? (
            <div className="flex flex-1 items-center justify-center text-[10px] text-[#62615d]">
              No language breakdown available
            </div>
          ) : (
            topLangs.map((lang, idx) => {
              const color = BENTO_PALETTE[idx % BENTO_PALETTE.length]!;
              const isDimmed = hoveredLang !== null && hoveredLang !== lang.name;
              return (
                <motion.button
                  key={lang.name}
                  type="button"
                  onPointerEnter={() => setHoveredLang(lang.name)}
                  onPointerLeave={() => setHoveredLang(null)}
                  onFocus={() => setHoveredLang(lang.name)}
                  onBlur={() => setHoveredLang(null)}
                  aria-label={`${lang.name}: ${Math.round(lang.percent)}%`}
                  style={{ width: `${Math.max(4, lang.percent)}%`, backgroundColor: color, transformOrigin: "left center" }}
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1, opacity: isDimmed ? 0.3 : 1 }}
                  whileHover={{ scaleY: 1.12 }}
                  transition={{ scaleX: { duration: 0.7, delay: 0.38 + idx * 0.06, ease: [0.16, 1, 0.3, 1] }, opacity: { duration: 0.2 } }}
                  className="h-full shrink-0 focus-visible:outline-none"
                />
              );
            })
          )}
        </div>

        {topLangs.length > 0 ? (
          <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5">
            {topLangs.map((lang, idx) => {
              const color = BENTO_PALETTE[idx % BENTO_PALETTE.length]!;
              const isActive = hoveredLang === lang.name;
              return (
                <li
                  key={lang.name}
                  onPointerEnter={() => setHoveredLang(lang.name)}
                  onPointerLeave={() => setHoveredLang(null)}
                  className={cn("inline-flex items-center gap-2 text-xs transition-opacity", hoveredLang && !isActive ? "opacity-40" : "opacity-100")}
                >
                  <span className="size-2.5 shrink-0 rounded-[3px]" style={{ backgroundColor: color }} aria-hidden="true" />
                  <span className="font-medium text-[#0f0f0e]">{lang.name}</span>
                  <span className="font-mono text-[11px] tabular-nums text-[#62615d]">
                    {lang.percent < 1 ? "<1" : Math.round(lang.percent)}%
                  </span>
                </li>
              );
            })}
          </ul>
        ) : null}
      </motion.div>
    </div>
  );
}

export function formatContributionLabel(count: number | null): string {
  return count === null ? "—" : formatNumber(count);
}
