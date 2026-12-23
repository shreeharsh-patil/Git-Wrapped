"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { AmbientMotes } from "@/components/motion/ambient-motes";
import { useMotionEnabled } from "@/components/motion/motion-preferences";
import { cn } from "@/lib/utils";

const FAR_BUILDINGS = [
  { x: 0, w: 46, h: 70 }, { x: 54, w: 30, h: 118 }, { x: 92, w: 44, h: 86 }, { x: 146, w: 26, h: 142 },
  { x: 182, w: 52, h: 64 }, { x: 244, w: 34, h: 108 }, { x: 288, w: 42, h: 154 }, { x: 338, w: 28, h: 90 },
  { x: 376, w: 58, h: 120 }, { x: 446, w: 36, h: 176 }, { x: 492, w: 30, h: 94 }, { x: 532, w: 48, h: 138 },
  { x: 590, w: 28, h: 112 }, { x: 628, w: 54, h: 162 }, { x: 692, w: 34, h: 84 }, { x: 736, w: 46, h: 132 },
  { x: 794, w: 28, h: 190 }, { x: 832, w: 58, h: 102 }, { x: 900, w: 34, h: 150 }, { x: 944, w: 40, h: 78 },
  { x: 994, w: 30, h: 128 }, { x: 1034, w: 52, h: 170 }, { x: 1096, w: 26, h: 96 }, { x: 1132, w: 46, h: 140 },
  { x: 1188, w: 34, h: 82 }, { x: 1232, w: 56, h: 122 }, { x: 1298, w: 30, h: 168 }, { x: 1338, w: 48, h: 100 },
  { x: 1394, w: 46, h: 72 },
];

const NEAR_BUILDINGS = [
  { x: -10, w: 92, h: 122, sign: null }, { x: 92, w: 70, h: 168, sign: null }, { x: 172, w: 86, h: 128, sign: null },
  { x: 268, w: 64, h: 206, sign: null }, { x: 344, w: 98, h: 148, sign: "VICE" }, { x: 452, w: 72, h: 184, sign: null },
  { x: 534, w: 88, h: 122, sign: null }, { x: 634, w: 66, h: 214, sign: "HOTEL" }, { x: 710, w: 96, h: 140, sign: null },
  { x: 818, w: 70, h: 196, sign: null }, { x: 898, w: 92, h: 160, sign: "OCEAN" }, { x: 1002, w: 62, h: 224, sign: null },
  { x: 1074, w: 92, h: 142, sign: null }, { x: 1176, w: 74, h: 188, sign: "CLUB" }, { x: 1262, w: 88, h: 130, sign: null },
  { x: 1360, w: 90, h: 166, sign: null },
];

function Palm({ flip = false, alt = false, className = "" }: { flip?: boolean; alt?: boolean; className?: string }) {
  return (
    <svg
      viewBox="0 0 280 440"
      className={className}
      style={flip ? { transform: "scaleX(-1)" } : undefined}
      role="presentation"
    >
      <g className={cn("vice-palm", alt && "vice-palm-alt")}>
        <path d="M150 440 C142 345 162 250 138 156" stroke="#080513" strokeWidth="15" fill="none" strokeLinecap="round" />
        <path d="M150 440 C142 345 162 250 138 156" stroke="#1a0d33" strokeWidth="5" fill="none" strokeLinecap="round" />
        <g fill="#080513" stroke="#080513" strokeLinejoin="round">
          <path d="M138 158 C106 120 68 114 34 140 C76 132 106 142 138 158 Z" strokeWidth="7" />
          <path d="M138 158 C110 100 74 78 32 86 C78 94 104 122 138 158 Z" strokeWidth="7" />
          <path d="M138 158 C150 104 188 78 236 82 C194 96 166 120 138 158 Z" strokeWidth="7" />
          <path d="M138 158 C174 116 216 112 256 138 C212 128 174 138 138 158 Z" strokeWidth="7" />
          <path d="M138 158 C136 108 112 70 76 52 C104 82 116 118 138 158 Z" strokeWidth="7" />
          <path d="M138 158 C152 110 184 72 226 48 C188 84 162 118 138 158 Z" strokeWidth="7" />
          <path d="M138 158 C122 176 96 190 64 194 C96 172 116 162 138 158 Z" strokeWidth="6" />
          <path d="M138 158 C158 176 190 192 224 194 C188 172 164 160 138 158 Z" strokeWidth="6" />
          <path d="M122 148 C94 144 68 152 44 170 C76 160 102 158 126 166 Z" strokeWidth="6" />
          <path d="M154 148 C182 144 210 152 236 172 C202 162 174 158 150 166 Z" strokeWidth="6" />
        </g>
        <circle cx="131" cy="161" r="9" fill="#080513" />
        <circle cx="146" cy="164" r="8" fill="#080513" />
      </g>
    </svg>
  );
}

