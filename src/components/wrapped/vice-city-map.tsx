"use client";

import { useEffect, useRef } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, X } from "lucide-react";
import type { WrappedData } from "@/lib/types";
import { CHAPTERS } from "@/lib/chapters";
import { computeWantedLevel } from "@/lib/wanted";
import { formatNumber } from "@/lib/utils";

const TONES = [
  "bg-[#ef5d44] text-[#0f0f0e]",
  "bg-[#fcdd71] text-[#0f0f0e]",
  "bg-[#9fd5f7] text-[#0f0f0e]",
  "bg-[#151515] text-[#f5f4ef]",
  "bg-[#f9f6f1] text-[#0f0f0e] ring-1 ring-inset ring-[#e9e6df]",
] as const;

function chapterStat(index: number, data: WrappedData): string {
  switch (index) {
    case 1:
      return data.contributions ? `${formatNumber(data.contributions.total)} contributions` : "No public calendar";
    case 2:
      return data.impact.commits !== null ? `${formatNumber(data.impact.commits)} commits` : `${formatNumber(data.contributions?.activeDays ?? 0)} active days`;
    case 3:
      return `${formatNumber(data.repos.createdCount)} repos created`;
    case 4:
      return data.languages.slices[0] ? `${data.languages.slices[0].name} leads` : "No language data";
    case 5:
      return `${formatNumber(data.repos.totalPublic)} public repos`;
    case 6: {
      const score = computeWantedLevel(data);
      return `${score.score}/100 · ${score.stars}/5`;
    }
    case 7:
      return data.contributions?.longestStreak ? `${data.contributions.longestStreak.length}-day streak` : "Calendar view";
    case 8:
      return `${formatNumber(data.profile.followers)} followers`;
    case 9:
      return data.personality.title;
    case 10:
      return "Export PNG posters";
    default:
      return "";
  }
}

/** Clean Swiss-grid chapter index overlay replacing the cartoon island map. */
export function ViceCityMap({
  open,
  onClose,
  onGoTo,
  data,
}: {
  open: boolean;
  onClose: () => void;
  onGoTo: (chapter: number) => void;
  data: WrappedData;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    const focusFrame = requestAnimationFrame(() => closeRef.current?.focus());

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onCloseRef.current();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      cancelAnimationFrame(focusFrame);
      window.removeEventListener("keydown", onKey);
      previous?.focus?.();
    };
  }, [open]);

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          ref={dialogRef}
          className="fixed inset-0 z-[70] overflow-y-auto bg-[#f5f4ef]"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 10 }}
          transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="report-index-title"
        >
          <div className="shell flex min-h-full flex-col py-8">
            <header className="flex items-start justify-between gap-4 border-b border-[#0f0f0e]/12 pb-6">
              <div>
                <p className="text-xs font-medium text-[#62615d]">@{data.profile.login}, {data.year}</p>
                <h2 id="report-index-title" className="display-lg mt-2 text-[#0f0f0e]">
                  Report index
                </h2>
              </div>
              <button
                ref={closeRef}
                type="button"
                onClick={onClose}
                aria-label="Close report index"
                className="inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-[#0f0f0e]/15 bg-white text-[#0f0f0e] transition-colors hover:bg-[#0f0f0e] hover:text-white"
              >
                <X className="size-5" aria-hidden="true" />
              </button>
            </header>

            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              {CHAPTERS.map((chapter, idx) => (
                <motion.button
                  key={chapter.index}
                  type="button"
                  onClick={() => onGoTo(chapter.index)}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35, delay: idx * 0.025, ease: [0.16, 1, 0.3, 1] }}
                  className={`group flex min-h-[11rem] flex-col justify-between rounded-[20px] p-5 text-left transition-transform duration-200 hover:-translate-y-0.5 ${TONES[idx % TONES.length]}`}
                >
                  <div className="flex w-full items-center justify-between">
                    <span className="font-mono text-xs font-semibold tabular-nums opacity-70">
                      {String(chapter.index).padStart(2, "0")}
                    </span>
                    <ArrowUpRight
                      className="size-4 opacity-50 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:opacity-100"
                      aria-hidden="true"
                    />
                  </div>
                  <div>
                    <p className="font-display text-lg font-extrabold uppercase leading-tight tracking-[-0.03em]">
                      {chapter.title}
                    </p>
                    <p className="mt-2 text-xs font-medium opacity-75">
                      {chapterStat(chapter.index, data)}
                    </p>
                  </div>
                </motion.button>
              ))}
            </div>
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
