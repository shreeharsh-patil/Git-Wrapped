"use client";

import type { PersonalityId } from "@/lib/types";
import { cn } from "@/lib/utils";

/**
 * Minimal Swiss / Bauhaus geometric poster plates for each archetype.
 * Flat archival inks on warm paper plates — zero cartoon faces or dashed rings.
 */
export function ArchetypeArt({
  id,
  accent,
  className,
}: {
  id: PersonalityId;
  accent: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-[22px] bg-[#151515] p-8 text-[#f5f4ef]",
        className,
      )}
      role="img"
      aria-label={`Geometric emblem for ${id.replace(/-/g, " ")}`}
    >
      <svg viewBox="0 0 240 240" className="size-full">
        {id === "architect" && (
          <g>
            <rect x="28" y="132" width="184" height="80" fill="#f9f6f1" />
            <rect x="28" y="28" width="84" height="92" fill="#ef5d44" />
            <rect x="124" y="28" width="88" height="92" fill="#9fd5f7" />
            <rect x="124" y="132" width="88" height="80" fill="#151515" />
            <circle cx="168" cy="172" r="24" fill="#fcdd71" />
          </g>
        )}

        {id === "night-coder" && (
          <g>
            <circle cx="120" cy="120" r="88" fill="#232320" />
            <path d="M138 36a84 84 0 1 0 58 134A70 70 0 1 1 138 36Z" fill="#fcdd71" />
            <circle cx="168" cy="68" r="10" fill="#ef5d44" />
            <rect x="28" y="196" width="184" height="12" fill="#9fd5f7" />
          </g>
        )}

        {id === "mastermind" && (
          <g>
            {[0, 1, 2].map((r) =>
              [0, 1, 2].map((c) => {
                const fill =
                  r === 1 && c === 1
                    ? "#ef5d44"
                    : (r + c) % 2 === 0
                      ? "#f9f6f1"
                      : "#262624";
                return (
                  <rect
                    key={`${r}-${c}`}
                    x={32 + c * 62}
                    y={32 + r * 62}
                    width="52"
                    height="52"
                    rx={r === 1 && c === 1 ? 26 : 6}
                    fill={fill}
                  />
                );
              }),
            )}
          </g>
        )}

        {id === "ghost" && (
          <g>
            <rect x="28" y="28" width="184" height="184" rx="16" fill="#20201d" />
            <circle cx="120" cy="120" r="66" fill="#f9f6f1" />
            <circle cx="142" cy="100" r="66" fill="#151515" />
            <rect x="44" y="176" width="152" height="10" fill="#ef5d44" opacity="0.9" />
          </g>
        )}

        {id === "open-source-kingpin" && (
          <g>
            <circle cx="120" cy="120" r="78" fill="#ef5d44" />
            <circle cx="120" cy="120" r="46" fill="#151515" />
            <circle cx="120" cy="120" r="18" fill="#fcdd71" />
            <rect x="114" y="20" width="12" height="44" fill="#f9f6f1" />
            <rect x="114" y="176" width="12" height="44" fill="#f9f6f1" />
            <rect x="20" y="114" width="44" height="12" fill="#9fd5f7" />
            <rect x="176" y="114" width="44" height="12" fill="#9fd5f7" />
          </g>
        )}

        {id === "bug-hunter" && (
          <g>
            <rect x="28" y="28" width="184" height="184" rx="92" fill="#9fd5f7" />
            <line x1="120" y1="28" x2="120" y2="212" stroke="#151515" strokeWidth="10" />
            <line x1="28" y1="120" x2="212" y2="120" stroke="#151515" strokeWidth="10" />
            <circle cx="120" cy="120" r="32" fill="#ef5d44" />
          </g>
        )}

        {id === "code-machine" && (
          <g>
            {[0, 1, 2, 3, 4].map((i) => (
              <rect
                key={i}
                x="28"
                y={34 + i * 36}
                width={i === 2 ? 184 : i % 2 === 0 ? 140 : 108}
                height="22"
                rx="4"
                fill={i === 2 ? "#ef5d44" : i === 0 ? "#fcdd71" : i === 4 ? "#9fd5f7" : "#f9f6f1"}
              />
            ))}
          </g>
        )}

        {id === "solo-operator" && (
          <g>
            <rect x="28" y="132" width="184" height="80" fill="#fcdd71" />
            <path d="M28 132 A92 92 0 0 1 212 132 Z" fill="#ef5d44" />
            <circle cx="120" cy="132" r="24" fill="#151515" />
          </g>
        )}

        {id === "polyglot" && (
          <g>
            <polygon points="32,208 120,32 208,208" fill="#9fd5f7" />
            <circle cx="154" cy="94" r="38" fill="#ef5d44" />
            <rect x="44" y="156" width="96" height="52" fill="#fcdd71" />
          </g>
        )}
      </svg>

      <span
        aria-hidden="true"
        className="absolute left-5 top-5 size-2.5 rounded-full"
        style={{ backgroundColor: accent === "#1F1F1D" ? "#f5f4ef" : "#fcdd71" }}
      />
    </div>
  );
}
