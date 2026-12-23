"use client";

import { useEffect, useRef } from "react";
import { useReducedMotion } from "motion/react";
import { hashString, seededRandom } from "@/lib/utils";

interface Particle {
  x: number;
  y: number;
  ox: number;
  oy: number;
  r: number;
  alpha: number;
  color: string;
  phase: number;
  speed: number;
}

const COLORS = ["#ccff5e", "#ccff5e", "#ccff5e", "#ff5f3b", "#a08cff", "#8bd6ff"];

export function ContributionField({ className }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext("2d", { alpha: true });
    if (!context) return;

    const rng = seededRandom(hashString("contribution-field"));
    let width = 0;
    let height = 0;
    let particles: Particle[] = [];
    let frame = 0;
    let running = false;
    let visible = true;
    const pointer = { x: -1000, y: -1000 };
    const dprCap = 1.75;

    const build = () => {
      const rect = canvas.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      const dpr = Math.min(window.devicePixelRatio || 1, dprCap);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      context.setTransform(dpr, 0, 0, dpr, 0, 0);

      const compact = width < 640;
      const columns = compact ? 24 : 54;
      const rows = 7;
      const cellW = width / (columns + 2);
      const cellH = Math.min(cellW, height / (rows + 1.4));
      const startX = cellW * 1.2;
      const startY = (height - cellH * rows) / 2;

      particles = [];
      for (let column = 0; column < columns; column += 1) {
        for (let row = 0; row < rows; row += 1) {
          const level = rng();
          if (level < 0.32) continue;
          const ox = startX + column * cellW;
          const oy = startY + row * cellH;
          particles.push({
            x: ox,
            y: oy,
            ox,
            oy,
            r: Math.max(0.7, cellW * (level > 0.9 ? 0.24 : 0.16)),
            alpha: 0.18 + level * 0.72,
            color: COLORS[Math.floor(rng() * COLORS.length)] ?? "#ccff5e",
            phase: rng() * Math.PI * 2,
            speed: 0.4 + rng() * 0.8,
          });
        }
      }

      if (reduce) drawStatic();
    };

    const drawStatic = () => {
      context.clearRect(0, 0, width, height);
      for (const particle of particles) {
        context.globalAlpha = particle.alpha * 0.85;
        context.fillStyle = particle.color;
        context.fillRect(particle.x - particle.r, particle.y - particle.r, particle.r * 2, particle.r * 2);
      }
      context.globalAlpha = 1;
    };

    const render = (time: number) => {
      if (!running) return;
      context.clearRect(0, 0, width, height);
      const t = time / 1000;

      for (const particle of particles) {
        const dx = particle.x - pointer.x;
        const dy = particle.y - pointer.y;
        const distance = Math.hypot(dx, dy);
        if (distance < 130 && distance > 0.01) {
          const force = (1 - distance / 130) * 26;
          particle.x += (dx / distance) * force * 0.12;
          particle.y += (dy / distance) * force * 0.12;
        }

        const drift = Math.sin(t * particle.speed + particle.phase) * 2.2;
        particle.x += (particle.ox + drift - particle.x) * 0.045;
        particle.y += (particle.oy + Math.cos(t * particle.speed * 0.8 + particle.phase) * 2.4 - particle.y) * 0.045;

        const pulse = 0.72 + Math.sin(t * 1.4 + particle.phase) * 0.28;
        context.globalAlpha = Math.min(1, particle.alpha * pulse);
        context.fillStyle = particle.color;
        const size = particle.r * 2;
        context.fillRect(particle.x - particle.r, particle.y - particle.r, size, size);
      }

      context.globalAlpha = 1;
      frame = requestAnimationFrame(render);
    };

    const start = () => {
      if (running || reduce || !visible) return;
      running = true;
      frame = requestAnimationFrame(render);
    };

    const stop = () => {
      running = false;
      cancelAnimationFrame(frame);
    };

    build();
    start();

    const onPointerMove = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      pointer.x = event.clientX - rect.left;
      pointer.y = event.clientY - rect.top;
    };
    const onPointerLeave = () => {
      pointer.x = -1000;
      pointer.y = -1000;
    };

    const resizeObserver = new ResizeObserver(() => {
      build();
      if (reduce) drawStatic();
    });
    resizeObserver.observe(canvas);

    const intersection = new IntersectionObserver(
      (entries) => {
        visible = entries.some((entry) => entry.isIntersecting);
        if (visible) start();
        else stop();
      },
      { threshold: 0.02 },
    );
    intersection.observe(canvas);

    const onVisibility = () => {
      if (document.hidden) stop();
      else start();
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerleave", onPointerLeave);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      stop();
      resizeObserver.disconnect();
      intersection.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerleave", onPointerLeave);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [reduce]);

  return <canvas ref={canvasRef} className={className} aria-hidden="true" />;
}
