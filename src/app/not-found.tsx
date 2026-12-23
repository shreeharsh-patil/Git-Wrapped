import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import { DeskStage } from "@/components/passport/desk-stage";
import { Logo } from "@/components/ui/logo";

export const metadata: Metadata = {
  title: "Page not found",
  robots: { index: false, follow: false },
};

export default function NotFound() {
  return (
    <DeskStage label="GITHUB WRAPPED" shadowOnTop={false}>
      <main id="main" className="flex min-h-svh flex-col px-6 py-6">
        <header className="shell flex items-center justify-between">
          <div className="wrapped-action-btn inline-flex items-center px-4">
            <Logo tone="light" />
          </div>
          <span className="wrapped-action-btn inline-flex items-center px-3.5 font-mono text-[10px]">404</span>
        </header>

        <div className="shell my-auto flex flex-1 items-center justify-center py-12">
          <div className="paper-cream w-full max-w-xl overflow-hidden rounded-[8px] p-8 shadow-[0_32px_68px_-20px_rgba(7,25,14,0.62)] sm:p-10">
            <div className="relative z-10">
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[#3f58f4]">
                Page not found
              </p>
              <h1 className="mt-3 font-display text-[clamp(2.4rem,5vw,3.6rem)] uppercase leading-[0.92] text-[#1b1a18]">
                Nothing stamped here.
              </h1>
              <p className="mt-4 font-serif text-[19px] leading-snug text-[#45423b]">
                This route does not exist, or the username or year in the URL is invalid. Reports cover 2008 through the
                current year.
              </p>
              <Link
                href="/"
                className="mt-7 inline-flex h-11 items-center gap-2 rounded-full bg-[#293b88] px-5 text-xs font-semibold uppercase tracking-[0.08em] text-[#f3efe6] hover:bg-[#1e2d6b]"
              >
                <ArrowLeft className="size-3.5" aria-hidden="true" />
                Return home
              </Link>
            </div>
          </div>
        </div>
      </main>
    </DeskStage>
  );
}
