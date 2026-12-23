"use client";

import { useMemo, useRef } from "react";
import { motion, useInView } from "motion/react";
import type { WrappedData } from "@/lib/types";
import { ChapterShell, Note } from "@/components/wrapped/chapter-shell";
import { Counter } from "@/components/motion/counter";
import { computeWantedLevel } from "@/lib/wanted";
import { cn, formatNumber } from "@/lib/utils";

const STAR_PATH = "M24 2.5l6.6 14.4 15.7 1.7-11.7 10.6 3.3 15.5L24 36.4 10.1 44.7l3.3-15.5L1.7 18.6l15.7-1.7z";

function WantedStars({ stars }: { stars: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: "some" });
  return (
    <div ref={ref} className="flex items-center gap-1.5" role="img" aria-label={`${stars} out of 5 stars`}>
      {[0, 1, 2, 3, 4].map((index) => {
        const filled = index < stars;
        return (
          <svg
            key={index}
            viewBox="0 0 48 48"
            className={cn("h-9 w-9 sm:h-11 sm:w-11", inView && filled && "star-pop")}
            style={{ animationDelay: `${90 + index * 90}ms`, opacity: filled ? 1 : 0.2 }}
            aria-hidden="true"
          >
            <path
              d={STAR_PATH}
              fill={filled ? "#0f0f0e" : "none"}
              stroke="#0f0f0e"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
          </svg>
        );
      })}
    </div>
  );
}

/** Chapter 06 — transparent, weighted five-signal activity score. */
export function ChapterWanted({ data }: { data: WrappedData }) {
  const wanted = useMemo(() => computeWantedLevel(data), [data]);

  return (
    <ChapterShell index={6} label="Activity Score">
      <div className="grid gap-8 lg:grid-cols-12 lg:items-center lg:gap-10">
        <div className="lg:col-span-5">
          <h3 className="display-lg text-[#0f0f0e]">Activity score</h3>

          <div className="wanted-poster mt-6 p-7 sm:p-9">
            <div className="relative z-10 text-center">
              <p className="text-xs font-semibold text-[#0f0f0e]/70">Composite score, {data.year}</p>
              <p className="mt-3 flex items-baseline justify-center gap-1.5 font-display text-[clamp(3.2rem,5.6vw,4.6rem)] font-black leading-none tracking-[-0.05em] tabular-nums text-[#0f0f0e]">
                <Counter value={wanted.score} duration={0.7} />
                <span className="font-mono text-lg font-medium text-[#0f0f0e]/50">/100</span>
              </p>
              <div className="mt-5 flex justify-center">
                <WantedStars stars={wanted.stars} />
              </div>
              <p className="mt-5 inline-flex rounded-full bg-[#0f0f0e] px-4 py-1 text-xs font-semibold text-white">
                {wanted.levelLabel}
              </p>
              <div className="mx-auto mt-6 flex max-w-xs items-center justify-between border-t border-[#0f0f0e]/15 pt-4 text-left">
                <div>
                  <p className="text-[11px] text-[#0f0f0e]/60">Account</p>
                  <p className="mt-0.5 truncate font-mono text-xs font-semibold text-[#0f0f0e]">@{data.profile.login}</p>
                </div>
                <div className="text-right">
                  <p className="text-[11px] text-[#0f0f0e]/60">Rating</p>
                  <p className="mt-0.5 font-mono text-xs font-semibold text-[#0f0f0e]">{wanted.stars} / 5</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7">
          <div className="surface-panel p-6 sm:p-7">
            <div className="flex items-baseline justify-between border-b border-[#0f0f0e]/10 pb-4">
              <p className="text-sm font-semibold text-[#0f0f0e]">Weighted criteria</p>
              <span className="font-mono text-xs font-semibold tabular-nums text-[#62615d]">{wanted.score}/100</span>
            </div>

            <ul className="mt-2">
              {wanted.criteria.map((criterion, index) => {
                const available = criterion.score !== null;
                return (
                  <li key={criterion.id} className="border-b border-[#0f0f0e]/[0.08] py-3.5 last:border-b-0">
                    <div className="grid grid-cols-[1fr_auto_auto] items-baseline gap-x-4">
                      <span className="text-sm font-semibold text-[#0f0f0e]">{criterion.label}</span>
                      <span className="font-mono text-[11px] text-[#62615d]">{Math.round(criterion.weight * 100)}%</span>
                      <span className="min-w-[2.75rem] text-right font-mono text-sm font-semibold tabular-nums text-[#0f0f0e]">
                        {available ? `${criterion.score}` : "N/A"}
                      </span>
                    </div>
                    <div className="mt-2 h-[5px] overflow-hidden rounded-full bg-[#0f0f0e]/[0.08]">
                      {available ? (
                        <motion.span
                          className="block h-full origin-left rounded-full bg-[#0f0f0e]"
                          style={{ width: `${Math.max(2, criterion.score ?? 0)}%` }}
                          initial={{ scaleX: 0 }}
                          whileInView={{ scaleX: 1 }}
                          viewport={{ once: true, amount: "some" }}
                          transition={{ duration: 0.7, delay: index * 0.06, ease: [0.16, 1, 0.3, 1] }}
                        />
                      ) : null}
                    </div>
                    <p className="mt-1.5 text-xs text-[#62615d]">{criterion.detail}</p>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-baseline justify-between gap-4 border-t border-[#0f0f0e]/10 pt-5">
        <Note>{wanted.disclaimer}</Note>
        <p className="font-mono text-xs text-[#62615d]">
          {formatNumber(data.profile.followers)} followers, {formatNumber(data.contributions?.activeDays ?? 0)} active days
        </p>
      </div>
    </ChapterShell>
  );
}
