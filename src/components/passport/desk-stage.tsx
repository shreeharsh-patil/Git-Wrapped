"use client";

import { memo, useId, type ReactNode } from "react";
import { cn } from "@/lib/utils";

const COLS = 22;
const ROWS = 9;

const CuttingMat = memo(function CuttingMat({ label }: { label: string }) {
  return (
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
  );
});

const Canopy = memo(function Canopy({ shadowOnTop }: { shadowOnTop: boolean }) {
  const uid = useId();
  const leafShadeId = `${uid}-leaf-shade`;
  const leafShadeDeepId = `${uid}-leaf-shade-deep`;
  const leafClusterId = `${uid}-ai-leaf-cluster`;
  const sunDappleId = `${uid}-sun-dapple`;

  return (
    <>
      {/* Canopy Shadow Layer ABOVE the book (soft radial-gradient foliage: zero live blur, zero blend readback) */}
      <div
        aria-hidden="true"
        className={cn(
          "canopy-layer pointer-events-none fixed inset-0 overflow-hidden",
          shadowOnTop ? "z-[35]" : "z-[2]",
        )}
      >
        <svg
          viewBox="0 0 1440 900"
          preserveAspectRatio="xMidYMid slice"
          className="canopy-multiply absolute -inset-[6%] size-[112%]"
        >
          <defs>
            <radialGradient id={leafShadeId} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#081f11" stopOpacity="0.22" />
              <stop offset="52%" stopColor="#081f11" stopOpacity="0.14" />
              <stop offset="82%" stopColor="#081f11" stopOpacity="0.04" />
              <stop offset="100%" stopColor="#081f11" stopOpacity="0" />
            </radialGradient>
            <radialGradient id={leafShadeDeepId} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#06190d" stopOpacity="0.28" />
              <stop offset="48%" stopColor="#06190d" stopOpacity="0.18" />
              <stop offset="80%" stopColor="#06190d" stopOpacity="0.05" />
              <stop offset="100%" stopColor="#06190d" stopOpacity="0" />
            </radialGradient>
            <g id={leafClusterId}>
              <ellipse cx="0" cy="0" rx="88" ry="48" transform="rotate(-18)" fill={`url(#${leafShadeId})`} />
              <ellipse cx="64" cy="30" rx="78" ry="44" transform="rotate(24)" fill={`url(#${leafShadeId})`} />
              <ellipse cx="-52" cy="44" rx="70" ry="40" transform="rotate(-48)" fill={`url(#${leafShadeId})`} />
              <ellipse cx="26" cy="-54" rx="66" ry="38" transform="rotate(34)" fill={`url(#${leafShadeId})`} />
            </g>
          </defs>
          <use href={`#${leafClusterId}`} x="75" y="100" transform="scale(1.45)" />
          <use href={`#${leafClusterId}`} x="170" y="210" transform="rotate(24 170 210) scale(1.2)" />
          <ellipse cx="645" cy="380" rx="138" ry="76" transform="rotate(-26 645 380)" fill={`url(#${leafShadeDeepId})`} />
          <ellipse cx="725" cy="500" rx="116" ry="64" transform="rotate(14 725 500)" fill={`url(#${leafShadeId})`} />
          <ellipse cx="560" cy="535" rx="108" ry="60" transform="rotate(-38 560 535)" fill={`url(#${leafShadeId})`} />
          <ellipse cx="655" cy="650" rx="140" ry="78" transform="rotate(-12 655 650)" fill={`url(#${leafShadeDeepId})`} />
          <ellipse cx="765" cy="610" rx="96" ry="52" transform="rotate(28 765 610)" fill={`url(#${leafShadeId})`} />
          <ellipse cx="505" cy="690" rx="118" ry="62" transform="rotate(-22 505 690)" fill={`url(#${leafShadeId})`} />
          <use href={`#${leafClusterId}`} x="890" y="540" transform="rotate(-15 890 540) scale(1.4)" />
          <ellipse cx="1290" cy="700" rx="205" ry="110" transform="rotate(-24 1290 700)" fill={`url(#${leafShadeDeepId})`} />
          <ellipse cx="1360" cy="180" rx="185" ry="96" transform="rotate(18 1360 180)" fill={`url(#${leafShadeDeepId})`} />
          <ellipse cx="1180" cy="240" rx="140" ry="76" transform="rotate(-32 1180 240)" fill={`url(#${leafShadeId})`} />
          <ellipse cx="980" cy="130" rx="132" ry="68" transform="rotate(10 980 130)" fill={`url(#${leafShadeId})`} />
          <ellipse cx="140" cy="790" rx="215" ry="102" transform="rotate(16 140 790)" fill={`url(#${leafShadeDeepId})`} />
          <ellipse cx="320" cy="840" rx="165" ry="78" transform="rotate(-14 320 840)" fill={`url(#${leafShadeId})`} />
        </svg>
      </div>

      {/* Canopy Sun Dapple Layer ABOVE the book (soft warm radial dapples: zero live blur, zero blend readback) */}
      <div
        aria-hidden="true"
        className={cn(
          "canopy-layer pointer-events-none fixed inset-0 overflow-hidden",
          shadowOnTop ? "z-[36]" : "z-[3]",
        )}
      >
        <svg
          viewBox="0 0 1440 900"
          preserveAspectRatio="xMidYMid slice"
          className="canopy-softlight absolute -inset-[5%] size-[110%]"
        >
          <defs>
            <radialGradient id={sunDappleId} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#fff8d6" stopOpacity="0.16" />
              <stop offset="50%" stopColor="#fff8d6" stopOpacity="0.08" />
              <stop offset="100%" stopColor="#fff8d6" stopOpacity="0" />
            </radialGradient>
          </defs>
          <ellipse cx="520" cy="280" rx="190" ry="112" transform="rotate(-18 520 280)" fill={`url(#${sunDappleId})`} />
          <ellipse cx="860" cy="400" rx="215" ry="125" transform="rotate(12 860 400)" fill={`url(#${sunDappleId})`} />
          <ellipse cx="700" cy="680" rx="185" ry="96" transform="rotate(-14 700 680)" fill={`url(#${sunDappleId})`} />
          <ellipse cx="1150" cy="310" rx="158" ry="88" transform="rotate(22 1150 310)" fill={`url(#${sunDappleId})`} />
        </svg>
      </div>
    </>
  );
});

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
      <CuttingMat label={label} />

      {/* Main Content Layer (z-10) */}
      <div className="relative z-10 min-h-svh w-full">{children}</div>

      <Canopy shadowOnTop={shadowOnTop} />
    </div>
  );
}
