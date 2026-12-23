"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { motion, useMotionTemplate, useMotionValue, useSpring, useTransform } from "motion/react";
import { useMotionEnabled } from "@/components/motion/motion-preferences";
import { useHydrated } from "@/components/motion/use-hydrated";
import { cn } from "@/lib/utils";

/**
 * Subtle spring-physics 3D tilt container with a dynamic specular sheen.
 * Falls back cleanly on touch devices and prefers-reduced-motion.
 */
export function TiltCard({
  children,
  className,
  maxTilt = 6,
  glare = true,
  glareColor = "rgba(255, 240, 217, 0.16)",
  perspective = 1100,
}: {
  children: ReactNode;
  className?: string;
  maxTilt?: number;
  glare?: boolean;
  glareColor?: string;
  perspective?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const hydrated = useHydrated();
  const motionEnabled = useMotionEnabled();
  const [finePointer, setFinePointer] = useState(false);

  const px = useMotionValue(0.5);
  const py = useMotionValue(0.5);
  const active = useMotionValue(0);

  const springConfig = { stiffness: 220, damping: 24, mass: 0.65 };
  const smoothX = useSpring(px, springConfig);
  const smoothY = useSpring(py, springConfig);
  const smoothActive = useSpring(active, { stiffness: 240, damping: 28 });

  const rotateY = useTransform(smoothX, [0, 1], [-maxTilt, maxTilt]);
  const rotateX = useTransform(smoothY, [0, 1], [maxTilt, -maxTilt]);
  const glareX = useTransform(smoothX, [0, 1], ["0%", "100%"]);
  const glareY = useTransform(smoothY, [0, 1], ["0%", "100%"]);
  const glareBg = useMotionTemplate`radial-gradient(280px circle at ${glareX} ${glareY}, ${glareColor}, transparent 72%)`;

  useEffect(() => {
    const mq = window.matchMedia("(pointer: fine)");
    const update = () => setFinePointer(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  const enabled = hydrated && finePointer && motionEnabled;

  return (
    <div style={enabled ? { perspective } : undefined} className={cn("relative", className)}>
      <motion.div
        ref={ref}
        className="relative size-full will-change-transform"
        style={enabled ? { rotateX, rotateY } : undefined}
        onPointerMove={(event) => {
          if (!enabled || !ref.current) return;
          const rect = ref.current.getBoundingClientRect();
          if (rect.width === 0 || rect.height === 0) return;
          px.set(Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width)));
          py.set(Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height)));
          active.set(1);
        }}
        onPointerLeave={() => {
          px.set(0.5);
          py.set(0.5);
          active.set(0);
        }}
      >
        {children}
        {enabled && glare ? (
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-30"
            style={{ background: glareBg, opacity: smoothActive, mixBlendMode: "screen" }}
          />
        ) : null}
      </motion.div>
    </div>
  );
}
