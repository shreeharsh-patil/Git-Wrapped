"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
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

export function PassportExperience({
  data,
  initialPage = 0,
}: {
  data: WrappedData;
  initialPage?: number;
}) {
  const [page, setPage] = useState<number>(() => clampPage(initialPage));
  const [indexOpen, setIndexOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [wallOpen, setWallOpen] = useState(false);
  const [hoverSide, setHoverSide] = useState<"left" | "right" | null>(null);
  const [turningMap, setTurningMap] = useState<Record<number, "fwd" | "bwd">>({});
  const [castPulse, setCastPulse] = useState<{ id: number; dir: "fwd" | "bwd" } | null>(null);

  const wallTimerRef = useRef<number | null>(null);
  const turnTimersRef = useRef<Map<number, number>>(new Map());
  const castTimerRef = useRef<number | null>(null);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const wheelAccum = useRef(0);
  const wheelIdleTimer = useRef<number | null>(null);
  const wheelLockUntil = useRef(0);
  const pageRef = useRef(page);
  const { play } = useSound();

  useEffect(() => {
    pageRef.current = page;
  }, [page]);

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

      // Register every leaf crossed in this flip so rapid multi-page jumps stay cleanly layered
      setTurningMap((current) => {
        const updated = { ...current };
        for (let i = lo; i < hi; i++) updated[i] = dir;
        return updated;
      });
      for (let i = lo; i < hi; i++) {
        const prevTimer = turnTimersRef.current.get(i);
        if (prevTimer) window.clearTimeout(prevTimer);
        const timerId = window.setTimeout(() => {
          setTurningMap((current) => {
            if (!(i in current)) return current;
            const copy = { ...current };
            delete copy[i];
            return copy;
          });
          turnTimersRef.current.delete(i);
        }, i === 0 || i === 6 ? 900 : 810);
        turnTimersRef.current.set(i, timerId);
      }

      if (castTimerRef.current) window.clearTimeout(castTimerRef.current);
      setCastPulse({ id: Date.now(), dir });
      castTimerRef.current = window.setTimeout(() => setCastPulse(null), 820);

      if (wallTimerRef.current) {
        window.clearTimeout(wallTimerRef.current);
        wallTimerRef.current = null;
      }

      setPage(next);
      setHoverSide(null);

      if (next !== 2) {
        setWallOpen(false);
      } else {
        wallTimerRef.current = window.setTimeout(() => setWallOpen(true), 760);
      }

      syncUrl(next);
      play(next === 6 || next === 7 ? "mission" : next === 0 ? "click" : "transition");
    },
    [play, syncUrl],
  );

  // Initial mount gatefold open & cleanup
  useEffect(() => {
    const timers = turnTimersRef.current;
    if (initialPage === 2) {
      wallTimerRef.current = window.setTimeout(() => setWallOpen(true), 520);
    }
    return () => {
      if (wallTimerRef.current) window.clearTimeout(wallTimerRef.current);
      if (castTimerRef.current) window.clearTimeout(castTimerRef.current);
      if (wheelIdleTimer.current) window.clearTimeout(wheelIdleTimer.current);
      timers.forEach((id) => window.clearTimeout(id));
      timers.clear();
    };
  }, [initialPage]);

  // Browser back/forward sync
  useEffect(() => {
    const onPop = () => {
      const raw = new URLSearchParams(window.location.search).get("page");
      const next = raw ? clampPage(Number(raw)) : 0;
      setPage(next);
      setWallOpen(next === 2);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  // Scroll wheel / trackpad gesture paging (one smooth page per swipe with inertia lock)
  useEffect(() => {
    const onWheel = (event: WheelEvent) => {
      if (indexOpen || shareOpen) return;
      // Allow zoom shortcuts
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
      }, 180);

      if (Math.abs(wheelAccum.current) >= 42) {
        const forward = wheelAccum.current > 0;
        wheelAccum.current = 0;
        wheelLockUntil.current = now + 560;
        goTo(pageRef.current + (forward ? 1 : -1));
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
          goTo(page + 1);
          break;
        case "ArrowLeft":
        case "ArrowUp":
        case "PageUp":
          event.preventDefault();
          goTo(page - 1);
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
          if (page === 2) setWallOpen((v) => !v);
          break;
        default:
          break;
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [goTo, indexOpen, page, play, shareOpen]);

  /**
   * Direct left-click paging on either page half of the book.
   * Respects real links, stamps, gatefold flaps, and buttons inside the pages!
   */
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
    const nextSide = relX > 0.72 && page < MAX_PASSPORT_PAGE ? "right" : relX < 0.28 && page > 0 ? "left" : null;
    if (nextSide !== hoverSide) setHoverSide(nextSide);
  };

  const currentMeta = PASSPORT_PAGES[page] ?? PASSPORT_PAGES[0]!;

  const leaves = [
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
    { id: 3, isCover: false, front: <Page3RightFace data={data} />, back: <Page4LeftFace data={data} /> },
    { id: 4, isCover: false, front: <Page4RightFace data={data} />, back: <RhythmLeftPage data={data} /> },
    { id: 5, isCover: false, front: <RhythmRightPage data={data} />, back: <ExitLeftPage data={data} /> },
    {
      id: 6,
      isCover: true,
      front: <ExitRightPage data={data} />,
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
  ];

  const bookTranslateX =
    page === 0
      ? "-25%"
      : page === 2 && wallOpen
        ? "-16.5%"
        : page === 7
          ? "-2%"
          : "0%";

  const leftStackDepth = Math.min(page, 5);
  const rightStackDepth = Math.max(0, Math.min(6 - page, 5));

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

      {/* Edge navigation chevrons */}
      {page > 0 ? (
        <button
          type="button"
          onClick={() => goTo(page - 1)}
          aria-label="Previous page"
          className="wrapped-action-btn fixed left-8 top-1/2 z-50 hidden size-9 -translate-y-1/2 items-center justify-center md:flex"
        >
          <ChevronLeft className="size-4" aria-hidden="true" />
        </button>
      ) : null}

      {page < MAX_PASSPORT_PAGE ? (
        <button
          type="button"
          onClick={() => goTo(page + 1)}
          aria-label="Next page"
          className="wrapped-action-btn fixed right-8 top-1/2 z-50 hidden size-9 -translate-y-1/2 items-center justify-center md:flex"
        >
          <ChevronRight className="size-4" aria-hidden="true" />
        </button>
      ) : null}

      {/* Main Centered Stage */}
      <main
        id="main"
        className="flex min-h-svh w-full items-center justify-center overflow-x-clip px-4 py-16 md:px-14"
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
        {/* DESKTOP: True 3D Curved-Feel Double-Sided Book */}
        <div
          className={cn(
            "relative hidden w-full items-center justify-center md:flex",
            page === 7 ? "max-w-[1060px] gap-10" : "max-w-[920px]",
          )}
        >
          <div
            onClick={handleBookClick}
            onMouseMove={handleBookMove}
            onMouseLeave={() => setHoverSide(null)}
            className={cn(
              "book-scene relative h-[520px] shrink-0 transition-transform duration-[840ms] ease-[cubic-bezier(0.38,0.06,0.22,1)] lg:h-[540px]",
              page >= 1 && page <= 6 && "cursor-pointer",
            )}
            style={{
              width: page === 7 ? "400px" : "800px",
              transform: page === 7 ? "translateX(0)" : `translateX(${bookTranslateX})`,
            }}
          >
            {/* Ambient sliding vintage postcard slot */}
            {page <= 5 ? (
              <div
                aria-hidden="true"
                className={cn(
                  "pointer-events-none absolute right-0 top-0 h-full w-1/2",
                  page === 5 ? "z-[45]" : "z-[5]",
                )}
              >
                <Page5Postcard data={data} revealed={page === 5} />
              </div>
            ) : null}

            {/* Soft desk contact shadow */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-5 top-4 rounded-[18px] transition-all duration-[840ms] ease-[cubic-bezier(0.38,0.06,0.22,1)]"
              style={{
                left: page === 0 ? "50%" : "0%",
                right: page === 7 ? "0%" : page === 2 && wallOpen ? "-34%" : "0%",
                background:
                  "radial-gradient(ellipse at center, rgba(6,22,12,0.54), rgba(6,22,12,0.18) 68%, transparent 80%)",
                filter: "blur(20px)",
              }}
            />

            {/* Hardcover outer lip + dynamic left/right cream page-stack thickness */}
            {page >= 1 && page <= 6 ? (
              <>
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -inset-[5px] rounded-[18px] bg-gradient-to-b from-[#2c3d8a] to-[#1a2558] shadow-[0_24px_48px_-14px_rgba(6,22,12,0.55)]"
                />
                {/* Left paper stack thickness */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-[3px] left-0 w-1/2 rounded-l-[13px] transition-shadow duration-500"
                  style={{ boxShadow: stackEdgeShadow(leftStackDepth, "left") }}
                />
                {/* Right paper stack thickness */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-[3px] right-0 w-1/2 rounded-r-[13px] transition-shadow duration-500"
                  style={{ boxShadow: stackEdgeShadow(rightStackDepth, "right") }}
                />
              </>
            ) : null}

            {/* Dynamic cast shadow swept onto underlying left/right pages mid-turn */}
            {castPulse ? (
              <>
                <div
                  key={`cl-${castPulse.id}`}
                  aria-hidden="true"
                  className="book-cast-shadow-left pointer-events-none absolute inset-y-0 left-0 z-[38] w-1/2 rounded-l-[14px]"
                  style={{
                    background:
                      "linear-gradient(270deg, rgba(16,14,10,0.46) 0%, rgba(16,14,10,0.18) 42%, transparent 85%)",
                  }}
                />
                <div
                  key={`cr-${castPulse.id}`}
                  aria-hidden="true"
                  className="book-cast-shadow-right pointer-events-none absolute inset-y-0 right-0 z-[38] w-1/2 rounded-r-[14px]"
                  style={{
                    background:
                      "linear-gradient(90deg, rgba(16,14,10,0.46) 0%, rgba(16,14,10,0.18) 42%, transparent 85%)",
                  }}
                />
              </>
            ) : null}

            {/* Leaves */}
            {leaves.map((leaf) => {
              const turned = leaf.id < page;
              const turnDir = turningMap[leaf.id];
              const isTurning = Boolean(turnDir);

              // Hover peek lift on top-most left/right leaf so left-clickability feels tactile
              const peekRight = !isTurning && !turned && leaf.id === page && hoverSide === "right";
              const peekLeft = !isTurning && turned && leaf.id === page - 1 && hoverSide === "left";

              const zIndex = isTurning
                ? 50 + (turnDir === "fwd" ? leaf.id : 10 - leaf.id)
                : turned
                  ? 10 + leaf.id
                  : 30 - leaf.id;

              const hideOffPage = page === 7 && leaf.id < 6;
              const baseAngle = turned
                ? peekLeft
                  ? -174.5
                  : -180
                : peekRight
                  ? -5.5
                  : 0;

              return (
                <div
                  key={leaf.id}
                  className={cn(
                    "book-leaf absolute inset-y-0 w-[400px]",
                    leaf.isCover && "book-leaf-cover",
                    hideOffPage && "pointer-events-none opacity-0",
                  )}
                  style={{
                    left: page === 7 ? "400px" : "50%",
                    zIndex,
                    transform: `rotateY(${baseAngle}deg)`,
                  }}
                >
                  <div
                    className={cn(
                      "relative size-full",
                      !leaf.isCover && turnDir === "fwd" && "book-leaf-inner-fwd",
                      !leaf.isCover && turnDir === "bwd" && "book-leaf-inner-bwd",
                    )}
                    style={{ transformStyle: "preserve-3d", transformOrigin: "left center" }}
                  >
                    {/* FRONT face */}
                    <div className="book-face">
                      {leaf.front}
                      {/* Traveling specular light crest + curved fold gradient */}
                      {isTurning ? (
                        <div
                          aria-hidden="true"
                          className="book-sweep-front pointer-events-none absolute inset-0 rounded-r-[14px]"
                          style={{
                            backgroundImage:
                              "linear-gradient(90deg, rgba(16,14,10,0.42) 0%, rgba(16,14,10,0.08) 28%, rgba(255,253,245,0.34) 52%, rgba(16,14,10,0.08) 76%, rgba(16,14,10,0.28) 100%)",
                            backgroundSize: "200% 100%",
                          }}
                        />
                      ) : null}
                    </div>

                    {/* BACK face */}
                    <div className="book-face book-face-back">
                      {leaf.back}
                      {isTurning ? (
                        <div
                          aria-hidden="true"
                          className="book-sweep-back pointer-events-none absolute inset-0 rounded-l-[14px]"
                          style={{
                            backgroundImage:
                              "linear-gradient(270deg, rgba(16,14,10,0.42) 0%, rgba(16,14,10,0.08) 28%, rgba(255,253,245,0.32) 52%, rgba(16,14,10,0.08) 76%, rgba(16,14,10,0.26) 100%)",
                            backgroundSize: "200% 100%",
                          }}
                        />
                      ) : null}
                    </div>
                  </div>
                </div>
              );
            })}

            {/* Subtle persistent spine AO line breathing deeper mid-turn */}
            {page >= 1 && page <= 6 ? (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-1/2 z-[40] w-12 -translate-x-1/2 transition-opacity duration-300"
                style={{
                  opacity: castPulse ? 0.95 : 0.45,
                  background:
                    "linear-gradient(90deg, transparent 0%, rgba(16,14,10,0.16) 46%, rgba(16,14,10,0.28) 50%, rgba(16,14,10,0.14) 54%, transparent 100%)",
                }}
              />
            ) : null}
          </div>

          {page === 7 ? (
            <div className="shrink-0">
              <EndPosterCard nextYear={data.year + 1} />
            </div>
          ) : null}
        </div>

        {/* MOBILE: Clean stacked spread + direct tap/swipe + arrows */}
        <div className="w-full max-w-[430px] md:hidden">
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
                    <div className="min-h-[420px]"><Page1LeftFace data={data} /></div>
                    <div className="relative min-h-[420px] pb-12"><Page1RightFace data={data} /></div>
                  </>
                )}
                {page === 2 && (
                  <>
                    <div className="min-h-[340px]"><Page2LeftFace data={data} /></div>
                    <div className="relative min-h-[440px]">
                      <Page2RightFace data={data} wallOpen={wallOpen} onToggleWall={() => setWallOpen((v) => !v)} />
                    </div>
                  </>
                )}
                {page === 3 && (
                  <>
                    <div className="min-h-[340px]"><Page3LeftFace data={data} /></div>
                    <div className="min-h-[360px]"><Page3RightFace data={data} /></div>
                  </>
                )}
                {page === 4 && (
                  <>
                    <div className="min-h-[360px]"><Page4LeftFace data={data} /></div>
                    <div className="relative min-h-[390px] pb-8"><Page4RightFace data={data} /></div>
                  </>
                )}
                {page === 5 && (
                  <>
                    <div className="min-h-[400px]"><RhythmLeftPage data={data} /></div>
                    <div className="min-h-[390px]"><RhythmRightPage data={data} /></div>
                  </>
                )}
                {page === 6 && (
                  <>
                    <div className="min-h-[360px]"><ExitLeftPage data={data} /></div>
                    <div className="min-h-[320px]"><ExitRightPage data={data} /></div>
                  </>
                )}
              </div>
            </div>
          )}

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
