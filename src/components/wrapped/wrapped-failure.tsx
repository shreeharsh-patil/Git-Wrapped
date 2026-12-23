import Link from "next/link";
import { ArrowLeft, RefreshCw } from "lucide-react";
import type { AppErrorCode } from "@/lib/errors";
import { DeskStage } from "@/components/passport/desk-stage";
import { Logo } from "@/components/ui/logo";

const COPY: Record<string, { title: string; body: string }> = {
  rate_limited: { title: "GitHub is rate-limiting this deployment.", body: "The public API allows a limited number of requests per hour. Wait for the window to reset, then try again." },
  not_found: { title: "Account not found.", body: "GitHub does not recognize that username. Check the spelling and try again." },
  github_unavailable: { title: "GitHub did not respond.", body: "The API returned an unexpected response. This is usually temporary — retry in a moment." },
  unauthorized: { title: "GitHub session expired.", body: "Sign in again to include private contribution counts. Public reports remain available without a session." },
  invalid_username: { title: "Invalid username format.", body: "GitHub usernames use letters, numbers, and single hyphens, up to 39 characters." },
  invalid_year: { title: "Year out of range.", body: "GitHub contribution history starts in 2008 and cannot extend into the future." },
  auth_unconfigured: { title: "Sign-in is not configured.", body: "This deployment has no GitHub OAuth credentials, so private contributions cannot be included." },
  internal: { title: "Passport stamping interrupted.", body: "An unexpected error occurred while assembling the report. No data was fabricated to fill the gap." },
};

export function WrappedFailure({
  code,
  message,
  username,
  year,
  retryAfter,
}: {
  code: AppErrorCode;
  message: string;
  username: string;
  year: number;
  retryAfter?: number;
}) {
  const copy = COPY[code] ?? COPY.internal;

  return (
    <DeskStage label="GITHUB WRAPPED" shadowOnTop={false}>
      <main id="main" className="flex min-h-svh flex-col px-6 py-6">
        <header className="shell flex items-center justify-between">
          <div className="wrapped-action-btn inline-flex items-center px-4">
            <Logo tone="light" />
          </div>
          <span className="wrapped-action-btn inline-flex items-center px-3.5 font-mono text-[10px]">
            @{username} &middot; {year}
          </span>
        </header>

        <div className="shell my-auto flex flex-1 items-center justify-center py-12">
          <div className="paper-cream w-full max-w-2xl overflow-hidden rounded-[8px] p-7 shadow-[0_32px_68px_-20px_rgba(7,25,14,0.62)] sm:p-10">
            <div className="relative z-10">
              <span className="inline-flex items-center rounded-full bg-[#f46b68] px-3 py-1 font-mono text-[9.5px] font-bold uppercase tracking-[0.12em] text-[#1b1a18]">
                Stamp interrupted
              </span>
              <h1 className="mt-4 font-display text-[clamp(2rem,4.4vw,3.1rem)] uppercase leading-[0.94] text-[#1b1a18]">
                {copy.title}
              </h1>
              <p className="mt-4 font-serif text-[19px] leading-snug text-[#45423b]">{copy.body}</p>
              <p className="mt-4 border-l-2 border-[#f46b68] pl-3 font-mono text-xs text-[#68645c]">
                {message}
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link
                  href={`/wrapped/${encodeURIComponent(username)}/${year}`}
                  className="inline-flex h-11 items-center gap-2 rounded-full bg-[#293b88] px-5 text-xs font-semibold uppercase tracking-[0.08em] text-[#f3efe6] hover:bg-[#1e2d6b]"
                >
                  <RefreshCw className="size-3.5" aria-hidden="true" />
                  Try again
                </Link>
                <Link
                  href="/"
                  className="inline-flex h-11 items-center gap-2 rounded-full border border-[#1b1a18]/20 bg-white px-5 text-xs font-semibold uppercase tracking-[0.08em] text-[#1b1a18] hover:bg-[#e8e3d6]"
                >
                  <ArrowLeft className="size-3.5" aria-hidden="true" />
                  Back home
                </Link>
              </div>

              {retryAfter ? (
                <p className="mt-5 font-mono text-[10px] text-[#68645c]">
                  Suggested retry in ~{Math.ceil(retryAfter / 60)} min
                </p>
              ) : null}
            </div>
          </div>
        </div>
      </main>
    </DeskStage>
  );
}
