"use client";

import type { RefObject } from "react";
import { motion, useScroll, useSpring } from "motion/react";
import { cn } from "@/lib/utils";

/** Minimal 2px ink reading progress hairline. */
export function ScrollProgress({
  container,
  className,
}: {
  container?: RefObject<HTMLElement | null>;
  className?: string;
}) {
  const { scrollYProgress } = useScroll(container ? { container } : undefined);
  const progress = useSpring(scrollYProgress, { stiffness: 220, damping: 32, restDelta: 0.001 });

  return (
    <div aria-hidden="true" className={cn("relative h-[2px] w-full overflow-hidden bg-[#0f0f0e]/[0.07]", className)}>
      <motion.div
        className="h-full w-full origin-left bg-[#0f0f0e]"
        style={{ scaleX: progress }}
      />
    </div>
  );
}
