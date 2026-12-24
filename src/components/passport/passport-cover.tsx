"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { ArchivalVolumeSticker, GreetingsPostcard } from "@/components/passport/ephemera";
import { CoverFoilEmblem } from "@/components/passport/passport-pages-faces";
import { cn } from "@/lib/utils";

/**
 * Landing-page organic pebbled Morocco leather passport preview.
 * Mirrors the in-book FrontCoverFace with zero-rerender rAF pointer tilt & foil light sheen.
 */
export function PassportCover({
  displayName,
  handle,
  year,
  onOpen,
  interactive = true,
  className,
}: {
  displayName: string;
  handle: string;
  year: number;
  onOpen?: () => void;
  interactive?: boolean;
  className?: string;
}) {
  const cardRef = useRef<HTMLDivElement>(null);
  const sheenRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number | null>(null);
  const pointerRef = useRef<{ rx: number; ry: number; lx: number; ly: number } | null>(null);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const handleMove = (event: React.MouseEvent<HTMLElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const px = (event.clientX - rect.left) / rect.width;
    const py = (event.clientY - rect.top) / rect.height;
    pointerRef.current = {
      rx: -(py - 0.5) * 6,
      ry: (px - 0.5) * 8,
      lx: px * 100,
      ly: py * 100,
    };
    if (rafRef.current !== null) return;
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = null;
      const p = pointerRef.current;
      const card = cardRef.current;
      const sheen = sheenRef.current;
      if (!p || !card) return;
      card.style.transition = "transform 100ms ease-out";
      card.style.transform = `perspective(1500px) rotateX(${p.rx.toFixed(2)}deg) rotateY(${p.ry.toFixed(2)}deg) translateZ(0)`;
      if (sheen) {
        sheen.style.opacity = "1";
        sheen.style.setProperty("--lx", `${p.lx.toFixed(1)}%`);
        sheen.style.setProperty("--ly", `${p.ly.toFixed(1)}%`);
      }
    });
  };

  const resetTilt = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    const card = cardRef.current;
    const sheen = sheenRef.current;
    if (card) {
      card.style.transition = "transform 480ms cubic-bezier(0.23, 1, 0.32, 1)";
      card.style.transform = "perspective(1500px) rotateX(0deg) rotateY(0deg) translateZ(0)";
    }
    if (sheen) sheen.style.opacity = "0.45";
  };

  const body = (
    <div
      ref={cardRef}
      className={cn(
        "relative mx-auto aspect-[0.72] w-full max-w-[356px] select-none sm:max-w-[376px]",
        interactive && "cursor-pointer",
        className,
      )}
      onMouseMove={handleMove}
      onMouseLeave={resetTilt}
      style={{
        transform: "perspective(1500px) rotateX(0deg) rotateY(0deg) translateZ(0)",
        transformStyle: "preserve-3d",
      }}
    >
      {/* Subtle top postcard edge peeking behind cover */}
      <GreetingsPostcard
        dayLabel={handle.toUpperCase()}
        periodLabel={`${year}`}
        compact
        className="pointer-events-none absolute -top-7 left-[18%] z-0 hidden opacity-95 sm:block"
      />

      {/* Subtle archival sticker peeking slightly on right */}
      <ArchivalVolumeSticker
        topLabel={`EDITION ${year}`}
        centerValue="GITHUB"
        bottomLabel="ARCHIVED"
        className="pointer-events-none absolute -right-7 top-[38%] z-0 hidden scale-[0.74] sm:block"
      />

      {/* Leather cover body */}
      <div className="passport-leather relative z-10 flex size-full flex-col items-center justify-between overflow-hidden rounded-l-[6px] rounded-r-[18px] px-7 pb-7 pt-6 sm:px-8 sm:pb-8 sm:pt-7">
        {/* Pointer-tracking window light sheen (CSS custom properties — zero re-renders) */}
        <div
          ref={sheenRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-500"
          style={
            {
              opacity: 0.45,
              ["--lx" as string]: "28%",
              ["--ly" as string]: "18%",
              background:
                "radial-gradient(circle 240px at var(--lx) var(--ly), rgba(190, 206, 255, 0.22), transparent 68%)",
            } as CSSProperties
          }
        />

        {/* Spine crease */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-[26px]"
          style={{
            background:
              "linear-gradient(90deg, rgba(12,18,52,0.5) 0%, rgba(120,142,235,0.12) 55%, rgba(8,14,42,0.44) 84%, transparent 100%)",
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-[25px] w-[7px]"
          style={{
            background: "linear-gradient(90deg, rgba(6,10,32,0.52) 0%, rgba(255,255,255,0.12) 48%, transparent 100%)",
          }}
        />

        <div className="relative z-10 flex w-full flex-col pl-4">
          <div className="flex items-center justify-between font-mono text-[8.5px] font-bold uppercase tracking-[0.16em] text-[#cdd6f2]/82">
            <span>GitHub</span>
            <span className="tabular-nums">{year}</span>
          </div>
          <h2 className="foil-emboss mt-2.5 text-center font-display text-[36px] uppercase leading-[0.86] tracking-[0.025em]">
            Builder
            <br />
            Passport
          </h2>
        </div>

        <div className="relative z-10 my-auto w-[78%] pl-4">
          <CoverFoilEmblem />
        </div>

        <p className="foil-emboss relative z-10 pl-4 text-center font-grotesk text-[11px] font-semibold uppercase tracking-[0.24em] opacity-90">
          {displayName.slice(0, 22)}
        </p>
      </div>
    </div>
  );

  if (interactive && onOpen) {
    return (
      <button
        type="button"
        onClick={onOpen}
        aria-label={`Open Builder Passport for ${displayName} (${year})`}
        className="group relative block w-full max-w-[376px] rounded-[18px] text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#f4cb46]"
      >
        {body}
      </button>
    );
  }

  return body;
}
