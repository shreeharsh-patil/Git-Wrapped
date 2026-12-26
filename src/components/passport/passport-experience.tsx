"use client";

import { memo, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowLeft, ChevronLeft, ChevronRight, Share2 } from "lucide-react";
import type { WrappedData } from "@/lib/types";
import { MAX_PASSPORT_PAGE, PASSPORT_PAGES } from "@/lib/chapters";
import { useSound } from "@/components/audio/sound-provider";
import { useHydrated } from "@/components/motion/use-hydrated";
import { createBookEngine, initialLeafTransform, initialSceneTransform, type BookEngine } from "@/components/passport/book-engine";
import { DeskStage } from "@/components/passport/desk-stage";
import { PassportIndex } from "@/components/passport/passport-index";
import { StarButton } from "@/components/ui/star-button";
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
  WallFlapFaces,
} from "@/components/passport/passport-pages-faces";
import { RhythmLeftPage, RhythmRightPage } from "@/components/passport/spreads/spread-rhythm-exact";
import { ExitLeftPage, ExitRightPage } from "@/components/passport/spreads/spread-exit-exact";
import { cn } from "@/lib/utils";

/* Turning a page changes `page`, not what is printed on it, so the faces skip that render. */
const CoverFront = memo(FrontCoverFace);
const CoverBack = memo(BackCoverFace);
const YearLeft = memo(Page1LeftFace);
const YearRight = memo(Page1RightFace);
const BuiltLeft = memo(Page2LeftFace);
const BuiltRight = memo(Page2RightFace);
const OutputLeft = memo(Page3LeftFace);
const OutputRight = memo(Page3RightFace);
const SkillsLeft = memo(Page4LeftFace);
const SkillsRight = memo(Page4RightFace);
const RhythmLeft = memo(RhythmLeftPage);
const RhythmRight = memo(RhythmRightPage);
const ExitLeft = memo(ExitLeftPage);
const ExitRight = memo(ExitRightPage);
const WallFlap = memo(WallFlapFaces);
/** A little longer than the wall takes to fold or unfold */
const WALL_SETTLE_MS = 800;

const POSTCARD_DRAW_MS = 760;
const POSTCARD_TUCK_MS = 460;

function clampPage(page: number): number {
  if (!Number.isFinite(page)) return 0;
  return Math.max(0, Math.min(MAX_PASSPORT_PAGE, Math.trunc(page)));
}

