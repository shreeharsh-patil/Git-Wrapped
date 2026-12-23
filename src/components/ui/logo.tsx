import Link from "next/link";
import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex size-7 items-center justify-center rounded-[7px] bg-[#0f0f0e] font-display text-[13px] font-black tracking-[-0.04em] text-[#f5f4ef]",
        className,
      )}
    >
      W
    </span>
  );
}

export function Logo({ href = "/", className }: { href?: string; className?: string }) {
  return (
    <Link
      href={href}
      className={cn("inline-flex items-center text-[#0f0f0e] transition-opacity hover:opacity-70", className)}
      aria-label="GitHub Wrapped home"
    >
      <span className="font-display text-[22px] font-black uppercase leading-none tracking-[-0.05em] sm:text-[25px]">
        WRAPPED
      </span>
    </Link>
  );
}
