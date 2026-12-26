import "server-only";
import fs from "node:fs/promises";
import path from "node:path";
import type { CSSProperties, ReactElement } from "react";
import type { WrappedData } from "@/lib/types";
import { CARD_THEMES, type CardThemeName } from "@/lib/share";
import { SHARE_FORMATS, type ShareFormat } from "@/lib/validation";
import { computeWantedLevel } from "@/lib/wanted";
import { formatNumber } from "@/lib/utils";
import { absoluteUrl, wrappedPath } from "@/lib/site";
import { dataCache } from "@/lib/cache";

export interface CardFont {
  name: string;
  data: ArrayBuffer;
  weight: 400 | 500 | 700;
  style: "normal" | "italic";
}

let fontsPromise: Promise<CardFont[]> | null = null;

export function loadCardFonts(): Promise<CardFont[]> {
  fontsPromise ??= (async () => {
    const directory = path.join(process.cwd(), "src", "assets", "fonts");
    const files: { file: string; name: string; weight: 400 | 500 | 700; style: "normal" | "italic" }[] = [
      { file: "SpaceGrotesk-Regular.woff", name: "Space Grotesk", weight: 400, style: "normal" },
      { file: "SpaceGrotesk-Medium.woff", name: "Space Grotesk", weight: 500, style: "normal" },
      { file: "SpaceGrotesk-Bold.woff", name: "Space Grotesk", weight: 700, style: "normal" },
      { file: "InstrumentSerif-Regular.woff", name: "Instrument Serif", weight: 400, style: "normal" },
      { file: "Anton-Regular.ttf", name: "Anton", weight: 400, style: "normal" },
    ];
    const buffers = await Promise.all(files.map((entry) => fs.readFile(path.join(directory, entry.file))));
    return files.map((entry, index) => {
      const buffer = buffers[index]!;
      const data = buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength) as ArrayBuffer;
      return { name: entry.name, data, weight: entry.weight, style: entry.style };
    });
  })().catch((error) => {
    fontsPromise = null;
    throw error;
  });
  return fontsPromise;
}

function rgba(hex: string, alpha: number): string {
  const clean = hex.replace("#", "");
  const value = clean.length === 3 ? clean.split("").map((char) => char + char).join("") : clean;
  const r = Number.parseInt(value.slice(0, 2), 16);
  const g = Number.parseInt(value.slice(2, 4), 16);
  const b = Number.parseInt(value.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export async function avatarDataUri(url: string): Promise<string | null> {
  if (!url) return null;
  const key = `avatar:${url}`;
  const cached = dataCache().get<string>(key);
  if (cached) return cached;
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(3500) });
    if (!response.ok) return null;
    const contentType = response.headers.get("content-type") ?? "image/png";
    if (!contentType.startsWith("image/")) return null;
    const buffer = Buffer.from(await response.arrayBuffer());
    if (buffer.byteLength > 2_000_000) return null;
    const uri = `data:${contentType.split(";")[0]};base64,${buffer.toString("base64")}`;
    dataCache().set(key, uri, 60 * 60_000);
    return uri;
  } catch {
    return null;
  }
}

interface PosterSize {
  width: number;
  height: number;
}

