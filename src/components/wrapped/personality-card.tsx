"use client";

import { motion } from "motion/react";
import type { Personality, PersonalityAxis } from "@/lib/types";
import { cn } from "@/lib/utils";

function radarPoints(axes: PersonalityAxis[], radius: number, center: number): string {
  return axes
    .map((axis, index) => {
      const angle = (index / axes.length) * Math.PI * 2 - Math.PI / 2;
      const r = (Math.max(6, axis.value) / 100) * radius;
      return `${center + Math.cos(angle) * r},${center + Math.sin(angle) * r}`;
    })
    .join(" ");
}

export function PersonalityRadar({
  axes,
  size = 220,
  accent = "#4f8bff",
  showLabels = true,
}: {
  axes: PersonalityAxis[];
  size?: number;
  accent?: string;
  showLabels?: boolean;
}) {
  const center = 80;
  const radius = 52;
  const rings = [0.25, 0.5, 0.75, 1];

  return (
    <svg viewBox="0 0 160 160" width={size} height={size} aria-hidden="true">
      {rings.map((ring) => (
        <polygon
          key={ring}
          points={axes
            .map((_, index) => {
              const angle = (index / axes.length) * Math.PI * 2 - Math.PI / 2;
              return `${center + Math.cos(angle) * radius * ring},${center + Math.sin(angle) * radius * ring}`;
            })
            .join(" ")}
          fill="none"
          stroke="rgba(15,15,14,0.16)"
          strokeWidth="0.6"
        />
      ))}
      {axes.map((axis, index) => {
        const angle = (index / axes.length) * Math.PI * 2 - Math.PI / 2;
        return (
          <line
            key={axis.id}
            x1={center}
            y1={center}
            x2={center + Math.cos(angle) * radius}
            y2={center + Math.sin(angle) * radius}
            stroke="rgba(15,15,14,0.12)"
            strokeWidth="0.6"
          />
        );
      })}
      <motion.polygon
        points={radarPoints(axes, radius, center)}
        fill={accent}
        fillOpacity="0.16"
        stroke={accent}
        strokeWidth="1.2"
        initial={{ scale: 0.2, opacity: 0, rotate: -16 }}
        whileInView={{ scale: 1, opacity: 1, rotate: 0 }}
        viewport={{ once: true, amount: "some" }}
        transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
        style={{ transformOrigin: "80px 80px" }}
      />
      {axes.map((axis, index) => {
        const angle = (index / axes.length) * Math.PI * 2 - Math.PI / 2;
        const r = (Math.max(6, axis.value) / 100) * radius;
        return (
          <motion.circle
            key={axis.id}
            cx={center + Math.cos(angle) * r}
            cy={center + Math.sin(angle) * r}
            r="1.6"
            fill={accent}
            initial={{ scale: 0, opacity: 0 }}
            whileInView={{ scale: 1, opacity: 1 }}
            viewport={{ once: true, amount: "some" }}
            transition={{ duration: 0.4, delay: 0.35 + index * 0.07, ease: [0.16, 1, 0.3, 1] }}
            style={{ transformBox: "fill-box", transformOrigin: "center" }}
          />
        );
      })}
      {showLabels
        ? axes.map((axis, index) => {
            const angle = (index / axes.length) * Math.PI * 2 - Math.PI / 2;
            const x = center + Math.cos(angle) * (radius + 14);
            const y = center + Math.sin(angle) * (radius + 13);
            return (
              <text
                key={axis.id}
                x={x}
                y={y}
                fill="rgba(15,15,14,0.58)"
                fontSize="4.6"
                fontFamily="var(--font-jetbrains), monospace"
                textAnchor={Math.abs(Math.cos(angle)) < 0.2 ? "middle" : Math.cos(angle) > 0 ? "start" : "end"}
                dominantBaseline="middle"
                letterSpacing="0.4"
              >
                {axis.label.toUpperCase()}
              </text>
            );
          })
        : null}
    </svg>
  );
}

export function PersonalityCard({
  personality,
  name,
  login,
  year,
  className,
  compact = false,
}: {
  personality: Personality;
  name: string;
  login: string;
  year: number;
  className?: string;
  compact?: boolean;
}) {
  return (
    <article
      className={cn(
        "relative flex aspect-[3/4] w-full flex-col justify-between overflow-hidden rounded-[22px] border border-white/12 p-5 text-[#f5f4ef] sm:p-7",
        className,
      )}
      style={{
        background: `radial-gradient(120% 90% at 12% 0%, ${personality.accent}24 0%, transparent 55%), #151515`,
      }}
      aria-label={`${name}'s developer personality: ${personality.title}`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-16 top-16 size-64 rounded-full blur-[70px]"
        style={{ backgroundColor: personality.accent, opacity: 0.16 }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-6 bottom-0 h-px"
        style={{ background: `linear-gradient(90deg, transparent, ${personality.accent}, transparent)` }}
      />

      <div className="relative flex items-start justify-between gap-4">
        <div>
          <p className="font-mono text-[9px] uppercase tracking-[0.26em] text-[#f5f4ef]/55">Developer personality</p>
          <p className="mt-1 font-mono text-[9px] uppercase tracking-[0.18em] text-[#f5f4ef]/40">Class of {year}</p>
        </div>
        <span
          className="font-mono text-[9px] uppercase tracking-[0.18em]"
          style={{ color: personality.accent }}
        >
          {login}
        </span>
      </div>

      <div className="relative mt-6">
        <div className="flex items-center gap-2">
          <span className="size-1.5 rounded-full" style={{ backgroundColor: personality.accent }} />
          <span className="font-mono text-[9px] uppercase tracking-[0.2em] text-[#f5f4ef]/60">Signal locked</span>
        </div>
        <h3
          className={cn(
            "mt-3 font-serif italic leading-[0.92] tracking-[-0.02em] text-[#f5f4ef]",
            compact ? "text-[clamp(2rem,9vw,2.9rem)]" : "text-[clamp(2.4rem,5vw,4.4rem)]",
          )}
        >
          {personality.title}
        </h3>
        <p className="mt-4 max-w-[26ch] text-sm leading-relaxed text-[#f5f4ef]/75">{personality.tagline}</p>
      </div>

      <div className="relative mt-6 flex items-end justify-between gap-4">
        <div className="grid grid-cols-2 gap-x-6 gap-y-3">
          {personality.axes.slice(0, 4).map((axis) => (
            <div key={axis.id}>
              <div className="flex items-baseline gap-1.5">
                <span className="text-xl tabular-nums leading-none text-[#f5f4ef]">{axis.value}</span>
                <span className="font-mono text-[8px] uppercase tracking-[0.12em] text-[#f5f4ef]/40">/100</span>
              </div>
              <span className="mt-1 block font-mono text-[8px] uppercase tracking-[0.16em] text-[#f5f4ef]/50">
                {axis.label}
              </span>
            </div>
          ))}
        </div>
        <PersonalityRadar axes={personality.axes} size={compact ? 92 : 120} accent={personality.accent} showLabels={false} />
      </div>

      <div className="relative mt-5 flex items-center justify-between border-t border-white/12 pt-3">
        <span className="font-mono text-[8px] uppercase tracking-[0.18em] text-[#f5f4ef]/40">Wrapped / {year}</span>
        <span className="font-mono text-[8px] uppercase tracking-[0.18em] text-[#f5f4ef]/40">Deterministic from activity</span>
      </div>
    </article>
  );
}
