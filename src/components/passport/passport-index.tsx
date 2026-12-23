"use client";

import { useEffect, useRef } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, X } from "lucide-react";
import type { WrappedData } from "@/lib/types";
import { PASSPORT_PAGES } from "@/lib/chapters";
import { cn, formatNumber } from "@/lib/utils";

function pageStat(index: number, data: WrappedData): string {
  switch (index) {
    case 0: return `${data.year} leather cover`;
    case 1: return data.contributions ? `${formatNumber(data.contributions.activeDays)} active days` : "12 months stamped";
    case 2: return `${formatNumber(data.repos.createdCount || data.repos.activeCount)} repos + The Wall`;
    case 3: return data.contributions ? `${formatNumber(data.contributions.total)} total contribs` : "Marathon bib";
    case 4: return `${formatNumber(data.languages.reposAnalyzed)} repos · visas`;
    case 5: return data.contributions?.longestStreak ? `${data.contributions.longestStreak.length}-day streak` : "Peak clock";
    case 6: return `Exit ${data.year} & gold seal`;
    case 7: return `Next chapter ${data.year + 1}`;
    default: return "";
  }
}

export function PassportIndex({
  open,
  activePage,
  onClose,
  onGoTo,
  data,
}: {
  open: boolean;
  activePage: number;
  onClose: () => void;
  onGoTo: (page: number) => void;
  data: WrappedData;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const raf = requestAnimationFrame(() => closeRef.current?.focus());
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onKey);
      prev?.focus?.();
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="passport-index-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[90] overflow-y-auto bg-[#14251a]/75 p-4 backdrop-blur-md sm:p-8"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            initial={{ opacity: 0, y: 14, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98 }}
            transition={{ duration: 0.24, ease: [0.23, 1, 0.32, 1] }}
            className="paper-cream mx-auto max-w-4xl overflow-hidden rounded-[18px] p-6 shadow-[0_32px_70px_-20px_rgba(0,0,0,0.65)] sm:p-8"
          >
            <header className="relative z-10 flex items-start justify-between gap-4 border-b border-dashed border-[#1e1d1a]/20 pb-5">
              <div>
                <p className="font-mono text-[9.5px] uppercase tracking-[0.16em] text-[#68645c]">
                  Passport Contents &middot; @{data.profile.login} ({data.year})
                </p>
                <h2 id="passport-index-title" className="mt-1 font-display text-[32px] uppercase leading-none text-[#1e1d1a]">
                  All pages
                </h2>
              </div>
              <button
                ref={closeRef}
                type="button"
                onClick={onClose}
                aria-label="Close passport index"
                className="inline-flex size-9 shrink-0 items-center justify-center rounded-full border border-[#1e1d1a]/20 bg-white text-[#1e1d1a] transition-colors hover:bg-[#1e1d1a] hover:text-white"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </header>

            <div className="relative z-10 mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {PASSPORT_PAGES.map((page) => {
                const active = page.index === activePage;
                return (
                  <button
                    key={page.index}
                    type="button"
                    onClick={() => onGoTo(page.index)}
                    className={cn(
                      "group flex min-h-[116px] flex-col justify-between rounded-[12px] p-4 text-left transition-transform duration-200 hover:-translate-y-0.5",
                      active && "ring-2 ring-[#1e1d1a] ring-offset-2 ring-offset-[#f1ece2]",
                    )}
                    style={{ backgroundColor: page.accent, color: page.ink ?? "#1e1d1a" }}
                  >
                    <div className="flex w-full items-center justify-between">
                      <span className="font-mono text-[9.5px] font-bold tabular-nums opacity-80">
                        {String(page.index).padStart(2, "0")}
                      </span>
                      <ArrowUpRight className="size-3.5 opacity-60 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:opacity-100" aria-hidden="true" />
                    </div>
                    <div>
                      <p className="font-display text-[17px] uppercase leading-tight tracking-[0.02em]">
                        {page.title}
                      </p>
                      <p className="mt-1 font-mono text-[8px] opacity-80">
                        {pageStat(page.index, data)}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
