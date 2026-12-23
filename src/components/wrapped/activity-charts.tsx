"use client";

import type { HabitStats } from "@/lib/types";
import { cn, formatNumber, monthName } from "@/lib/utils";

export function MonthBars({
  totals,
  highlight,
  className,
  height = 160,
}: {
  totals: number[];
  highlight: number | null;
  className?: string;
  height?: number;
}) {
  const max = Math.max(1, ...totals);
  return (
    <div className={cn("w-full", className)}>
      <div className="flex items-end gap-1.5" style={{ height }}>
        {totals.map((value, index) => {
          const ratio = value / max;
          return (
            <div key={index} className="group flex h-full flex-1 flex-col justify-end">
              <span className="mb-1 hidden text-center font-mono text-[9px] tabular-nums text-bone/40 group-hover:block">
                {formatNumber(value)}
              </span>
              <div
                className={cn(
                  "w-full transition-[height,background-color] duration-700 ease-[var(--ease-out-expo)]",
                  index === highlight ? "bg-acid" : "bg-bone/18 group-hover:bg-bone/32",
                )}
                style={{ height: `${Math.max(2, ratio * 100)}%` }}
                title={`${monthName(index)}: ${formatNumber(value)} contributions`}
              />
            </div>
          );
        })}
      </div>
      <div className="mt-2 flex gap-1.5 border-t border-bone/10 pt-2">
        {totals.map((_, index) => (
          <span
            key={index}
            className={cn(
              "flex-1 text-center font-mono text-[9px] uppercase tracking-wider",
              index === highlight ? "text-acid" : "text-bone/30",
            )}
          >
            {monthName(index, "short").slice(0, 1)}
          </span>
        ))}
      </div>
    </div>
  );
}

export function WeekdayStrip({ totals, highlight }: { totals: number[]; highlight: number | null }) {
  const max = Math.max(1, ...totals);
  const labels = ["S", "M", "T", "W", "T", "F", "S"];
  return (
    <div className="grid grid-cols-7 gap-2">
      {totals.map((value, index) => (
        <div key={index} className="flex flex-col items-center gap-2">
          <div className="relative h-16 w-full overflow-hidden rounded-[2px] bg-bone/[0.06]">
            <div
              className={cn(
                "absolute inset-x-0 bottom-0 transition-[height] duration-700",
                index === highlight ? "bg-ember" : "bg-bone/25",
              )}
              style={{ height: `${Math.max(4, (value / max) * 100)}%` }}
            />
          </div>
          <span className={cn("font-mono text-[10px]", index === highlight ? "text-ember" : "text-bone/35")}>
            {labels[index]}
          </span>
        </div>
      ))}
    </div>
  );
}

function polar(cx: number, cy: number, radius: number, angle: number) {
  return { x: cx + radius * Math.cos(angle), y: cy + radius * Math.sin(angle) };
}

function arc(cx: number, cy: number, radius: number, startAngle: number, endAngle: number): string {
  const start = polar(cx, cy, radius, startAngle);
  const end = polar(cx, cy, radius, endAngle);
  const large = endAngle - startAngle > Math.PI ? 1 : 0;
  return `M ${start.x} ${start.y} A ${radius} ${radius} 0 ${large} 1 ${end.x} ${end.y}`;
}

export function HourDial({ habits, size = 300 }: { habits: HabitStats; size?: number }) {
  if (!habits.hours) {
    return (
      <div className="flex aspect-square w-full max-w-[300px] flex-col items-center justify-center gap-3 border border-bone/10 p-6 text-center">
        <span className="font-serif text-2xl italic text-bone/70">No hourly sample</span>
        <p className="text-xs leading-relaxed text-bone-dim">{habits.hourNote}</p>
      </div>
    );
  }

  const max = Math.max(1, ...habits.hours);
  const peak = habits.hours.indexOf(max);
  const cx = 80;
  const cy = 80;
  const radius = 58;

  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg viewBox="0 0 160 160" width={size} height={size} role="img" aria-label="Activity by hour of day, UTC">
        <circle cx={cx} cy={cy} r={radius} fill="none" stroke="rgba(241,238,228,0.06)" strokeWidth="10" />
        {habits.hours.map((value, hour) => {
          const start = (hour / 24) * Math.PI * 2 - Math.PI / 2 + 0.02;
          const end = ((hour + 1) / 24) * Math.PI * 2 - Math.PI / 2 - 0.02;
          const intensity = value / max;
          const isPeak = hour === peak;
          return (
            <path
              key={hour}
              d={arc(cx, cy, radius, start, end)}
              fill="none"
              stroke={isPeak ? "#ccff5e" : hour >= 22 || hour < 5 ? "#a08cff" : "rgba(241,238,228,0.28)"}
              strokeOpacity={isPeak ? 1 : 0.25 + intensity * 0.7}
              strokeWidth={isPeak ? 12 : 9}
              strokeLinecap="butt"
            >
              <title>{`${String(hour).padStart(2, "0")}:00 — ${formatNumber(value)} events`}</title>
            </path>
          );
        })}
        {[0, 6, 12, 18].map((hour) => {
          const angle = (hour / 24) * Math.PI * 2 - Math.PI / 2;
          const point = polar(cx, cy, 72, angle);
          return (
            <text
              key={hour}
              x={point.x}
              y={point.y}
              fill="rgba(241,238,228,0.35)"
              fontSize="5"
              fontFamily="var(--font-jetbrains), monospace"
              textAnchor="middle"
              dominantBaseline="middle"
            >
              {String(hour).padStart(2, "0")}
            </text>
          );
        })}
      </svg>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="font-mono text-[9px] uppercase tracking-[0.2em] text-bone/40">Peak hour</span>
        <span className="text-2xl font-medium tabular-nums">{String(peak).padStart(2, "0")}:00</span>
        <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-bone/35">UTC</span>
      </div>
    </div>
  );
}
