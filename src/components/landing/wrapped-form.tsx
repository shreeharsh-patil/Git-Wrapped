"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, Check, ChevronDown, Loader2, Lock, TriangleAlert } from "lucide-react";
import { usernameSchema } from "@/lib/validation";
import { MIN_YEAR, maxYear, wrappedPath } from "@/lib/site";
import { useSound } from "@/components/audio/sound-provider";

interface ProfileCheck {
  login: string;
  name: string | null;
  avatarUrl: string;
  publicRepos: number;
  followers: number;
}

type CheckState =
  | { status: "idle" }
  | { status: "checking"; login: string }
  | { status: "valid"; login: string; profile: ProfileCheck }
  | { status: "invalid"; login: string; message: string };

export function WrappedForm({
  authEnabled,
  initialYear,
  onBegin,
}: {
  authEnabled: boolean;
  initialYear: number;
  onBegin?: (destination: string, year: number) => void;
}) {
  const router = useRouter();
  const { play } = useSound();
  const [username, setUsername] = useState("");
  const [year, setYear] = useState(initialYear);
  const [remote, setRemote] = useState<Exclude<CheckState, { status: "idle" }> | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const trimmed = username.trim();
  const parsed = usernameSchema.safeParse(trimmed);
  const localError =
    trimmed.length > 0 && !parsed.success ? parsed.error.issues[0]?.message ?? "That username isn't valid." : null;

  useEffect(() => {
    if (!trimmed || localError) return;
    const login = trimmed;
    const controller = new AbortController();
    let cancelled = false;

    const timer = window.setTimeout(async () => {
      setRemote({ status: "checking", login });
      try {
        const response = await fetch(`/api/validate?username=${encodeURIComponent(login)}`, {
          signal: controller.signal,
        });
        const body = (await response.json()) as ({ valid: true } & ProfileCheck) | { error?: { message?: string } };
        if (cancelled) return;

        if (!response.ok || !("valid" in body)) {
          setRemote({
            status: "invalid",
            login,
            message: ("error" in body && body.error?.message) || "We couldn't verify that GitHub account.",
          });
          return;
        }
        setRemote({ status: "valid", login, profile: body });
      } catch (error) {
        if (cancelled || (error instanceof DOMException && error.name === "AbortError")) return;
        setRemote({ status: "invalid", login, message: "GitHub couldn't be reached. Check your connection and try again." });
      }
    }, 480);

    return () => {
      cancelled = true;
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [trimmed, localError]);

  const check: CheckState = localError
    ? { status: "invalid", login: trimmed, message: localError }
    : remote && remote.login.toLowerCase() === trimmed.toLowerCase()
      ? remote
      : { status: "idle" };

  const destination = check.status === "valid" ? check.profile.login : parsed.success ? parsed.data : trimmed;
  const prefetchLogin = parsed.success ? destination : null;
  const years = Array.from({ length: initialYear - MIN_YEAR + 1 }, (_, index) => initialYear - index);

  useEffect(() => {
    if (!prefetchLogin) return;
    router.prefetch(wrappedPath(prefetchLogin, year));
  }, [prefetchLogin, router, year]);

  function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!parsed.success) {
      inputRef.current?.focus();
      return;
    }
    setSubmitting(true);
    play("transition");
    if (onBegin) {
      onBegin(destination, year);
      return;
    }
    router.push(wrappedPath(destination, year));
  }

  return (
    <div className="rounded-[22px] border border-[#0f0f0e]/10 bg-white p-5 shadow-[0_16px_40px_-28px_rgba(15,15,14,0.28)] sm:p-6">
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_8.5rem]">
          <div>
            <label htmlFor="github-username" className="block text-[11px] font-semibold uppercase tracking-[0.06em] text-[#62615d]">
              GitHub username
            </label>
            <div className="relative mt-1.5 flex items-center rounded-[12px] bg-[#e8e7e2] transition-shadow focus-within:ring-2 focus-within:ring-[#0f0f0e]">
              <span aria-hidden="true" className="pl-3.5 font-mono text-sm font-semibold text-[#62615d]">
                @
              </span>
              <input
                ref={inputRef}
                id="github-username"
                name="username"
                value={username}
                onChange={(event) => setUsername(event.target.value.slice(0, 39))}
                placeholder="octocat"
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                maxLength={39}
                aria-describedby="username-status"
                aria-invalid={check.status === "invalid" || undefined}
                className="h-11 w-full bg-transparent pl-1.5 pr-9 font-mono text-sm font-medium text-[#0f0f0e] outline-none placeholder:text-[#8c8a83]"
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2">
                {check.status === "checking" ? <Loader2 className="size-4 animate-spin text-[#62615d]" aria-hidden="true" /> : null}
                {check.status === "valid" ? <Check className="size-4 text-[#0f0f0e]" aria-hidden="true" /> : null}
                {check.status === "invalid" ? <TriangleAlert className="size-4 text-[#ef5d44]" aria-hidden="true" /> : null}
              </span>
            </div>
          </div>

          <div>
            <label htmlFor="wrapped-year" className="block text-[11px] font-semibold uppercase tracking-[0.06em] text-[#62615d]">
              Year
            </label>
            <div className="relative mt-1.5 rounded-[12px] bg-[#e8e7e2] transition-shadow focus-within:ring-2 focus-within:ring-[#0f0f0e]">
              <select
                id="wrapped-year"
                name="year"
                value={year}
                onChange={(event) => setYear(Number(event.target.value))}
                className="h-11 w-full appearance-none bg-transparent pl-3.5 pr-8 font-mono text-sm font-semibold tabular-nums text-[#0f0f0e] outline-none"
              >
                {years.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-[#62615d]" aria-hidden="true" />
            </div>
          </div>
        </div>

        <div id="username-status" aria-live="polite" className="min-h-[20px]">
          <AnimatePresence mode="wait" initial={false}>
            {check.status === "valid" ? (
              <motion.p
                key={`valid-${check.profile.login}`}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                className="flex flex-wrap items-center gap-2 text-xs text-[#62615d]"
              >
                <span className="status-pulse size-2 rounded-full bg-[#ef5d44]" aria-hidden="true" />
                <span className="font-semibold text-[#0f0f0e]">{check.profile.name ?? check.profile.login}</span>
                <span className="font-mono text-[11px]">{check.profile.publicRepos} public repos</span>
              </motion.p>
            ) : check.status === "invalid" ? (
              <motion.p
                key={`invalid-${check.message}`}
                role="alert"
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                className="text-xs font-medium text-[#d94a32]"
              >
                {check.message}
              </motion.p>
            ) : check.status === "checking" ? (
              <motion.p
                key="checking"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="text-xs text-[#62615d]"
              >
                Checking GitHub...
              </motion.p>
            ) : (
              <motion.p
                key="idle"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="text-xs text-[#62615d]"
              >
                Public data only &middot; no sign-in required ({MIN_YEAR}&ndash;{maxYear()}).
              </motion.p>
            )}
          </AnimatePresence>
        </div>

        <div className="flex items-center">
          <button
            type="submit"
            disabled={submitting || trimmed.length === 0}
            className="cta-sheen group flex flex-1 items-center disabled:cursor-not-allowed disabled:opacity-35"
          >
            <span className="flex h-[54px] flex-1 items-center justify-center rounded-[18px] bg-[#0f0f0e] px-5 text-[15px] font-semibold text-white transition-opacity group-hover:opacity-90">
              {submitting ? "Compiling archive..." : "Generate Wrapped"}
            </span>
            <span className="inline-flex size-[54px] shrink-0 items-center justify-center rounded-full bg-[#0f0f0e] text-white transition-opacity group-hover:opacity-90">
              {submitting ? (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              ) : (
                <ArrowUpRight className="size-5 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
              )}
            </span>
          </button>
        </div>
      </form>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#0f0f0e]/[0.08] pt-3.5 text-xs text-[#62615d]">
        <span>Free &middot; Direct GitHub API</span>
        {authEnabled ? (
          <Link
            href={
              destination
                ? `/api/auth/login?next=${encodeURIComponent(wrappedPath(destination, year))}`
                : "/api/auth/login"
            }
            className="inline-flex items-center gap-1.5 font-medium text-[#0f0f0e] transition-opacity hover:opacity-65"
          >
            <Lock className="size-3" aria-hidden="true" />
            Include private counts
          </Link>
        ) : (
          <span className="inline-flex items-center gap-1.5">
            <Lock className="size-3" aria-hidden="true" />
            Private counts optional
          </span>
        )}
      </div>
    </div>
  );
}
