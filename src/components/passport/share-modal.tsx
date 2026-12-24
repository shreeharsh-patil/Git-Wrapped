"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, Download, FolderDown, Link2, Share2, Volume2, VolumeX, X } from "lucide-react";
import type { WrappedData } from "@/lib/types";
import { useSound } from "@/components/audio/sound-provider";
import { cardPath } from "@/lib/share";
import { wrappedPath } from "@/lib/site";

/** Quiet architectural frosted-blur Share modal (with optional ambient sound toggle tucked cleanly inside). */
export function ShareModal({
  open,
  onClose,
  data,
}: {
  open: boolean;
  onClose: () => void;
  data: WrappedData;
}) {
  const { enabled: soundEnabled, toggle: toggleSound } = useSound();
  const [copyState, setCopyState] = useState<"idle" | "copied" | "failed">("idle");
  const closeRef = useRef<HTMLButtonElement>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const raf = requestAnimationFrame(() => closeRef.current?.focus());
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onKey);
      prev?.focus?.();
    };
  }, [open, onClose]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  const shareUrl = () => `${window.location.origin}${wrappedPath(data.username, data.year)}`;

  const copyLink = async () => {
    let result: "copied" | "failed" = "copied";
    try {
      await navigator.clipboard.writeText(shareUrl());
    } catch {
      // Blocked by the browser, or not available at all without HTTPS.
      result = "failed";
    }
    setCopyState(result);
    if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => setCopyState("idle"), result === "copied" ? 2200 : 6000);
  };
  const copied = copyState === "copied";

  const shareText = `My ${data.year} GitHub Builder Passport — ${data.personality.title}`;
  const openIntent = (url: string) => window.open(url, "_blank", "noopener,noreferrer");

  const storyPng = cardPath({ username: data.username, year: data.year, format: "story", theme: "passport", download: true });
  const squarePng = cardPath({ username: data.username, year: data.year, format: "square", theme: "passport", download: true });

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="share-passport-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25, ease: [0.25, 0.8, 0.25, 1] }}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
          className="fixed inset-0 z-[100] flex items-center justify-center p-4"
          style={{
            backgroundColor: "rgba(20, 22, 20, 0.36)",
            backdropFilter: "blur(8px)",
            WebkitBackdropFilter: "blur(8px)",
          }}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
            className="w-full max-w-[440px] rounded-[12px] border border-white/10 bg-[#1a1a19] p-6 text-[#eceae4] shadow-[0_24px_48px_-12px_rgba(0,0,0,0.55)]"
          >
            <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-4">
              <div>
                <h2 id="share-passport-title" className="text-[16px] font-medium tracking-[-0.01em] text-white">
                  Share @{data.profile.login} ({data.year})
                </h2>
                <p className="mt-0.5 text-[12px] text-[#9b9890]">
                  Public statistics only — private totals stay excluded.
                </p>
              </div>
              <button
                ref={closeRef}
                type="button"
                onClick={onClose}
                aria-label="Close share dialog"
                className="inline-flex size-8 shrink-0 items-center justify-center rounded-full text-[#9b9890] transition-colors hover:bg-white/10 hover:text-white"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-2">
              <a
                href={storyPng}
                download={`${data.username}-passport-${data.year}-story.png`}
                className="flex h-10 items-center gap-2.5 rounded-[8px] border border-white/10 bg-white/[0.04] px-3.5 text-[13px] font-medium text-[#f5f3ed] transition-colors hover:bg-white/[0.09]"
              >
                <Download className="size-3.5 text-[#a9a69f]" aria-hidden="true" />
                Story PNG (9:16)
              </a>
              <a
                href={squarePng}
                download={`${data.username}-passport-${data.year}-square.png`}
                className="flex h-10 items-center gap-2.5 rounded-[8px] border border-white/10 bg-white/[0.04] px-3.5 text-[13px] font-medium text-[#f5f3ed] transition-colors hover:bg-white/[0.09]"
              >
                <FolderDown className="size-3.5 text-[#a9a69f]" aria-hidden="true" />
                Square PNG (1:1)
              </a>

              <button
                type="button"
                onClick={() => openIntent(`https://x.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(shareUrl())}`)}
                className="flex h-10 items-center gap-2.5 rounded-[8px] border border-white/10 bg-white/[0.04] px-3.5 text-[13px] font-medium text-[#f5f3ed] transition-colors hover:bg-white/[0.09]"
              >
                <span className="text-[13px] font-bold leading-none">𝕏</span>
                Post on X
              </button>
              <button
                type="button"
                onClick={() => openIntent(`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl())}`)}
                className="flex h-10 items-center gap-2.5 rounded-[8px] border border-white/10 bg-white/[0.04] px-3.5 text-[13px] font-medium text-[#f5f3ed] transition-colors hover:bg-white/[0.09]"
              >
                <Share2 className="size-3.5 text-[#a9a69f]" aria-hidden="true" />
                Share on LinkedIn
              </button>
            </div>

            <button
              type="button"
              onClick={copyLink}
              className="mt-2.5 flex h-10 w-full items-center justify-center gap-2 rounded-[8px] bg-[#f3eee5] text-[13px] font-semibold text-[#1a1917] transition-opacity hover:opacity-90"
            >
              {copied ? <Check className="size-4 text-[#2e845a]" aria-hidden="true" /> : <Link2 className="size-4" aria-hidden="true" />}
              {copied ? "Copied link" : "Copy passport link"}
            </button>
            {copyState === "failed" ? (
              <p role="alert" className="mt-2 select-text break-all text-[12px] text-[#f4cb46]">
                Your browser blocked copying. Here is the link: {shareUrl()}
              </p>
            ) : null}

            <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-3.5 text-[11.5px] text-[#9b9890]">
              <span>Use ← / → to flip &middot; M for contents</span>
              <button
                type="button"
                onClick={toggleSound}
                className="inline-flex items-center gap-1.5 text-[#d6d3cb] transition-colors hover:text-white"
              >
                {soundEnabled ? <Volume2 className="size-3.5" aria-hidden="true" /> : <VolumeX className="size-3.5" aria-hidden="true" />}
                {soundEnabled ? "Sound on" : "Sound off"}
              </button>
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
