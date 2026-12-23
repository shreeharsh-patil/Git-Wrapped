"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Logo } from "@/components/ui/logo";

const STAGES = [
  { at: 0, message: "Connecting to GitHub..." },
  { at: 18, message: "Reading contribution calendar..." },
  { at: 40, message: "Analyzing repositories and languages..." },
  { at: 64, message: "Computing activity score and profile..." },
  { at: 82, message: "Composing your archival report..." },
] as const;

const COLORS = ["#ef5d44", "#fcdd71", "#9fd5f7", "#151515"];

/** Warm-paper museum loading screen shown while real GitHub data loads. */
export function LoadingScreen({ id = "main" }: { id?: string | null }) {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    const started = performance.now();
    const timer = window.setInterval(() => setElapsed(performance.now() - started), 80);
    return () => window.clearInterval(timer);
  }, []);

  const progress = Math.min(96, Math.round((1 - Math.exp(-elapsed / 4800)) * 100));
  const stage = [...STAGES].reverse().find((item) => progress >= item.at) ?? STAGES[0];

  return (
    <main
      id={id ?? undefined}
      aria-busy="true"
      aria-label="Loading your GitHub Wrapped"
      className="flex min-h-svh flex-col bg-[#f5f4ef] px-6 py-8 text-[#0f0f0e]"
    >
      <header className="shell flex items-center justify-between">
        <Logo />
        <span className="rounded-full border border-[#0f0f0e]/15 bg-white px-3 py-1 font-mono text-[11px] text-[#62615d]">
          Live fetch
        </span>
      </header>

      <div className="shell my-auto flex flex-1 flex-col items-center justify-center py-16 text-center">
        <div className="flex gap-2.5" aria-hidden="true">
          {COLORS.map((color, i) => (
            <motion.span
              key={color}
              className="size-8 rounded-[10px] sm:size-10"
              style={{ backgroundColor: color }}
              animate={{ y: [0, -10, 0] }}
              transition={{ duration: 0.95, repeat: Infinity, delay: i * 0.12, ease: "easeInOut" }}
            />
          ))}
        </div>

        <h1 className="mt-8 font-display text-[clamp(2.2rem,5vw,3.8rem)] font-black uppercase leading-[0.95] tracking-[-0.05em]">
          Compiling your archive
        </h1>

        <div className="mt-4 min-h-[1.5rem]">
          <AnimatePresence mode="wait" initial={false}>
            <motion.p
              key={stage.message}
              role="status"
              aria-live="polite"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              className="text-sm text-[#62615d]"
            >
              {stage.message}
            </motion.p>
          </AnimatePresence>
        </div>

        <div className="mt-7 w-full max-w-sm">
          <div className="h-2 w-full overflow-hidden rounded-full bg-[#e8e7e2]">
            <div className="loading-progress h-full rounded-full" style={{ width: `${Math.max(4, progress)}%` }} />
          </div>
          <p className="mt-3 font-mono text-xl font-bold tabular-nums text-[#0f0f0e]">
            {String(progress).padStart(2, "0")}%
          </p>
        </div>
      </div>
    </main>
  );
}
