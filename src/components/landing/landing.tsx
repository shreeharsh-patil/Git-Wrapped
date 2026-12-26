"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight } from "lucide-react";
import { Logo } from "@/components/ui/logo";
import { StarButton } from "@/components/ui/star-button";
import { WrappedForm } from "@/components/landing/wrapped-form";
import { LoadingScreen } from "@/components/wrapped/loading-screen";
import { DeskStage } from "@/components/passport/desk-stage";
import { PassportCover } from "@/components/passport/passport-cover";
import { CHAPTERS } from "@/lib/chapters";
import { wrappedPath } from "@/lib/site";

const DATA_ROWS: { label: string; source: string; status: string }[] = [
  { label: "Contributions & calendar", source: "GraphQL / public calendar", status: "Verified" },
  { label: "Languages", source: "REST language byte totals", status: "Verified" },
  { label: "Repositories & stars", source: "REST repositories", status: "Current" },
  { label: "Pull requests & reviews", source: "GraphQL (authorized)", status: "Conditional" },
  { label: "Merged PRs & closed issues", source: "GitHub search API", status: "Conditional" },
  { label: "Hourly activity", source: "Recent public events (≤ 300)", status: "Sample" },
  { label: "Coding hours", source: "Not exposed by GitHub", status: "Omitted" },
  { label: "Private activity", source: "Encrypted owner session only", status: "Never shared" },
];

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
          <a
            href="#contents"
            className="wrapped-action-btn pointer-events-auto hidden items-center px-4 sm:inline-flex"
          >
            Contents
          </a>
          <StarButton />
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

        {/* Quiet Editorial Booklet Contents Table (replaces rainbow box grid!) */}
        <section id="contents" className="shell scroll-mt-20 pb-24">
          <div className="paper-cream overflow-hidden rounded-[6px] p-7 shadow-[0_26px_54px_-22px_rgba(6,22,12,0.5)] sm:p-11">
            <div className="relative z-10 grid gap-12 lg:grid-cols-12">
              <div className="lg:col-span-6">
                <p className="font-mono text-[9.5px] uppercase tracking-[0.16em] text-[#666159]">
                  Table of contents
                </p>
                <h2 className="mt-2 font-display text-[clamp(2rem,3.6vw,2.8rem)] uppercase leading-[0.92] text-[#1a1917]">
                  Inside the book
                </h2>

                <ol className="mt-6 divide-y divide-[#1a1917]/12 border-y border-[#1a1917]/14">
                  {CHAPTERS.map((spread) => (
                    <li
                      key={spread.index}
                      className="grid grid-cols-[2.4rem_1fr] items-baseline gap-3 py-3.5"
                    >
                      <span className="font-mono text-[11px] tabular-nums text-[#666159]">
                        {String(spread.index).padStart(2, "0")}
                      </span>
                      <div>
                        <p className="font-serif text-[19px] leading-snug text-[#1a1917]">
                          {spread.title}
                        </p>
                        <p className="mt-0.5 text-[12.5px] text-[#666159]">{spread.scene}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>

              <div className="lg:col-span-6">
                <p className="font-mono text-[9.5px] uppercase tracking-[0.16em] text-[#666159]">
                  Provenance
                </p>
                <h2 className="mt-2 font-display text-[clamp(2rem,3.6vw,2.8rem)] uppercase leading-[0.92] text-[#1a1917]">
                  No invented data
                </h2>

                <dl className="mt-6 divide-y divide-dashed divide-[#1a1917]/16 border-y border-[#1a1917]/14">
                  {DATA_ROWS.map((row) => (
                    <div
                      key={row.label}
                      className="grid grid-cols-[1fr_auto] items-baseline gap-x-4 gap-y-0.5 py-3"
                    >
                      <dt className="text-[13.5px] font-medium text-[#1a1917]">{row.label}</dt>
                      <dd className="font-mono text-[9.5px] uppercase tracking-[0.1em] text-[#2a3a82]">
                        {row.status}
                      </dd>
                      <dd className="col-span-2 font-mono text-[10.5px] text-[#666159]">
                        {row.source}
                      </dd>
                    </div>
                  ))}
                </dl>

                <Link
                  href="#generate"
                  className="end-poster-start-btn mt-7 inline-flex items-center gap-3"
                >
                  <span>Create a passport</span>
                  <ArrowRight className="start-btn-arrow size-4" aria-hidden="true" />
                </Link>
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
