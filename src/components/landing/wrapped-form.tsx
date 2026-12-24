"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, Check, ChevronDown, Loader2, Lock, TriangleAlert } from "lucide-react";
import { usernameSchema } from "@/lib/validation";
import { MIN_YEAR, wrappedPath } from "@/lib/site";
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
  authNotice,
  initialYear,
  onBegin,
  onUsernameChange,
  onYearChange,
}: {
  authEnabled: boolean;
  authNotice?: string;
  initialYear: number;
  onBegin?: (destination: string, year: number) => void;
  onUsernameChange?: (username: string) => void;
  onYearChange?: (year: number) => void;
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
    }, 680);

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
  const loginForAuth = parsed.success ? destination : null;
  const confirmedLogin = check.status === "valid" ? check.profile.login : null;
  const years = Array.from({ length: initialYear - MIN_YEAR + 1 }, (_, index) => initialYear - index);

  useEffect(() => {
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) setSubmitting(false);
    };
    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, []);

  // Prefetching builds the whole report. Doing it for every half-typed name would spend GitHub's hourly
  // allowance in a few keystrokes, so it waits for a confirmed account and a settled year.
  useEffect(() => {
    if (!confirmedLogin) return;
    const timer = window.setTimeout(() => router.prefetch(wrappedPath(confirmedLogin, year)), 400);
    return () => window.clearTimeout(timer);
  }, [confirmedLogin, router, year]);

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
    <div className="pt-1">
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_7.5rem]">
          <div>
            <label htmlFor="github-username" className="block font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#68645c]">
              GitHub username
            </label>
            <div className="relative mt-1.5 flex items-center rounded-[10px] border border-[#1b1a18]/15 bg-white transition-shadow focus-within:ring-2 focus-within:ring-[#3f58f4]">
              <span aria-hidden="true" className="pl-3 font-mono text-sm font-semibold text-[#68645c]">
                @
              </span>
              <input
                ref={inputRef}
                id="github-username"
                name="username"
                value={username}
                onChange={(event) => {
                  const next = event.target.value.slice(0, 39);
                  setUsername(next);
                  onUsernameChange?.(next);
                }}
                placeholder="octocat"
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                maxLength={39}
                aria-describedby="username-status"
                aria-invalid={check.status === "invalid" || undefined}
                className="h-11 w-full bg-transparent pl-1.5 pr-9 font-mono text-sm font-medium text-[#1b1a18] outline-none placeholder:text-[#9c968b]"
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2">
                {check.status === "checking" ? <Loader2 className="size-4 animate-spin text-[#68645c]" aria-hidden="true" /> : null}
                {check.status === "valid" ? <Check className="size-4 text-[#2d7a4c]" aria-hidden="true" /> : null}
                {check.status === "invalid" ? <TriangleAlert className="size-4 text-[#d94343]" aria-hidden="true" /> : null}
              </span>
            </div>
          </div>

          <div>
            <label htmlFor="wrapped-year" className="block font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#68645c]">
              Year
            </label>
            <div className="relative mt-1.5 rounded-[10px] border border-[#1b1a18]/15 bg-white transition-shadow focus-within:ring-2 focus-within:ring-[#3f58f4]">
              <select
                id="wrapped-year"
                name="year"
                value={year}
                onChange={(event) => {
                  const next = Number(event.target.value);
                  setYear(next);
                  onYearChange?.(next);
                }}
                className="h-11 w-full appearance-none bg-transparent pl-3 pr-8 font-mono text-sm font-semibold tabular-nums text-[#1b1a18] outline-none"
              >
                {years.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 size-4 -translate-y-1/2 text-[#68645c]" aria-hidden="true" />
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
                className="flex flex-wrap items-center gap-2 text-xs text-[#68645c]"
              >
                <span className="size-2 rounded-full bg-[#2d7a4c]" aria-hidden="true" />
                <span className="font-semibold text-[#1b1a18]">{check.profile.name ?? check.profile.login}</span>
                <span className="font-mono text-[11px]">{check.profile.publicRepos} public repos</span>
              </motion.p>
            ) : check.status === "invalid" ? (
              <motion.p
                key={`invalid-${check.message}`}
                role="alert"
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                className="text-xs font-medium text-[#d94343]"
              >
                {check.message}
              </motion.p>
            ) : check.status === "checking" ? (
              <motion.p
                key="checking"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="text-xs text-[#68645c]"
              >
                Checking GitHub...
              </motion.p>
            ) : (
              <motion.p
                key="idle"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="font-mono text-[10px] text-[#68645c]"
              >
                Public data &middot; no sign-in required ({MIN_YEAR}&ndash;{initialYear}).
              </motion.p>
            )}
          </AnimatePresence>
        </div>

        <button
          type="submit"
          disabled={submitting || trimmed.length === 0}
          className="cta-sheen group flex h-11 w-full items-center justify-center gap-2 rounded-[2px] bg-[#1a1917] px-5 font-grotesk text-[14.5px] font-semibold text-[#f3eee5] transition-colors hover:bg-[#2a3a82] disabled:cursor-not-allowed disabled:opacity-45"
        >
          <span>{submitting ? "Issuing passport..." : "Open Passport"}</span>
          {submitting ? (
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          ) : (
            <ArrowUpRight className="size-4 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
          )}
        </button>
      </form>

      {authNotice ? (
        <p role="status" className="mt-3 text-xs font-medium text-[#d94343]">
          {authNotice}
        </p>
      ) : null}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-dashed border-[#1b1a18]/16 pt-3 text-[11px] text-[#68645c]">
        <span>Free &middot; Direct GitHub API</span>
        {authEnabled ? (
          // A plain link: this route starts a sign-in, so it must not be prefetched while someone types
          <a
            href={
              loginForAuth
                ? `/api/auth/login?next=${encodeURIComponent(wrappedPath(loginForAuth, year))}`
                : "/api/auth/login"
            }
            className="inline-flex items-center gap-1.5 font-semibold text-[#293b88] transition-opacity hover:opacity-75"
          >
            <Lock className="size-3" aria-hidden="true" />
            Include private counts
          </a>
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
