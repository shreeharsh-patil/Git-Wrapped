import { SHARE_FORMATS, type ShareFormat } from "@/lib/validation";

export interface CardTheme {
  label: string;
  description: string;
  background: string;
  backgroundAlt: string;
  foreground: string;
  accent: string;
  accentAlt: string;
  muted: string;
  panel: string;
  panelForeground: string;
  border: string;
  mode: "passport" | "sunset" | "midnight" | "mission" | "wanted" | "character";
}

export const CARD_THEMES = {
  passport: {
    label: "Passport",
    description: "Cutting mat & cobalt leather",
    background: "#2d7a4c",
    backgroundAlt: "#1e5635",
    foreground: "#f3efe6",
    accent: "#f6cc44",
    accentAlt: "#f46b68",
    muted: "#cfe2d5",
    panel: "#293b88",
    panelForeground: "#f3efe6",
    border: "rgba(243,239,230,0.28)",
    mode: "passport",
  },
  sunset: {
    label: "Vice City Sunset",
    description: "Pink and orange horizon",
    background: "#652D90",
    backgroundAlt: "#FF5894",
    foreground: "#FFF0D9",
    accent: "#FF9866",
    accentAlt: "#49C6E5",
    muted: "#F4C8D8",
    panel: "#FF9866",
    panelForeground: "#21102F",
    border: "rgba(255,240,217,0.28)",
    mode: "sunset",
  },
  midnight: {
    label: "Midnight Neon",
    description: "Ocean blue on midnight",
    background: "#101018",
    backgroundAlt: "#1B2142",
    foreground: "#FFF0D9",
    accent: "#49C6E5",
    accentAlt: "#FF5894",
    muted: "#A8ACC8",
    panel: "#49C6E5",
    panelForeground: "#101018",
    border: "rgba(73,198,229,0.3)",
    mode: "midnight",
  },
  mission: {
    label: "Mission Passed",
    description: "Terminal green and cream",
    background: "#0B1B1D",
    backgroundAlt: "#123238",
    foreground: "#FFF0D9",
    accent: "#7BF1B3",
    accentAlt: "#FF5894",
    muted: "#9BB8AE",
    panel: "#7BF1B3",
    panelForeground: "#0B1B1D",
    border: "rgba(123,241,179,0.3)",
    mode: "mission",
  },
  wanted: {
    label: "Developer Wanted",
    description: "Parchment and ink",
    background: "#EED9B0",
    backgroundAlt: "#E2C28A",
    foreground: "#241711",
    accent: "#9B2C26",
    accentAlt: "#652D90",
    muted: "#6F513B",
    panel: "#241711",
    panelForeground: "#FFF0D9",
    border: "rgba(36,23,17,0.34)",
    mode: "wanted",
  },
  character: {
    label: "Character Intro",
    description: "Cream, purple and pink",
    background: "#FFF0D9",
    backgroundAlt: "#FFE0C4",
    foreground: "#101018",
    accent: "#652D90",
    accentAlt: "#FF5894",
    muted: "#705E68",
    panel: "#652D90",
    panelForeground: "#FFF0D9",
    border: "rgba(16,16,24,0.22)",
    mode: "character",
  },
} as const satisfies Record<string, CardTheme>;

export type CardThemeName = keyof typeof CARD_THEMES;
export const CARD_THEME_NAMES = Object.keys(CARD_THEMES) as CardThemeName[];

export const FORMAT_ORDER: ShareFormat[] = ["story", "square", "landscape"];

export const FORMAT_ASPECT: Record<ShareFormat, string> = {
  story: "9 / 16",
  square: "1 / 1",
  landscape: "16 / 9",
};

export function cardPath(options: {
  username: string;
  year: number;
  format: ShareFormat;
  theme: CardThemeName;
  download?: boolean;
}): string {
  const params = new URLSearchParams({
    username: options.username,
    year: String(options.year),
    format: options.format,
    theme: options.theme,
  });
  if (options.download) params.set("download", "1");
  return `/api/card?${params.toString()}`;
}

export function formatDimensions(format: ShareFormat): string {
  const spec = SHARE_FORMATS[format];
  return `${spec.width} × ${spec.height}`;
}
