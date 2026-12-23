"use client";

import type { ReactNode } from "react";
import { motion } from "motion/react";
import { useMotionEnabled } from "@/components/motion/motion-preferences";
import { useHydrated } from "@/components/motion/use-hydrated";
import { cn } from "@/lib/utils";

const EASE_OUT_EXPO = [0.16, 1, 0.3, 1] as const;

type RevealDirection = "up" | "down" | "left" | "right";

const INITIAL_CLIP: Record<RevealDirection, string> = {
  up: "inset(100% 0% 0% 0% round 1.75rem)",
  down: "inset(0% 0% 100% 0% round 1.75rem)",
  left: "inset(0% 100% 0% 0% round 1.75rem)",
  right: "inset(0% 0% 0% 100% round 1.75rem)",
};

const OPEN_CLIP = "inset(0% 0% 0% 0% round 1.75rem)";

/**
 * MotionSites-style directional clip-path curtain reveal for cards, ledgers, and feature blocks.
 */
export function ClipReveal({
  children,
  className,
  direction = "up",
  delay = 0,
  duration = 0.85,
  y = 20,
}: {
  children: ReactNode;
  className?: string;
  direction?: RevealDirection;
  delay?: number;
  duration?: number;
  y?: number;
}) {
  const hydrated = useHydrated();
  const motionEnabled = useMotionEnabled();
  const reduce = hydrated && !motionEnabled;

  if (reduce) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      className={cn("will-change-[clip-path,transform,opacity]", className)}
      initial={{ clipPath: INITIAL_CLIP[direction], opacity: 0.2, y }}
      whileInView={{ clipPath: OPEN_CLIP, opacity: 1, y: 0 }}
      viewport={{ once: true, amount: "some" }}
      transition={{ duration, delay, ease: EASE_OUT_EXPO }}
    >
      {children}
    </motion.div>
  );
}
