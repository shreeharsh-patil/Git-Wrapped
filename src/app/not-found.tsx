import Link from "next/link";
import type { Metadata } from "next";
import { Logo } from "@/components/ui/logo";
import { ArrowLeft } from "lucide-react";

export const metadata: Metadata = {
  title: "Page not found",
  robots: { index: false, follow: false },
};

export default function NotFound() {
  return (
    <main id="main" className="flex min-h-svh flex-col bg-[#f5f4ef] text-[#0f0f0e]">
      <header className="shell pt-4">
        <div className="atrium-hdr flex h-16 items-center justify-between px-6">
          <Logo />
          <span className="font-mono text-xs text-[#62615d]">404</span>
        </div>
      </header>

      <div className="shell flex flex-1 items-center pb-24">
        <div className="grid w-full gap-10 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-8">
            <p className="eyebrow">Page not found</p>
            <h1 className="display-xl mt-4 text-[#0f0f0e]">Nothing committed here.</h1>
            <p className="mt-6 max-w-md text-sm leading-relaxed text-[#62615d]">
              This route does not exist, or the username or year in the URL is invalid. Reports cover 2008 through the
              current year.
            </p>
            <Link
              href="/"
              className="mt-8 inline-flex h-11 items-center gap-2 rounded-full bg-[#0f0f0e] px-5 text-sm font-semibold text-white transition-opacity hover:opacity-88"
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
              Return home
            </Link>
          </div>
          <div className="lg:col-span-4">
            <div className="flex justify-center lg:justify-end">
              <span className="font-display text-[22vw] font-black leading-none tracking-[-0.06em] text-[#0f0f0e]/[0.06] lg:text-[12vw]">
                404
              </span>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
