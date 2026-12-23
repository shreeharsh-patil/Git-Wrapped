"use client";

import { useEffect, useRef, useState } from "react";
import { useInView } from "motion/react";
import type { LanguageSlice } from "@/lib/types";
import { cn, formatCompact, formatPercent } from "@/lib/utils";

const RADIUS = 62;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export function LanguageWheel({
  slices,
  className,
  size = 260,
}: {
  slices: LanguageSlice[];
  className?: string;
  size?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: "some" });
  const [active, setActive] = useState(0);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (inView) {
      const id = window.setTimeout(() => setReady(true), 60);
      return () => window.clearTimeout(id);
    }
  }, [inView]);

  if (slices.length === 0) {
    return (
      <div className={cn("flex flex-col items-start gap-3", className)}>
        <p className="font-serif text-3xl italic text-bone/70">No language data.</p>
        <p className="max-w-sm text-sm leading-relaxed text-bone-dim">
          GitHub didn&apos;t expose language breakdowns for the repositories analysed this year.
        </p>
      </div>
    );
  }

  const current = slices[Math.min(active, slices.length - 1)]!;
  const segments = slices.reduce<{ slice: LanguageSlice; length: number; offset: number }[]>((accumulator, slice) => {
    const previous = accumulator[accumulator.length - 1];
    const start = previous ? -previous.offset + previous.length : 0;
    const length = (slice.percent / 100) * CIRCUMFERENCE;
    accumulator.push({ slice, length, offset: -start });
    return accumulator;
  }, []);

  return (
    <div ref={ref} className={cn("flex flex-col gap-7 lg:flex-row lg:items-center lg:gap-12", className)}>
      <div className="relative shrink-0 self-center" style={{ width: size, height: size }}>
        <svg
          viewBox="0 0 160 160"
          width={size}
          height={size}
          role="img"
          aria-label={`Language share: ${slices.map((slice) => `${slice.name} ${formatPercent(slice.percent, 1)}`).join(", ")}`}
        >
          <circle cx="80" cy="80" r={RADIUS} fill="none" stroke="rgba(241,238,228,0.06)" strokeWidth="15" />
          {segments.map(({ slice, length, offset }, index) => {
            const isActive = index === active;
            return (
              <circle
                key={slice.name}
                cx="80"
                cy="80"
                r={RADIUS}
                fill="none"
                stroke={slice.color}
                strokeWidth={isActive ? 19 : 14}
                strokeDasharray={`${Math.max(0.5, length - 2.5)} ${CIRCUMFERENCE}`}
                strokeDashoffset={offset}
                transform="rotate(-90 80 80)"
                opacity={ready ? (isActive ? 1 : 0.72) : 0}
                style={{ transition: "stroke-width 300ms var(--ease-out-expo), opacity 700ms var(--ease-out-expo)" }}
                onPointerEnter={() => setActive(index)}
              />
            );
          })}
        </svg>

        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="font-mono text-[9px] uppercase tracking-[0.2em] text-bone/40">{current.name}</span>
          <span className="mt-1 text-4xl font-medium tracking-[-0.04em] tabular-nums">
            {current.percent < 1 ? "<1" : Math.round(current.percent)}
            <span className="text-xl text-bone-dim">%</span>
          </span>
          <span className="mt-1 font-mono text-[9px] uppercase tracking-[0.14em] text-bone/35">
            {formatCompact(current.value)} {current.unit === "bytes" ? "bytes" : "repos"}
          </span>
        </div>
      </div>

      <ul className="flex w-full min-w-0 flex-col" aria-label="Language breakdown">
        {slices.map((slice, index) => (
          <li key={slice.name}>
            <button
              type="button"
              onPointerEnter={() => setActive(index)}
              onFocus={() => setActive(index)}
              onClick={() => setActive(index)}
              aria-pressed={index === active}
              className={cn(
                "group flex w-full items-center gap-3 border-b border-bone/8 py-2.5 text-left transition-colors",
                index === active ? "text-bone" : "text-bone/65 hover:text-bone",
              )}
            >
              <span
                className="size-2 shrink-0 transition-transform duration-300 group-hover:scale-125"
                style={{ backgroundColor: slice.color }}
                aria-hidden="true"
              />
              <span className="min-w-0 flex-1 truncate text-sm">{slice.name}</span>
              <span className="font-mono text-[11px] tabular-nums text-bone-dim">{formatPercent(slice.percent, 1)}</span>
              <span className="w-14 text-right font-mono text-[10px] uppercase tracking-wider text-bone/30">
                {slice.repoCount} {slice.repoCount === 1 ? "repo" : "repos"}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
