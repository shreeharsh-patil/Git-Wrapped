"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { Check, Copy, Download, ImageIcon, Link2, Share2 } from "lucide-react";
import type { WrappedData } from "@/lib/types";
import { SHARE_FORMATS, type ShareFormat } from "@/lib/validation";
import {
  CARD_THEMES,
  CARD_THEME_NAMES,
  FORMAT_ASPECT,
  FORMAT_ORDER,
  cardPath,
  formatDimensions,
  type CardThemeName,
} from "@/lib/share";
import { Magnetic } from "@/components/motion/magnetic";
import { TiltCard } from "@/components/motion/tilt-card";
import { SharePoster } from "@/components/wrapped/share/share-poster";
import { wrappedPath } from "@/lib/site";
import { useSound } from "@/components/audio/sound-provider";
import { cn } from "@/lib/utils";

export function ShareStudio({ data }: { data: WrappedData }) {
  const { play } = useSound();
  const [format, setFormat] = useState<ShareFormat>("story");
  const [theme, setTheme] = useState<CardThemeName>("sunset");
  const [copied, setCopied] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const messageTimer = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (messageTimer.current !== null) window.clearTimeout(messageTimer.current);
    },
    [],
  );

  function clearMessageTimer() {
    if (messageTimer.current !== null) {
      window.clearTimeout(messageTimer.current);
      messageTimer.current = null;
    }
  }

  function flashMessage(text: string, clearAfter?: number) {
    clearMessageTimer();
    setMessage(text);
    if (clearAfter) {
      messageTimer.current = window.setTimeout(() => {
        setMessage(null);
        messageTimer.current = null;
      }, clearAfter);
    }
  }

  function resetMessage() {
    clearMessageTimer();
    setMessage(null);
  }

  const shareUrl = () => `${window.location.origin}${wrappedPath(data.username, data.year)}`;

  const downloadHref = cardPath({
    username: data.username,
    year: data.year,
    format,
    theme,
    download: true,
  });

  async function copyLink() {
    play("click");
    try {
      await navigator.clipboard.writeText(shareUrl());
      setCopied(true);
      flashMessage("Share link copied to clipboard.", 2600);
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      flashMessage("Copy failed — select the link below manually.", 5000);
    }
  }

  async function nativeShare() {
    play("click");
    if (!("share" in navigator)) {
      flashMessage("This browser has no native share sheet. Use copy link or download instead.", 5000);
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

  return (
    <div className="grid gap-8 lg:grid-cols-12 lg:items-center lg:gap-9">
      <div className="mx-auto w-full max-w-[19.5rem] lg:col-span-5 lg:mx-0">
        <TiltCard maxTilt={5} glareColor="rgba(147, 197, 253, 0.16)">
          <div
            className="relative mx-auto w-full overflow-hidden rounded-[20px] border border-[#0f0f0e]/12 bg-white shadow-[0_20px_50px_-30px_rgba(15,15,14,0.28)] transition-[aspect-ratio] duration-500"
            style={{ aspectRatio: FORMAT_ASPECT[format] }}
          >
            <div key={`${format}-${theme}`} className="poster-swap size-full">
              <SharePoster data={data} theme={theme} format={format} />
            </div>
          </div>
        </TiltCard>
        <div className="mt-3 flex items-center justify-between gap-2 font-mono text-[8px] uppercase tracking-[0.12em] text-bone/65">
          <span className="truncate">{CARD_THEMES[theme].label} · {formatDimensions(format)}</span>
          <span className="shrink-0 whitespace-nowrap">PNG · live preview</span>
        </div>
      </div>

      <div className="lg:col-span-7">
        <div className="space-y-6">
          <fieldset>
            <legend className="font-mono text-[9px] uppercase tracking-[0.2em] text-bone/65">Format</legend>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {FORMAT_ORDER.map((value) => {
                const spec = SHARE_FORMATS[value];
                return (
                  <button
                    key={value}
                    type="button"
                    onClick={() => {
                      setFormat(value);
                      resetMessage();
                      play("click");
                    }}
                    aria-pressed={format === value}
                    className={cn(
                      "group relative flex flex-col items-start gap-2 rounded-[14px] border px-3 py-3 text-left transition-colors",
                      format === value
                        ? "border-[#0f0f0e] bg-white text-[#0f0f0e]"
                        : "border-[#0f0f0e]/12 bg-white/60 text-[#62615d] hover:border-[#0f0f0e]/35 hover:text-[#0f0f0e]",
                    )}
                  >
                    {format === value ? (
                      <motion.span
                        layoutId="share-format-indicator"
                        transition={{ type: "spring", stiffness: 380, damping: 32 }}
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 rounded-[13px] bg-[#fcdd71]/28"
                      />
                    ) : null}
                    <span
                      aria-hidden="true"
                      className={cn("relative z-10 border transition-colors", format === value ? "border-acid bg-acid/30" : "border-bone/35")}
                      style={{ width: value === "story" ? 11 : value === "square" ? 18 : 28, height: value === "landscape" ? 15 : 20 }}
                    />
                    <span className="relative z-10 font-display text-xl uppercase leading-none tracking-[0.04em]">{spec.label}</span>
                    <span className="relative z-10 font-mono text-[8px] uppercase tracking-[0.1em] text-bone/55">{spec.hint}</span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          <fieldset>
            <legend className="font-mono text-[9px] uppercase tracking-[0.2em] text-bone/65">Design</legend>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3">
              {CARD_THEME_NAMES.map((value) => {
                const palette = CARD_THEMES[value];
                return (
                  <button
                    key={value}
                    type="button"
                    onClick={() => {
                      setTheme(value);
                      resetMessage();
                      play("click");
                    }}
                    aria-pressed={theme === value}
                    className={cn(
                      "relative flex flex-col gap-2 rounded-[14px] border bg-white/60 p-2.5 text-left transition-colors",
                      theme === value ? "border-[#0f0f0e] bg-white" : "border-[#0f0f0e]/12 hover:border-[#0f0f0e]/35",
                    )}
                  >
                    {theme === value ? (
                      <motion.span
                        layoutId="share-theme-indicator"
                        transition={{ type: "spring", stiffness: 380, damping: 32 }}
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 rounded-[13px] bg-[#fcdd71]/22"
                      />
                    ) : null}
                    <span
                      className="relative z-10 flex h-9 w-full items-end gap-1 overflow-hidden p-1.5"
                      style={{ background: `linear-gradient(135deg, ${palette.background}, ${palette.backgroundAlt})`, border: `1px solid ${palette.border}` }}
                      aria-hidden="true"
                    >
                      <span className="h-3 w-1.5" style={{ backgroundColor: palette.accent }} />
                      <span className="h-5 w-1.5" style={{ backgroundColor: palette.accentAlt, opacity: 0.8 }} />
                      <span className="h-4 w-1.5" style={{ backgroundColor: palette.foreground, opacity: 0.7 }} />
                    </span>
                    <span className="relative z-10 font-display text-lg uppercase leading-none tracking-[0.04em] text-bone/90">{palette.label}</span>
                    <span className="relative z-10 text-[10px] leading-tight text-bone/55">{palette.description}</span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          <div className="flex flex-wrap items-center gap-2.5">
            <Magnetic strength={8}>
              <a
                href={downloadHref}
                download={`${data.username}-wrapped-${data.year}-${format}-${theme}.png`}
                onClick={() => {
                  play("click");
                  flashMessage(`Preparing your ${format} PNG at ${formatDimensions(format)}…`, 4500);
                }}
                className="cta-sheen inline-flex h-11 items-center gap-2 rounded-full bg-[#0f0f0e] px-5 text-sm font-semibold text-white transition-opacity hover:opacity-88"
              >
                <Download className="size-4" aria-hidden="true" />
                Download PNG
              </a>
            </Magnetic>
            <button
              type="button"
              onClick={copyLink}
              className="inline-flex h-11 items-center gap-2 rounded-full border border-[#0f0f0e]/15 bg-white px-4 text-xs font-semibold text-[#0f0f0e] transition-colors hover:bg-[#e8e7e2]"
            >
              {copied ? <Check className="size-4 text-[#ef5d44]" aria-hidden="true" /> : <Link2 className="size-4" aria-hidden="true" />}
              {copied ? "Copied" : "Copy link"}
            </button>
            <button
              type="button"
              onClick={nativeShare}
              className="inline-flex h-11 items-center gap-2 rounded-full border border-[#0f0f0e]/15 bg-white px-4 text-xs font-semibold text-[#0f0f0e] transition-colors hover:bg-[#e8e7e2]"
            >
              <Share2 className="size-4" aria-hidden="true" />
              Share
            </button>
          </div>

          <p aria-live="polite" className="min-h-[18px] text-xs leading-relaxed text-bone/70">
            {message ?? "Posters use public statistics only. Your private contribution count never appears in a shared image."}
          </p>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-bone/20 pt-4 font-mono text-[9px] uppercase tracking-[0.12em] text-bone/60">
            <span className="inline-flex items-center gap-1.5">
              <ImageIcon className="size-3" aria-hidden="true" /> Server-rendered PNG
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Copy className="size-3" aria-hidden="true" /> Shareable link
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Download className="size-3" aria-hidden="true" /> {formatDimensions(format)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
