"use client";

import { useEffect, useRef } from "react";
import { useMotionEnabled } from "@/components/motion/motion-preferences";
import { useHydrated } from "@/components/motion/use-hydrated";
import { hashString, seededRandom } from "@/lib/utils";

interface Mote {
  x: number;
  y: number;
  r: number;
  vy: number;
  vx: number;
  alpha: number;
  color: string;
  phase: number;
  freq: number;
}

const PALETTE = ["#f2f5fa", "#93c5fd", "#4f8bff", "#38bdf8", "#e2b96f"];

/**
 * Lightweight rising neon-dust motes for atmospheric Vice City depth.
 * Pauses automatically offscreen, on hidden tabs, and under prefers-reduced-motion.
 */
export function AmbientMotes({
  className,
  seed = "vice-motes",
  density = 34,
}: {
  className?: string;
  seed?: string;
  density?: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hydrated = useHydrated();
  const motionEnabled = useMotionEnabled();
  const reduce = !motionEnabled;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !hydrated || reduce) return;
    const context = canvas.getContext("2d", { alpha: true });
    if (!context) return;

    const rng = seededRandom(hashString(seed));
    let width = 0;
    let height = 0;
    let motes: Mote[] = [];
    let frame = 0;
    let running = false;
    let visible = true;
    const pointer = { x: 0.5, y: 0.5 };
    const finePointer = window.matchMedia("(pointer: fine)").matches;

    const build = () => {
      const rect = canvas.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      context.setTransform(dpr, 0, 0, dpr, 0, 0);

      const count = width < 640 ? Math.round(density * 0.58) : density;
      motes = Array.from({ length: count }, () => ({
        x: rng() * width,
        y: rng() * height,
        r: 0.9 + rng() * 2.1,
        vy: 8 + rng() * 18,
        vx: (rng() - 0.5) * 8,
        alpha: 0.16 + rng() * 0.44,
        color: PALETTE[Math.floor(rng() * PALETTE.length)] ?? "#fff0d9",
        phase: rng() * Math.PI * 2,
        freq: 0.5 + rng() * 1.1,
      }));
    };

    let last = performance.now();
    const render = (now: number) => {
      if (!running) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const t = now / 1000;
      context.clearRect(0, 0, width, height);

      const windX = finePointer ? (pointer.x - 0.5) * 18 : 0;

      for (const mote of motes) {
        mote.y -= mote.vy * dt;
        mote.x += (mote.vx + Math.sin(t * mote.freq + mote.phase) * 7 + windX * (mote.r * 0.45)) * dt;
        if (mote.y < -10) {
          mote.y = height + 10;
          mote.x = rng() * width;
        }
        if (mote.x < -12) mote.x = width + 12;
        else if (mote.x > width + 12) mote.x = -12;

        const twinkle = 0.6 + Math.sin(t * mote.freq * 1.8 + mote.phase) * 0.4;
        context.globalAlpha = mote.alpha * twinkle;
        context.fillStyle = mote.color;
        context.beginPath();
        context.arc(mote.x, mote.y, mote.r, 0, Math.PI * 2);
        context.fill();
      }
      context.globalAlpha = 1;
      frame = requestAnimationFrame(render);
    };

    const start = () => {
      if (running || !visible || document.hidden) return;
      running = true;
      last = performance.now();
      frame = requestAnimationFrame(render);
    };

    const stop = () => {
      running = false;
      cancelAnimationFrame(frame);
    };

    build();
    start();

    const resizeObserver = new ResizeObserver(build);
    resizeObserver.observe(canvas);

    const intersection = new IntersectionObserver(
      (entries) => {
        visible = entries.some((entry) => entry.isIntersecting);
        if (visible) start();
        else stop();
      },
      { threshold: 0.02 },
    );
    intersection.observe(canvas);

    const onVisibility = () => {
      if (document.hidden) stop();
      else start();
    };
    const onPointer = (event: PointerEvent) => {
      pointer.x = event.clientX / Math.max(1, window.innerWidth);
      pointer.y = event.clientY / Math.max(1, window.innerHeight);
    };

    document.addEventListener("visibilitychange", onVisibility);
    if (finePointer) window.addEventListener("pointermove", onPointer, { passive: true });

    return () => {
      stop();
      resizeObserver.disconnect();
      intersection.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      if (finePointer) window.removeEventListener("pointermove", onPointer);
    };
  }, [hydrated, reduce, seed, density]);

  if (!hydrated || reduce) return null;
  return <canvas ref={canvasRef} className={className} aria-hidden="true" />;
}
