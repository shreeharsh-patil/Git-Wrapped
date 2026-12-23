"use client";

import { useMotionEnabled } from "@/components/motion/motion-preferences";
import { useHydrated } from "@/components/motion/use-hydrated";
import { cn } from "@/lib/utils";

/**
 * Animated conic gradient light beam tracing continuously around a card border.
 * Uses pure CSS transform/property rotation on a masked border ring.
 */
export function BorderBeam({
  className,
  colorFrom = "#4f8bff",
  colorVia = "#93c5fd",
  colorTo = "#e2b96f",
  duration = 9,
}: {
  className?: string;
  colorFrom?: string;
  colorVia?: string;
  colorTo?: string;
  duration?: number;
}) {
  const hydrated = useHydrated();
  const motionEnabled = useMotionEnabled();

  if (!hydrated || !motionEnabled) return null;

  return (
    <div
      aria-hidden="true"
      className={cn("pointer-events-none absolute inset-0 z-20 overflow-hidden rounded-[inherit] p-[1.5px]", className)}
      style={{
        WebkitMask: "linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)",
        WebkitMaskComposite: "xor",
        mask: "linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)",
        maskComposite: "exclude",
      }}
    >
      <div
        className="border-beam-spin absolute -inset-[100%]"
        style={{
          background: `conic-gradient(from 0deg, transparent 0deg, transparent 220deg, ${colorFrom} 265deg, ${colorVia} 305deg, ${colorTo} 340deg, transparent 360deg)`,
          animationDuration: `${duration}s`,
        }}
      />
    </div>
  );
}
