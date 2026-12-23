"use client";

import { useEffect, useRef, useState } from "react";
import { useMotionEnabled } from "@/components/motion/motion-preferences";
import { cn, formatNumber } from "@/lib/utils";

export function Counter({
  value,
  className,
  duration = 0.85,
  format = formatNumber,
  startOnView = true,
  suffix,
}: {
  value: number | null;
  className?: string;
  duration?: number;
  format?: (value: number) => string;
  startOnView?: boolean;
  suffix?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const [started, setStarted] = useState(
    () => !startOnView || typeof IntersectionObserver === "undefined",
  );
  const motionEnabled = useMotionEnabled();
  const reduce = !motionEnabled;

  useEffect(() => {
    if (!startOnView) return;
    const node = ref.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setStarted(true);
          observer.disconnect();
        }
      },
      { threshold: 0.35 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [startOnView]);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (value === null) {
      node.textContent = "—";
      return;
    }
    if (!started) {
      node.textContent = format(0);
      return;
    }
    if (reduce) {
      node.textContent = format(value);
      return;
    }

    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / (duration * 1000));
      const eased = 1 - Math.pow(1 - progress, 4);
      node.textContent = format(value * eased);
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [started, value, duration, reduce, format]);

  return (
    <span className={cn("inline-block", className)} aria-label={value === null ? "Unavailable" : `${format(value)}${suffix ?? ""}`}>
      <span ref={ref} aria-hidden="true">
        {value === null ? "—" : format(0)}
      </span>
      {suffix ? <span aria-hidden="true">{suffix}</span> : null}
    </span>
  );
}
