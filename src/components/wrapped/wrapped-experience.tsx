"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUp, Map as MapIcon, Share2 } from "lucide-react";
import type { WrappedData } from "@/lib/types";
import { CHAPTERS } from "@/lib/chapters";
import { Avatar } from "@/components/ui/avatar";
import { Logo } from "@/components/ui/logo";
import { SoundToggle, useSound } from "@/components/audio/sound-provider";
import { Magnetic } from "@/components/motion/magnetic";
import { ScrollProgress } from "@/components/motion/scroll-progress";
import { ViceCityMap } from "@/components/wrapped/vice-city-map";
import { ChapterCharacter } from "@/components/wrapped/chapters/chapter-character";
import { ChapterRecord } from "@/components/wrapped/chapters/chapter-record";
import { ChapterMissions } from "@/components/wrapped/chapters/chapter-missions";
import { ChapterArsenal } from "@/components/wrapped/chapters/chapter-arsenal";
import { ChapterEmpire } from "@/components/wrapped/chapters/chapter-empire";
import { ChapterWanted } from "@/components/wrapped/chapters/chapter-wanted";
import { ChapterNightCity } from "@/components/wrapped/chapters/chapter-night-city";
import { ChapterRespect } from "@/components/wrapped/chapters/chapter-respect";
import { ChapterPersonality } from "@/components/wrapped/chapters/chapter-personality";
import { ChapterFinale } from "@/components/wrapped/chapters/chapter-finale";
import { cn } from "@/lib/utils";

const TOTAL = CHAPTERS.length;

