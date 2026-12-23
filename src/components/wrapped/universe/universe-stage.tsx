"use client";

import dynamic from "next/dynamic";
import { Component, useEffect, useRef, useState, type ReactNode } from "react";
import { useReducedMotion } from "motion/react";
import { languageColor } from "@/lib/language-colors";
import type { RepoSummary } from "@/lib/types";
import { clamp, seededRandom } from "@/lib/utils";

const UniverseScene = dynamic(() => import("./universe-scene"), {
  ssr: false,
  loading: () => <UniverseSkeleton />,
});

function UniverseSkeleton() {
  return (
    <div className="flex size-full items-center justify-center bg-[#060806]">
      <div className="flex flex-col items-center gap-3">
        <div className="flex items-end gap-1.5" aria-hidden="true">
          {[14, 26, 18, 38, 22, 32, 16].map((height, index) => (
            <span
              key={index}
              className="w-1.5 animate-pulse bg-acid/40"
              style={{ height, animationDelay: `${index * 90}ms` }}
            />
          ))}
        </div>
        <span className="font-mono text-[9px] uppercase tracking-[0.2em] text-bone/35">Assembling universe</span>
      </div>
    </div>
  );
}

class SceneBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: Error) {
    console.error(JSON.stringify({ level: "error", event: "universe.scene_failed", message: error.message }));
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

export function UniverseFallback({ repos }: { repos: RepoSummary[] }) {
  const rng = seededRandom(11);
  const items = repos.slice(0, 18);
  const max = Math.max(1, ...items.map((repo) => Math.log10(repo.stars + 1) * 10 + 1));

  return (
    <div className="flex size-full flex-col justify-end bg-[#060806] p-5">
      <div className="flex flex-1 items-end gap-1.5 sm:gap-2" aria-hidden="true">
        {items.map((repo) => {
          const height = clamp(((Math.log10(repo.stars + 1) * 10 + 1) / max) * 100, 8, 100);
          return (
            <div
              key={repo.fullName}
              className="relative flex-1"
              style={{
                height: `${height * (0.7 + rng() * 0.3)}%`,
                backgroundColor: languageColor(repo.language ?? "Unknown"),
                opacity: 0.82,
              }}
              title={`${repo.name} · ${repo.stars} stars`}
            />
          );
        })}
      </div>
      <div className="mt-4 flex justify-between border-t border-bone/10 pt-3 font-mono text-[9px] uppercase tracking-[0.16em] text-bone/30">
        <span>Repository skyline</span>
        <span>{items.length} repos · static view</span>
      </div>
    </div>
  );
}

export function UniverseStage({ repos }: { repos: RepoSummary[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const [webgl, setWebgl] = useState<boolean | null>(null);
  const [inView, setInView] = useState(false);
  const [pageVisible, setPageVisible] = useState(true);

  useEffect(() => {
    try {
              const canvas = document.createElement("canvas");
        const context = canvas.getContext("webgl2") ?? canvas.getContext("webgl");
        // Capability detection is inherently client-only; it must run after mount.
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setWebgl(Boolean(context));
    } catch {
      setWebgl(false);
    }
  }, []);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      (entries) => setInView(entries.some((entry) => entry.isIntersecting)),
      { rootMargin: "120px 0px", threshold: 0.05 },
    );
    observer.observe(node);
    const onVisibility = () => setPageVisible(!document.hidden);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  if (repos.length === 0) {
    return (
      <div className="flex size-full items-center justify-center bg-[#060806] p-6 text-center">
        <p className="max-w-xs font-mono text-[10px] uppercase leading-relaxed tracking-[0.16em] text-bone/35">
          No public repositories were available to form a universe.
        </p>
      </div>
    );
  }

  if (reduce) return <UniverseFallback repos={repos} />;

  return (
    <div ref={ref} className="absolute inset-0">
      {webgl === null ? (
        <UniverseSkeleton />
      ) : webgl ? (
        <SceneBoundary fallback={<UniverseFallback repos={repos} />}>
          <UniverseScene repos={repos} active={inView && pageVisible} />
        </SceneBoundary>
      ) : (
        <UniverseFallback repos={repos} />
      )}
    </div>
  );
}