function Car({ color, flip = false }: { color: string; flip?: boolean }) {
  return (
    <svg viewBox="0 0 180 54" width="100%" style={flip ? { transform: "scaleX(-1)" } : undefined} role="presentation">
      <ellipse cx="92" cy="49" rx="78" ry="5" fill={color} opacity="0.45" />
      <path d="M8 38 C10 28 22 25 38 24 L58 24 L78 10 C86 6 110 6 120 11 L136 24 L160 27 C170 29 173 33 173 39 L169 43 L12 43 Z" fill="#0b0716" />
      <path d="M62 24 L80 13 C88 10 106 10 114 13 L128 24 Z" fill="#49c6e5" opacity="0.55" />
      <path d="M96 12 L96 24" stroke="#0b0716" strokeWidth="2" />
      <rect x="7" y="30" width="14" height="5" fill="#fff0d9" />
      <rect x="160" y="31" width="12" height="4" fill="#ff5894" />
      <circle cx="48" cy="43" r="9" fill="#05030c" stroke="#ff9866" strokeWidth="2" />
      <circle cx="48" cy="43" r="3" fill="#ff9866" />
      <circle cx="136" cy="43" r="9" fill="#05030c" stroke="#ff9866" strokeWidth="2" />
      <circle cx="136" cy="43" r="3" fill="#ff9866" />
      <rect x="42" y="26" width="86" height="2" fill={color} opacity="0.9" />
    </svg>
  );
}

function Cloud({ className, style, opacity = 0.55 }: { className?: string; style?: CSSProperties; opacity?: number }) {
  return (
    <div className={className} style={style}>
      <svg viewBox="0 0 420 120" width="100%" role="presentation" style={{ opacity }}>
        <g fill="#fff0d9">
          <ellipse cx="110" cy="76" rx="100" ry="30" />
          <ellipse cx="205" cy="58" rx="92" ry="38" />
          <ellipse cx="304" cy="76" rx="104" ry="28" />
          <ellipse cx="186" cy="88" rx="152" ry="24" />
        </g>
        <g fill="#ff9866" opacity="0.45">
          <ellipse cx="150" cy="98" rx="124" ry="15" />
          <ellipse cx="286" cy="102" rx="110" ry="13" />
        </g>
      </svg>
    </div>
  );
}

/**
 * Layered, SVG-based Vice City scene. No WebGL is required, so it stays light
 * on phones. Pointer movement shifts layers at different depths; reduced-motion
 * users get the same composition without movement.
 */
