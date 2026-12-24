import "server-only";
import type { GithubRepo, GithubUser } from "@/lib/github/schemas";
import { GITHUB_WEB_BASE, USER_AGENT } from "@/lib/github/http";
import { GitHubUnavailableError, RateLimitError, UserNotFoundError } from "@/lib/github/errors";

const ALLOWED_AVATAR_HOSTS = new Set(["avatars.githubusercontent.com", "github.com"]);

function decodeEntities(raw: string): string {
  return raw
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#x([0-9a-fA-F]+);/g, (match, hex: string) => {
      const cp = Number.parseInt(hex, 16);
      return cp >= 0 && cp <= 0x10ffff ? String.fromCodePoint(cp) : match;
    })
    .replace(/&#(\d+);/g, (match, dec: string) => {
      const cp = Number.parseInt(dec, 10);
      return cp >= 0 && cp <= 0x10ffff ? String.fromCodePoint(cp) : match;
    })
    // Last, so that an escaped entity such as "&amp;lt;" is only decoded once.
    .replace(/&amp;/g, "&")
    .trim();
}

function safeAvatarUrl(raw: string | undefined, canonicalLogin: string): string {
  const fallback = `https://github.com/${encodeURIComponent(canonicalLogin)}.png`;
  if (!raw) return fallback;
  try {
    const decoded = decodeEntities(raw);
    const parsed = new URL(decoded);
    if (parsed.protocol !== "https:" || !ALLOWED_AVATAR_HOSTS.has(parsed.hostname)) return fallback;
    parsed.searchParams.delete("s");
    return parsed.toString();
  } catch {
    return fallback;
  }
}

function parseCompactCount(raw: string | undefined): number {
  if (!raw) return 0;
  const clean = raw.trim().replace(/,/g, "");
  const match = clean.match(/^([\d.]+)\s*([kKmM])?$/);
  if (!match) return 0;
  const num = Number(match[1]);
  if (!Number.isFinite(num)) return 0;
  const suffix = match[2]?.toLowerCase();
  if (suffix === "k") return Math.round(num * 1_000);
  if (suffix === "m") return Math.round(num * 1_000_000);
  return Math.round(num);
}

async function fetchPageHtml(path: string): Promise<string> {
  let response: Response;
  try {
    response = await fetch(`${GITHUB_WEB_BASE}${path}`, {
      headers: {
        "User-Agent": USER_AGENT,
        Accept: "text/html,application/xhtml+xml",
      },
      cache: "no-store",
      signal: AbortSignal.timeout(12_000),
    });
  } catch (error) {
    throw new GitHubUnavailableError("GitHub web couldn't be reached.", error);
  }
  if (response.status === 404) {
    const login = path.split("?")[0]?.replace(/^\/+/, "") ?? "that account";
    throw new UserNotFoundError(decodeURIComponent(login));
  }
  if (response.status === 429) {
    throw new RateLimitError(60);
  }
  if (!response.ok) {
    throw new GitHubUnavailableError("GitHub public page returned an unexpected status.");
  }
  return response.text();
}

/**
 * Fallback profile reader using public github.com HTML ONLY when api.github.com
 * returns a 403/429 anonymous rate limit. Never fabricates missing metrics.
 */
