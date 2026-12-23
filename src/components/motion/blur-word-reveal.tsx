"use client";

import { motion } from "motion/react";
import { useMotionEnabled } from "@/components/motion/motion-preferences";
import { useHydrated } from "@/components/motion/use-hydrated";
import { cn } from "@/lib/utils";

const EASE_OUT_EXPO = [0.16, 1, 0.3, 1] as const;

export interface BlurWordSegment {
  text: string;
  className?: string;
}

/**
 * MotionSites-style word-by-word cinematic blur entrance.
 * Each word rises out of a soft optical blur into crisp focus with tight stagger.
 * Uses `mount` mode for above-the-fold hero headlines and `inView` for sections below the fold.
 */
export function BlurWordReveal({
  segments,
  className,
  mode = "inView",
  delay = 0,
  stagger = 0.065,
  duration = 0.72,
  blurPx = 10,
  y = 18,
}: {
  segments: BlurWordSegment[];
  className?: string;
  mode?: "mount" | "inView";
  delay?: number;
  stagger?: number;
  duration?: number;
  blurPx?: number;
  y?: number;
}) {
  const hydrated = useHydrated();
  const motionEnabled = useMotionEnabled();
  const reduce = hydrated && !motionEnabled;

  // Flatten segments into individual word tokens while keeping segment styling and spaces intact.
  const tokens: { word: string; className?: string; key: string; trailingSpace: boolean }[] = [];
  segments.forEach((segment, segIdx) => {
    const parts = segment.text.split(/(\s+)/);
    parts.forEach((part, partIdx) => {
      if (!part) return;
      if (/^\s+$/.test(part)) {
        const last = tokens[tokens.length - 1];
        if (last) last.trailingSpace = true;
      } else {
        tokens.push({
          word: part,
          className: segment.className,
          key: `${segIdx}-${partIdx}-${part}`,
          trailingSpace: false,
        });
      }
    });
  });

  if (reduce) {
    return (
      <span className={className}>
        {tokens.map((token) => (
          <span key={token.key} className={token.className}>
            {token.word}
            {token.trailingSpace ? " " : null}
          </span>
        ))}
      </span>
    );
  }

  const animateProps =
    mode === "mount"
      ? {
          initial: { opacity: 0, y, filter: `blur(${blurPx}px)` },
          animate: { opacity: 1, y: 0, filter: "blur(0px)" },
        }
      : {
          initial: { opacity: 0, y, filter: `blur(${blurPx}px)` },
          whileInView: { opacity: 1, y: 0, filter: "blur(0px)" },
          viewport: { once: true, amount: "some" as const },
        };

  return (
    <span className={className}>
      {tokens.map((token, idx) => (
        <span key={token.key} className="inline-block align-baseline">
          <motion.span
            className={cn("inline-block will-change-[transform,opacity,filter]", token.className)}
            {...animateProps}
            transition={{
              duration,
              delay: delay + idx * stagger,
              ease: EASE_OUT_EXPO,
            }}
          >
            {token.word}
          </motion.span>
          {token.trailingSpace ? "\u00A0" : null}
        </span>
      ))}
    </span>
  );
}
