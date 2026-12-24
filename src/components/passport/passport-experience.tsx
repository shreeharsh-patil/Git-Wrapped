"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, ChevronLeft, ChevronRight, Share2 } from "lucide-react";
import type { WrappedData } from "@/lib/types";
import { MAX_PASSPORT_PAGE, PASSPORT_PAGES } from "@/lib/chapters";
import { useSound } from "@/components/audio/sound-provider";
import { DeskStage } from "@/components/passport/desk-stage";
import { PassportIndex } from "@/components/passport/passport-index";
import { ShareModal } from "@/components/passport/share-modal";
import { EndPosterCard } from "@/components/passport/end-poster-card";
import {
  BackCoverFace,
  FrontCoverFace,
  Page1LeftFace,
  Page1RightFace,
  Page2LeftFace,
  Page2RightFace,
  Page3LeftFace,
  Page3RightFace,
  Page4LeftFace,
  Page4RightFace,
  Page5Postcard,
} from "@/components/passport/passport-pages-faces";
import { RhythmLeftPage, RhythmRightPage } from "@/components/passport/spreads/spread-rhythm-exact";
import { ExitLeftPage, ExitRightPage } from "@/components/passport/spreads/spread-exit-exact";
import { cn } from "@/lib/utils";

const INNER_DURATION_MS = 680;
const COVER_DURATION_MS = 780;

interface TurnEntry {
  dir: "fwd" | "bwd";
  delayMs: number;
  durationMs: number;
  token: number;
}

interface CastPulse {
  id: number;
  dir: "fwd" | "bwd";
  durationMs: number;
  delayMs: number;
}

function clampPage(page: number): number {
  if (!Number.isFinite(page)) return 0;
  return Math.max(0, Math.min(MAX_PASSPORT_PAGE, Math.trunc(page)));
}

/** Builds realistic layered cream paper-stack rim shadows proportional to stack thickness. */
function stackEdgeShadow(count: number, side: "left" | "right"): string {
  if (count <= 0) return "none";
  const dir = side === "left" ? -1 : 1;
  const layers: string[] = [];
  for (let i = 1; i <= count; i++) {
    const px = dir * (i * 1.6);
    layers.push(`${px}px 0 0 ${i % 2 === 0 ? "#ded6c5" : "#efe9dc"}`);
  }
  return layers.join(", ");
}

/** Physical Z-offset per leaf so both unturned right stack & flipped left stack order accurately. */
function leafStackZ(id: number): number {
  return (3 - id) * 0.6;
}

const mobileSpreadVariants = {
  enter: (dir: number) => ({
    opacity: 0,
    x: dir >= 0 ? 28 : -28,
    scale: 0.985,
  }),
  center: {
    opacity: 1,
    x: 0,
    scale: 1,
  },
  exit: (dir: number) => ({
    opacity: 0,
    x: dir >= 0 ? -24 : 24,
    scale: 0.985,
  }),
};

