"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const COLS = 22;
const ROWS = 9;

/**
 * Pixel-faithful reproduction of Google AI Studio's stacked cutting-mat stage:
 * - z-0  : Self-healing green mat (#287c54 → #329565 → #53a97f), 22×9 grid,
 *          sub-millimeter border ticks, '+' crosshairs at intersections,
 *          faint corner-to-corner diagonal X guide lines, bottom-left watermark.
 * - z-10 : Book / page content.
 * - z-35 : Drifting multiply leaf-canopy shadow ABOVE the book pages.
 * - z-36 : Drifting soft-light sunlit leaf dapple ABOVE the book pages.
 */
export function DeskStage({
  children,
  className,
  label = "GITHUB WRAPPED",
  shadowOnTop = true,
}: {
  children: ReactNode;
  className?: string;
  label?: string;
  shadowOnTop?: boolean;
}) {
  return (
    <div
      className={cn(
        "cutting-mat-bg cutting-mat-grain relative min-h-svh w-full overflow-x-clip",
        className,
      )}
    >
      {/* Cutting Mat Ruler Grid (z-0) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[1] flex items-center justify-center p-4 sm:p-8 lg:px-14 lg:py-10"
      >
        <div className="relative h-full max-h-[820px] w-full max-w-[1620px]">
          <svg
            viewBox="0 0 2200 900"
            preserveAspectRatio="none"
            className="absolute inset-0 size-full"
          >
            {/* Corner-to-corner faint diagonal X guide lines */}
            <line x1="0" y1="0" x2="2200" y2="900" stroke="rgba(255,255,255,0.1)" strokeWidth="1" />
            <line x1="2200" y1="0" x2="0" y2="900" stroke="rgba(255,255,255,0.1)" strokeWidth="1" />

            {/* Gridlines */}
            {Array.from({ length: COLS + 1 }, (_, i) => (
              <line
                key={`v-${i}`}
                x1={i * 100}
                y1={0}
                x2={i * 100}
                y2={900}
                stroke="rgba(255,255,255,0.2)"
                strokeWidth="1"
              />
            ))}
            {Array.from({ length: ROWS + 1 }, (_, i) => (
              <line
                key={`h-${i}`}
                x1={0}
                y1={i * 100}
                x2={2200}
                y2={i * 100}
                stroke="rgba(255,255,255,0.2)"
                strokeWidth="1"
              />
            ))}

            {/* Tiny '+' crosshairs at major intersections */}
            {Array.from({ length: ROWS - 1 }, (_, r) =>
              Array.from({ length: COLS - 1 }, (_, c) => {
                const cx = (c + 1) * 100;
                const cy = (r + 1) * 100;
                return (
                  <g key={`x-${r}-${c}`} stroke="rgba(255,255,255,0.45)" strokeWidth="1">
                    <line x1={cx - 4} y1={cy} x2={cx + 4} y2={cy} />
                    <line x1={cx} y1={cy - 4} x2={cx} y2={cy + 4} />
                  </g>
                );
              }),
            )}

            {/* Outer crisp mat frame */}
            <rect
              x="0.5"
              y="0.5"
              width="2199"
              height="899"
              fill="none"
              stroke="rgba(255,255,255,0.46)"
              strokeWidth="1.8"
            />

            {/* Millimeter sub-tick marks along all 4 outer edges */}
            {Array.from({ length: COLS * 10 + 1 }, (_, i) => {
              const x = i * 10;
              const h = i % 10 === 0 ? 12 : i % 5 === 0 ? 8 : 5;
              return (
                <g key={`tb-${i}`} stroke="rgba(255,255,255,0.42)" strokeWidth={i % 5 === 0 ? "1" : "0.7"}>
                  <line x1={x} y1={-h} x2={x} y2={0} />
                  <line x1={x} y1={900} x2={x} y2={900 + h} />
                </g>
              );
            })}
            {Array.from({ length: ROWS * 10 + 1 }, (_, i) => {
              const y = i * 10;
              const w = i % 10 === 0 ? 12 : i % 5 === 0 ? 8 : 5;
              return (
                <g key={`lr-${i}`} stroke="rgba(255,255,255,0.42)" strokeWidth={i % 5 === 0 ? "1" : "0.7"}>
                  <line x1={-w} y1={y} x2={0} y2={y} />
                  <line x1={2200} y1={y} x2={2200 + w} y2={y} />
                </g>
              );
            })}
          </svg>

          {/* Numbered margins 1..22 and 1..9 */}
          <div
            className="absolute -top-6 inset-x-0 hidden text-center font-mono text-[10px] font-normal text-white/62 sm:grid"
            style={{ gridTemplateColumns: `repeat(${COLS}, minmax(0, 1fr))` }}
          >
            {Array.from({ length: COLS }, (_, i) => (
              <span key={i}>{i + 1}</span>
            ))}
          </div>
          <div
            className="absolute -bottom-6 inset-x-0 hidden text-center font-mono text-[10px] font-normal text-white/62 sm:grid"
            style={{ gridTemplateColumns: `repeat(${COLS}, minmax(0, 1fr))` }}
          >
            {Array.from({ length: COLS }, (_, i) => (
              <span key={i}>{i + 1}</span>
            ))}
          </div>
          <div className="absolute -left-5 inset-y-0 hidden flex-col justify-around font-mono text-[10px] font-normal text-white/62 sm:flex">
            {Array.from({ length: ROWS }, (_, i) => (
              <span key={i} className="leading-none">{i + 1}</span>
            ))}
          </div>
          <div className="absolute -right-5 inset-y-0 hidden flex-col justify-around font-mono text-[10px] font-normal text-white/62 sm:flex">
            {Array.from({ length: ROWS }, (_, i) => (
              <span key={i} className="leading-none">{i + 1}</span>
            ))}
          </div>

          {/* Bottom-left mat watermark below 1..3 */}
          <span className="absolute -bottom-8 left-0 hidden font-sans text-[10.5px] font-semibold uppercase tracking-[0.14em] text-white/50 sm:block">
            {label}
          </span>
        </div>
      </div>

      {/* Main Content Layer (z-10) */}
      <div className="relative z-10 min-h-svh w-full">{children}</div>

      {/* Canopy Multiply Shadow Layer ABOVE the book (matches z-canopy blend-multiply) */}
      <div
        aria-hidden="true"
        className={cn(
          "pointer-events-none fixed inset-0 overflow-hidden",
          shadowOnTop ? "z-[35]" : "z-[2]",
        )}
        style={{ mixBlendMode: "multiply" }}
      >
        <svg
          viewBox="0 0 1440 900"
          preserveAspectRatio="xMidYMid slice"
          className="canopy-multiply absolute -inset-[6%] size-[112%]"
          style={{ filter: "blur(20px)", opacity: 0.34 }}
        >
          <defs>
            <g id="ai-leaf-cluster">
              <ellipse cx="0" cy="0" rx="56" ry="27" transform="rotate(-18)" />
              <ellipse cx="46" cy="24" rx="50" ry="25" transform="rotate(24)" />
              <ellipse cx="-38" cy="34" rx="44" ry="22" transform="rotate(-48)" />
              <ellipse cx="18" cy="-40" rx="42" ry="21" transform="rotate(34)" />
            </g>
          </defs>
          <g fill="#0c2615">
            <use href="#ai-leaf-cluster" x="75" y="100" transform="scale(1.45)" />
            <use href="#ai-leaf-cluster" x="170" y="210" transform="rotate(24 170 210) scale(1.2)" />
            <path d="M 650 220 Q 720 390 615 560 T 760 880" stroke="#0c2615" strokeWidth="14" fill="none" strokeLinecap="round" />
            <ellipse cx="645" cy="380" rx="90" ry="44" transform="rotate(-26 645 380)" />
            <ellipse cx="725" cy="500" rx="76" ry="38" transform="rotate(14 725 500)" />
            <ellipse cx="560" cy="535" rx="68" ry="34" transform="rotate(-38 560 535)" />
            <ellipse cx="655" cy="650" rx="92" ry="46" transform="rotate(-12 655 650)" />
            <ellipse cx="765" cy="610" rx="62" ry="30" transform="rotate(28 765 610)" />
            <ellipse cx="505" cy="690" rx="78" ry="36" transform="rotate(-22 505 690)" />
            <use href="#ai-leaf-cluster" x="890" y="540" transform="rotate(-15 890 540) scale(1.4)" />
            <ellipse cx="1290" cy="700" rx="140" ry="70" transform="rotate(-24 1290 700)" />
            <ellipse cx="1360" cy="180" rx="125" ry="60" transform="rotate(18 1360 180)" />
            <ellipse cx="1180" cy="240" rx="95" ry="46" transform="rotate(-32 1180 240)" />
            <ellipse cx="980" cy="130" rx="88" ry="40" transform="rotate(10 980 130)" />
            <ellipse cx="140" cy="790" rx="150" ry="64" transform="rotate(16 140 790)" />
            <ellipse cx="320" cy="840" rx="110" ry="46" transform="rotate(-14 320 840)" />
          </g>
        </svg>
      </div>

      {/* Canopy Soft-Light Sun Dapple Layer ABOVE the book (matches z-canopy blend-soft-light) */}
      <div
        aria-hidden="true"
        className={cn(
          "pointer-events-none fixed inset-0 overflow-hidden",
          shadowOnTop ? "z-[36]" : "z-[3]",
        )}
        style={{ mixBlendMode: "soft-light" }}
      >
        <svg
          viewBox="0 0 1440 900"
          preserveAspectRatio="xMidYMid slice"
          className="canopy-softlight absolute -inset-[5%] size-[110%]"
          style={{ filter: "blur(26px)", opacity: 0.42 }}
        >
          <g fill="#fff8d6">
            <ellipse cx="520" cy="280" rx="120" ry="65" transform="rotate(-18 520 280)" />
            <ellipse cx="860" cy="400" rx="135" ry="74" transform="rotate(12 860 400)" />
            <ellipse cx="700" cy="680" rx="115" ry="52" transform="rotate(-14 700 680)" />
            <ellipse cx="1150" cy="310" rx="96" ry="48" transform="rotate(22 1150 310)" />
          </g>
        </svg>
      </div>
    </div>
  );
}
