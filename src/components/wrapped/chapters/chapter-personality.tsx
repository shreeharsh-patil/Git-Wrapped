import type { CSSProperties } from "react";
import type { WrappedData } from "@/lib/types";
import { ChapterShell, Note } from "@/components/wrapped/chapter-shell";
import { ArchetypeArt } from "@/components/wrapped/archetype-art";
import { PersonalityRadar } from "@/components/wrapped/personality-card";
import { PERSONALITY_IDS } from "@/lib/personality";

/** Chapter 09 — deterministic developer archetype with minimal geometric plate. */
export function ChapterPersonality({ data }: { data: WrappedData }) {
  const personality = data.personality;
  const index = Math.max(0, PERSONALITY_IDS.indexOf(personality.id));
  const accent = personality.accent;

  return (
    <ChapterShell
      index={9}
      label="Developer Archetype"
      style={{ "--arch-accent": accent } as CSSProperties}
    >
      <div className="grid gap-10 lg:grid-cols-12 lg:items-center lg:gap-12">
        <div className="lg:col-span-5">
          <div className="mx-auto w-[min(78vw,20rem)] sm:w-[min(60vw,23rem)] lg:mx-0 lg:w-full lg:max-w-[24rem]">
            <ArchetypeArt id={personality.id} accent={accent} />
            <div className="mt-3 flex items-center justify-between border-t border-[#0f0f0e]/12 pt-2.5 font-mono text-[11px] text-[#62615d]">
              <span>Profile {String(index + 1).padStart(2, "0")} / {String(PERSONALITY_IDS.length).padStart(2, "0")}</span>
              <span>{data.year}</span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7">
          <h3 className="display-lg text-[#0f0f0e]" style={{ color: accent }}>
            {personality.title}
          </h3>

          <p className="mt-4 max-w-xl text-base font-medium leading-relaxed text-[#0f0f0e]">
            {personality.tagline}
          </p>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#62615d]">
            {personality.description}
          </p>

          <div className="mt-7 grid gap-6 border-t border-[#0f0f0e]/12 pt-6 sm:grid-cols-[1fr_auto] sm:items-center">
            <div className="space-y-3" aria-label="Profile axis scores">
              {personality.axes.map((axis, axisIndex) => (
                <div key={axis.id} className="grid grid-cols-[6.75rem_1fr_2rem] items-center gap-3">
                  <span className="text-xs font-medium text-[#62615d]">{axis.label}</span>
                  <span className="relative h-[5px] overflow-hidden rounded-full bg-[#0f0f0e]/10">
                    <span
                      className="axis-fill absolute inset-y-0 left-0 rounded-full"
                      style={{ width: `${axis.value}%`, backgroundColor: accent, "--i": axisIndex } as CSSProperties}
                    />
                  </span>
                  <span className="text-right font-mono text-xs tabular-nums text-[#0f0f0e]">{axis.value}</span>
                </div>
              ))}
            </div>
            <PersonalityRadar axes={personality.axes} size={148} accent={accent} showLabels={false} />
          </div>

          <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-3 border-t border-[#0f0f0e]/12 pt-5 sm:grid-cols-4">
            {personality.evidence.map((item) => (
              <div key={item.label}>
                <dt className="text-[11px] text-[#62615d]">{item.label}</dt>
                <dd className="mt-0.5 font-mono text-xs font-medium tabular-nums text-[#0f0f0e]">{item.value}</dd>
              </div>
            ))}
          </dl>

          <Note className="mt-6">
            {personality.rationale} Derived deterministically from {data.year} public activity only.
          </Note>
        </div>
      </div>
    </ChapterShell>
  );
}
