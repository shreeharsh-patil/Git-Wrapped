"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { Logo } from "@/components/ui/logo";
import { StarButton } from "@/components/ui/star-button";
import { WrappedForm } from "@/components/landing/wrapped-form";
import { LoadingScreen } from "@/components/wrapped/loading-screen";
import { DeskStage } from "@/components/passport/desk-stage";
import { PassportCover } from "@/components/passport/passport-cover";
import { wrappedPath } from "@/lib/site";

export function Landing({
  authEnabled,
  authNotice,
  initialYear,
}: {
  authEnabled: boolean;
  authNotice?: string;
  initialYear: number;
}) {
  const router = useRouter();
  const wipeTimer = useRef<number | null>(null);
  const loadingTimer = useRef<number | null>(null);
  const [phase, setPhase] = useState<"idle" | "wipe" | "loading">("idle");
  const [previewName, setPreviewName] = useState("YOUR NAME");
  const [previewYear, setPreviewYear] = useState<number>(initialYear);

  const currentYear = initialYear;

  const begin = useCallback(
    (destination: string, year: number) => {
      setPhase("wipe");
      wipeTimer.current = window.setTimeout(() => {
        router.push(wrappedPath(destination, year));
      }, 480);
      loadingTimer.current = window.setTimeout(() => setPhase("loading"), 640);
    },
    [router],
  );

  useEffect(() => {
    const onPageShow = (event: PageTransitionEvent) => {
      if (!event.persisted) return;
      if (wipeTimer.current) {
        window.clearTimeout(wipeTimer.current);
        wipeTimer.current = null;
      }
      if (loadingTimer.current) {
        window.clearTimeout(loadingTimer.current);
        loadingTimer.current = null;
      }
      setPhase("idle");
    };
    window.addEventListener("pageshow", onPageShow);
    return () => {
      window.removeEventListener("pageshow", onPageShow);
      if (wipeTimer.current) window.clearTimeout(wipeTimer.current);
      if (loadingTimer.current) window.clearTimeout(loadingTimer.current);
    };
  }, []);

  return (
    <DeskStage label="GITHUB WRAPPED" shadowOnTop={false}>
      {/* Calm minimal top chrome — scrolls cleanly with hero so Contents stays unobstructed */}
      <header className="pointer-events-none absolute inset-x-0 top-0 z-50 flex items-center justify-between p-6">
        <Logo className="pointer-events-auto" />
        <div className="flex items-center gap-2">
          <Link href="/compare" className="wrapped-action-btn pointer-events-auto inline-flex items-center px-4">
            Compare
          </Link>
          <StarButton className="max-sm:px-3 max-sm:[&>span]:sr-only" />
        </div>
      </header>

      <main id="main" className="relative z-10">
        {/* Hero: Organic Leather Passport + Archival Application Slip */}
        <section className="shell flex min-h-svh flex-col justify-center pb-16 pt-24 lg:py-20">
          <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-10">
            <div className="hero-settle-book flex flex-col items-center lg:col-span-6">
              <div className="w-full max-w-[356px] sm:max-w-[376px]">
                <PassportCover
                  displayName={previewName}
                  handle={previewName === "YOUR NAME" ? "octocat" : previewName.toLowerCase()}
                  year={previewYear}
                  interactive={false}
                />
              </div>
            </div>

            <div id="generate" className="hero-settle-slip scroll-mt-24 lg:col-span-6">
              <div className="paper-cream mx-auto max-w-[440px] overflow-hidden rounded-[6px] p-7 shadow-[0_28px_56px_-22px_rgba(6,22,12,0.58)] sm:p-9 lg:ml-auto lg:mr-0">
                <div className="relative z-10">
                  <div className="flex items-center justify-between border-b border-[#1a1917]/14 pb-3 font-mono text-[9.5px] uppercase tracking-[0.16em] text-[#666159]">
                    <span>GitHub Wrapped</span>
                    <span className="tabular-nums text-[#1a1917]">{previewYear}</span>
                  </div>

                  <h1 className="mt-5 font-display text-[clamp(2.35rem,4.5vw,3.4rem)] uppercase leading-[0.9] tracking-[0.015em] text-[#1a1917]">
                    Issue your
                    <br />
                    passport.
                  </h1>

                  <p className="mt-3 font-serif text-[18px] leading-[1.32] text-[#3d3a34]">
                    Enter a GitHub handle to bind a physical-style year in review directly from live API data.
                  </p>

                  <div className="mt-6">
                    <WrappedForm
                      authEnabled={authEnabled}
                      authNotice={authNotice}
                      initialYear={currentYear}
                      onBegin={begin}
                      onUsernameChange={(val) =>
                        setPreviewName(val.trim() ? val.trim().toUpperCase() : "YOUR NAME")
                      }
                      onYearChange={setPreviewYear}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

      </main>

      <footer className="relative z-10 pb-10">
        <div className="shell flex flex-col items-start justify-between gap-2 text-white/65 sm:flex-row sm:items-center">
          <span className="font-mono text-[9.5px] uppercase tracking-[0.16em]">
            GitHub Wrapped &middot; Builder Passport
          </span>
          <span className="font-mono text-[9.5px] uppercase tracking-[0.12em]">
            Independent project &middot; Not affiliated with GitHub or Google
          </span>
        </div>
      </footer>

      <AnimatePresence>
        {phase === "wipe" ? (
          <motion.div
            key="binding-wipe"
            initial={{ opacity: 0, clipPath: "inset(0 100% 0 0)" }}
            animate={{ opacity: 1, clipPath: "inset(0 0% 0 0)" }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.42, ease: [0.42, 0.04, 0.24, 1] }}
            className="fixed inset-0 z-[95] grid place-items-center bg-[#1c2860] text-[#f3eee5]"
            role="status"
            aria-live="polite"
          >
            <motion.p
              initial={{ opacity: 0, y: 12, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.34, delay: 0.14, ease: [0.23, 1, 0.32, 1] }}
              className="foil-emboss font-display text-4xl uppercase tracking-[0.04em] sm:text-5xl"
            >
              Binding {previewYear}
            </motion.p>
          </motion.div>
        ) : null}

        {phase === "loading" ? (
          <motion.div
            key="binding-loading"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.28, ease: [0.23, 1, 0.32, 1] }}
            className="fixed inset-0 z-[100] overflow-y-auto"
          >
            <LoadingScreen id={null} />
          </motion.div>
        ) : null}
      </AnimatePresence>
    </DeskStage>
  );
}