export async function renderWrappedCard({
  data,
  format,
  theme,
  og = false,
}: {
  data: WrappedData;
  format: ShareFormat;
  theme: CardThemeName;
  /** Open Graph cards use a 1200 × 630 canvas but keep the landscape layout. */
  og?: boolean;
}): Promise<ReactElement> {
  const palette = CARD_THEMES[theme];
  const spec: PosterSize = og ? { width: 1200, height: 630 } : SHARE_FORMATS[format];
  const { width: W, height: H } = spec;
  const landscape = format === "landscape";
  const story = format === "story";
  const scale = W / 1920;
  const pad = landscape ? Math.round(W * 0.043) : Math.round(W * (story ? 0.076 : 0.064));
  const avatarUrl = await avatarDataUri(data.profile.avatarUrl);
  const name = data.profile.name ?? data.profile.login;
  const wanted = computeWantedLevel(data);
  const topLanguage = data.languages.slices[0]?.name ?? "—";
  const displayFont = "Anton";

  const titleColor =
    palette.mode === "wanted" || palette.mode === "character" || palette.mode === "mission"
      ? palette.accent
      : palette.foreground;
  const kicker =
    palette.mode === "mission"
      ? "MISSION PASSED · DEVELOPER ARCHETYPE"
      : palette.mode === "wanted"
        ? "WANTED · DEVELOPER ARCHETYPE"
        : palette.mode === "character"
          ? "CHARACTER FILE · DEVELOPER ARCHETYPE"
          : "DEVELOPER ARCHETYPE";

  const stats = [
    { label: "Contributions", value: data.contributions ? formatNumber(data.contributions.total) : "—" },
    { label: "Day streak", value: data.contributions?.longestStreak ? formatNumber(data.contributions.longestStreak.length) : "—" },
    { label: "Top language", value: topLanguage },
    { label: "Wanted level", value: `${wanted.stars} / 5` },
  ];

  // Type sizes in pixels, tuned for each export.
  const sizes = landscape
    ? {
        small: Math.max(12, Math.round(26 * scale)),
        name: Math.round(54 * scale),
        handle: Math.round(31 * scale),
        kicker: Math.round(32 * scale),
        title: Math.round(101 * scale),
        tagline: Math.round(36 * scale),
        statValue: Math.round(58 * scale),
        statLabel: Math.round(26 * scale),
        avatar: Math.round(132 * scale),
        gap: Math.round(34 * scale),
      }
    : {
        small: Math.round(W * 0.0155),
        name: Math.round(W * (story ? 0.046 : 0.041)),
        handle: Math.round(W * 0.02),
        kicker: Math.round(W * 0.0205),
        title: Math.round(W * (story ? 0.12 : 0.098)),
        tagline: Math.round(W * (story ? 0.03 : 0.026)),
        statValue: Math.round(W * (story ? 0.055 : 0.049)),
        statLabel: Math.round(W * 0.0185),
        avatar: Math.round(W * (story ? 0.11 : 0.094)),
        gap: Math.round(W * 0.026),
      };

  // The image renderer gives a fragment a box of its own with no size, and everything placed from the
  // right or bottom would collapse into the corner. Each group of artwork gets a full-size layer instead.
  const layer = { display: "flex", position: "absolute", top: 0, left: 0, width: W, height: H, overflow: "hidden" } as const;

  const decor = (
    <div style={layer}>
      {palette.mode === "passport" ? (
        <div style={layer}>
          <div
            style={{
              display: "flex",
              position: "absolute",
              top: Math.round(W * 0.024),
              left: Math.round(W * 0.024),
              right: Math.round(W * 0.024),
              bottom: Math.round(W * 0.024),
              border: "2px solid rgba(255,255,255,0.28)",
            }}
          />
          <div
            style={{
              display: "flex",
              position: "absolute",
              right: `-${Math.round(W * 0.06)}px`,
              bottom: `-${Math.round(H * 0.12)}px`,
              width: Math.round(W * 0.36),
              height: Math.round(W * 0.48),
              borderRadius: Math.round(W * 0.026),
              backgroundImage: "linear-gradient(155deg, #32469a 0%, #1d2963 100%)",
              transform: "rotate(-10deg)",
              opacity: 0.9,
            }}
          />
          <div
            style={{
              display: "flex",
              position: "absolute",
              right: Math.round(W * 0.08),
              top: Math.round(H * 0.14),
              width: Math.round(W * 0.14),
              height: Math.round(W * 0.14),
              borderRadius: 9999,
              border: `${Math.max(4, Math.round(W * 0.005))}px solid rgba(246,204,68,0.42)`,
            }}
          />
        </div>
      ) : null}

      {palette.mode === "sunset" ? (
        <div style={layer}>
          <div
            style={{
              display: "flex",
              position: "absolute",
              top: `-${Math.round(W * 0.04)}px`,
              right: `-${Math.round(W * 0.1)}px`,
              width: Math.round(W * (landscape ? 0.42 : 0.54)),
              height: Math.round(W * (landscape ? 0.42 : 0.54)),
              borderRadius: 9999,
              backgroundImage: "linear-gradient(180deg, #fff0d9 0%, #ffc69e 30%, #ff5894 70%, #b92f93 100%)",
              opacity: 0.92,
            }}
          />
          {[0, 1, 2, 3, 4].map((index) => (
            <div
              key={index}
              style={{
                display: "flex",
                position: "absolute",
                top: Math.round(W * (0.25 + index * 0.022)),
                right: Math.round(W * 0.07),
                width: Math.round(W * 0.23),
                height: Math.max(3, Math.round(W * (0.004 + (index % 2) * 0.003))),
                backgroundColor: index % 2 === 0 ? "#ff7b8f" : "#ff9866",
              }}
            />
          ))}
          <div
            style={{
              display: "flex",
              position: "absolute",
              left: 0,
              right: 0,
              bottom: 0,
              height: Math.round(H * 0.2),
              backgroundImage: "linear-gradient(180deg, rgba(255,152,102,0.34), rgba(255,88,148,0.1))",
            }}
          />
        </div>
      ) : null}

      {palette.mode === "midnight" ? (
        <div style={layer}>
          <div
            style={{
              display: "flex",
              position: "absolute",
              top: `-${Math.round(W * 0.08)}px`,
              right: `-${Math.round(W * 0.1)}px`,
              width: Math.round(W * 0.46),
              height: Math.round(W * 0.46),
              borderRadius: 9999,
              backgroundColor: "#49c6e5",
              opacity: 0.18,
            }}
          />
          <div
            style={{
              display: "flex",
              position: "absolute",
              bottom: 0,
              left: 0,
              right: 0,
              height: Math.max(4, Math.round(H * 0.008)),
              backgroundImage: "linear-gradient(90deg, transparent, #49c6e5, transparent)",
            }}
          />
        </div>
      ) : null}

      {palette.mode === "mission" ? (
        <div style={layer}>
          <div
            style={{
              display: "flex",
              position: "absolute",
              top: `-${Math.round(W * 0.1)}px`,
              right: `-${Math.round(W * 0.08)}px`,
              width: Math.round(W * 0.5),
              height: Math.round(W * 0.5),
              borderRadius: 9999,
              backgroundColor: "#7bf1b3",
              opacity: 0.13,
            }}
          />
          <div
            style={{
              display: "flex",
              position: "absolute",
              right: Math.round(W * 0.06),
              top: Math.round(W * 0.12),
              width: Math.round(W * 0.2),
              height: Math.round(W * 0.2),
              borderRadius: 9999,
              border: `${Math.max(3, Math.round(W * 0.005))}px solid rgba(123,241,179,0.28)`,
              alignItems: "center",
              justifyContent: "center",
              transform: "rotate(-12deg)",
            }}
          >
            <div style={{ display: "flex", fontFamily: displayFont, fontSize: Math.round(W * 0.036), letterSpacing: "0.1em", color: "#7bf1b3", opacity: 0.3 }}>
              PASSED
            </div>
          </div>
        </div>
      ) : null}

      {palette.mode === "wanted" ? (
        <div style={layer}>
          <div
            style={{
              display: "flex",
              position: "absolute",
              top: Math.round(W * 0.022),
              left: Math.round(W * 0.022),
              right: Math.round(W * 0.022),
              bottom: Math.round(W * 0.022),
              border: `${Math.max(2, Math.round(W * 0.0035))}px solid rgba(36,23,17,0.62)`,
            }}
          />
          <div
            style={{
              display: "flex",
              position: "absolute",
              top: Math.round(W * 0.031),
              left: Math.round(W * 0.031),
              right: Math.round(W * 0.031),
              bottom: Math.round(W * 0.031),
              border: "1px solid rgba(36,23,17,0.4)",
            }}
          />
          <div
            style={{
              display: "flex",
              position: "absolute",
              top: `-${Math.round(W * 0.14)}px`,
              right: `-${Math.round(W * 0.12)}px`,
              width: Math.round(W * 0.42),
              height: Math.round(W * 0.42),
              borderRadius: 9999,
              backgroundColor: palette.accent,
              opacity: 0.1,
            }}
          />
        </div>
      ) : null}

      {palette.mode === "character" ? (
        <div style={layer}>
          <div
            style={{
              display: "flex",
              position: "absolute",
              right: `-${Math.round(W * 0.12)}px`,
              top: `-${Math.round(W * 0.1)}px`,
              width: Math.round(W * 0.46),
              height: Math.round(W * 0.46),
              backgroundColor: palette.accentAlt,
              opacity: 0.18,
              transform: "rotate(12deg)",
            }}
          />
          <div
            style={{
              display: "flex",
              position: "absolute",
              left: Math.round(W * 0.018),
              top: Math.round(H * 0.16),
              width: Math.max(5, Math.round(W * 0.022)),
              height: Math.round(W * 0.4),
              backgroundColor: palette.accent,
              opacity: 0.85,
            }}
          />
          <div
            style={{
              display: "flex",
              position: "absolute",
              right: Math.round(W * 0.02),
              bottom: `-${Math.round(W * 0.07)}px`,
              fontFamily: displayFont,
              fontSize: Math.round(W * 0.38),
              lineHeight: 1,
              color: palette.accent,
              opacity: 0.08,
            }}
          >
            W
          </div>
        </div>
      ) : null}
    </div>
  );

  const header = (
    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        paddingBottom: sizes.gap * 0.8,
        borderBottom: `1px solid ${palette.border}`,
      }}
    >
      <div style={{ display: "flex", fontFamily: "Space Grotesk", fontSize: sizes.small, letterSpacing: "0.24em", textTransform: "uppercase", color: palette.foreground }}>
        GitHub Wrapped / {data.year}
      </div>
      <div style={{ display: "flex", fontFamily: "Space Grotesk", fontSize: sizes.small, letterSpacing: "0.2em", textTransform: "uppercase", color: palette.mode === "sunset" ? "#5a1a63" : palette.accent }}>
        {palette.label}
      </div>
    </div>
  );

  const profile = (
    <div style={{ display: "flex", alignItems: "center" }}>
      {avatarUrl ? (
        // Satori needs a plain img element with explicit dimensions.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={avatarUrl}
          alt=""
          width={sizes.avatar}
          height={sizes.avatar}
          style={{ borderRadius: 9999, border: `1px solid ${palette.border}`, objectFit: "cover" }}
        />
      ) : (
        <div
          style={{
            display: "flex",
            width: sizes.avatar,
            height: sizes.avatar,
            borderRadius: 9999,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: rgba(palette.accent, 0.2),
            color: palette.foreground,
            fontFamily: displayFont,
            fontSize: Math.round(sizes.avatar * 0.4),
          }}
        >
          {name.slice(0, 2).toUpperCase()}
        </div>
      )}
      <div style={{ display: "flex", flexDirection: "column", marginLeft: sizes.gap * 0.75, minWidth: 0 }}>
        <div style={{ display: "flex", fontSize: sizes.name, lineHeight: 1.05, letterSpacing: "-0.02em", color: palette.foreground, maxWidth: W * 0.62, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
          {name}
        </div>
        <div style={{ display: "flex", marginTop: sizes.gap * 0.22, fontFamily: "Space Grotesk", fontSize: sizes.handle, letterSpacing: "0.16em", textTransform: "uppercase", color: palette.muted }}>
          @{data.profile.login} · {data.year}
        </div>
      </div>
    </div>
  );

  const titleBlock = (
    <div style={{ display: "flex", flexDirection: "column" }}>
      <div style={{ display: "flex", fontFamily: "Space Grotesk", fontSize: sizes.kicker, letterSpacing: "0.24em", textTransform: "uppercase", color: palette.accent }}>
        {kicker}
      </div>
      <div
        style={{
          display: "flex",
          marginTop: sizes.gap * 0.5,
          fontFamily: displayFont,
          fontSize: sizes.title,
          lineHeight: 0.9,
          letterSpacing: "0.015em",
          textTransform: "uppercase",
          color: titleColor,
          maxWidth: landscape ? W * 0.52 : W - pad * 2,
        }}
      >
        {data.personality.title}
      </div>
      <div
        style={{
          display: "flex",
          marginTop: sizes.gap * 0.55,
          fontSize: sizes.tagline,
          lineHeight: 1.25,
          color: palette.foreground,
          opacity: 0.86,
          maxWidth: landscape ? W * 0.48 : W - pad * 3,
        }}
      >
        {data.personality.tagline}
      </div>
    </div>
  );

  const statGrid = (
    <div style={{ display: "flex", flexWrap: "wrap", rowGap: sizes.gap * 0.55 }}>
      {stats.map((stat) => (
        <div key={stat.label} style={{ display: "flex", flexDirection: "column", width: "50%", paddingRight: sizes.gap * 0.5, marginBottom: sizes.gap * (landscape ? 0.25 : 0.45) }}>
          <div
            style={{
              display: "flex",
              fontFamily: displayFont,
              fontSize: sizes.statValue,
              lineHeight: 1,
              letterSpacing: "0.03em",
              textTransform: "uppercase",
              color: palette.foreground,
              whiteSpace: "nowrap",
            }}
          >
            {stat.value}
          </div>
          <div
            style={{
              display: "flex",
              marginTop: Math.max(4, sizes.gap * 0.22),
              fontFamily: "Space Grotesk",
              fontSize: sizes.statLabel,
              letterSpacing: "0.16em",
              lineHeight: 1.25,
              textTransform: "uppercase",
              color: palette.muted,
            }}
          >
            {stat.label}
          </div>
        </div>
      ))}
    </div>
  );

  const footer = (
    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        marginTop: landscape ? sizes.gap * 0.65 : sizes.gap * 1.05,
        paddingTop: sizes.gap * 0.65,
        borderTop: `1px solid ${palette.border}`,
      }}
    >
      <div style={{ display: "flex", fontFamily: "Space Grotesk", fontSize: sizes.small, letterSpacing: "0.13em", textTransform: "uppercase", color: palette.muted }}>
        Real GitHub data · not affiliated with GitHub or Google
      </div>
      <div style={{ display: "flex", fontFamily: "Space Grotesk", fontSize: sizes.small, letterSpacing: "0.16em", textTransform: "uppercase", color: palette.accent }}>
        Developer Passport
      </div>
    </div>
  );

  const rootStyle: CSSProperties = {
    width: W,
    height: H,
    display: "flex",
    flexDirection: "column",
    position: "relative",
    overflow: "hidden",
    padding: pad,
    backgroundColor: palette.background,
    backgroundImage: `linear-gradient(155deg, ${palette.background} 0%, ${palette.backgroundAlt} 100%)`,
    color: palette.foreground,
    fontFamily: "Space Grotesk",
  };

  if (landscape) {
    return (
      <div style={rootStyle}>
        {decor}
        <div style={{ position: "relative", display: "flex", flexDirection: "column", flex: 1, minHeight: 0 }}>
          {header}
          <div style={{ display: "flex", flex: 1, minHeight: 0, marginTop: sizes.gap * 0.95 }}>
            <div style={{ display: "flex", flexDirection: "column", flex: 1, minWidth: 0, paddingRight: sizes.gap * 1.4 }}>
              {profile}
              <div style={{ display: "flex", flex: 1, minHeight: sizes.gap * 0.5 }} />
              {titleBlock}
            </div>
            <div style={{ display: "flex", flexDirection: "column", width: W * 0.37, justifyContent: "flex-end" }}>
              <div style={{ display: "flex", flexDirection: "column", borderTop: `1px solid ${palette.border}`, paddingTop: sizes.gap * 0.8 }}>
                {statGrid}
              </div>
            </div>
          </div>
          {footer}
        </div>
      </div>
    );
  }

  return (
    <div style={rootStyle}>
      {decor}
      <div style={{ position: "relative", display: "flex", flexDirection: "column", flex: 1, minHeight: 0 }}>
        {header}
        <div style={{ display: "flex", flexDirection: "column", marginTop: sizes.gap * 1.15 }}>{profile}</div>
        {story ? <div style={{ display: "flex", flex: 1 }} /> : null}
        <div style={{ display: "flex", flexDirection: "column", marginTop: story ? 0 : sizes.gap * 2.2 }}>{titleBlock}</div>
        {story ? null : <div style={{ display: "flex", flex: 1 }} />}
        <div style={{ display: "flex", flexDirection: "column", marginTop: story ? sizes.gap * 2.2 : 0, paddingTop: sizes.gap, borderTop: `1px solid ${palette.border}` }}>
          {statGrid}
        </div>
        {footer}
      </div>
    </div>
  );
}

export function posterShareLine(data: WrappedData): string {
  return absoluteUrl(wrappedPath(data.username, data.year)).replace(/^https?:\/\//, "");
}
