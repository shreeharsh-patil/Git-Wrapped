import Link from "next/link";
import { ArrowLeft, RefreshCw } from "lucide-react";
import type { AppErrorCode } from "@/lib/errors";
import { Logo } from "@/components/ui/logo";

const COPY: Record<string, { title: string; body: string }> = {
  rate_limited: { title: "GitHub is rate-limiting this deployment.", body: "The public API allows a limited number of requests per hour. Wait for the window to reset, then try again." },
  not_found: { title: "Account not found.", body: "GitHub does not recognize that username. Check the spelling and try again." },
  github_unavailable: { title: "GitHub did not respond.", body: "The API returned an unexpected response. This is usually temporary — retry in a moment." },
  unauthorized: { title: "GitHub session expired.", body: "Sign in again to include private contribution counts. Public reports remain available without a session." },
  invalid_username: { title: "Invalid username format.", body: "GitHub usernames use letters, numbers, and single hyphens, up to 39 characters." },
  invalid_year: { title: "Year out of range.", body: "GitHub contribution history starts in 2008 and cannot extend into the future." },
  auth_unconfigured: { title: "Sign-in is not configured.", body: "This deployment has no GitHub OAuth credentials, so private contributions cannot be included." },
  internal: { title: "Report generation interrupted.", body: "An unexpected error occurred while assembling the report. No data was fabricated to fill the gap." },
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
    <main id="main" className="flex min-h-svh flex-col bg-[#f5f4ef] text-[#0f0f0e]">
      <header className="shell pt-4">
        <div className="atrium-hdr flex h-16 items-center justify-between px-6">
          <Logo />
          <span className="font-mono text-xs text-[#62615d]">@{username} &middot; {year}</span>
        </div>
      </header>

      <div className="shell flex flex-1 items-center pb-20 pt-10">
        <div className="grid w-full gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <span className="inline-flex items-center rounded-full bg-[#fcdd71] px-3 py-1 text-xs font-bold uppercase tracking-[0.06em] text-[#0f0f0e]">
              Report interrupted
            </span>
            <h1 className="display-lg mt-5 max-w-2xl">{copy.title}</h1>
            <p className="mt-5 max-w-lg text-sm leading-relaxed text-[#62615d]">{copy.body}</p>
            <p className="mt-4 max-w-lg border-l-2 border-[#ef5d44] pl-3 text-xs leading-relaxed text-[#62615d]">{message}</p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href={`/wrapped/${encodeURIComponent(username)}/${year}`}
                className="inline-flex h-11 items-center gap-2 rounded-full bg-[#0f0f0e] px-5 text-sm font-semibold text-white transition-opacity hover:opacity-88"
              >
                <RefreshCw className="size-4" aria-hidden="true" />
                Try again
              </Link>
              <Link
                href="/"
                className="inline-flex h-11 items-center gap-2 rounded-full border border-[#0f0f0e]/15 bg-white px-5 text-sm font-semibold text-[#0f0f0e] transition-colors hover:bg-[#e8e7e2]"
              >
                <ArrowLeft className="size-4" aria-hidden="true" />
                Back home
              </Link>
            </div>

            {retryAfter ? (
              <p className="mt-5 font-mono text-xs text-[#62615d]">Suggested retry in ~{Math.ceil(retryAfter / 60)} min</p>
            ) : null}
          </div>

          <div className="lg:col-span-5 lg:pl-8">
            <div className="surface-panel p-6">
              <p className="text-xs font-bold uppercase tracking-[0.08em] text-[#0f0f0e]">Data guarantees</p>
              <ul className="mt-4 space-y-3 text-xs leading-relaxed text-[#62615d]">
                <li className="flex gap-2.5 border-b border-[#0f0f0e]/[0.08] pb-3">
                  <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-[#ef5d44]" aria-hidden="true" />
                  No contribution, streak, star, or ranking figure is invented.
                </li>
                <li className="flex gap-2.5 border-b border-[#0f0f0e]/[0.08] pb-3">
                  <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-[#fcdd71]" aria-hidden="true" />
                  GitHub tokens stay encrypted in an httpOnly server cookie.
                </li>
                <li className="flex gap-2.5">
                  <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-[#9fd5f7]" aria-hidden="true" />
                  Private activity never appears in shared links or exported images.
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
