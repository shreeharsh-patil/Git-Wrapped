"use client";

import type { CSSProperties } from "react";
import type { WrappedData } from "@/lib/types";
import { PassportBadge, PerforatedEdge } from "@/components/passport/ephemera";
import { cn, formatDay, formatNumber, plural } from "@/lib/utils";

const FULL_DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const SHORT_DAYS = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"];

/** One wedge of the ring. Rounded, because trigonometry differs in the last digit between server and browser. */
function wedgePath(fromDeg: number, toDeg: number, rIn: number, rOut: number): string {
  const at = (r: number, deg: number) => {
    const rad = ((deg - 90) * Math.PI) / 180;
    return `${(80 + r * Math.cos(rad)).toFixed(2)} ${(80 + r * Math.sin(rad)).toFixed(2)}`;
  };
  return `M ${at(rIn, fromDeg)} L ${at(rOut, fromDeg)} A ${rOut} ${rOut} 0 0 1 ${at(rOut, toDeg)} L ${at(rIn, toDeg)} A ${rIn} ${rIn} 0 0 0 ${at(rIn, fromDeg)} Z`;
}

function MoonIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-3.5 text-white/80" fill="none" stroke="currentColor" strokeWidth="1.25" aria-hidden="true">
      <path d="M10.8 2.4a5.6 5.6 0 1 0 2.8 10.4A4.6 4.6 0 0 1 10.8 2.4Z" />
    </svg>
  );
}
function HorizonSunIcon({ down = false }: { down?: boolean }) {
  return (
    <svg viewBox="0 0 16 16" className="size-3.5 text-white/70" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" aria-hidden="true">
      <path d="M2.5 10.5h11" />
      <path d="M4.8 10.5a3.2 3.2 0 0 1 6.4 0" />
      <path d={down ? "M8 13.5V12" : "M8 3.2v1.8"} />
    </svg>
  );
}
function SunIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-3.5 text-white/80" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" aria-hidden="true">
      <circle cx="8" cy="8" r="2.6" />
      <path d="M8 2v1.4M8 12.6V14M2 8h1.4M12.6 8H14M3.8 3.8l1 1M11.2 11.2l1 1M12.2 3.8l-1 1M4.8 11.2l-1 1" />
    </svg>
  );
}

/**
 * Page 5 (`Nº 05 YOUR RHYTHM`):
 * - Uses 24-hour clock when live UTC event sample exists.
 * - Otherwise renders a real, honest 7-day radial cadence wheel (NO sad "NO SAMPLE" empty box!).
 */