export function WrappedExperience({ data }: { data: WrappedData }) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const missionPlayed = useRef(false);
  const wantedPlayed = useRef(false);
  const activeRef = useRef(1);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const [active, setActive] = useState(1);
  const [mapOpen, setMapOpen] = useState(false);
  const { play } = useSound();

  const goTo = useCallback(
    (chapter: number, smooth = true) => {
      const root = scrollerRef.current;
      const target = document.getElementById(`chapter-${chapter}`);
      if (!root || !target) return;
      const top = target.getBoundingClientRect().top - root.getBoundingClientRect().top + root.scrollTop;
      root.scrollTo({ top, behavior: smooth ? "smooth" : "auto" });
    },
    [],
  );

  const navigate = useCallback(
    (chapter: number) => {
      const next = Math.min(TOTAL, Math.max(1, chapter));
      play("click");
      goTo(next);
    },
    [goTo, play],
  );

  const openChapterFromMap = useCallback(
    (chapter: number) => {
      setMapOpen(false);
      window.setTimeout(() => {
        play("click");
        goTo(chapter);
      }, 60);
    },
    [goTo, play],
  );

  useEffect(() => {
    const match = window.location.hash.match(/^#(?:chapter-)?(\d+)$/);
    const hash = match ? Number(match[1]) : NaN;
    if (Number.isInteger(hash) && hash >= 1 && hash <= TOTAL) {
      requestAnimationFrame(() => goTo(hash, false));
    } else {
      history.replaceState(null, "", "#chapter-1");
    }
  }, [goTo]);

  useEffect(() => {
    const root = scrollerRef.current;
    if (!root) return;
    const sections = Array.from(root.querySelectorAll<HTMLElement>("[data-chapter]"));
    if (sections.length === 0) return;

    let frame = 0;

    const measure = () => {
      frame = 0;
      const rootRect = root.getBoundingClientRect();
      if (rootRect.height === 0) return;
      const line = rootRect.top + rootRect.height * 0.42;
      const margin = Math.min(90, rootRect.height * 0.08);
      let next = 1;

      for (const section of sections) {
        const rect = section.getBoundingClientRect();
        const index = Number(section.getAttribute("data-chapter"));
        if (Number.isFinite(index) && rect.top <= line) next = index;
        const visible = rect.bottom > rootRect.top + margin && rect.top < rootRect.bottom - margin;
        const flag = section.dataset.inview === "true";
        if (visible !== flag) section.dataset.inview = visible ? "true" : "false";
      }

      // At the very bottom of the deck the final chapter is active even if its top never reaches the reading line.
      if (root.scrollTop + root.clientHeight >= root.scrollHeight - 4) {
        next = sections.length;
      }

      if (next !== activeRef.current) {
        activeRef.current = next;
        setActive(next);
        history.replaceState(null, "", `#chapter-${next}`);
      }
    };

    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };

    measure();
    root.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    const resizeObserver = new ResizeObserver(schedule);
    resizeObserver.observe(root);

    return () => {
      if (frame) cancelAnimationFrame(frame);
      root.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      resizeObserver.disconnect();
    };
  }, []);

  useEffect(() => {
    if (active === 6 && !wantedPlayed.current) {
      wantedPlayed.current = true;
      play("star");
    }
    if (active === 10 && !missionPlayed.current) {
      missionPlayed.current = true;
      play("mission");
    }
  }, [active, play]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest("input, textarea, select, [contenteditable='true'], details, summary")) return;
      if (mapOpen) return;
      const interactive = target?.closest("a, button, [role='button'], [role='link'], [role='tab'], [role='menuitem']");
      if (interactive && (event.key === " " || event.key === "Enter")) return;

      switch (event.key) {
        case "ArrowDown":
        case "ArrowRight":
        case "PageDown":
        case " ":
          event.preventDefault();
          navigate(active + 1);
          break;
        case "ArrowUp":
        case "ArrowLeft":
        case "PageUp":
          event.preventDefault();
          navigate(active - 1);
          break;
        case "Home":
          event.preventDefault();
          navigate(1);
          break;
        case "End":
          event.preventDefault();
          navigate(TOTAL);
          break;
        case "r":
        case "R":
          event.preventDefault();
          navigate(1);
          break;
        case "s":
        case "S":
          event.preventDefault();
          navigate(TOTAL);
          break;
        case "m":
        case "M":
          event.preventDefault();
          play("click");
          setMapOpen((value) => !value);
          break;
        default:
          break;
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active, mapOpen, navigate, play]);

  useEffect(() => {
    const root = scrollerRef.current;
    if (!root) return;
    let context: { revert: () => void } | undefined;
    let cancelled = false;

    (async () => {
      const [{ gsap }, { ScrollTrigger }] = await Promise.all([import("gsap"), import("gsap/ScrollTrigger")]);
      if (cancelled) return;
      gsap.registerPlugin(ScrollTrigger);
      context = gsap.context(() => {
        gsap.utils.toArray<HTMLElement>("[data-parallax]").forEach((element) => {
          const depth = Number(element.dataset.parallax ?? "12");
          gsap.fromTo(
            element,
            { yPercent: -depth },
            {
              yPercent: depth,
              ease: "none",
              scrollTrigger: {
                trigger: element.closest(".chapter") ?? element,
                scroller: root,
                start: "top bottom",
                end: "bottom top",
                scrub: 0.6,
                invalidateOnRefresh: true,
              },
            },
          );
        });
        requestAnimationFrame(() => ScrollTrigger.refresh());
      }, root);
    })();

    return () => {
      cancelled = true;
      context?.revert();
    };
  }, []);

  const replay = useCallback(() => {
    wantedPlayed.current = false;
    missionPlayed.current = false;
    play("click");
    goTo(1);
  }, [goTo, play]);

  return (
    <div className="relative h-svh overflow-hidden bg-[#f5f4ef]">
      <header className="fixed inset-x-0 top-0 z-50 px-3 sm:px-6">
        <div className="atrium-hdr mx-auto max-w-[82rem] overflow-hidden">
          <div className="flex h-14 items-center justify-between gap-2 px-4 sm:h-16 sm:px-6 md:gap-4">
            <div className="flex min-w-0 items-center gap-3">
              <Logo className="[&>span:last-child]:hidden sm:[&>span:last-child]:block" />
              <span className="hidden h-5 w-px bg-[#0f0f0e]/12 md:block" aria-hidden="true" />
              <div className="hidden min-w-0 items-center gap-2.5 md:flex">
                <Avatar
                  src={data.profile.avatarUrl}
                  name={data.profile.name ?? data.profile.login}
                  sizes="28px"
                  className="size-6 rounded-lg ring-1 ring-[#0f0f0e]/12"
                />
                <span className="max-w-[11rem] truncate font-mono text-xs font-medium text-[#0f0f0e]">
                  @{data.profile.login}
                </span>
                <span className="rounded-full bg-[#e8e7e2] px-2.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums text-[#0f0f0e]">
                  {data.year}
                </span>
                {data.sources.privateContributions ? (
                  <span className="rounded-full bg-[#fcdd71] px-2.5 py-0.5 text-[10px] font-semibold text-[#0f0f0e]">
                    Private incl.
                  </span>
                ) : null}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="font-mono text-[11px] font-semibold tabular-nums text-[#62615d]">
                {String(active).padStart(2, "0")}/{TOTAL}
              </span>
              <button
                type="button"
                onClick={() => {
                  play("click");
                  setMapOpen(true);
                }}
                aria-haspopup="dialog"
                aria-label="Open report map"
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#0f0f0e]/12 bg-[#f5f4ef] px-3 text-xs font-semibold text-[#0f0f0e] transition-colors hover:border-[#0f0f0e]/35"
              >
                <MapIcon className="size-3.5" aria-hidden="true" />
                <span className="hidden lg:inline">Index</span>
              </button>
              <SoundToggle />
              <Magnetic strength={5}>
                <button
                  type="button"
                  onClick={() => navigate(TOTAL)}
                  aria-label="Go to share studio in the final chapter"
                  className="cta-sheen inline-flex h-9 items-center gap-1.5 rounded-full bg-[#0f0f0e] px-4 text-xs font-semibold text-white transition-opacity hover:opacity-85"
                >
                  <Share2 className="size-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">Share</span>
                </button>
              </Magnetic>
            </div>
          </div>
          <ScrollProgress container={scrollerRef} className="h-[3px]" />
        </div>
      </header>

      <nav
        aria-label="Chapters"
        className="fixed right-4 top-1/2 z-40 hidden -translate-y-1/2 flex-col items-end gap-2.5 xl:flex"
      >
        {CHAPTERS.map((chapter, idx) => {
          const isActive = chapter.index === active;
          const colors = ["#ef5d44", "#fcdd71", "#9fd5f7", "#0f0f0e"];
          const dotColor = colors[idx % colors.length]!;
          return (
            <button
              key={chapter.index}
              type="button"
              onClick={() => navigate(chapter.index)}
              aria-label={`Chapter ${chapter.index}: ${chapter.title}`}
              aria-current={isActive ? "step" : undefined}
              className="group relative flex items-center gap-2 py-0.5"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none translate-x-2 rounded-full border border-[#0f0f0e]/10 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#0f0f0e] opacity-0 shadow-sm transition-all duration-200 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100"
              >
                {String(chapter.index).padStart(2, "0")} &middot; {chapter.short}
              </span>
              <span className="relative flex size-3 items-center justify-center">
                {isActive ? (
                  <span
                    aria-hidden="true"
                    className="active-dot-ping absolute inset-0 rounded-full"
                    style={{ backgroundColor: dotColor }}
                  />
                ) : null}
                <span
                  className={cn(
                    "relative block rounded-full transition-all duration-300",
                    isActive ? "size-2.5" : "size-1.5 bg-[#0f0f0e]/25 group-hover:size-2 group-hover:bg-[#0f0f0e]/60",
                  )}
                  style={isActive ? { backgroundColor: dotColor } : undefined}
                />
              </span>
            </button>
          );
        })}
      </nav>

      <main
        id="main"
        ref={scrollerRef}
        className="deck h-svh overflow-y-auto overflow-x-hidden focus:outline-none"
        aria-label={`GitHub Wrapped ${data.year} for ${data.profile.login}`}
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
          if (Math.abs(dx) < 72 || Math.abs(dx) < Math.abs(dy) * 1.6) return;
          navigate(active + (dx < 0 ? 1 : -1));
        }}
      >
        <ChapterCharacter data={data} />
        <ChapterRecord data={data} />
        <ChapterMissions data={data} />
        <ChapterArsenal data={data} />
        <ChapterEmpire data={data} />
        <ChapterWanted data={data} />
        <ChapterNightCity data={data} />
        <ChapterRespect data={data} />
        <ChapterPersonality data={data} />
        <ChapterFinale data={data} onReplay={replay} />
      </main>

      <div
        className={cn(
          "pointer-events-none fixed inset-x-0 bottom-0 z-30 hidden md:block",
          active === TOTAL && "md:hidden",
        )}
      >
        <div className="shell flex items-end justify-between pb-4">
          <span className="pointer-events-auto inline-flex items-center gap-2 rounded-full border border-[#0f0f0e]/10 bg-white/95 px-3 py-1.5 text-[11px] text-[#62615d] shadow-sm">
            <kbd className="rounded border border-[#0f0f0e]/15 px-1.5 py-0.5 font-mono text-[10px] text-[#0f0f0e]">↑</kbd>
            <kbd className="rounded border border-[#0f0f0e]/15 px-1.5 py-0.5 font-mono text-[10px] text-[#0f0f0e]">↓</kbd>
            <span>navigate</span>
            <span className="mx-1 h-3 w-px bg-[#0f0f0e]/12" aria-hidden="true" />
            <kbd className="rounded border border-[#0f0f0e]/15 px-1.5 py-0.5 font-mono text-[10px] text-[#0f0f0e]">M</kbd>
            <span>index</span>
            <span className="mx-1 h-3 w-px bg-[#0f0f0e]/12" aria-hidden="true" />
            <kbd className="rounded border border-[#0f0f0e]/15 px-1.5 py-0.5 font-mono text-[10px] text-[#0f0f0e]">R</kbd>
            <span>replay</span>
          </span>
          <div className="pointer-events-auto flex items-center gap-2">
            <button
              type="button"
              onClick={() => navigate(active - 1)}
              disabled={active === 1}
              className="inline-flex h-8 items-center gap-1 rounded-full border border-[#0f0f0e]/12 bg-white px-3 text-xs font-semibold text-[#0f0f0e] shadow-sm transition-colors hover:bg-[#e8e7e2] disabled:opacity-0"
              aria-label="Previous chapter"
            >
              <ArrowUp className="size-3" aria-hidden="true" />
              Prev
            </button>
            <button
              type="button"
              onClick={() => navigate(active + 1)}
              disabled={active === TOTAL}
              className="inline-flex h-8 items-center gap-1 rounded-full bg-[#0f0f0e] px-3 text-xs font-semibold text-white shadow-sm transition-opacity hover:opacity-85 disabled:opacity-0"
              aria-label="Next chapter"
            >
              Next
              <ArrowDown className="size-3" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      <p aria-live="polite" className="sr-only">
        Chapter {active} of {TOTAL}: {CHAPTERS[active - 1]?.title}
      </p>

      <ViceCityMap open={mapOpen} onClose={() => setMapOpen(false)} onGoTo={openChapterFromMap} data={data} />

      <noscript>
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-night p-6 text-center">
          <p className="max-w-sm text-sm text-cream/70">
            The Wrapped experience needs JavaScript for chapter navigation.{" "}
            <Link href="/" className="text-pink underline underline-offset-4">
              Return home
            </Link>
          </p>
        </div>
      </noscript>
    </div>
  );
}
