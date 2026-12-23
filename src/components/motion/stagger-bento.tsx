"use client";

import type { ReactNode } from "react";
import { motion } from "motion/react";
import { TiltCard } from "@/components/motion/tilt-card";
import { useMotionEnabled } from "@/components/motion/motion-preferences";
import { useHydrated } from "@/components/motion/use-hydrated";
import { cn } from "@/lib/utils";

const SPRING = { type: "spring" as const, stiffness: 290, damping: 24, mass: 0.72 };

/**
 * MotionSites-style staggered bento entrance card with optional 3D tilt glare.
 * Gives Server Component chapters silky scroll-in choreography while respecting reduced motion.
 */
export function StaggerBentoItem({
  children,
  index = 0,
  className,
  tilt = true,
  maxTilt = 4.5,
  glareColor = "rgba(255, 242, 226, 0.24)",
}: {
  children: ReactNode;
  index?: number;
  className?: string;
  tilt?: boolean;
  maxTilt?: number;
  glareColor?: string;
}) {
  const hydrated = useHydrated();
  const motionEnabled = useMotionEnabled();
  const reduce = hydrated && !motionEnabled;

  const content = tilt ? (
    <TiltCard maxTilt={maxTilt} glareColor={glareColor} className="h-full">
      {children}
    </TiltCard>
  ) : (
    children
  );

  if (reduce) {
    return <div className={className}>{content}</div>;
  }

  return (
    <motion.div
      className={cn("h-full will-change-[transform,opacity,filter]", className)}
      initial={{ opacity: 0, y: 24, scale: 0.94, filter: "blur(6px)" }}
      whileInView={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
      viewport={{ once: true, amount: "some" }}
      transition={{ ...SPRING, delay: Math.min(index, 8) * 0.055 }}
    >
      {content}
    </motion.div>
  );
}
