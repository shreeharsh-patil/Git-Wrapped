"use client";

import { useRef, type ReactNode } from "react";
import { motion, useScroll, useSpring, useTransform } from "motion/react";
import { useMotionEnabled } from "@/components/motion/motion-preferences";
import { useHydrated } from "@/components/motion/use-hydrated";
import { cn } from "@/lib/utils";

/**
 * MotionSites-style scroll-driven perspective stage.
 * Smoothly translates, scales, and applies subtle 3D pitch as the target scrolls across the viewport.
 */
export function ScrollParallaxStage({
  children,
  className,
  yRange = [0, -34],
  scaleRange = [1, 0.965],
  rotateXRange = [0, 3.5],
}: {
  children: ReactNode;
  className?: string;
  yRange?: [number, number];
  scaleRange?: [number, number];
  rotateXRange?: [number, number];
}) {
  const ref = useRef<HTMLDivElement>(null);
  const hydrated = useHydrated();
  const motionEnabled = useMotionEnabled();
  const active = hydrated && motionEnabled;

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end start"],
  });
  const smooth = useSpring(scrollYProgress, { stiffness: 150, damping: 28, restDelta: 0.001 });
  const y = useTransform(smooth, [0, 1], yRange);
  const scale = useTransform(smooth, [0, 1], scaleRange);
  const rotateX = useTransform(smooth, [0, 1], rotateXRange);

  return (
    <div ref={ref} style={active ? { perspective: 1400 } : undefined} className={cn("relative", className)}>
      <motion.div
        style={active ? { y, scale, rotateX, transformOrigin: "50% 0%" } : undefined}
        className="will-change-transform"
      >
        {children}
      </motion.div>
    </div>
  );
}
