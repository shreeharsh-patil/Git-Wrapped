"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { motion, useMotionValue, useSpring } from "motion/react";
import { useMotionEnabled } from "@/components/motion/motion-preferences";
import { useHydrated } from "@/components/motion/use-hydrated";
import { cn } from "@/lib/utils";

export function Magnetic({
  children,
  className,
  strength = 12,
  as = "div",
  pressScale = 0.97,
}: {
  children: ReactNode;
  className?: string;
  strength?: number;
  as?: "div" | "span";
  pressScale?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const hydrated = useHydrated();
  const motionEnabled = useMotionEnabled();
  const [finePointer, setFinePointer] = useState(false);
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const x = useSpring(rawX, { stiffness: 280, damping: 20, mass: 0.45 });
  const y = useSpring(rawY, { stiffness: 280, damping: 20, mass: 0.45 });
  const Comp = as === "span" ? motion.span : motion.div;

  useEffect(() => {
    const mq = window.matchMedia("(pointer: fine)");
    const update = () => setFinePointer(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  const active = hydrated && finePointer && motionEnabled;

  return (
    <Comp
      ref={ref}
      className={cn("inline-block", className)}
      style={active ? { x, y } : undefined}
      whileTap={hydrated && motionEnabled ? { scale: pressScale } : undefined}
      onPointerMove={(event) => {
        if (!active) return;
        const node = ref.current;
        if (!node) return;
        const rect = node.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) return;
        const px = (event.clientX - rect.left) / rect.width - 0.5;
        const py = (event.clientY - rect.top) / rect.height - 0.5;
        rawX.set(px * strength);
        rawY.set(py * strength);
      }}
      onPointerLeave={() => {
        rawX.set(0);
        rawY.set(0);
      }}
      onBlur={() => {
        rawX.set(0);
        rawY.set(0);
      }}
    >
      {children}
    </Comp>
  );
}
