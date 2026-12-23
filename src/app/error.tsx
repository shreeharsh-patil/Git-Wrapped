"use client";

import { useEffect } from "react";
import Link from "next/link";
import { RefreshCw } from "lucide-react";
import { DeskStage } from "@/components/passport/desk-stage";
import { Logo } from "@/components/ui/logo";

export default function ErrorBoundary({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(
      JSON.stringify({
        level: "error",
        event: "app.error_boundary",
        message: error.message,
        digest: error.digest,
      }),
    );
  }, [error]);

  return (
    <DeskStage label="GITHUB WRAPPED" shadowOnTop={false}>
      <main id="main" className="flex min-h-svh flex-col px-6 py-6">
        <header className="shell flex items-center justify-between">
          <div className="wrapped-action-btn inline-flex items-center px-4">
            <Logo tone="light" />
          </div>
          <span className="wrapped-action-btn inline-flex items-center px-3.5 font-mono text-[10px] text-[#ee6a6e]">
            Runtime error
          </span>
        </header>
        <div className="shell my-auto flex flex-1 items-center justify-center py-12">
          <div className="paper-cream w-full max-w-xl overflow-hidden rounded-[8px] p-8 shadow-[0_32px_68px_-20px_rgba(7,25,14,0.62)] sm:p-10">
            <div className="relative z-10">
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[#d94343]">
                Unexpected interruption
              </p>
              <h1 className="mt-3 font-display text-[clamp(2rem,4.5vw,3rem)] uppercase leading-[0.94] text-[#1b1a18]">
                Something interrupted this view.
              </h1>
              <p className="mt-4 font-serif text-[18px] leading-snug text-[#45423b]">
                An error prevented rendering. No data was fabricated to fill the gap. Retry the view{digestLine(error.digest)}.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={reset}
                  className="inline-flex h-11 items-center gap-2 rounded-full bg-[#293b88] px-5 text-xs font-semibold uppercase tracking-[0.08em] text-[#f3efe6] hover:bg-[#1e2d6b]"
                >
                  <RefreshCw className="size-3.5" aria-hidden="true" />
                  Try again
                </button>
                <Link
                  href="/"
                  className="inline-flex h-11 items-center gap-2 rounded-full border border-[#1b1a18]/20 bg-white px-5 text-xs font-semibold uppercase tracking-[0.08em] text-[#1b1a18] hover:bg-[#e8e3d6]"
                >
                  Back home
                </Link>
              </div>
            </div>
          </div>
        </div>
      </main>
    </DeskStage>
  );
}

function digestLine(digest?: string): string {
  return digest ? ` (digest ${digest})` : "";
}
