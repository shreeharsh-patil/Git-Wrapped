export const SITE = {
  name: "GitHub Wrapped",
  title: "GitHub Wrapped — Developer Passport",
  tagline: "Your year in code, stamped.",
  description:
    "Turn a year of real GitHub activity into an interactive Developer Passport complete with monthly stamps, a fold-out contribution wall, earned postage stamps, archetype seal, and exportable posters.",
  url: (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, ""),
  github: "https://github.com",
  repo: "https://github.com/shreeharsh-patil/Git-Wrapped",
} as const;

export const MIN_YEAR = 2008;

export function maxYear(): number {
  return new Date().getUTCFullYear();
}

export function wrappedPath(login: string, year: number): string {
  return `/wrapped/${encodeURIComponent(login)}/${year}`;
}

export function absoluteUrl(path: string): string {
  return `${SITE.url}${path.startsWith("/") ? path : `/${path}`}`;
}
