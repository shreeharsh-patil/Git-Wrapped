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

export function Logo({
  href = "/",
  className,
  tone = "light",
}: {
  href?: string;
  className?: string;
  tone?: "light" | "dark";
}) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex items-center gap-2 transition-opacity hover:opacity-80",
        tone === "light" ? "text-white" : "text-[#1b1a18]",
        className,
      )}
      aria-label="GitHub Wrapped home"
    >
      <span
        aria-hidden="true"
        className={cn(
          "inline-flex size-6 items-center justify-center rounded-[5px] border font-mono text-[9px] font-bold tracking-tight",
          tone === "light"
            ? "border-white/30 bg-white/10 text-white"
            : "border-[#1b1a18]/20 bg-[#293b88] text-[#f3efe6]",
        )}
      >
        &lt;/&gt;
      </span>
      <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em]">
        GitHub Wrapped
      </span>
    </Link>
  );
}
