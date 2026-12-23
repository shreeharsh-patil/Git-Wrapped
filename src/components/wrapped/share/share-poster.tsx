import type { CSSProperties } from "react";
import type { WrappedData } from "@/lib/types";
import type { ShareFormat } from "@/lib/validation";
import { CARD_THEMES, type CardThemeName } from "@/lib/share";
import { computeWantedLevel } from "@/lib/wanted";
import { Avatar } from "@/components/ui/avatar";
import { cn, formatNumber } from "@/lib/utils";

function PosterDecor({
  mode,
  palette,
  className,
}: {
  mode: (typeof CARD_THEMES)[CardThemeName]["mode"];
  palette: (typeof CARD_THEMES)[CardThemeName];
  className?: string;
}) {
  if (mode === "passport") {
    return (
      <div aria-hidden="true" className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)}>
        {/* Subtle cutting-mat white grid */}
        <div
          className="absolute inset-0 opacity-45"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,0.22) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.22) 1px, transparent 1px)",
            backgroundSize: "9cqw 9cqw",
          }}
        />
        {/* Cobalt leather passport corner silhouette */}
        <div
          className="absolute -bottom-[10%] -right-[8%] h-[58cqw] w-[42cqw] rounded-[3cqw]"
          style={{
            background: "linear-gradient(155deg, #32469a 0%, #1d2963 100%)",
            boxShadow: "0 14px 28px rgba(0,0,0,0.38)",
            transform: "rotate(-10deg)",
            opacity: 0.92,
          }}
        />
        {/* Coral stamp badge accent */}
        <div
          className="absolute right-[10%] top-[18%] size-[15cqw] rounded-full border-[0.55cqw]"
          style={{ borderColor: "rgba(246,204,68,0.55)", transform: "rotate(-12deg)" }}
        />
      </div>
    );
  }

  if (mode === "sunset") {
    return (
      <div aria-hidden="true" className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)}>
        <div
          className="absolute -right-[10%] top-[2%] aspect-square w-[54cqw] rounded-full"
          style={{ background: "linear-gradient(180deg, #fff0d9 0%, #ffc69e 30%, #ff5894 70%, #b92f93 100%)", opacity: 0.92 }}
        />
        <div className="absolute right-[8%] top-[30%] flex w-[24cqw] flex-col gap-[0.9cqw]">
          {[1, 1.6, 2.4, 1.5, 2.8, 1.3].map((ratio, index) => (
            <span
              key={index}
              className="block w-full"
              style={{ height: `${ratio * 0.5}cqw`, background: index % 2 === 0 ? "#ff7b8f" : "#ff9866", opacity: 0.92 }}
            />
          ))}
        </div>
        <div className="absolute inset-x-0 bottom-0 h-[20%]" style={{ background: "linear-gradient(180deg, rgba(255,152,102,0.34), rgba(255,88,148,0.12) 55%, transparent)" }} />
        <div className="absolute inset-x-0 bottom-[20%] h-[0.25cqw]" style={{ background: "rgba(255,240,217,0.45)" }} />
      </div>
    );
  }

  if (mode === "midnight") {
    return (
      <div aria-hidden="true" className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)}>
        <div
          className="absolute inset-0 opacity-70"
          style={{
            backgroundImage:
              "linear-gradient(rgba(73,198,229,0.18) 0.2cqw, transparent 0.2cqw), linear-gradient(90deg, rgba(73,198,229,0.18) 0.2cqw, transparent 0.2cqw)",
            backgroundSize: "7cqw 7cqw",
          }}
        />
        <div className="absolute -right-[10%] -top-[8%] aspect-square w-[48cqw] rounded-full" style={{ background: "#49c6e5", opacity: 0.24, filter: "blur(7cqw)" }} />
        <div className="absolute -bottom-[12%] -left-[8%] aspect-square w-[42cqw] rounded-full" style={{ background: "#ff5894", opacity: 0.24, filter: "blur(7cqw)" }} />
        <div className="absolute inset-x-0 top-[46%] h-[0.3cqw]" style={{ background: "linear-gradient(90deg, transparent, #49c6e5, transparent)" }} />
      </div>
    );
  }

  if (mode === "mission") {
    return (
      <div aria-hidden="true" className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)}>
        <div className="absolute -right-[8%] -top-[10%] aspect-square w-[50cqw] rounded-full" style={{ background: "#7bf1b3", opacity: 0.16, filter: "blur(6cqw)" }} />
        <div className="absolute -bottom-[20%] left-[8%] h-[44cqw] w-[15cqw] rotate-[28deg]" style={{ background: "#7bf1b3", opacity: 0.1 }} />
        <div className="absolute -bottom-[26%] left-[28%] h-[46cqw] w-[7cqw] rotate-[28deg]" style={{ background: "#ff5894", opacity: 0.2 }} />
        <div
          className="absolute right-[5%] top-[14%] flex aspect-square w-[24cqw] items-center justify-center rounded-full border-[0.5cqw]"
          style={{ borderColor: "rgba(123,241,179,0.28)", transform: "rotate(-12deg)" }}
        >
          <span style={{ fontFamily: "var(--font-display), Impact, sans-serif", fontSize: "4.2cqw", letterSpacing: "0.1em", color: "#7bf1b3", opacity: 0.3 }}>PASSED</span>
        </div>
      </div>
    );
  }

  if (mode === "wanted") {
    return (
      <div aria-hidden="true" className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)}>
        <div
          className="absolute inset-0 opacity-40"
          style={{
            backgroundImage: "repeating-linear-gradient(0deg, rgba(36,23,17,0.08) 0 1px, transparent 1px 5px)",
          }}
        />
        <div className="absolute inset-[2.2cqw] border-[0.35cqw]" style={{ borderColor: "rgba(36,23,17,0.62)" }} />
        <div className="absolute inset-[3.1cqw] border" style={{ borderColor: "rgba(36,23,17,0.42)" }} />
        <div className="absolute -right-[12%] -top-[14%] aspect-square w-[42cqw] rounded-full" style={{ background: palette.accent, opacity: 0.1 }} />
        <div className="absolute inset-x-0 bottom-0 h-[24%]" style={{ background: "linear-gradient(180deg, transparent, rgba(155,44,38,0.12))" }} />
      </div>
    );
  }

  return (
    <div aria-hidden="true" className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)}>
      <div className="absolute -right-[12%] -top-[10%] aspect-square w-[46cqw] rotate-12" style={{ background: palette.accentAlt, opacity: 0.2 }} />
      <div className="absolute -left-[4%] top-[12%] h-[46cqw] w-[2.2cqw]" style={{ background: palette.accent, opacity: 0.85 }} />
      <span
        className="absolute -bottom-[7cqw] right-[1.5cqw] select-none leading-none"
        style={{ fontFamily: "var(--font-display), Impact, sans-serif", fontSize: "38cqw", color: palette.accent, opacity: 0.09 }}
      >
        W
      </span>
    </div>
  );
}