export function PassportExperience({
  data,
  initialPage = 0,
}: {
  data: WrappedData;
  initialPage?: number;
}) {
  const startPage = clampPage(initialPage);
  const [page, setPage] = useState<number>(startPage);
  const [navDir, setNavDir] = useState<number>(1);
  const [indexOpen, setIndexOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [wallOpen, setWallOpen] = useState(false);
  const [postcardState, setPostcardState] = useState<"tucked" | "drawn" | "drawing" | "tucking">(
    startPage === 5 ? "drawn" : "tucked",
  );
  const [hoverSide, setHoverSide] = useState<"left" | "right" | null>(null);
  const [turningMap, setTurningMap] = useState<Record<number, TurnEntry>>({});
  const [castPulse, setCastPulse] = useState<CastPulse | null>(null);

  const wallTimerRef = useRef<number | null>(null);
  const postcardTimerRef = useRef<number | null>(null);
  const postcardDoneTimerRef = useRef<number | null>(null);
  const turnTimersRef = useRef<Map<number, number>>(new Map());
  const castTimerRef = useRef<number | null>(null);
  const turnTokenRef = useRef(0);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const wheelAccum = useRef(0);
  const wheelIdleTimer = useRef<number | null>(null);
  const wheelLockUntil = useRef(0);
  const pageRef = useRef(page);
  const { play } = useSound();

  useEffect(() => {
    pageRef.current = page;
  }, [page]);

  const finishLeafTurn = useCallback((leafId: number, token: number) => {
    const prevTimer = turnTimersRef.current.get(leafId);
    if (prevTimer) {
      window.clearTimeout(prevTimer);
      turnTimersRef.current.delete(leafId);
    }
    setTurningMap((current) => {
      const entry = current[leafId];
      if (!entry || entry.token !== token) return current;
      const copy = { ...current };
      delete copy[leafId];
      return copy;
    });
  }, []);

  const syncUrl = useCallback((nextPage: number) => {
    const url = new URL(window.location.href);
    if (nextPage === 0) {
      url.searchParams.delete("page");
    } else {
      url.searchParams.set("page", String(nextPage));
    }
    window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
  }, []);

  const goTo = useCallback(
    (target: number) => {
      const prev = pageRef.current;
      const next = clampPage(target);
      if (next === prev) return;

      const dir: "fwd" | "bwd" = next > prev ? "fwd" : "bwd";
      const lo = Math.min(prev, next);
      const hi = Math.max(prev, next);
      const span = hi - lo;
      const stepMs = span <= 1 ? 0 : Math.min(60, Math.round(240 / (span - 1)));
      const nextToken = (turnTokenRef.current += 1);

      // Register every leaf crossed in this flip with a staggered fan delay for multi-page jumps
      const entries: Record<number, TurnEntry> = {};
      let maxFinishMs = 0;
      for (let i = lo; i < hi; i++) {
        const orderIndex = dir === "fwd" ? i - lo : hi - 1 - i;
        const delayMs = orderIndex * stepMs;
        const isCover = i === 0 || i === 6;
        const durationMs = isCover ? COVER_DURATION_MS : INNER_DURATION_MS;
        entries[i] = { dir, delayMs, durationMs, token: nextToken };
        maxFinishMs = Math.max(maxFinishMs, delayMs + durationMs);
      }

      setTurningMap((current) => ({ ...current, ...entries }));

      for (const [key, entry] of Object.entries(entries)) {
        const leafId = Number(key);
        const prevTimer = turnTimersRef.current.get(leafId);
        if (prevTimer) window.clearTimeout(prevTimer);
        const timerId = window.setTimeout(() => {
          finishLeafTurn(leafId, entry.token);
        }, entry.delayMs + entry.durationMs + 160);
        turnTimersRef.current.set(leafId, timerId);
      }

      // Directional cast shadow synchronized to the flip span
      if (castTimerRef.current) window.clearTimeout(castTimerRef.current);
      const castDuration = Math.min(maxFinishMs, 1080);
      setCastPulse({ id: nextToken, dir, durationMs: castDuration, delayMs: 0 });
      castTimerRef.current = window.setTimeout(() => setCastPulse(null), castDuration + 120);

      // Gatefold timing
      if (wallTimerRef.current) {
        window.clearTimeout(wallTimerRef.current);
        wallTimerRef.current = null;
      }

      // Coordinated postcard pull-out / tuck-in choreography
      if (postcardTimerRef.current) {
        window.clearTimeout(postcardTimerRef.current);
        postcardTimerRef.current = null;
      }
      if (postcardDoneTimerRef.current) {
        window.clearTimeout(postcardDoneTimerRef.current);
        postcardDoneTimerRef.current = null;
      }
      if (next === 5 && prev !== 5) {
        // Wait until turning leaf clears page 5 (~50% of flip), then draw postcard cleanly out of pocket
        const drawDelay = Math.max(320, maxFinishMs - 340);
        postcardTimerRef.current = window.setTimeout(() => {
          setPostcardState("drawing");
          postcardDoneTimerRef.current = window.setTimeout(() => setPostcardState("drawn"), 620);
        }, drawDelay);
      } else if (prev === 5 && next !== 5) {
        setPostcardState("tucking");
        postcardDoneTimerRef.current = window.setTimeout(() => setPostcardState("tucked"), 480);
      } else if (next !== 5) {
        setPostcardState("tucked");
      }

      setNavDir(dir === "fwd" ? 1 : -1);
      setPage(next);
      setHoverSide(null);

      if (next !== 2) {
        setWallOpen(false);
      } else {
        wallTimerRef.current = window.setTimeout(() => setWallOpen(true), Math.max(540, maxFinishMs - 40));
      }

      syncUrl(next);
      play(next === 6 || next === 7 ? "mission" : next === 0 ? "click" : "transition");
    },
    [finishLeafTurn, play, syncUrl],
  );

  // Initial mount gatefold open & cleanup
  useEffect(() => {
    const timers = turnTimersRef.current;
    if (startPage === 2) {
      wallTimerRef.current = window.setTimeout(() => setWallOpen(true), 520);
    }
    return () => {
      if (wallTimerRef.current) window.clearTimeout(wallTimerRef.current);
      if (postcardTimerRef.current) window.clearTimeout(postcardTimerRef.current);
      if (postcardDoneTimerRef.current) window.clearTimeout(postcardDoneTimerRef.current);
      if (castTimerRef.current) window.clearTimeout(castTimerRef.current);
      if (wheelIdleTimer.current) window.clearTimeout(wheelIdleTimer.current);
      timers.forEach((id) => window.clearTimeout(id));
      timers.clear();
    };
  }, [startPage]);

  // Browser back/forward sync
  useEffect(() => {
    const onPop = () => {
      const raw = new URLSearchParams(window.location.search).get("page");
      const next = raw ? clampPage(Number(raw)) : 0;
      setPage(next);
      setWallOpen(next === 2);
      setPostcardState(next === 5 ? "drawn" : "tucked");
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  // Scroll wheel / trackpad gesture paging (one smooth page per swipe with inertia lock)
  useEffect(() => {
    const onWheel = (event: WheelEvent) => {
      if (indexOpen || shareOpen) return;
      if (event.ctrlKey || event.metaKey) return;

      const delta = Math.abs(event.deltaY) >= Math.abs(event.deltaX) ? event.deltaY : event.deltaX;
      if (Math.abs(delta) < 2) return;

      event.preventDefault();

      const now = performance.now();
      if (now < wheelLockUntil.current) return;

      wheelAccum.current += delta;
      if (wheelIdleTimer.current) window.clearTimeout(wheelIdleTimer.current);
      wheelIdleTimer.current = window.setTimeout(() => {
        wheelAccum.current = 0;
      }, 170);

      if (Math.abs(wheelAccum.current) >= 42) {
        const forward = wheelAccum.current > 0;
        wheelAccum.current = 0;
        const nextPage = clampPage(pageRef.current + (forward ? 1 : -1));
        const isCoverFlip =
          (pageRef.current === 0 && nextPage === 1) ||
          (pageRef.current === 1 && nextPage === 0) ||
          (pageRef.current === 6 && nextPage === 7) ||
          (pageRef.current === 7 && nextPage === 6);
        wheelLockUntil.current = now + (isCoverFlip ? 700 : 600);
        goTo(nextPage);
      }
    };

    window.addEventListener("wheel", onWheel, { passive: false });
    return () => window.removeEventListener("wheel", onWheel);
  }, [goTo, indexOpen, shareOpen]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest("input, textarea, select, [contenteditable='true']")) return;
      if (indexOpen || shareOpen) return;

      switch (event.key) {
        case "ArrowRight":
        case "ArrowDown":
        case "PageDown":
        case " ":
          if (target?.closest("button, a")) return;
          event.preventDefault();
          goTo(pageRef.current + 1);
          break;
        case "ArrowLeft":
        case "ArrowUp":
        case "PageUp":
          event.preventDefault();
          goTo(pageRef.current - 1);
          break;
        case "Home":
        case "r":
        case "R":
          event.preventDefault();
          goTo(0);
          break;
        case "End":
          event.preventDefault();
          goTo(MAX_PASSPORT_PAGE);
          break;
        case "m":
        case "M":
          event.preventDefault();
          play("click");
          setIndexOpen((v) => !v);
          break;
        case "s":
        case "S":
          event.preventDefault();
          setShareOpen(true);
          break;
        case "w":
        case "W":
          if (pageRef.current === 2) setWallOpen((v) => !v);
          break;
        default:
          break;
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [goTo, indexOpen, play, shareOpen]);

  /** Direct left-click paging on either page half of the book. */
  const handleBookClick = (event: React.MouseEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    const target = event.target as HTMLElement | null;
    if (target?.closest("a, button, input, select, textarea, [role='button'], [role='link']")) {
      return;
    }

    const rect = event.currentTarget.getBoundingClientRect();
    const clickX = event.clientX - rect.left;
    const clickedLeftHalf = clickX < rect.width / 2;

    if (page === 0) {
      goTo(1);
    } else if (page === 7) {
      goTo(6);
    } else if (clickedLeftHalf) {
      goTo(page - 1);
    } else {
      goTo(page + 1);
    }
  };

  const handleBookMove = (event: React.MouseEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement | null;
    if (target?.closest("a, button, [role='button'], [role='link']")) {
      if (hoverSide !== null) setHoverSide(null);
      return;
    }
    if (page === 0 || page === 7) {
      if (hoverSide !== null) setHoverSide(null);
      return;
    }
    const rect = event.currentTarget.getBoundingClientRect();
    const relX = (event.clientX - rect.left) / rect.width;
    const nextSide =
      relX > 0.72 && page < MAX_PASSPORT_PAGE
        ? "right"
        : relX < 0.28 && page > 0
          ? "left"
          : null;
    if (nextSide !== hoverSide) setHoverSide(nextSide);
  };

  const currentMeta = PASSPORT_PAGES[page] ?? PASSPORT_PAGES[0]!;

  const isPage3 = page === 3;
  const isPage5 = page === 5;
  const isPage6 = page === 6;

  const leaves = useMemo(
    () => [
      {
        id: 0,
        isCover: true,
        front: (
          <button
            type="button"
            onClick={() => goTo(1)}
            aria-label="Open Developer Passport"
            className="block size-full cursor-pointer text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#f4cb46]"
          >
            <FrontCoverFace data={data} />
          </button>
        ),
        back: <Page1LeftFace data={data} />,
      },
      { id: 1, isCover: false, front: <Page1RightFace data={data} />, back: <Page2LeftFace data={data} /> },
      {
        id: 2,
        isCover: false,
        front: (
          <Page2RightFace
            data={data}
            wallOpen={wallOpen}
            onToggleWall={() => {
              if (wallTimerRef.current) {
                window.clearTimeout(wallTimerRef.current);
                wallTimerRef.current = null;
              }
              play("click");
              setWallOpen((v) => !v);
            }}
          />
        ),
        back: <Page3LeftFace data={data} />,
      },
      { id: 3, isCover: false, front: <Page3RightFace data={data} active={isPage3} />, back: <Page4LeftFace data={data} /> },
      { id: 4, isCover: false, front: <Page4RightFace data={data} />, back: <RhythmLeftPage data={data} /> },
      { id: 5, isCover: false, front: <RhythmRightPage data={data} active={isPage5} />, back: <ExitLeftPage data={data} /> },
      {
        id: 6,
        isCover: true,
        front: <ExitRightPage data={data} active={isPage6} />,
        back: (
          <button
            type="button"
            onClick={() => goTo(6)}
            aria-label="Turn back to Exit spread"
            className="block size-full cursor-pointer text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#f4cb46]"
          >
            <BackCoverFace />
          </button>
        ),
      },
    ],
    [data, goTo, isPage3, isPage5, isPage6, play, wallOpen],
  );

  // Exact invariant-geometry horizontal offsets for the always-800px book stage:
  // page 0: cover [400..800] -> shift -200px so centered at 0
  // page 2 + wallOpen: book [0..800] + flap [800..1072] -> shift -136px so centered at 0
  // page 7: closed back cover [0..400] + 44px gap + 396px EndPosterCard -> shift -20px
  const bookTranslateX =
    page === 0
      ? "-200px"
      : page === 2 && wallOpen
        ? "-136px"
        : page === 7
          ? "-20px"
          : "0px";

  const isSpreadOpen = page >= 1 && page <= 6;
  const leftStackDepth = Math.min(page, 5);
  const rightStackDepth = Math.max(0, Math.min(6 - page, 5));

  // Desk contact shadow driven purely via GPU transform (never animates left/right layout)
  const shadowTransform =
    page === 0
      ? "translate3d(200px, 0, 0) scaleX(0.5)"
      : page === 7
        ? "translate3d(-200px, 0, 0) scaleX(0.5)"
        : page === 2 && wallOpen
          ? "translate3d(136px, 0, 0) scaleX(1.34)"
          : "translate3d(0, 0, 0) scaleX(1)";

  const anyTurning = Object.keys(turningMap).length > 0;

  return (
    <DeskStage label="GITHUB WRAPPED" shadowOnTop={page !== 7}>
      {/* Strictly minimal 2-control top bar */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-50 flex items-center justify-between p-6">
        <Link
          href="/"
          aria-label="Back to Home"
          className="wrapped-action-btn wrapped-reveal-btn pointer-events-auto inline-flex items-center px-[9px]"
        >
          <ArrowLeft className="size-4 shrink-0" aria-hidden="true" />
          <span className="wrapped-reveal-label">
            <span>Back to Home</span>
          </span>
        </Link>

        <button
          type="button"
          onClick={() => {
            play("click");
            setShareOpen(true);
          }}
          className="wrapped-action-btn pointer-events-auto inline-flex items-center gap-2 px-4"
        >
          <Share2 className="size-3.5" aria-hidden="true" />
          <span>Share</span>
        </button>
      </header>

      {/* Edge navigation chevrons — smooth fade/scale instead of abrupt mount/unmount */}
      <button
        type="button"
        onClick={() => goTo(page - 1)}
        aria-label="Previous page"
        tabIndex={page > 0 ? 0 : -1}
        aria-hidden={page === 0}
        className={cn(
          "wrapped-action-btn fixed left-6 top-1/2 z-50 hidden size-9 -translate-y-1/2 items-center justify-center md:flex lg:left-8",
          page > 0 ? "pointer-events-auto opacity-100 scale-100" : "pointer-events-none opacity-0 scale-90",
        )}
      >
        <ChevronLeft className="size-4" aria-hidden="true" />
      </button>

      <button
        type="button"
        onClick={() => goTo(page + 1)}
        aria-label="Next page"
        tabIndex={page < MAX_PASSPORT_PAGE ? 0 : -1}
        aria-hidden={page === MAX_PASSPORT_PAGE}
        className={cn(
          "wrapped-action-btn fixed right-6 top-1/2 z-50 hidden size-9 -translate-y-1/2 items-center justify-center md:flex lg:right-8",
          page < MAX_PASSPORT_PAGE ? "pointer-events-auto opacity-100 scale-100" : "pointer-events-none opacity-0 scale-90",
        )}
      >
        <ChevronRight className="size-4" aria-hidden="true" />
      </button>

      {/* Main Centered Stage */}
      <main
        id="main"
        className="flex min-h-svh w-full items-center justify-center overflow-x-clip px-4 pb-12 pt-20 md:px-14 md:py-16"
        onTouchStart={(event) => {
          const touch = event.touches[0];
          if (touch) touchStart.current = { x: touch.clientX, y: touch.clientY };
        }}
        onTouchEnd={(event) => {
          const start = touchStart.current;
          const touch = event.changedTouches[0];
          touchStart.current = null;
          if (!start || !touch) return;
          const dx = touch.clientX - start.x;
          const dy = touch.clientY - start.y;
          if (Math.abs(dx) < 64 || Math.abs(dx) < Math.abs(dy) * 1.6) return;
          goTo(page + (dx < 0 ? 1 : -1));
        }}
      >
        {/* DESKTOP: Invariant-geometry 3D Book Stage + Smooth Overlay End Poster */}
        <div className="passport-desktop-scale relative hidden h-[520px] w-full max-w-[920px] items-center justify-center md:flex lg:h-[540px]">
          <div
            onClick={handleBookClick}
            onMouseMove={handleBookMove}
            onMouseLeave={() => setHoverSide(null)}
            className={cn(
              "book-scene relative h-[520px] w-[800px] shrink-0 lg:h-[540px]",
              isSpreadOpen && "cursor-pointer",
            )}
            style={{ transform: `translate3d(${bookTranslateX}, 0, 0)` }}
          >
            {/* GPU-composited desk contact shadow (soft multi-stop radial gradient — zero live blur pass) */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-10 inset-x-0 -top-2 origin-center rounded-[28px] transition-transform duration-[740ms] ease-[cubic-bezier(0.32,0.04,0.22,1)]"
              style={{
                transform: shadowTransform,
                background:
                  "radial-gradient(ellipse 52% 48% at center, rgba(6,22,12,0.48) 0%, rgba(6,22,12,0.24) 44%, rgba(6,22,12,0.07) 72%, transparent 94%)",
              }}
            />

            {/* 3D preserved interior stack */}
            <div className="book-body">
              {/* Ambient vintage postcard tucked in top pocket & drawn out on page 5 */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute right-0 top-0 h-full w-1/2"
                style={{
                  transformStyle: "preserve-3d",
                  opacity: page === 7 ? 0 : 1,
                  transition: page === 7 ? "opacity 220ms ease" : "opacity 320ms ease 260ms",
                }}
              >
                <Page5Postcard data={data} state={postcardState} />
              </div>

              {/* Hardcover outer lip + dynamic left/right cream page-stack thickness (smooth fade, no pop!) */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-[5px] rounded-[18px] bg-gradient-to-b from-[#2c3d8a] to-[#1a2558] shadow-[0_24px_48px_-14px_rgba(6,22,12,0.55)]"
                style={{
                  transform: "translateZ(-4px)",
                  opacity: isSpreadOpen ? 1 : 0,
                  transition: isSpreadOpen ? "opacity 260ms ease" : "opacity 260ms ease 400ms",
                }}
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-[3px] left-0 w-1/2 rounded-l-[13px]"
                style={{
                  transform: "translateZ(-3.2px)",
                  boxShadow: stackEdgeShadow(leftStackDepth, "left"),
                  opacity: isSpreadOpen ? 1 : 0,
                  transition: isSpreadOpen ? "opacity 240ms ease" : "opacity 220ms ease 360ms",
                }}
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-[3px] right-0 w-1/2 rounded-r-[13px]"
                style={{
                  transform: "translateZ(-3.2px)",
                  boxShadow: stackEdgeShadow(rightStackDepth, "right"),
                  opacity: isSpreadOpen ? 1 : 0,
                  transition: isSpreadOpen ? "opacity 240ms ease" : "opacity 220ms ease 360ms",
                }}
              />

              {/* Directional cast shadow swept onto underlying resting pages mid-turn */}
              {castPulse ? (
                <div
                  key={`cast-plane-${castPulse.id}`}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0"
                  style={
                    {
                      transform: "translateZ(1.95px)",
                      ["--cast-dur" as string]: `${castPulse.durationMs}ms`,
                      ["--cast-delay" as string]: `${castPulse.delayMs}ms`,
                    } as CSSProperties
                  }
                >
                  <div
                    className={cn(
                      "absolute inset-y-0 left-0 w-1/2 rounded-l-[14px]",
                      castPulse.dir === "fwd" ? "book-cast-fwd-left" : "book-cast-bwd-left",
                    )}
                    style={{
                      background:
                        "linear-gradient(270deg, rgba(16,14,10,0.48) 0%, rgba(16,14,10,0.16) 44%, transparent 88%)",
                    }}
                  />
                  <div
                    className={cn(
                      "absolute inset-y-0 right-0 w-1/2 rounded-r-[14px]",
                      castPulse.dir === "fwd" ? "book-cast-fwd-right" : "book-cast-bwd-right",
                    )}
                    style={{
                      background:
                        "linear-gradient(90deg, rgba(16,14,10,0.48) 0%, rgba(16,14,10,0.16) 44%, transparent 88%)",
                    }}
                  />
                </div>
              ) : null}

              {/* Leaves — always permanently anchored at spine left: 50% */}
              {leaves.map((leaf) => {
                const turned = leaf.id < page;
                const turnEntry = turningMap[leaf.id];
                const isTurning = Boolean(turnEntry);

                const peekRight = !isTurning && !turned && leaf.id === page && hoverSide === "right";
                const peekLeft = !isTurning && turned && leaf.id === page - 1 && hoverSide === "left";

                const zIndex = isTurning && turnEntry
                  ? 50 + (turnEntry.dir === "fwd" ? leaf.id : 10 - leaf.id)
                  : turned
                    ? 10 + leaf.id
                    : 30 - leaf.id;

                const baseAngle = turned
                  ? peekLeft
                    ? -171.5
                    : -180
                  : peekRight
                    ? -8.5
                    : 0;

                const stackZ = leafStackZ(leaf.id);
                const durMs = turnEntry?.durationMs ?? (leaf.isCover ? COVER_DURATION_MS : INNER_DURATION_MS);
                const delayMs = turnEntry?.delayMs ?? 0;

                return (
                  <div
                    key={leaf.id}
                    data-leaf={leaf.id}
                    data-turning={isTurning ? turnEntry?.dir : undefined}
                    onTransitionEnd={(event) => {
                      if (event.propertyName !== "transform" || event.target !== event.currentTarget) return;
                      if (turnEntry) finishLeafTurn(leaf.id, turnEntry.token);
                    }}
                    className={cn(
                      "book-leaf absolute left-1/2",
                      leaf.isCover ? "inset-y-0 w-[400px] book-leaf-cover" : "inset-y-[2px] w-[398px]",
                      !isTurning && "book-leaf-peek",
                      (isTurning || peekLeft || peekRight) && "book-leaf-active",
                    )}
                    style={
                      {
                        zIndex,
                        width: leaf.isCover ? "400px" : "398px",
                        top: leaf.isCover ? "0px" : "2px",
                        bottom: leaf.isCover ? "0px" : "2px",
                        ["--leaf-dur" as string]: `${durMs}ms`,
                        ["--leaf-delay" as string]: `${delayMs}ms`,
                        transform: `rotateY(${baseAngle}deg) translateZ(${stackZ}px)`,
                      } as CSSProperties
                    }
                  >
                    {/* FRONT face */}
                    <div className="book-face book-face-front">
                      {leaf.front}
                      {isTurning ? (
                        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-r-[14px]">
                          <div
                            key={`sf-${turnEntry!.token}`}
                            className="book-sweep-front"
                            style={{
                              backgroundImage:
                                "linear-gradient(90deg, rgba(16,14,10,0.4) 0%, rgba(16,14,10,0.06) 28%, rgba(255,253,245,0.34) 50%, rgba(16,14,10,0.06) 74%, rgba(16,14,10,0.22) 100%)",
                            }}
                          />
                        </div>
                      ) : null}
                      {peekRight ? (
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-y-0 right-0 w-10 rounded-r-[14px]"
                          style={{
                            background:
                              "linear-gradient(270deg, rgba(255,253,245,0.28) 0%, rgba(26,25,23,0.08) 55%, transparent 100%)",
                          }}
                        />
                      ) : null}
                    </div>

                    {/* BACK face */}
                    <div className="book-face book-face-back">
                      {leaf.back}
                      {isTurning ? (
                        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-l-[14px]">
                          <div
                            key={`sb-${turnEntry!.token}`}
                            className="book-sweep-back"
                            style={{
                              backgroundImage:
                                "linear-gradient(270deg, rgba(16,14,10,0.4) 0%, rgba(16,14,10,0.06) 28%, rgba(255,253,245,0.34) 50%, rgba(16,14,10,0.06) 74%, rgba(16,14,10,0.22) 100%)",
                            }}
                          />
                        </div>
                      ) : null}
                      {peekLeft ? (
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-y-0 left-0 w-10 rounded-l-[14px]"
                          style={{
                            background:
                              "linear-gradient(90deg, rgba(255,253,245,0.28) 0%, rgba(26,25,23,0.08) 55%, transparent 100%)",
                          }}
                        />
                      ) : null}
                    </div>
                  </div>
                );
              })}

              {/* Persistent spine crease AO breathing subtly deeper mid-turn */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-1/2 w-12 -translate-x-1/2"
                style={{
                  transform: "translateZ(2.05px)",
                  opacity: !isSpreadOpen ? 0 : anyTurning ? 0.85 : 0.42,
                  transition: "opacity 280ms ease",
                  background:
                    "linear-gradient(90deg, transparent 0%, rgba(16,14,10,0.16) 46%, rgba(16,14,10,0.26) 50%, rgba(16,14,10,0.14) 54%, transparent 100%)",
                }}
              />
            </div>
          </div>

          {/* Absolutely positioned End Poster Card so closing the back cover (6→7 & 7→6) never snaps layout */}
          <AnimatePresence>
            {page === 7 ? (
              <motion.div
                key="end-poster"
                initial={{ opacity: 0, x: 40, scale: 0.985 }}
                animate={{
                  opacity: 1,
                  x: 0,
                  scale: 1,
                  transition: { duration: 0.5, delay: 0.24, ease: [0.32, 0.04, 0.22, 1] },
                }}
                exit={{
                  opacity: 0,
                  x: 28,
                  scale: 0.985,
                  transition: { duration: 0.24, ease: [0.4, 0, 1, 1] },
                }}
                className="absolute left-1/2 top-1/2 ml-[24px] w-[396px] -translate-y-1/2"
              >
                <EndPosterCard nextYear={data.year + 1} />
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>

        {/* MOBILE: Smooth overlapping directional spread transitions (no blank gap!) */}
        <div className="relative w-full max-w-[430px] overflow-x-clip md:hidden">
          <AnimatePresence mode="popLayout" custom={navDir} initial={false}>
            <motion.div
              key={page}
              custom={navDir}
              variants={mobileSpreadVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.28, ease: [0.23, 1, 0.32, 1] }}
              className="w-full"
            >
              {page === 0 ? (
                <div className="mx-auto aspect-[0.72] w-full max-w-[340px]">
                  <button
                    type="button"
                    onClick={() => goTo(1)}
                    className="block size-full text-left"
                    aria-label="Open Developer Passport"
                  >
                    <FrontCoverFace data={data} />
                  </button>
                </div>
              ) : page === 7 ? (
                <div className="flex flex-col items-center gap-6">
                  <button
                    type="button"
                    onClick={() => goTo(6)}
                    aria-label="Turn back to Exit spread"
                    className="aspect-[0.72] w-full max-w-[300px]"
                  >
                    <BackCoverFace />
                  </button>
                  <EndPosterCard nextYear={data.year + 1} />
                </div>
              ) : (
                <div
                  onClick={handleBookClick}
                  className="cursor-pointer overflow-hidden rounded-[16px] bg-[#2a3a82] p-[5px] shadow-[0_24px_48px_-14px_rgba(6,22,12,0.58)]"
                >
                  <div className="flex flex-col gap-0.5 overflow-hidden rounded-[12px]">
                    {page === 1 && (
                      <>
                        <div className="grid min-h-[420px]"><Page1LeftFace data={data} /></div>
                        <div className="relative grid min-h-[420px] pb-12"><Page1RightFace data={data} /></div>
                      </>
                    )}
                    {page === 2 && (
                      <>
                        <div className="grid min-h-[340px]"><Page2LeftFace data={data} /></div>
                        <div className="relative grid min-h-[440px]">
                          <Page2RightFace data={data} wallOpen={wallOpen} onToggleWall={() => setWallOpen((v) => !v)} />
                        </div>
                      </>
                    )}
                    {page === 3 && (
                      <>
                        <div className="grid min-h-[340px]"><Page3LeftFace data={data} /></div>
                        <div className="grid min-h-[360px]"><Page3RightFace data={data} active /></div>
                      </>
                    )}
                    {page === 4 && (
                      <>
                        <div className="grid min-h-[360px]"><Page4LeftFace data={data} /></div>
                        <div className="relative grid min-h-[390px] pb-8"><Page4RightFace data={data} /></div>
                      </>
                    )}
                    {page === 5 && (
                      <>
                        <div className="grid min-h-[400px]"><RhythmLeftPage data={data} /></div>
                        <div className="grid min-h-[390px]"><RhythmRightPage data={data} active /></div>
                      </>
                    )}
                    {page === 6 && (
                      <>
                        <div className="grid min-h-[360px]"><ExitLeftPage data={data} /></div>
                        <div className="grid min-h-[320px]"><ExitRightPage data={data} active /></div>
                      </>
                    )}
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>

          <div className="mt-5 flex items-center justify-between md:hidden">
            <button
              type="button"
              onClick={() => goTo(page - 1)}
              disabled={page === 0}
              aria-label="Previous page"
              className="wrapped-action-btn inline-flex items-center gap-1.5 px-3.5 text-xs disabled:opacity-30"
            >
              <ChevronLeft className="size-3.5" aria-hidden="true" /> Prev
            </button>
            <button
              type="button"
              onClick={() => goTo(page + 1)}
              disabled={page === MAX_PASSPORT_PAGE}
              aria-label="Next page"
              className="wrapped-action-btn inline-flex items-center gap-1.5 px-3.5 text-xs disabled:opacity-30"
            >
              Next <ChevronRight className="size-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </main>

      <p aria-live="polite" className="sr-only">
        Page {page} of {MAX_PASSPORT_PAGE}: {currentMeta.title}
      </p>

      <PassportIndex
        open={indexOpen}
        activePage={page}
        onClose={() => setIndexOpen(false)}
        onGoTo={(target) => {
          setIndexOpen(false);
          goTo(target);
        }}
        data={data}
      />

      <ShareModal open={shareOpen} onClose={() => setShareOpen(false)} data={data} />
    </DeskStage>
  );
}