export function RhythmLeftPage({ data }: { data: WrappedData }) {
  const { contributions, habits } = data;
  const peakDayIdx = habits.mostActiveWeekday;
  const peakDayName = peakDayIdx !== null ? FULL_DAYS[peakDayIdx]! : "Steady";

  const hasHours = Boolean(habits.hours && habits.hourSampleSize > 0);
  const peakWindow = (() => {
    if (!hasHours || !habits.hours) return null;
    let bestStart = 9;
    let bestSum = -1;
    for (let start = 0; start < 24; start++) {
      let sum = 0;
      for (let off = 0; off < 5; off++) sum += habits.hours[(start + off) % 24] ?? 0;
      if (sum > bestSum) {
        bestSum = sum;
        bestStart = start;
      }
    }
    const fmt = (h: number) => `${h % 12 === 0 ? 12 : h % 12}${h < 12 ? "AM" : "PM"}`;
    const period =
      bestStart >= 5 && bestStart < 12
        ? "mornings."
        : bestStart >= 12 && bestStart < 17
          ? "afternoons."
          : bestStart >= 17 && bestStart < 21
            ? "evenings."
            : "nights.";
    return { start: bestStart, label: `${fmt(bestStart)}-${fmt((bestStart + 5) % 24)}`, period };
  })();

  const orderedTotals = [1, 2, 3, 4, 5, 6, 0].map((d) => habits.weekdayTotals[d] ?? 0);
  const maxDayVal = Math.max(...orderedTotals, 1);

  const [intro, headlineLine1, headlineLine2] = peakWindow
    ? ["Your build sparked on", peakDayIdx !== null ? peakDayName : "Most", peakWindow.period]
    : peakDayIdx !== null
      ? ["Your build sparked on", `${peakDayName}s`, "carried you."]
      : contributions
        ? ["Your calendar stayed", "Quiet", "all year."]
        : ["Your calendar is", "Unavailable", "this time."];

  // Build radial wedges: 24-hour clock when hourly sample exists, else 7-day real cadence ring!
  const wedges =
    hasHours && habits.hours
      ? Array.from({ length: 24 }, (_, hour) => {
          const isPeak = peakWindow ? [0, 1, 2, 3, 4].some((o) => (peakWindow.start + o) % 24 === hour) : false;
          const count = habits.hours?.[hour] ?? 0;
          return {
            key: hour,
            d: wedgePath(hour * 15, (hour + 0.72) * 15, 43, 60),
            fill: isPeak ? "#f4cb46" : count > 0 ? "rgba(255,255,255,0.42)" : "rgba(255,255,255,0.14)",
          };
        })
      : orderedTotals.map((val, idx) => {
          const step = 360 / 7;
          const rOut = 48 + Math.round((val / maxDayVal) * 18);
          const isPeak = val === maxDayVal && val > 0;
          return {
            key: idx,
            d: wedgePath(idx * step + 3, (idx + 1) * step - 3, 42, rOut),
            fill: isPeak ? "#f4cb46" : val > 0 ? "rgba(255,255,255,0.44)" : "rgba(255,255,255,0.14)",
          };
        });

  const centerKicker = peakWindow ? "Peak UTC" : "Peak Day";
  const centerValue = peakWindow
    ? peakWindow.label
    : peakDayIdx !== null
      ? FULL_DAYS[peakDayIdx]!.slice(0, 3).toUpperCase()
      : `${data.year}`;

  return (
    <div className="paper-cobalt spine-gutter-left relative flex size-full flex-col justify-between overflow-hidden rounded-l-[14px] p-6 text-[#f3eee5] sm:p-7">
      <div className="relative z-10">
        <PassportBadge number="05" label="YOUR RHYTHM" tone="light" />

        <p className="mt-6 font-serif text-[16px] leading-none text-white/88">
          {intro}
        </p>
        <h2 className="mt-2 font-serif text-[clamp(2.4rem,4.4vw,3.2rem)] font-normal leading-[0.94] tracking-[-0.02em] text-white">
          {headlineLine1}
          <br />
          <span className="text-[#f4cb46]">{headlineLine2}</span>
        </h2>
      </div>

      {/* Radial cadence wheel with crisp monoline icons */}
      <div className="relative z-10 my-auto flex items-center justify-center pt-2">
        <div className="relative flex size-[204px] items-center justify-center sm:size-[220px]">
          {hasHours ? (
            <>
              <span className="absolute top-0"><MoonIcon /></span>
              <span className="absolute right-0"><HorizonSunIcon /></span>
              <span className="absolute bottom-0"><SunIcon /></span>
              <span className="absolute left-0"><HorizonSunIcon down /></span>
            </>
          ) : null}

          <svg viewBox="0 0 160 160" className="size-[172px] sm:size-[186px]" role="img" aria-label={peakWindow ? `Peak UTC activity window ${peakWindow.label}` : `Weekday cadence wheel peaking on ${centerValue}`}>
            <circle cx="80" cy="80" r="68" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="0.8" />
            {wedges.map((w) => (
              <path
                key={w.key}
                className="arrive-wedge"
                style={{ "--i": w.key, "--step": `${Math.round(480 / wedges.length)}ms` } as CSSProperties}
                d={w.d}
                fill={w.fill}
              />
            ))}
          </svg>

          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="font-mono text-[7px] font-bold uppercase tracking-[0.16em] text-white/70">
              {centerKicker}
            </span>
            <span className="mt-0.5 font-display text-[17px] leading-none tracking-[0.03em] text-[#f4cb46]">
              {centerValue}
            </span>
          </div>
        </div>
      </div>

      <p className="relative z-10 text-center font-mono text-[7.5px] tracking-[0.04em] text-white/58">
        {hasHours
          ? `UTC clock from ${plural(habits.hourSampleSize, "recent public event")}.`
          : contributions
            ? "Seven-day cadence across the calendar year."
            : "GitHub shared no contribution calendar."}
      </p>
    </div>
  );
}

