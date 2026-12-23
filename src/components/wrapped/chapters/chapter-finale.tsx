"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { ArrowUpRight, Check, Copy, Download, Link2, RotateCcw, Share2 } from "lucide-react";
import type { WrappedData } from "@/lib/types";
import { ChapterShell, Note } from "@/components/wrapped/chapter-shell";
import { Magnetic } from "@/components/motion/magnetic";
import { ShareStudio } from "@/components/wrapped/share/share-studio";
import { buildAchievements } from "@/lib/achievements";
import { computeWantedLevel } from "@/lib/wanted";
import { cardPath } from "@/lib/share";
import { wrappedPath } from "@/lib/site";
import { useSound } from "@/components/audio/sound-provider";
import { formatNumber } from "@/lib/utils";

/** Chapter 10 — MISSION PASSED, annual summary, achievements and share actions. */
export function ChapterFinale({ data, onReplay }: { data: WrappedData; onReplay: () => void }) {
  const { play } = useSound();
  const [copied, setCopied] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const messageTimer = useRef<number | null>(null);
  const wanted = computeWantedLevel(data);
  const achievements = buildAchievements(data);
  const topLanguage = data.languages.slices[0]?.name ?? "—";
  const shareHref = cardPath({ username: data.username, year: data.year, format: "story", theme: "sunset", download: true });

  const shareUrl = () => `${window.location.origin}${wrappedPath(data.username, data.year)}`;

  useEffect(
    () => () => {
      if (messageTimer.current !== null) window.clearTimeout(messageTimer.current);
    },
    [],
  );

  function flashMessage(text: string, clearAfter?: number) {
    if (messageTimer.current !== null) window.clearTimeout(messageTimer.current);
    setMessage(text);
    messageTimer.current = clearAfter
      ? window.setTimeout(() => {
          setMessage(null);
          messageTimer.current = null;
        }, clearAfter)
      : null;
  }

  async function copyLink() {
    play("click");
    try {
      await navigator.clipboard.writeText(shareUrl());
      setCopied(true);
      flashMessage("Share link copied to clipboard.", 2600);
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      flashMessage("Copy failed — select the link from the address bar instead.", 5000);
    }
  }

  async function nativeShare() {
    play("click");
    if (!("share" in navigator)) {
      await copyLink();
      return;
    }
    try {
      await navigator.share({
        title: `${data.profile.name ?? data.profile.login} — GitHub Wrapped ${data.year}`,
        text: `${data.personality.title}. ${data.year} in code, wrapped.`,
        url: shareUrl(),
      });
    } catch {
      // Dismissing the share sheet is not an error worth surfacing.
    }
  }

  const summary = [
    { label: "Contributions", value: data.contributions ? formatNumber(data.contributions.total) : "—", note: data.year },
    { label: "Commits", value: data.impact.commits === null ? "—" : formatNumber(data.impact.commits), note: data.impact.commits === null ? "not available" : "annual" },
    { label: "Active days", value: data.contributions ? formatNumber(data.contributions.activeDays) : "—", note: data.year },
    { label: "Stars on year repos", value: formatNumber(data.impact.starsOnYearRepos), note: "current totals" },
    { label: "Top language", value: topLanguage, note: data.languages.method === "bytes" ? "byte share" : "primary language" },
    { label: "Activity score", value: `${wanted.stars} / 5`, note: wanted.levelLabel },
  ];

  return (
    <ChapterShell index={10} label="Summary & Posters" innerClassName="justify-start">
      <div className="grid gap-8 lg:grid-cols-12 lg:items-end">
        <div className="lg:col-span-8">
          <motion.h3
            className="display-xl text-[#0f0f0e]"
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: "some" }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          >
            {data.year} summary
          </motion.h3>
          <p className="mt-3 max-w-xl text-base text-[#62615d]">
            {data.profile.name ?? data.profile.login} (@{data.profile.login}). Every available metric from GitHub.
          </p>
        </div>
        <div className="lg:col-span-4">
          <div className="surface-panel-dark p-6">
            <p className="text-xs font-medium text-[#fcdd71]">Profile</p>
            <p className="mt-1.5 font-display text-2xl font-black uppercase leading-tight tracking-[-0.03em] text-[#f5f4ef]">
              {data.personality.title}
            </p>
            <p className="mt-2 text-xs leading-relaxed text-[#f5f4ef]/75">{data.personality.tagline}</p>
          </div>
        </div>
      </div>

      <div className="mt-8 grid gap-7 lg:grid-cols-12 lg:gap-8">
        <div className="lg:col-span-7">
          <p className="text-xs font-bold uppercase tracking-[0.08em] text-[#62615d]">Key highlights</p>
          <dl className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {summary.map((item, index) => {
              const cls = ["tile-red", "tile-yellow", "tile-blue", "tile-dark", "tile-cream", "tile-white"][index % 6]!;
              const isDark = cls === "tile-dark";
              return (
                <motion.div
                  key={item.label}
                  className={`tile-grain min-w-0 rounded-[22px] p-5 ${cls}`}
                  initial={{ opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: "some" }}
                  transition={{ duration: 0.45, delay: (index % 6) * 0.05, ease: [0.16, 1, 0.3, 1] }}
                >
                  <dt className={`relative z-10 text-[11px] font-bold uppercase tracking-[0.06em] ${isDark ? "text-[#f5f4ef]/65" : "text-[#0f0f0e]/65"}`}>{item.label}</dt>
                  <dd className="relative z-10 mt-2 break-words font-display text-[clamp(1.45rem,2.4vw,2.1rem)] font-black leading-none tracking-[-0.04em] tabular-nums">
                    {item.value === "—" ? <span className="font-normal opacity-35">—</span> : item.value}
                  </dd>
                  <dd className={`relative z-10 mt-1.5 text-[11px] font-medium ${isDark ? "text-[#f5f4ef]/70" : "text-[#0f0f0e]/70"}`}>{item.note}</dd>
                </motion.div>
              );
            })}
          </dl>
          <Note className="mt-4">
            Annual figures cover {data.year}. Stars, forks and follower counts are current totals at generation time. Poster
            images and shared links use public statistics only.
          </Note>
        </div>

        <div className="lg:col-span-5">
          <p className="font-mono text-[9px] uppercase tracking-[0.2em] text-bone/65">Achievements unlocked</p>
          <ul className="mt-3 divide-y divide-bone/15 border-y border-bone/20">
            {achievements.map((achievement, index) => (
              <motion.li
                key={achievement.id}
                className="flex items-start gap-3 py-2.5"
                initial={{ opacity: 0, x: 18 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, amount: "some" }}
                transition={{ duration: 0.5, delay: Math.min(index, 6) * 0.07, ease: [0.16, 1, 0.3, 1] }}
              >
                <span className="mt-0.5 inline-flex size-6 shrink-0 items-center justify-center border border-acid/60 bg-acid/15 font-mono text-[9px] tabular-nums text-acid">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <div className="min-w-0">
                  <p className="font-display text-lg uppercase leading-none tracking-[0.04em] text-bone">{achievement.title}</p>
                  <p className="mt-1 text-[11px] leading-relaxed text-bone/65">{achievement.detail}</p>
                </div>
              </motion.li>
            ))}
          </ul>
        </div>
      </div>

      <div className="mt-8 border-t border-[#0f0f0e]/12 pt-5">
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => {
              play("click");
              onReplay();
            }}
            className="inline-flex h-11 items-center gap-2 rounded-full border border-[#0f0f0e]/15 bg-white px-4 text-xs font-semibold text-[#0f0f0e] transition-colors hover:bg-[#e8e7e2]"
          >
            <RotateCcw className="size-3.5" aria-hidden="true" />
            Replay
          </button>
          <Magnetic strength={5}>
            <button
              type="button"
              onClick={nativeShare}
              className="cta-sheen inline-flex h-11 items-center gap-2 rounded-full bg-[#0f0f0e] px-5 text-sm font-semibold text-white transition-opacity hover:opacity-88"
            >
              <Share2 className="size-3.5" aria-hidden="true" />
              Share report
            </button>
          </Magnetic>
          <a
            href={shareHref}
            download={`${data.username}-wrapped-${data.year}-story-sunset.png`}
            onClick={() => {
              play("click");
              flashMessage("Preparing your poster PNG…", 4000);
            }}
            className="inline-flex h-11 items-center gap-2 rounded-full border border-[#0f0f0e]/15 bg-white px-4 text-xs font-semibold text-[#0f0f0e] transition-colors hover:bg-[#e8e7e2]"
          >
            <Download className="size-3.5" aria-hidden="true" />
            Download poster
          </a>
          <button
            type="button"
            onClick={copyLink}
            className="inline-flex h-11 items-center gap-2 rounded-full border border-[#0f0f0e]/15 bg-white px-4 text-xs font-semibold text-[#0f0f0e] transition-colors hover:bg-[#e8e7e2]"
          >
            {copied ? <Check className="size-3.5 text-[#ef5d44]" aria-hidden="true" /> : <Link2 className="size-3.5" aria-hidden="true" />}
            {copied ? "Link copied" : "Copy link"}
          </button>
          <a
            href={data.profile.url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => play("click")}
            className="inline-flex h-11 items-center gap-2 rounded-full border border-[#0f0f0e]/15 bg-white px-4 text-xs font-semibold text-[#0f0f0e] transition-colors hover:bg-[#e8e7e2]"
          >
            GitHub profile
            <ArrowUpRight className="size-3.5" aria-hidden="true" />
          </a>
          <Link
            href="/"
            onClick={() => play("click")}
            className="inline-flex h-11 items-center gap-2 rounded-full border border-[#0f0f0e]/15 bg-white px-4 text-xs font-semibold text-[#0f0f0e] transition-colors hover:bg-[#e8e7e2]"
          >
            <Copy className="size-3.5" aria-hidden="true" />
            New report
          </Link>
        </div>
        <p aria-live="polite" className="mt-3 min-h-[18px] text-xs text-[#62615d]">
          {message}
        </p>
      </div>

      <section aria-labelledby="poster-studio-title" className="mt-8 scroll-mt-24 border-t border-[#0f0f0e]/12 pt-7">
        <div className="mb-6 grid gap-4 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-8">
            <h4 id="poster-studio-title" className="display-md text-[#0f0f0e]">
              Posters
            </h4>
          </div>
          <p className="max-w-sm text-sm leading-relaxed text-[#62615d] lg:col-span-4">
            Five designs, three export sizes. Rendered on the server from public statistics only.
          </p>
        </div>
        <ShareStudio data={data} />
      </section>

      <footer className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-[#0f0f0e]/10 pt-5 text-xs text-[#62615d]">
        <span>GitHub Wrapped {data.year} &middot; @{data.profile.login}</span>
        <span>Built with the GitHub API &middot; Independent project</span>
      </footer>
    </ChapterShell>
  );
}