export function ViceCityScene() {
  const ref = useRef<HTMLDivElement>(null);
  const motionEnabled = useMotionEnabled();

  useEffect(() => {
    const root = ref.current;
    if (!root || !motionEnabled) return;
    if (window.matchMedia("(pointer: coarse)").matches) return;

    const layers = Array.from(root.querySelectorAll<HTMLElement>("[data-depth]"));
    let frame = 0;
    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;

    const tick = () => {
      currentX += (targetX - currentX) * 0.075;
      currentY += (targetY - currentY) * 0.075;
      for (const layer of layers) {
        const depth = Number(layer.dataset.depth ?? "0");
        layer.style.transform = `translate3d(${(-currentX * depth).toFixed(2)}px, ${(-currentY * depth).toFixed(2)}px, 0)`;
      }
      if (Math.abs(targetX - currentX) > 0.002 || Math.abs(targetY - currentY) > 0.002) {
        frame = requestAnimationFrame(tick);
      } else {
        frame = 0;
      }
    };

    const onMove = (event: PointerEvent) => {
      targetX = (event.clientX / window.innerWidth - 0.5) * 2;
      targetY = (event.clientY / window.innerHeight - 0.5) * 2;
      if (!frame) frame = requestAnimationFrame(tick);
    };

    const onLeave = () => {
      targetX = 0;
      targetY = 0;
      if (!frame) frame = requestAnimationFrame(tick);
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    window.addEventListener("blur", onLeave);
    return () => {
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("blur", onLeave);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [motionEnabled]);

  return (
    <div ref={ref} className="vice-scene" aria-hidden="true">
      {/* Sky: violet dusk into pink and orange horizon */}
      <div data-depth="2" className="vice-layer">
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(180deg, #160a34 0%, #33125c 16%, #6b227f 32%, #c2367f 46%, #ff5894 57%, #ff7f79 66%, #ff9866 73%, #ffb27a 76%, #1c123c 76.2%, #101018 100%)",
          }}
        />
        <div
          className="vice-stars absolute inset-0 opacity-50"
          style={{
            backgroundImage:
              "radial-gradient(1px 1px at 12% 14%, #fff0d9 50%, transparent 52%), radial-gradient(1px 1px at 28% 8%, #fff0d9 50%, transparent 52%), radial-gradient(1.5px 1.5px at 52% 18%, #fff0d9 50%, transparent 52%), radial-gradient(1px 1px at 74% 6%, #fff0d9 50%, transparent 52%), radial-gradient(1px 1px at 88% 16%, #fff0d9 50%, transparent 52%), radial-gradient(1px 1px at 41% 5%, #fff0d9 50%, transparent 52%)",
          }}
        />
        <div
          className="vice-stars-alt absolute inset-0 opacity-35"
          style={{
            backgroundImage:
              "radial-gradient(1.5px 1.5px at 8% 24%, #fff0d9 50%, transparent 52%), radial-gradient(1px 1px at 36% 12%, #ffe0bd 50%, transparent 52%), radial-gradient(1px 1px at 62% 9%, #fff0d9 50%, transparent 52%), radial-gradient(1.5px 1.5px at 82% 22%, #ffd0a8 50%, transparent 52%), radial-gradient(1px 1px at 94% 7%, #fff0d9 50%, transparent 52%)",
          }}
        />
      </div>
      <span className="vice-shooting-star" aria-hidden="true" />
      <span className="vice-shooting-star-alt" aria-hidden="true" />

      {/* Sweeping skyline dusk searchlights */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-[26%] top-0 overflow-hidden">
        <div
          className="vice-beam-left absolute bottom-0 left-[22%] h-[92%] w-[14vw] min-w-[140px]"
          style={{
            background: "linear-gradient(0deg, rgba(73, 198, 229, 0.24) 0%, rgba(73, 198, 229, 0.06) 55%, transparent 100%)",
            clipPath: "polygon(46% 100%, 54% 100%, 100% 0%, 0% 0%)",
          }}
        />
        <div
          className="vice-beam-right absolute bottom-0 right-[26%] h-[88%] w-[16vw] min-w-[160px]"
          style={{
            background: "linear-gradient(0deg, rgba(255, 88, 148, 0.26) 0%, rgba(255, 152, 102, 0.06) 55%, transparent 100%)",
            clipPath: "polygon(46% 100%, 54% 100%, 100% 0%, 0% 0%)",
          }}
        />
      </div>

      {/* Sun + clouds */}
      <div data-depth="5" className="vice-layer">
        <div
          className="archetype-orbit pointer-events-none absolute right-[2%] top-[7%] aspect-square w-[clamp(9rem,22vw,24rem)] rounded-full border border-dashed border-cream/20 opacity-45 sm:right-[7%] sm:top-[11%] hidden lg:block"
          aria-hidden="true"
        />
        <div
          className="vice-sun absolute right-[4%] top-[10%] aspect-square w-[clamp(7rem,18vw,20rem)] rounded-full opacity-50 sm:right-[9%] sm:top-[15%] lg:opacity-100"
          style={{
            background: "linear-gradient(180deg, #fff0d9 0%, #ffcda8 26%, #ff6f8f 58%, #d43a94 100%)",
            boxShadow: "0 0 70px rgba(255, 120, 140, 0.45), 0 0 160px rgba(255, 88, 148, 0.3)",
          }}
        >
          <div className="absolute inset-x-0 bottom-0 flex h-[42%] flex-col justify-evenly">
            {[3, 5, 8, 6, 10, 5, 12].map((height, index) => (
              <span
                key={index}
                className="block w-full"
                style={{ height: `${height}px`, background: index % 2 === 0 ? "rgba(255, 111, 143, 0.92)" : "rgba(255, 152, 102, 0.88)" }}
              />
            ))}
          </div>
        </div>

        <Cloud
          className="vice-cloud"
          style={{ top: "9%", width: "38vw", minWidth: "260px", left: 0, animationDuration: "120s", animationDelay: "-42s" }}
          opacity={0.28}
        />
        <Cloud
          className="vice-cloud vice-cloud-slow"
          style={{ top: "21%", width: "46vw", minWidth: "320px", left: 0, animationDuration: "150s", animationDelay: "-96s" }}
          opacity={0.22}
        />
        <Cloud
          className="vice-cloud"
          style={{ top: "31%", width: "30vw", minWidth: "220px", left: 0, animationDuration: "105s", animationDelay: "-18s" }}
          opacity={0.24}
        />
      </div>

      {/* Distant skyline */}
      <div data-depth="9" className="vice-layer">
        <svg
          viewBox="0 0 1440 320"
          preserveAspectRatio="none"
          className="absolute inset-x-0 bottom-[24%] h-[29%] w-full"
          role="presentation"
        >
          <g fill="#3d1a62" opacity="0.9">
            {FAR_BUILDINGS.map((building, index) => (
              <rect key={index} x={building.x} y={320 - building.h} width={building.w} height={building.h} />
            ))}
          </g>
          <g fill="#ff9866" opacity="0.35">
            {FAR_BUILDINGS.map((building, index) =>
              index % 3 === 0 ? (
                <rect key={`cap-${index}`} x={building.x + 4} y={320 - building.h} width={building.w - 8} height="3" />
              ) : null,
            )}
          </g>
          {/* Subtle rooftop aviation beacons on the tallest silhouettes */}
          <g>
            {FAR_BUILDINGS.filter((building) => building.h >= 150).map((building, index) => {
              const bx = building.x + building.w / 2;
              const by = 320 - building.h;
              return (
                <g key={`beacon-${building.x}`}>
                  <line x1={bx} y1={by} x2={bx} y2={by - 18} stroke="#4b2272" strokeWidth="1.5" />
                  <circle
                    cx={bx}
                    cy={by - 19}
                    r="2.6"
                    fill="#ff5894"
                    className="vice-beacon"
                    style={{ animationDelay: `${-index * 0.75}s` }}
                  />
                </g>
              );
            })}
          </g>
        </svg>
      </div>

      {/* Atmospheric horizon sheen */}
      <div
        aria-hidden="true"
        className="vice-horizon-glow pointer-events-none absolute inset-x-[-10%] bottom-[22%] h-[18%]"
        style={{
          background:
            "radial-gradient(60% 100% at 55% 100%, rgba(255, 152, 102, 0.34) 0%, rgba(255, 88, 148, 0.14) 45%, transparent 78%)",
        }}
      />

      {/* Near skyline with lit windows and neon signs */}
      <div data-depth="15" className="vice-layer">
        <svg
          viewBox="0 0 1440 240"
          preserveAspectRatio="none"
          className="absolute inset-x-0 bottom-[23%] h-[25%] w-full"
          role="presentation"
        >
          {NEAR_BUILDINGS.map((building, index) => {
            const rows = Math.floor((building.h - 16) / 22);
            const cols = Math.floor((building.w - 10) / 16);
            return (
              <g key={index}>
                <rect x={building.x} y={240 - building.h} width={building.w} height={building.h} fill="#170d33" />
                <rect x={building.x} y={240 - building.h} width={building.w} height="4" fill={index % 2 === 0 ? "#49c6e5" : "#ff5894"} opacity="0.75" />
                <rect x={building.x + 8} y={240 - building.h + 14} width={building.w - 16} height="3" fill="#ff9866" opacity="0.5" />
                {Array.from({ length: rows }).map((_, row) =>
                  Array.from({ length: cols }).map((__, col) => {
                    const lit = (row * 7 + col * 5 + index * 3) % 5 !== 0;
                    if (!lit) return null;
                    const warm = (row + col + index) % 4 !== 0;
                    return (
                      <rect
                        key={`${row}-${col}`}
                        x={building.x + 9 + col * 16}
                        y={240 - building.h + 26 + row * 22}
                        width="7"
                        height="10"
                        fill={warm ? "#ffcf9b" : "#49c6e5"}
                        opacity={warm ? 0.82 : 0.65}
                      />
                    );
                  }),
                )}
              </g>
            );
          })}
          {NEAR_BUILDINGS.filter((building) => building.sign).map((building, index) => (
            <text
              key={building.sign}
              x={building.x + building.w / 2}
              y={240 - building.h + 12}
              textAnchor="middle"
              fill={index % 2 === 0 ? "#ff5894" : "#49c6e5"}
              className="vice-neon"
              style={{
                fontFamily: "var(--font-anton), Impact, sans-serif",
                fontSize: "26px",
                letterSpacing: "2px",
                filter: index % 2 === 0 ? "drop-shadow(0 0 8px #ff5894)" : "drop-shadow(0 0 8px #49c6e5)",
              }}
            >
              {building.sign}
            </text>
          ))}
        </svg>
      </div>

      {/* Ocean band + reflections */}
      <div
        data-depth="11"
        className="absolute overflow-hidden"
        style={{
          left: "-4%",
          right: "-4%",
          bottom: "12%",
          height: "18%",
          background: "linear-gradient(180deg, #2a1659 0%, #3d2178 22%, #27337a 55%, #16416c 100%)",
        }}
      >
        <div className="absolute inset-x-0 top-0 h-px bg-ocean/60" />
        {[
          { left: "14%", width: "22%", top: "18%", delay: "0s", color: "#ff9866" },
          { left: "36%", width: "30%", top: "34%", delay: "-1.4s", color: "#ff5894" },
          { left: "56%", width: "26%", top: "24%", delay: "-2.6s", color: "#49c6e5" },
          { left: "72%", width: "18%", top: "52%", delay: "-3.5s", color: "#fff0d9" },
          { left: "24%", width: "14%", top: "66%", delay: "-0.8s", color: "#ffcf9b" },
          { left: "48%", width: "24%", top: "74%", delay: "-4.2s", color: "#ff5894" },
          { left: "8%", width: "12%", top: "46%", delay: "-2s", color: "#49c6e5" },
          { left: "82%", width: "12%", top: "70%", delay: "-5s", color: "#ff9866" },
        ].map((glint, index) => (
          <span
            key={index}
            className="vice-glint absolute block rounded-full"
            style={{
              left: glint.left,
              top: glint.top,
              width: glint.width,
              height: "3px",
              background: `linear-gradient(90deg, transparent, ${glint.color}, transparent)`,
              animationDelay: glint.delay,
            }}
          />
        ))}
        <svg viewBox="0 0 1440 60" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-8 w-full opacity-45">
          <path d="M0 28 C80 12 120 42 200 28 S320 8 400 28 S540 46 620 28 S760 10 840 28 S980 44 1060 28 S1200 8 1280 28 S1400 40 1440 26" fill="none" stroke="#fff0d9" strokeWidth="1.5" />
        </svg>

        {/* Scrolling synthwave perspective grid on the bay */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden opacity-60"
          style={{ perspective: "260px" }}
        >
          <div
            className="absolute inset-x-[-20%] -top-[60%] bottom-0"
            style={{ transform: "rotateX(70deg)", transformOrigin: "50% 100%" }}
          >
            <div className="vice-grid-plane absolute -inset-y-16 inset-x-0" />
          </div>
        </div>
      </div>

      {/* Foreground palms */}
      <div data-depth="22" className="vice-layer">
        <Palm className="absolute bottom-[10%] left-[-4%] h-[62%] w-auto opacity-95 drop-shadow-[0_0_22px_rgba(8,5,19,0.55)] sm:left-[-3%] lg:left-[1%]" />
        <Palm flip alt className="absolute bottom-[11%] right-[-6%] h-[54%] w-auto opacity-95 sm:right-[-4%] lg:right-[0%]" />
      </div>

      {/* Ocean Drive road and cars */}
      <div
        className="absolute inset-x-0 bottom-0 overflow-hidden"
        style={{ height: "14.5%", background: "linear-gradient(180deg, #2a174c 0%, #1b1334 14%, #100d1c 40%, #0b0913 100%)" }}
      >
        <div className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-b from-pink/70 to-transparent" />
        <div
          className="absolute inset-x-0"
          style={{
            top: "52%",
            height: "5px",
            backgroundImage: "repeating-linear-gradient(90deg, rgba(255,240,217,0.5) 0 44px, transparent 44px 96px)",
            animation: "road-dash 1.1s linear infinite",
          }}
        />
        <div
          className="vice-car"
          style={{ bottom: "40%", width: "clamp(108px, 12vw, 176px)", animationDuration: "16s", animationDelay: "-5s" }}
        >
          <Car color="#ff5894" />
        </div>
        <div
          className="vice-car vice-car-rev"
          style={{ bottom: "36%", width: "clamp(94px, 10vw, 146px)", animationDuration: "23s", animationDelay: "-13s" }}
        >
          <Car color="#49c6e5" flip />
        </div>
        <div
          className="vice-car"
          style={{ bottom: "3%", width: "clamp(150px, 19vw, 280px)", animationDuration: "12.5s", animationDelay: "-2s" }}
        >
          <Car color="#ff9866" />
        </div>
        {/* High-speed neon light trails */}
        <span
          aria-hidden="true"
          className="vice-streak"
          style={{
            bottom: "68%",
            width: "clamp(80px, 14vw, 220px)",
            background: "linear-gradient(90deg, transparent, rgba(255, 88, 148, 0.9), #fff0d9)",
            boxShadow: "0 0 12px #ff5894",
            animationDuration: "3.4s",
            animationDelay: "-0.8s",
          }}
        />
        <span
          aria-hidden="true"
          className="vice-streak vice-streak-rev"
          style={{
            bottom: "24%",
            width: "clamp(96px, 18vw, 260px)",
            background: "linear-gradient(270deg, transparent, rgba(73, 198, 229, 0.92), #fff0d9)",
            boxShadow: "0 0 12px #49c6e5",
            animationDuration: "4.6s",
            animationDelay: "-2.1s",
          }}
        />
        <span
          aria-hidden="true"
          className="vice-streak"
          style={{
            bottom: "10%",
            width: "clamp(70px, 12vw, 180px)",
            background: "linear-gradient(90deg, transparent, rgba(255, 152, 102, 0.95), #fff0d9)",
            boxShadow: "0 0 12px #ff9866",
            animationDuration: "2.8s",
            animationDelay: "-1.6s",
          }}
        />
      </div>

      {/* Rising Miami dusk motes */}
      <AmbientMotes className="pointer-events-none absolute inset-0 opacity-85" seed="vice-hero-motes" density={34} />

      {/* Readability and vignette */}
      <div
        className="absolute inset-0 lg:hidden"
        style={{
          backgroundImage:
            "linear-gradient(180deg, rgba(16,8,34,0.8) 0%, rgba(16,8,34,0.68) 38%, rgba(16,8,34,0.45) 70%, rgba(9,6,18,0.82) 100%)",
        }}
      />
      <div
        className="absolute inset-0 hidden lg:block"
        style={{
          backgroundImage:
            "linear-gradient(90deg, rgba(13,8,30,0.88) 0%, rgba(13,8,30,0.62) 34%, rgba(13,8,30,0.14) 62%, rgba(13,8,30,0.06) 100%), linear-gradient(180deg, rgba(13,8,30,0.62) 0%, transparent 20%, transparent 74%, rgba(9,6,18,0.75) 100%)",
        }}
      />
    </div>
  );
}