export function SharePoster({
  data,
  theme,
  format,
  className,
}: {
  data: WrappedData;
  theme: CardThemeName;
  format: ShareFormat;
  className?: string;
}) {
  const palette = CARD_THEMES[theme];
  const landscape = format === "landscape";
  const story = format === "story";
  const name = data.profile.name ?? data.profile.login;
  const topLanguage = data.languages.slices[0]?.name ?? "—";
  const wanted = computeWantedLevel(data);

  const titleColor =
    palette.mode === "wanted" || palette.mode === "character"
      ? palette.accent
      : palette.mode === "mission"
        ? palette.accent
        : palette.foreground;
  const kicker =
    palette.mode === "mission"
      ? "Mission passed · developer archetype"
      : palette.mode === "wanted"
        ? "Wanted · developer archetype"
        : palette.mode === "character"
          ? "Character file · developer archetype"
          : "Developer archetype";

  const stats = [
    { label: "Contributions", value: data.contributions ? formatNumber(data.contributions.total) : "—" },
    { label: "Day streak", value: data.contributions?.longestStreak ? formatNumber(data.contributions.longestStreak.length) : "—" },
    { label: "Top language", value: topLanguage },
    { label: "Wanted level", value: `${wanted.stars} / 5` },
  ];

  const paddingClass = landscape ? "p-[4.4cqw]" : story ? "p-[7.8cqw]" : "p-[6.6cqw]";
  const avatarSize = landscape ? "7.2cqw" : story ? "11cqw" : "9.4cqw";
  const nameSize = landscape ? "3cqw" : story ? "4.6cqw" : "4.1cqw";
  const handleSize = landscape ? "1.7cqw" : "2cqw";
  const kickerSize = landscape ? "1.75cqw" : "2.05cqw";
  const titleSize = landscape ? "5.5cqw" : story ? "12cqw" : "9.8cqw";
  const taglineSize = landscape ? "1.95cqw" : story ? "3cqw" : "2.6cqw";
  const statValueSize = landscape ? "3.2cqw" : story ? "5.5cqw" : "4.9cqw";
  const statLabelSize = landscape ? "1.45cqw" : "1.85cqw";
  const smallSize = landscape ? "1.3cqw" : "1.55cqw";

  const profileRow = (
    <div className="flex items-center" style={{ gap: "2.6cqw" }}>
      <Avatar
        src={data.profile.avatarUrl}
        name={name}
        sizes="240px"
        className={cn("shrink-0 rounded-full ring-1", palette.mode === "wanted" ? "ring-[#241711]/30" : "ring-[#fff0d9]/30")}
        style={{ width: avatarSize, height: avatarSize, borderColor: palette.border }}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="truncate font-medium" style={{ fontSize: nameSize, lineHeight: 1.05, letterSpacing: "-0.02em", color: palette.foreground }}>
          {name}
        </span>
        <span
          className="mt-[0.7cqw] truncate font-mono uppercase"
          style={{ fontSize: handleSize, letterSpacing: "0.16em", color: palette.muted }}
        >
          @{data.profile.login} · {data.year}
        </span>
      </div>
    </div>
  );

  const statGrid = (
    <div
      className="grid grid-cols-2"
      style={{ columnGap: "3cqw", rowGap: landscape ? "1.6cqw" : "2.6cqw" }}
    >
      {stats.map((stat) => (
        <div key={stat.label} className="flex min-w-0 flex-col">
          <span
            className="truncate uppercase"
            style={{
              fontFamily: "var(--font-display), Impact, sans-serif",
              fontSize: statValueSize,
              lineHeight: 1,
              letterSpacing: "0.03em",
              color: palette.foreground,
            }}
          >
            {stat.value}
          </span>
          <span
            className="mt-[1.2cqw] font-mono uppercase"
            style={{ fontSize: statLabelSize, lineHeight: 1.3, letterSpacing: "0.16em", color: palette.muted }}
          >
            {stat.label}
          </span>
        </div>
      ))}
    </div>
  );

  const titleBlock = (
    <>
      <p className="font-mono uppercase" style={{ fontSize: kickerSize, letterSpacing: "0.24em", color: palette.accent }}>
        {kicker}
      </p>
      <h3
        className="mt-[1.8cqw] uppercase"
        style={{
          fontFamily: "var(--font-display), Impact, sans-serif",
          fontSize: titleSize,
          lineHeight: 0.88,
          letterSpacing: "0.015em",
          color: titleColor,
          textWrap: "balance",
        }}
      >
        {data.personality.title}
      </h3>
      <p
        className="mt-[2.2cqw] max-w-[86%] leading-snug"
        style={{ fontSize: taglineSize, color: palette.foreground, opacity: palette.mode === "wanted" ? 0.82 : 0.86 }}
      >
        {data.personality.tagline}
      </p>
    </>
  );

  const footer = (
    <div
      className="flex items-center justify-between"
      style={{ gap: "2cqw", marginTop: landscape ? "2.6cqw" : "3.6cqw", paddingTop: landscape ? "2cqw" : "2.6cqw", borderTop: `1px solid ${palette.border}` }}
    >
      <span className="font-mono uppercase" style={{ fontSize: smallSize, letterSpacing: "0.14em", color: palette.muted }}>
        Real GitHub data · not affiliated with GitHub or Google
      </span>
      <span className="shrink-0 font-mono uppercase" style={{ fontSize: smallSize, letterSpacing: "0.16em", color: palette.accent }}>
        Developer Passport
      </span>
    </div>
  );

  return (
    <div
      className={cn("relative isolate flex size-full flex-col overflow-hidden [container-type:size]", className)}
      style={
        {
          backgroundColor: palette.background,
          backgroundImage: `linear-gradient(155deg, ${palette.background} 0%, ${palette.backgroundAlt} 100%)`,
          color: palette.foreground,
          "--font-display": "var(--font-anton), Impact, sans-serif",
        } as CSSProperties
      }
      aria-label={`${palette.label} poster preview for ${name}`}
    >
      <PosterDecor mode={palette.mode} palette={palette} />

      <div className={cn("relative z-10 flex size-full min-h-0 flex-col", paddingClass)}>
        <div
          className="flex items-center justify-between"
          style={{ gap: "2cqw", paddingBottom: landscape ? "2.2cqw" : "2.6cqw", borderBottom: `1px solid ${palette.border}` }}
        >
          <span className="font-mono uppercase" style={{ fontSize: smallSize, letterSpacing: "0.24em", color: palette.foreground }}>
            GitHub Wrapped / {data.year}
          </span>
          <span className="font-mono uppercase" style={{ fontSize: smallSize, letterSpacing: "0.2em", color: palette.accent }}>
            {palette.label}
          </span>
        </div>

        {landscape ? (
          <div className="mt-[3.4cqw] flex min-h-0 flex-1" style={{ gap: "5cqw" }}>
            <div className="flex min-w-0 flex-1 flex-col">
              {profileRow}
              <div className="mt-auto pt-[2.8cqw]">{titleBlock}</div>
            </div>
            <div className="flex w-[39%] shrink-0 flex-col justify-end">
              <div style={{ borderTop: `1px solid ${palette.border}`, paddingTop: "2.6cqw" }}>{statGrid}</div>
            </div>
          </div>
        ) : (
          <div className="mt-[3.4cqw] flex min-h-0 flex-1 flex-col">
            {profileRow}
            {story ? <div className="min-h-[3cqw] flex-1" /> : null}
            <div className={story ? "" : "mt-[5.6cqw]"}>{titleBlock}</div>
            {story ? null : <div className="min-h-[2cqw] flex-1" />}
            <div style={{ marginTop: story ? "5.4cqw" : "4.4cqw", paddingTop: "3cqw", borderTop: `1px solid ${palette.border}` }}>
              {statGrid}
            </div>
          </div>
        )}

        {footer}
      </div>
    </div>
  );
}
