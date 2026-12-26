"use client";

import type { CSSProperties } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

function GiftDotMatrix() {
  const cols = 29;
  const rows = 15;
  const dots: { cx: number; cy: number; r: number; order: number | null }[] = [];

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const cx = 12 + col * 11.3;
      const cy = 12 + row * 13;

      const inBoxLeft = row >= 6 && row <= 12 && col >= 8 && col <= 13;
      const inBoxRight = row >= 6 && row <= 12 && col >= 15 && col <= 20;
      const inLidLeft = row >= 4 && row <= 5 && col >= 7 && col <= 13;
      const inLidRight = row >= 4 && row <= 5 && col >= 15 && col <= 21;
      const inBow =
        (row >= 1 && row <= 3 && col >= 9 && col <= 12 && !(row === 2 && col === 10)) ||
        (row >= 1 && row <= 3 && col >= 16 && col <= 19 && !(row === 2 && col === 18)) ||
        (row === 3 && col >= 13 && col <= 15);

      const heavy = inBoxLeft || inBoxRight || inLidLeft || inLidRight || inBow;
      dots.push({ cx, cy, r: heavy ? 4.35 : 1.35, order: heavy ? rows - row + Math.abs(col - 14) / 2 : null });
    }
  }

  return (
    <svg
      viewBox="0 0 340 210"
      className="h-auto w-full"
      style={{ mixBlendMode: "multiply" }}
      aria-hidden="true"
    >
      {dots.map((d, i) => (
        <circle
          key={i}
          cx={d.cx}
          cy={d.cy}
          r={d.r}
          fill="#181715"
          className={d.order === null ? undefined : "gift-dot"}
          style={d.order === null ? undefined : ({ "--i": d.order } as CSSProperties)}
        />
      ))}
    </svg>
  );
}

/** Stark, uncluttered Swiss poster card (`#f0dcc0`). */
export function EndPosterCard({ nextYear }: { nextYear: number }) {
  return (
    <aside
      aria-label="Next chapter in GitHub Wrapped"
      className="end-poster-card flex w-full max-w-[396px] flex-col justify-between text-[#181715] lg:h-[446px]"
    >
      <div className="flex items-start justify-between gap-4">
        <h2 className="font-grotesk text-[24px] font-semibold leading-[1.06] tracking-[-0.025em]">
          What Will You
          <br />
          Build Next?
        </h2>
        <p className="text-right font-grotesk text-[24px] font-semibold leading-[1.06] tracking-[-0.025em]">
          GitHub
          <br />
          {nextYear}
        </p>
      </div>

      <div className="my-auto flex items-center justify-center">
        <GiftDotMatrix />
      </div>

      <Link
        href="/"
        className="end-poster-start-btn flex w-full items-center justify-between"
      >
        <span>Wrap another handle</span>
        <ArrowRight className="start-btn-arrow size-4" aria-hidden="true" />
      </Link>
    </aside>
  );
}
