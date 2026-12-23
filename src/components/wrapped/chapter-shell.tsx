import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/utils";

const CHAPTER_SWATCHES: Record<number, { bg: string; fg: string }> = {
  1: { bg: "#ef5d44", fg: "#0f0f0e" },
  2: { bg: "#fcdd71", fg: "#0f0f0e" },
  3: { bg: "#9fd5f7", fg: "#0f0f0e" },
  4: { bg: "#151515", fg: "#f5f4ef" },
  5: { bg: "#ef5d44", fg: "#0f0f0e" },
  6: { bg: "#fcdd71", fg: "#0f0f0e" },
  7: { bg: "#9fd5f7", fg: "#0f0f0e" },
  8: { bg: "#151515", fg: "#f5f4ef" },
  9: { bg: "#ef5d44", fg: "#0f0f0e" },
  10: { bg: "#fcdd71", fg: "#0f0f0e" },
};

export function ChapterShell({
  index,
  label,
  children,
  className,
  innerClassName,
  id,
  style,
}: {
  index: number;
  label: string;
  children: ReactNode;
  className?: string;
  innerClassName?: string;
  id?: string;
  style?: CSSProperties;
}) {
  const swatch = CHAPTER_SWATCHES[index] ?? { bg: "#0f0f0e", fg: "#f5f4ef" };

  return (
    <section
      id={id ?? `chapter-${index}`}
      data-chapter={index}
      aria-labelledby={`chapter-${index}-label`}
      className={cn("chapter", className)}
      style={style}
    >
      <div className="flex min-h-svh flex-col">
        <header className="shell flex items-center justify-between gap-4 pb-2 pt-[calc(5.2rem+env(safe-area-inset-top))] md:pt-[calc(5.8rem+env(safe-area-inset-top))] xl:pr-20">
          <div className="flex min-w-0 items-center gap-3">
            <span
              className="inline-flex h-7 items-center justify-center rounded-full px-3 font-mono text-[10px] font-bold tabular-nums"
              style={{ backgroundColor: swatch.bg, color: swatch.fg }}
            >
              {String(index).padStart(2, "0")}
            </span>
            <h2 id={`chapter-${index}-label`} className="truncate text-xs font-semibold text-[#62615d]">
              {label}
            </h2>
          </div>
        </header>
        <div className={cn("shell flex min-h-0 flex-1 flex-col justify-center pb-20 pt-4 md:pb-24 md:pt-6 xl:pr-20", innerClassName)}>
          {children}
        </div>
      </div>
    </section>
  );
}

export function Note({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p className={cn("flex max-w-2xl items-start gap-2.5 text-xs leading-relaxed text-[#62615d]", className)}>
      <span aria-hidden="true" className="mt-1.5 size-1.5 shrink-0 rounded-full bg-[#ef5d44]" />
      <span>{children}</span>
    </p>
  );
}

export function StatLine({
  label,
  value,
  note,
  className,
}: {
  label: string;
  value: ReactNode;
  note?: string;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col gap-1 border-t border-[#0f0f0e]/12 pt-3", className)}>
      <span className="text-xs text-[#62615d]">{label}</span>
      <span className="font-display text-2xl font-black leading-none tracking-[-0.03em] tabular-nums text-[#0f0f0e] sm:text-3xl">{value}</span>
      {note ? <span className="text-[11px] text-[#62615d]">{note}</span> : null}
    </div>
  );
}

export function EmptyState({
  title,
  body,
  className,
}: {
  title: string;
  body: string;
  className?: string;
}) {
  return (
    <div className={cn("surface-panel-cream relative p-6 sm:p-8", className)}>
      <span aria-hidden="true" className="absolute right-5 top-5 rounded-full border border-dashed border-[#0f0f0e]/25 px-2.5 py-0.5 text-[10px] font-semibold uppercase text-[#62615d]">
        Unavailable
      </span>
      <p className="font-display text-2xl font-black uppercase tracking-[-0.03em] text-[#0f0f0e] sm:text-3xl">{title}</p>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-[#62615d]">{body}</p>
    </div>
  );
}
