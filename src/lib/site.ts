export const SITE = {
  name: "GitHub Wrapped",
  title: "GitHub Wrapped — Annual Engineering Retrospective",
  tagline: "Every commit tells a story.",
  description:
    "Transform a year of real GitHub activity into a ten-chapter editorial retrospective with verified metrics, interactive visualizations, and exportable summary posters.",
  url: (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, ""),
  github: "https://github.com",
} as const;

export const MIN_YEAR = 2008;

export function maxYear(): number {
  return new Date().getFullYear();
}

export function wrappedPath(login: string, year: number): string {
  return `/wrapped/${encodeURIComponent(login)}/${year}`;
}

export function absoluteUrl(path: string): string {
  return `${SITE.url}${path.startsWith("/") ? path : `/${path}`}`;
}
