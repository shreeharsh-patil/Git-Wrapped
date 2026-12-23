"use client";

import { useEffect, useState } from "react";
import { motion, useMotionTemplate, useMotionValue, useSpring } from "motion/react";
import { useHydrated } from "@/components/motion/use-hydrated";
import { useMotionEnabled } from "@/components/motion/motion-preferences";

/** Subtle sapphire & ice ambient cursor glow over the dark obsidian canvas. */
export function CursorGlow() {
  const hydrated = useHydrated();
  const motionEnabled = useMotionEnabled();
  const [finePointer, setFinePointer] = useState(false);

  const rawX = useMotionValue(-400);
  const rawY = useMotionValue(-400);
  const opacity = useMotionValue(0);

  const auroraX = useSpring(rawX, { stiffness: 90, damping: 24, mass: 0.9 });
  const auroraY = useSpring(rawY, { stiffness: 90, damping: 24, mass: 0.9 });

  const auroraBg = useMotionTemplate`radial-gradient(460px circle at ${auroraX}px ${auroraY}px, rgba(239, 93, 68, 0.055), rgba(159, 213, 247, 0.055) 45%, transparent 72%)`;

  useEffect(() => {
    const mq = window.matchMedia("(pointer: fine)");
    const update = () => setFinePointer(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  const active = hydrated && motionEnabled && finePointer;

  useEffect(() => {
    if (!active) return;
    const onMove = (event: PointerEvent) => {
      rawX.set(event.clientX);
      rawY.set(event.clientY);
      opacity.set(1);
    };
    const onLeave = () => opacity.set(0);
    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, [active, rawX, rawY, opacity]);

  if (!active) return null;

  return (
    <motion.div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[75] transition-opacity duration-500"
      style={{ background: auroraBg, opacity }}
    />
  );
}
