"use client";

import { useRef } from "react";
import {
  motion,
  useAnimationFrame,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
  useVelocity,
} from "motion/react";
import { cn } from "@/lib/utils";

/** Scroll-velocity-reactive horizontal archival ticker on warm paper. */
export function VelocityMarquee({
  items,
  baseVelocity = -1.5,
  className,
}: {
  items: readonly string[];
  baseVelocity?: number;
  className?: string;
}) {
  const baseX = useMotionValue(0);
  const directionFactor = useRef(1);
  const paused = useRef(false);

  const { scrollY } = useScroll();
  const scrollVelocity = useVelocity(scrollY);
  const smoothVelocity = useSpring(scrollVelocity, { damping: 50, stiffness: 360 });
  const velocityFactor = useTransform(smoothVelocity, [0, 1200], [0, 3.6], { clamp: false });

  useAnimationFrame((_, delta) => {
    if (paused.current) return;
    const clampedDelta = Math.min(delta, 64);
    let moveBy = directionFactor.current * baseVelocity * (clampedDelta / 1000);
    const vf = velocityFactor.get();
    if (vf < 0) directionFactor.current = -1;
    else if (vf > 0) directionFactor.current = 1;
    moveBy += directionFactor.current * moveBy * Math.min(Math.abs(vf), 4);

    let next = baseX.get() + moveBy;
    if (next <= -50) next += 50;
    else if (next > 0) next -= 50;
    baseX.set(next);
  });

  const x = useTransform(baseX, (value) => `${value}%`);
  const dots = ["#ef5d44", "#fcdd71", "#9fd5f7", "#0f0f0e"];

  return (
    <div
      className={cn("relative overflow-hidden select-none", className)}
      onPointerEnter={() => { paused.current = true; }}
      onPointerLeave={() => { paused.current = false; }}
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 z-10 w-20 bg-gradient-to-r from-[#f5f4ef] to-transparent" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 z-10 w-20 bg-gradient-to-l from-[#f5f4ef] to-transparent" />
      <motion.div style={{ x }} className="flex w-max whitespace-nowrap will-change-transform">
        {[0, 1].map((copy) => (
          <span
            key={copy}
            aria-hidden={copy === 1 ? "true" : undefined}
            className="flex items-center gap-9 pr-9 font-display text-xs font-extrabold uppercase tracking-[0.06em] text-[#0f0f0e]"
          >
            {items.map((item, idx) => (
              <span key={`${copy}-${item}-${idx}`} className="flex items-center gap-9">
                <span>{item}</span>
                <span
                  aria-hidden="true"
                  className="inline-block size-2.5 rounded-[3px]"
                  style={{ backgroundColor: dots[idx % dots.length] }}
                />
              </span>
            ))}
          </span>
        ))}
      </motion.div>
    </div>
  );
}
