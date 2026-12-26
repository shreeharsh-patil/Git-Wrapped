import Link from "next/link";
import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex size-7 items-center justify-center rounded-[7px] bg-[#293b88] font-display text-[13px] tracking-[0.04em] text-[#f3efe6] shadow-inner",
        className,
      )}
    >
      GH
    </span>
  );
}

/** The wordmark, printed on a paper label stuck to the cutting mat. */
export function Logo({ href = "/", className }: { href?: string; className?: string }) {
  return (
    <Link
      href={href}
      aria-label="GitHub Wrapped home"
      className={cn(
        "inline-block -rotate-[1.5deg] rounded-[2px] bg-[#f3eee5] px-3 pb-1.5 pt-1 font-serif text-[17px] leading-tight tracking-[-0.01em] text-[#1a1917] shadow-[0_6px_14px_-8px_rgba(6,22,12,0.7)] transition-transform duration-200 hover:rotate-0",
        className,
      )}
    >
      GitHub <em className="text-[#293b88]">Wrapped</em>
    </Link>
  );
}