/** The stacked phone layout is the `md:hidden` one; on a desktop it never needs to exist after load. */
const PHONE_QUERY = "(max-width: 767px)";
const subscribeToPhoneQuery = (onChange: () => void) => {
  const query = window.matchMedia(PHONE_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
};
const isPhoneLayout = () => window.matchMedia(PHONE_QUERY).matches;
const usePhoneLayout = () => useSyncExternalStore(subscribeToPhoneQuery, isPhoneLayout, () => true);

/**
 * On a phone each spread is one sheet hinged on its left edge. Going forward the old sheet swings
 * away over the new one; going back it swings in again on top.
 */
const TURNED = { opacity: 0, rotateY: -72, x: -18, scale: 1, zIndex: 2 };
const UNDERNEATH = { opacity: 0, rotateY: 0, x: 0, scale: 0.965, zIndex: 1 };
const mobileSpreadVariants = {
  enter: (dir: number) => (dir >= 0 ? UNDERNEATH : TURNED),
  center: (dir: number) => ({
    opacity: 1,
    rotateY: 0,
    x: 0,
    scale: 1,
    zIndex: dir >= 0 ? 1 : 2,
    transition: { duration: 0.46, ease: [0.23, 1, 0.32, 1] as const, opacity: { duration: 0.08 } },
  }),
  exit: (dir: number) => ({
    ...(dir >= 0 ? TURNED : UNDERNEATH),
    transition: {
      duration: 0.4,
      ease: [0.4, 0, 0.5, 1] as const,
      zIndex: { duration: 0 },
      // Paper is opaque: a sheet fades only when nearly edge-on, or once another one covers it
      opacity: dir >= 0 ? { duration: 0.16, delay: 0.24 } : { duration: 0.08, delay: 0.32 },
    },
  }),
};
const mobileFadeVariants = {
  enter: { opacity: 0 },
  center: { opacity: 1, transition: { duration: 0.2 } },
  exit: { opacity: 0, transition: { duration: 0.12 } },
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
  /** The page the book lies open at, which trails `page` while a leaf is in the air */
  const [restingPage, setRestingPage] = useState<number>(startPage);
  const [navDir, setNavDir] = useState<number>(1);
  const [indexOpen, setIndexOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [wallOpen, setWallOpen] = useState(false);
  const [wallFacing, setWallFacing] = useState<"front" | "back" | null>(null);
  const [postcardState, setPostcardState] = useState<"tucked" | "drawn" | "drawing" | "tucking">(
    startPage === 5 ? "drawn" : "tucked",
  );
  /** Pages the book has come to rest on. Their details play in once and then stay put. */
  const [visited, setVisited] = useState<ReadonlySet<number>>(() => new Set([startPage]));

  const [posterOut, setPosterOut] = useState(startPage === MAX_PASSPORT_PAGE);

  const sceneRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<BookEngine | null>(null);
  const postcardTimerRef = useRef<number | null>(null);
  const pressRef = useRef<{ x: number; y: number } | null>(null);
  const draggedRef = useRef(false);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const wheelAccum = useRef(0);
  const wheelIdleTimer = useRef<number | null>(null);
  const wheelLockUntil = useRef(0);
  const pageRef = useRef(page);
  const { play } = useSound();

  useEffect(() => {
    pageRef.current = page;
  }, [page]);

  const movePostcard = useCallback((to: "drawn" | "tucked") => {
    if (postcardTimerRef.current) window.clearTimeout(postcardTimerRef.current);
    setPostcardState(to === "drawn" ? "drawing" : "tucking");
    postcardTimerRef.current = window.setTimeout(
      () => setPostcardState(to),
      to === "drawn" ? POSTCARD_DRAW_MS : POSTCARD_TUCK_MS,
    );
  }, []);

  const handleSettle = useCallback(
    (settledPage: number) => {
      setRestingPage(settledPage);
      setVisited((seen) => (seen.has(settledPage) ? seen : new Set(seen).add(settledPage)));
      // On a phone the calendar would open on top of the repositories, so there it waits to be asked.
      if (settledPage === 2 && !isPhoneLayout()) setWallOpen(true);
      if (settledPage === 5) movePostcard("drawn");
    },
    [movePostcard],
  );

  useEffect(() => {
    if (!sceneRef.current) return;
    const engine = createBookEngine(sceneRef.current, {
      page: pageRef.current,
      onSettle: handleSettle,
      onDeskClear: () => setPosterOut(true),
    });
    engineRef.current = engine;
    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, [handleSettle]);

  useEffect(() => {
    engineRef.current?.setWall(wallOpen && page === 2);
  }, [page, wallOpen]);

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

      engineRef.current?.goTo(next);
      if (postcardState === "drawn" || postcardState === "drawing") movePostcard("tucked");
      setNavDir(next > prev ? 1 : -1);
      setPage(next);
      setWallOpen(false);
      setPosterOut(false);

      if (isPhoneLayout()) window.scrollTo({ top: 0 });
      syncUrl(next);
      play(next === 6 || next === 7 ? "mission" : next === 0 ? "click" : "transition");
    },
    [movePostcard, play, postcardState, syncUrl],
  );

  const goToRef = useRef(goTo);
  useEffect(() => {
    goToRef.current = goTo;
  }, [goTo]);

  const toggleWall = useCallback(() => {
    play("click");
    setWallOpen((v) => !v);
  }, [play]);

  // Like the pages, the wall changes which side is usable once it lies still
  useEffect(() => {
    if (page !== restingPage) return;
    const facing = page !== 2 ? null : wallOpen ? "back" : "front";
    const timer = window.setTimeout(() => setWallFacing(facing), WALL_SETTLE_MS);
    return () => window.clearTimeout(timer);
  }, [page, restingPage, wallOpen]);

  // Landing directly on the wall spread still unfolds it
  useEffect(() => {
    const wallTimer = startPage === 2 ? window.setTimeout(() => setWallOpen(pageRef.current === 2 && !isPhoneLayout()), 520) : null;
    return () => {
      if (wallTimer) window.clearTimeout(wallTimer);
      if (postcardTimerRef.current) window.clearTimeout(postcardTimerRef.current);
      if (wheelIdleTimer.current) window.clearTimeout(wheelIdleTimer.current);
    };
  }, [startPage]);

  // Browser back/forward sync
  useEffect(() => {
    const onPop = () => {
      const raw = new URLSearchParams(window.location.search).get("page");
      const next = raw ? clampPage(Number(raw)) : 0;
      setNavDir(next >= pageRef.current ? 1 : -1);
      if (postcardTimerRef.current) window.clearTimeout(postcardTimerRef.current);
      engineRef.current?.jumpTo(next);
      setPage(next);
      setWallOpen(false);
      setPosterOut(false);
      setPostcardState("tucked");
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  // Scroll wheel / trackpad gesture paging (one smooth page per swipe with inertia lock)
  useEffect(() => {
    const onWheel = (event: WheelEvent) => {
      if (indexOpen || shareOpen) return;
      if (event.ctrlKey || event.metaKey) return;
      // The stacked layout is taller than the window and scrolls like any other page
      if (isPhoneLayout()) return;

      const vertical = Math.abs(event.deltaY) >= Math.abs(event.deltaX);
      const delta = vertical ? event.deltaY : event.deltaX;
      if (Math.abs(delta) < 2) return;

      const now = performance.now();
      const doc = document.documentElement;
      const room = delta > 0 ? doc.scrollHeight - doc.clientHeight - doc.scrollTop : doc.scrollTop;
      if (vertical && room > 1) {
        // In a short window, reach the end of the page first; the same swipe must not also turn it
        wheelAccum.current = 0;
        wheelLockUntil.current = now + 250;
        return;
      }

      event.preventDefault();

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
      const target = event.target instanceof Element ? event.target : null;
      if (target?.closest("input, textarea, select, [contenteditable='true']")) return;
      if (indexOpen || shareOpen) return;
      // Space presses whatever button has the focus
      if (event.key === " " && target?.closest("button, a")) return;
      // The stacked layout needs these for scrolling
      if (isPhoneLayout() && [" ", "ArrowDown", "ArrowUp", "PageDown", "PageUp"].includes(event.key)) return;

      switch (event.shiftKey && event.key === " " ? "PageUp" : event.key) {
        case "ArrowRight":
        case "ArrowDown":
        case "PageDown":
        case " ":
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
    const rect = event.currentTarget.getBoundingClientRect();
    const relX = (event.clientX - rect.left) / rect.width;
    const onSpread = page > 0 && page < MAX_PASSPORT_PAGE && !target?.closest("a, button, [role='button'], [role='link']");
    engineRef.current?.peek(!onSpread ? null : relX > 0.72 ? "right" : relX < 0.28 ? "left" : null);
  };

  /** Pointer position in stage px from the spine, whatever the stage's scale or offset. */
  const fromSpine = (clientX: number) => {
    const rect = sceneRef.current!.getBoundingClientRect();
    return ((clientX - rect.left) / rect.width) * 800 - 400;
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    draggedRef.current = false;
    if (event.button !== 0 || !event.isPrimary) return;
    if ((event.target as HTMLElement).closest('[data-book="flap"]')) return;
    pressRef.current = { x: event.clientX, y: event.clientY };
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (draggedRef.current && event.currentTarget.hasPointerCapture(event.pointerId)) {
      engineRef.current?.drag(fromSpine(event.clientX));
      return;
    }
    const press = pressRef.current;
    if (!press) return;
    const dx = event.clientX - press.x;
    if (Math.abs(dx) < 6 || Math.abs(dx) < Math.abs(event.clientY - press.y)) return;
    pressRef.current = null;
    const x = fromSpine(press.x);
    // Pages only turn toward the spine
    if (x > 0 === dx > 0) return;
    if (!engineRef.current?.grab(x > 0 ? "right" : "left", x)) return;
    draggedRef.current = true;
    event.currentTarget.setPointerCapture(event.pointerId);
    if (wallOpen) setWallOpen(false);
    if (x > 0 && page === 5) movePostcard("tucked");
  };

  const handlePointerEnd = (event: React.PointerEvent<HTMLDivElement>) => {
    pressRef.current = null;
    if (!draggedRef.current || !event.currentTarget.hasPointerCapture(event.pointerId)) return;
    event.currentTarget.releasePointerCapture(event.pointerId);
    const next = engineRef.current?.release() ?? page;
    if (next !== page) goTo(next);
  };

  const modalOpen = indexOpen || shareOpen;
  const currentMeta = PASSPORT_PAGES[page] ?? PASSPORT_PAGES[0]!;

  const phoneLayout = usePhoneLayout();
  // The server cannot know this preference, so the first render has to ignore it
  const hydrated = useHydrated();
  const reducedMotion = useReducedMotion() && hydrated;

  const seen3 = visited.has(3);
  const seen5 = visited.has(5);
  const seen6 = visited.has(6);

  const leaves = useMemo(
    () => [
      {
        id: 0,
        front: (
          <button
            type="button"
            onClick={() => goToRef.current(1)}
            aria-label="Open Developer Passport"
            className="block size-full cursor-pointer text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#f4cb46]"
          >
            <CoverFront data={data} />
          </button>
        ),
        back: <YearLeft data={data} />,
      },
      { id: 1, front: <YearRight data={data} />, back: <BuiltLeft data={data} /> },
      {
        id: 2,
        front: <BuiltRight data={data} wallOpen={wallOpen} onToggleWall={toggleWall} />,
        back: <OutputLeft data={data} />,
      },
      { id: 3, front: <OutputRight data={data} active={seen3} />, back: <SkillsLeft data={data} /> },
      { id: 4, front: <SkillsRight data={data} />, back: <RhythmLeft data={data} /> },
      { id: 5, front: <RhythmRight data={data} active={seen5} />, back: <ExitLeft data={data} /> },
      {
        id: 6,
        front: <ExitRight data={data} active={seen6} />,
        back: (
          <button
            type="button"
            onClick={() => goToRef.current(6)}
            aria-label="Turn back to Exit spread"
            className="block size-full cursor-pointer text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#f4cb46]"
          >
            <CoverBack />
          </button>
        ),
      },
    ],
    [data, seen3, seen5, seen6, toggleWall, wallOpen],
  );

  return (
    <DeskStage label="GITHUB WRAPPED" shadowOnTop={page !== 7}>
      {/* Strictly minimal 2-control top bar */}
      <header inert={modalOpen} className="pointer-events-none fixed inset-x-0 top-0 z-50 flex items-center justify-between p-6">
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

        <div className="flex items-center gap-2">
          <StarButton />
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
        </div>
      </header>

      {/* Edge navigation chevrons — smooth fade/scale instead of abrupt mount/unmount */}
      <button
        type="button"
        onClick={() => goTo(page - 1)}
        aria-label="Previous page"
        inert={modalOpen || page === 0}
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
        inert={modalOpen || page === MAX_PASSPORT_PAGE}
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
        inert={modalOpen}
        className="flex min-h-svh w-full items-center justify-center overflow-x-clip px-4 pb-12 pt-20 md:px-14 md:py-16"
        onTouchStart={(event) => {
          const touch = event.touches[0];
          if (touch) touchStart.current = { x: touch.clientX, y: touch.clientY };
        }}
        onTouchEnd={(event) => {
          const start = touchStart.current;
          const touch = event.changedTouches[0];
          touchStart.current = null;
          if (!start || !touch || draggedRef.current) return;
          const dx = touch.clientX - start.x;
          const dy = touch.clientY - start.y;
          if (Math.abs(dx) < 64 || Math.abs(dx) < Math.abs(dy) * 1.6) return;
          goTo(page + (dx < 0 ? 1 : -1));
        }}
      >
        {/* DESKTOP: Invariant-geometry 3D Book Stage + Smooth Overlay End Poster */}
        <div className="passport-desktop-scale book-arrive relative hidden h-[520px] w-full max-w-[920px] items-center justify-center md:flex lg:h-[540px]">
          <div
            ref={sceneRef}
            data-wall="folded"
            onClick={handleBookClick}
            onClickCapture={(event) => {
              // The click that ends a drag is not a click
              if (!draggedRef.current) return;
              draggedRef.current = false;
              event.stopPropagation();
              event.preventDefault();
            }}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerEnd}
            onPointerCancel={handlePointerEnd}
            onDragStart={(event) => event.preventDefault()}
            onMouseMove={handleBookMove}
            onMouseLeave={() => engineRef.current?.peek(null)}
            className="book-scene relative touch-pan-y select-none h-[520px] w-[800px] shrink-0 cursor-pointer lg:h-[540px]"
            style={{ transform: initialSceneTransform(startPage) }}
          >
            {/* Shadow on the desk, as wide as whatever is lying on it */}
            <div aria-hidden="true" data-book="desk-shadow" className="book-desk-shadow" />
            <div aria-hidden="true" data-book="flap-desk-shadow" className="flap-desk-shadow" />

            <div data-book="body" className="book-body">
              <div
                aria-hidden="true"
                data-book="pocket"
                className="book-pocket pointer-events-none absolute right-0 top-0 h-full w-1/2"
              >
                <Page5Postcard data={data} state={postcardState} />
              </div>

              {/* Cut edges of the page stacks, showing just past the top sheet */}
              <div aria-hidden="true" data-book="edges-left" className="book-edges book-edges-left">
                <div />
              </div>
              <div aria-hidden="true" data-book="edges-right" className="book-edges book-edges-right">
                <div />
              </div>

              {leaves.map((leaf) => {
                const isCover = leaf.id === 0 || leaf.id === 6;
                return (
                  <div
                    key={leaf.id}
                    data-leaf={leaf.id}
                    className={cn("book-leaf", isCover ? "book-leaf-board" : "book-leaf-paper")}
                    style={{ transform: initialLeafTransform(leaf.id, startPage) }}
                  >
                    {/* Only the open spread can be focused or read out. This waits for the page to land:
                        changing it restyles both pages, which would hold up the start of the turn. */}
                    <div className="book-face book-face-front" data-arrived={visited.has(leaf.id)} inert={restingPage !== leaf.id}>
                      {leaf.id === 6 ? <div className="book-endpaper book-endpaper-right">{leaf.front}</div> : leaf.front}
                      {isCover ? <div data-shade="" aria-hidden="true" className="book-shade rounded-r-[18px]" /> : null}
                    </div>
                    <div className="book-face book-face-back" data-arrived={visited.has(leaf.id + 1)} inert={restingPage !== leaf.id + 1}>
                      {leaf.id === 0 ? <div className="book-endpaper book-endpaper-left">{leaf.back}</div> : leaf.back}
                      {isCover ? <div data-shade="" aria-hidden="true" className="book-shade rounded-l-[18px]" /> : null}
                    </div>
                  </div>
                );
              })}

              <div data-book="flap" className="book-flap">
                <WallFlap data={data} facing={wallFacing} onToggleWall={toggleWall} />
              </div>

              {/* Shadows of whatever is in the air, falling on the pages below */}
              <div aria-hidden="true" data-book="cast-left" className="book-cast book-cast-left">
                <div />
              </div>
              <div aria-hidden="true" data-book="cast-right" className="book-cast book-cast-right">
                <div />
              </div>
              <div aria-hidden="true" data-book="spine" className="book-spine" />
              <div aria-hidden="true" data-book="flap-shadow" className="book-flap-shadow" />
              <div aria-hidden="true" data-book="gutter" className="book-gutter" />
            </div>
          </div>

          {/* Absolutely positioned End Poster Card so closing the back cover (6→7 & 7→6) never snaps layout */}
          <AnimatePresence>
            {posterOut ? (
              <motion.div
                key="end-poster"
                initial={{ opacity: 0, x: 56 }}
                animate={{
                  opacity: 1,
                  x: 0,
                  transition: { duration: 0.6, ease: [0.22, 0.8, 0.24, 1] },
                }}
                exit={{
                  opacity: 0,
                  x: 36,
                  transition: { duration: 0.2, ease: [0.4, 0, 1, 1] },
                }}
                className="absolute left-1/2 top-1/2 ml-[24px] w-[396px] -translate-y-1/2"
              >
                <EndPosterCard nextYear={data.year + 1} />
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>

        {/* MOBILE: Smooth overlapping directional spread transitions (no blank gap!) */}
        {phoneLayout ? (
          <div className="relative w-full max-w-[430px] overflow-x-clip md:hidden">
            <AnimatePresence mode="popLayout" custom={navDir} initial={false}>
              <motion.div
                key={page}
                custom={navDir}
                variants={reducedMotion ? mobileFadeVariants : mobileSpreadVariants}
                initial="enter"
                animate="center"
                exit="exit"
                style={{ transformPerspective: 1500, transformOrigin: "0% 50%" }}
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
                            <Page2RightFace data={data} wallOpen={wallOpen} onToggleWall={toggleWall} />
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
        ) : null}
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
