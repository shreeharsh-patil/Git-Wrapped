"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { motion, useMotionTemplate, useMotionValue } from "motion/react";
import { useMotionEnabled } from "@/components/motion/motion-preferences";
import { useHydrated } from "@/components/motion/use-hydrated";
import { cn } from "@/lib/utils";

/**
 * MotionSites-style cursor-reactive spotlight surface and illuminated border rim.
 * Uses MotionValues so pointer movement never triggers React re-renders.
 */
export function SpotlightCard({
  children,
  className,
  spotlightColor = "rgba(255, 88, 148, 0.14)",
  borderColor = "rgba(73, 198, 229, 0.55)",
  radius = 360,
}: {
  children: ReactNode;
  className?: string;
  spotlightColor?: string;
  borderColor?: string;
  radius?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const hydrated = useHydrated();
  const motionEnabled = useMotionEnabled();
  const [finePointer, setFinePointer] = useState(false);
  const mouseX = useMotionValue(-radius);
  const mouseY = useMotionValue(-radius);
  const opacity = useMotionValue(0);

  useEffect(() => {
    const mq = window.matchMedia("(pointer: fine)");
    const update = () => setFinePointer(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  const enabled = hydrated && finePointer && motionEnabled;

  const surfaceBackground = useMotionTemplate`radial-gradient(${radius}px circle at ${mouseX}px ${mouseY}px, ${spotlightColor}, transparent 72%)`;
  const rimBackground = useMotionTemplate`radial-gradient(${Math.round(radius * 0.78)}px circle at ${mouseX}px ${mouseY}px, ${borderColor}, transparent 70%)`;

  return (
    <div
      ref={ref}
      className={cn("relative overflow-hidden", className)}
      onPointerMove={(event) => {
        if (!enabled || !ref.current) return;
        const rect = ref.current.getBoundingClientRect();
        mouseX.set(event.clientX - rect.left);
        mouseY.set(event.clientY - rect.top);
        opacity.set(1);
      }}
      onPointerEnter={() => {
        if (enabled) opacity.set(1);
      }}
      onPointerLeave={() => {
        opacity.set(0);
      }}
    >
      {enabled ? (
        <>
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-0 transition-opacity duration-300"
            style={{ background: surfaceBackground, opacity }}
          />
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-20 p-px transition-opacity duration-300"
            style={{
              background: rimBackground,
              opacity,
              WebkitMask: "linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)",
              WebkitMaskComposite: "xor",
              mask: "linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)",
              maskComposite: "exclude",
            }}
          />
        </>
      ) : null}
      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
}