export function RhythmRightPage({ data, active = true }: { data: WrappedData; active?: boolean }) {
  const { contributions, habits } = data;
  const streakLen = contributions?.longestStreak?.length ?? 0;
  const streak = contributions?.longestStreak ?? null;

  const orderedTotals = [1, 2, 3, 4, 5, 6, 0].map((d) => habits.weekdayTotals[d] ?? 0);
  const maxDayVal = Math.max(...orderedTotals, 0);
  const peakOrderedIdx = maxDayVal > 0 ? orderedTotals.indexOf(maxDayVal) : 0;

  return (
    <div className="paper-cream spine-gutter-right relative flex size-full flex-col justify-between overflow-visible rounded-r-[14px] p-6 sm:p-7">
      <PerforatedEdge text="GITHUB" className="absolute bottom-8 right-2 top-8 z-20" />

      <div className="relative z-10 flex h-full flex-col justify-between lg:pr-7">
        <div>
          <p className="font-serif text-[18px] leading-none text-[#1a1917]">
            Your longest streak
          </p>
          <p className="mt-3 font-display text-[clamp(4.2rem,7.8vw,5.8rem)] leading-[0.84] text-[#3c4fd6] tabular-nums">
            {contributions ? formatNumber(streakLen) : "—"}
          </p>
          <p className="mt-2 font-serif text-[18px] leading-none text-[#1a1917]">
            {streakLen === 1 ? "day in a row." : "days in a row."}
          </p>

          {/* Clean architectural streak span ruler */}
          <div className="mt-6 max-w-[230px]">
            <div className="flex items-center justify-between font-mono text-[7.5px] uppercase tracking-[0.12em] text-[#666159]">
              <span>{streak ? formatDay(streak.start, { month: "short", day: "numeric" }) : "No run"}</span>
              <span>{streak ? formatDay(streak.end, { month: "short", day: "numeric" }) : `${data.year}`}</span>
            </div>
            <div className="mt-1.5 flex h-[6px] items-center gap-[2px]">
              {Array.from({ length: 16 }, (_, i) => (
                <span
                  key={i}
                  className={cn(
                    "h-full flex-1 rounded-[1px] transition-opacity duration-300",
                    streakLen > 0 ? "bg-[#3c4fd6]" : "bg-[#1a1917]/12",
                  )}
                  style={
                    streakLen > 0
                      ? {
                          opacity: active ? 0.35 + (i / 15) * 0.65 : 0.14,
                          transitionDelay: active ? `${320 + i * 26}ms` : "0ms",
                        }
                      : undefined
                  }
                />
              ))}
            </div>
          </div>
        </div>

        {/* WHEN YOU BUILT 7 weekday bars (GPU scaleY rise from baseline on arrival) */}
        <div className="mt-6">
          <p className="font-mono text-[7.5px] uppercase tracking-[0.16em] text-[#666159]">
            When you built
          </p>
          <div className="mt-2.5 grid h-[74px] grid-cols-7 items-end gap-2">
            {orderedTotals.map((val, idx) => {
              const isPeak = idx === peakOrderedIdx && val > 0;
              const hPct = val > 0 ? Math.max(12, Math.round((val / maxDayVal) * 100)) : 4;
              return (
                <div key={SHORT_DAYS[idx]} className="flex h-full flex-col items-center justify-end gap-1">
                  <div className="flex w-full flex-1 items-end">
                    <div
                      className={cn(
                        "w-full origin-bottom rounded-[1.5px] transition-transform duration-[540ms] ease-[cubic-bezier(0.23,1,0.32,1)]",
                        isPeak ? "bg-[#3c4fd6]" : "bg-[#3c4fd6]/22",
                      )}
                      style={{
                        height: `${hPct}%`,
                        transform: `scaleY(${active ? 1 : 0.08})`,
                        transitionDelay: active ? `${360 + idx * 36}ms` : "0ms",
                      }}
                      title={`${SHORT_DAYS[idx]}: ${formatNumber(val)}`}
                    />
                  </div>
                  <span
                    className={cn(
                      "font-mono text-[7.5px] uppercase tracking-[0.06em]",
                      isPeak ? "font-bold text-[#3c4fd6]" : "text-[#666159]",
                    )}
                  >
                    {SHORT_DAYS[idx]}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
