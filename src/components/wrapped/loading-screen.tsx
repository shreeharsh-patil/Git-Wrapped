"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { DeskStage } from "@/components/passport/desk-stage";
import { Logo } from "@/components/ui/logo";

const STAGES = [
  { at: 0, message: "Connecting to GitHub..." },
  { at: 20, message: "Stamping monthly calendar..." },
  { at: 44, message: "Cataloging repositories and languages..." },
  { at: 68, message: "Printing earned postage stamps..." },
  { at: 84, message: "Binding your Developer Passport..." },
] as const;

export function LoadingScreen({ id = "main" }: { id?: string | null }) {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    const started = performance.now();
    const timer = window.setInterval(() => setElapsed(performance.now() - started), 80);
    return () => window.clearInterval(timer);
  }, []);

  const progress = Math.min(96, Math.round((1 - Math.exp(-elapsed / 4600)) * 100));
  const stage = [...STAGES].reverse().find((item) => progress >= item.at) ?? STAGES[0];

  return (
    <DeskStage label="GITHUB WRAPPED" shadowOnTop={false}>
      <main
        id={id ?? undefined}
        aria-busy="true"
        aria-label="Issuing your Developer Passport"
        className="flex min-h-svh flex-col px-6 py-6"
      >
        <header className="shell flex items-center justify-between">
          <div className="wrapped-action-btn inline-flex items-center px-4">
            <Logo tone="light" />
          </div>
          <span className="wrapped-action-btn inline-flex items-center px-3.5 font-mono text-[10px] uppercase tracking-[0.14em]">
            Live fetch
          </span>
        </header>

        <div className="my-auto flex flex-1 flex-col items-center justify-center py-12">
          <div className="paper-cream w-full max-w-[380px] overflow-hidden rounded-[8px] p-8 text-center shadow-[0_32px_68px_-20px_rgba(7,25,14,0.62)]">
            <div className="relative z-10 flex flex-col items-center">
              <div className="flex gap-2" aria-hidden="true">
                {["#293b88", "#f46b68", "#f6cc44", "#72dba9"].map((color, i) => (
                  <motion.span
                    key={color}
                    className="size-7 origin-bottom rounded-full border border-[#1b1a18]/10"
                    style={{ backgroundColor: color }}
                    animate={{
                      y: [0, -10, 0, 0],
                      scaleX: [1, 0.94, 1.07, 1],
                      scaleY: [1, 1.06, 0.92, 1],
                    }}
                    transition={{
                      duration: 1.08,
                      repeat: Infinity,
                      delay: i * 0.14,
                      times: [0, 0.34, 0.62, 1],
                      ease: [0.42, 0.04, 0.24, 1],
                    }}
                  />
                ))}
              </div>

              <h1 className="mt-6 font-display text-[34px] uppercase leading-[0.94] text-[#1b1a18]">
                Stamping passport
              </h1>

              <div className="mt-3 min-h-[1.5rem]">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.p
                    key={stage.message}
                    role="status"
                    aria-live="polite"
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -5 }}
                    className="font-serif text-[17px] text-[#68645c]"
                  >
                    {stage.message}
                  </motion.p>
                </AnimatePresence>
              </div>

              <div className="mt-6 w-full">
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#e4ded0]">
                  <div
                    className="loading-progress h-full rounded-full"
                    style={{ width: `${Math.max(4, progress)}%` }}
                  />
                </div>
                <p className="mt-3 font-mono text-lg font-bold tabular-nums text-[#293b88]">
                  {String(progress).padStart(2, "0")}%
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>
    </DeskStage>
  );
}
