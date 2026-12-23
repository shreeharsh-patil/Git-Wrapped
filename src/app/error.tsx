"use client";

import { useEffect } from "react";
import Link from "next/link";
import { RefreshCw } from "lucide-react";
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
    <main id="main" className="flex min-h-svh flex-col bg-[#f5f4ef] text-[#0f0f0e]">
      <header className="shell pt-4">
        <div className="atrium-hdr flex h-16 items-center justify-between px-6">
          <Logo />
          <span className="font-mono text-xs text-[#ef5d44]">Runtime error</span>
        </div>
      </header>
      <div className="shell flex flex-1 items-center pb-24">
        <div className="max-w-2xl">
          <p className="eyebrow">Unexpected interruption</p>
          <h1 className="display-lg mt-4 text-[#0f0f0e]">Something interrupted this view.</h1>
          <p className="mt-5 max-w-lg text-sm leading-relaxed text-[#62615d]">
            An error prevented rendering. No data was fabricated to fill the gap. Retry the view{digestLine(error.digest)}.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={reset}
              className="inline-flex h-11 items-center gap-2 rounded-full bg-[#0f0f0e] px-5 text-sm font-semibold text-white transition-opacity hover:opacity-88"
            >
              <RefreshCw className="size-4" aria-hidden="true" />
              Try again
            </button>
            <Link
              href="/"
              className="inline-flex h-11 items-center gap-2 rounded-full border border-[#0f0f0e]/15 bg-white px-5 text-sm font-semibold text-[#0f0f0e] transition-colors hover:bg-[#e8e7e2]"
            >
              Back home
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}

function digestLine(digest?: string): string {
  return digest ? ` (digest ${digest})` : "";
}
