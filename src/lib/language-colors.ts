import { hashString } from "@/lib/utils";

const GITHUB_LANGUAGE_COLORS: Record<string, string> = {
  TypeScript: "#3178c6",
  JavaScript: "#f1e05a",
  Python: "#3572A5",
  Rust: "#dea584",
  Go: "#00ADD8",
  Java: "#b07219",
  Kotlin: "#A97BFF",
  Swift: "#F05138",
  C: "#555555",
  "C++": "#f34b7d",
  "C#": "#178600",
  Ruby: "#701516",
  PHP: "#4F5D95",
  Shell: "#89e051",
  HTML: "#e34c26",
  CSS: "#563d7c",
  SCSS: "#c6538c",
  Vue: "#41b883",
  Svelte: "#ff3e00",
  Dart: "#00B4AB",
  Elixir: "#6e4a7e",
  Haskell: "#5e5086",
  Lua: "#000080",
  Zig: "#ec915c",
  Nix: "#7e7eff",
  Solidity: "#AA6746",
  Astro: "#ff5a03",
  MDX: "#fcb32c",
  Jupyter: "#DA5B0B",
  "Jupyter Notebook": "#DA5B0B",
  Dockerfile: "#384d54",
  Makefile: "#427819",
  GLSL: "#5686a5",
  WGSL: "#1a5e9a",
  "Objective-C": "#438eff",
  Scala: "#c22d40",
  R: "#198CE7",
  Julia: "#a270ba",
  Perl: "#0298c3",
  Clojure: "#db5855",
  OCaml: "#ef7a08",
  "F#": "#b845fc",
  Crystal: "#000100",
  HCL: "#844FBA",
  Terraform: "#7b42bc",
  CMake: "#DA3434",
  PowerShell: "#012456",
  Assembly: "#6E4C13",
};

const FALLBACK_PALETTE = ["#ccff5e", "#ff5f3b", "#a08cff", "#8bd6ff", "#f4c95d", "#ff9ecb", "#76e0b7", "#c9b8ff"];

export function languageColor(name: string, provided?: string | null): string {
  if (provided && /^#[0-9a-f]{3,8}$/i.test(provided)) return provided;
  const known = GITHUB_LANGUAGE_COLORS[name];
  if (known) return known;
  return FALLBACK_PALETTE[hashString(name) % FALLBACK_PALETTE.length]!;
}

export function isKnownLanguage(name: string): boolean {
  return name in GITHUB_LANGUAGE_COLORS;
}