export async function fetchPublicHtmlProfile(loginInput: string): Promise<GithubUser> {
  const html = await fetchPageHtml(`/${encodeURIComponent(loginInput)}`);

  const canonicalLogin =
    html.match(/itemprop="additionalName"[^>]*>([\s\S]*?)<\/span>/)?.[1]?.trim() ||
    html.match(/property="profile:username" content="([^"]+)"/)?.[1]?.trim() ||
    loginInput;

  const displayName = html.match(/itemprop="name"[^>]*>([\s\S]*?)<\/span>/)?.[1];
  const avatarRaw = html.match(/property="og:image" content="([^"]+)"/)?.[1];
  const avatarUrl = safeAvatarUrl(avatarRaw, decodeEntities(canonicalLogin));
  const bioRaw = html.match(/data-bio-text[^>]*>([\s\S]*?)<\/div>/)?.[1];
  const locationRaw = html.match(/itemprop="homeLocation"[^>]*aria-label="Home location: ([^"]+)"/)?.[1];

  const followersRaw = html.match(/href="[^"]*\?tab=followers"[\s\S]*?<span class="text-bold color-fg-default">([^<]+)<\/span>/)?.[1];
  const followingRaw = html.match(/href="[^"]*\?tab=following"[\s\S]*?<span class="text-bold color-fg-default">([^<]+)<\/span>/)?.[1];
  const repoCountRaw =
    html.match(/data-tab-item="repositories"[\s\S]*?<span title="([^"]+)"[^>]*class="Counter"/)?.[1] ??
    html.match(/data-tab-item="repositories"[\s\S]*?class="Counter"[^>]*>([^<]+)<\/span>/)?.[1] ??
    html.match(/has (\d+) repositories available/i)?.[1];

  return {
    id: 0,
    login: decodeEntities(canonicalLogin),
    name: displayName ? decodeEntities(displayName) || null : null,
    avatar_url: avatarUrl,
    bio: bioRaw ? decodeEntities(bioRaw.replace(/<[^>]+>/g, "")) || null : null,
    location: locationRaw ? decodeEntities(locationRaw) || null : null,
    company: null,
    followers: parseCompactCount(followersRaw),
    following: parseCompactCount(followingRaw),
    public_repos: parseCompactCount(repoCountRaw),
    public_gists: 0,
    created_at: "",
    html_url: `${GITHUB_WEB_BASE}/${encodeURIComponent(canonicalLogin)}`,
  };
}

/**
 * Fallback repository reader using public github.com?tab=repositories HTML ONLY
 * when api.github.com is rate-limited. Leaves created_at empty so old repos are
 * never miscounted as newly created in the selected year.
 */
export async function fetchPublicHtmlRepos(login: string): Promise<GithubRepo[]> {
  const html = await fetchPageHtml(`/${encodeURIComponent(login)}?tab=repositories&sort=stargazers`);
  const blocks = html.match(/<li[^>]*itemprop="owns"[\s\S]*?<\/li>/g) ?? [];
  const repos: GithubRepo[] = [];

  blocks.forEach((block, index) => {
    const rawName = block.match(/itemprop="name codeRepository"[^>]*>([\s\S]*?)<\/a>/)?.[1];
    if (!rawName) return;
    const name = decodeEntities(rawName);
    const fullName = `${login}/${name}`;
    const descRaw = block.match(/itemprop="description"[^>]*>([\s\S]*?)<\/p>/)?.[1];
    const langRaw = block.match(/itemprop="programmingLanguage"[^>]*>([^<]+)<\/span>/)?.[1];
    const starsRaw = block.match(/href="\/[^"]+\/stargazers"[^>]*>[\s\S]*?<\/svg>\s*([0-9,.kKmM]+)\s*<\/a>/)?.[1];
    const forksRaw = block.match(/href="\/[^"]+\/forks"[^>]*>[\s\S]*?<\/svg>\s*([0-9,.kKmM]+)\s*<\/a>/)?.[1];
    const updatedAt = block.match(/<relative-time[^>]*datetime="([^"]+)"/)?.[1] ?? null;
    const isFork = /forked from/i.test(block);
    const isArchived = /Public archive/i.test(block);

    repos.push({
      id: index + 1,
      name,
      full_name: fullName,
      html_url: `${GITHUB_WEB_BASE}/${encodeURIComponent(login)}/${encodeURIComponent(name)}`,
      description: descRaw ? decodeEntities(descRaw.replace(/<[^>]+>/g, "")) || null : null,
      stargazers_count: parseCompactCount(starsRaw),
      forks_count: parseCompactCount(forksRaw),
      watchers_count: parseCompactCount(starsRaw),
      open_issues_count: 0,
      size: 0,
      language: langRaw ? decodeEntities(langRaw) : null,
      fork: isFork,
      archived: isArchived,
      disabled: false,
      created_at: "",
      pushed_at: updatedAt,
      updated_at: updatedAt,
      topics: [],
    });
  });

  return repos;
}
