# GitHub Wrapped — Vice City Cinematic Experience

Turn a year of real GitHub activity into a ten-chapter, GTA VI–inspired story. The app keeps the original Next.js architecture and GitHub integrations, and rebuilds the presentation as a full-screen Vice City experience with a landing scene, game-style loading screen, interactive city map, original archetype artwork, synthetic sound design and exportable posters.

> Independent project. Not affiliated with GitHub or Rockstar Games. No copyrighted game artwork, characters, logos, music or sound effects are used.

## What is inside

- **Landing page** — layered SVG Miami-inspired skyline, moving clouds, swaying palms, ocean glints, road traffic, pointer parallax, film grain, masked title reveal, inline GitHub username + year form and a cinematic wipe that hands off to the cast loading screen while data loads.
- **Loading screen** — three original illustrated "cast members" rotating while real data loads. Progress follows elapsed fetch time and caps at 96% until the server responds; no artificial delay is added.
- **Ten Wrapped chapters**
  1. Character Introduction
  2. Criminal Record
  3. Mission Completed
  4. Weapon Arsenal
  5. The Empire
  6. Wanted Level
  7. The City Never Sleeps
  8. Respect Earned
  9. Developer Personality
  10. The Final Mission
- **Interactive Vice City map** — six fictional districts linked to the chapters, animated markers, zoom transitions, per-district stats, keyboard support and a text navigation list as an accessible alternative.
- **Wanted Level** — a transparent 1–5 star score built from real, available metrics. It is labelled entertainment only and is not an official GitHub ranking or percentile.
- **Nine deterministic archetypes** — The Architect, The Night Coder, The Mastermind, The Ghost, The Open Source Kingpin, The Bug Hunter, The Code Machine, The Solo Operator and The Polyglot. Each has original SVG artwork, a colour treatment, a rationale and fixed scoring rules in `src/lib/personality.ts`.
- **Poster studio** — five designs (Vice City Sunset, Midnight Neon, Mission Passed, Developer Wanted, Character Introduction) in three export sizes:
  - Story: 1080 × 1920
  - Post: 1080 × 1080
  - Landscape: 1920 × 1080
- **Dynamic Open Graph images** — server-rendered per Wrapped page at 1200 × 630 using the public-only view of the data.
- **Optional original sound** — off by default. The sound control enables synthesised interface sounds, mission-complete chimes, ocean/city ambience and a slow synth pad generated with the Web Audio API. No audio files are loaded.
- **Mobile** — vertical scroll snap, native swipe plus horizontal swipe gestures, safe-area padding, compact header, responsive type and reduced-motion paths.
- **Accessibility** — semantic landmarks, skip link, keyboard chapter navigation (`↑ ↓ ← →`, `Page Up/Down`, `Home/End`, `R`, `S`, `M`), focus states, live chapter announcements, screen-reader labels and reduced-motion support.

## Stack

- Next.js 16 (App Router), React 19, TypeScript
- Tailwind CSS v4 with a custom Vice City design system in `src/app/globals.css`
- GSAP + ScrollTrigger for landing timelines and chapter parallax
- Motion for selective in-view reveals, bars, stars and the map overlay
- Three.js / React Three Fiber remain available for the original 3D universe scene, which is preserved but no longer mounted in the ten-chapter deck. The new Empire chapter uses a lighter CSS/SVG skyline for faster loads and touch support.
- GitHub REST + GraphQL APIs
- Web Audio API for synthesised sound
- `next/og` ImageResponse for posters and OG cards

No Lenis or extra animation libraries were added; native scroll snap is used for the chapter deck.

## Getting started

Requirements: Node.js 20.9+ (Next.js 16 requirement) and npm.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open `http://localhost:3000`.

Without any environment variables, public profile, repository, language and contribution data are loaded. GitHub's GraphQL API needs a token, so unauthenticated requests use the public GitHub REST API and the public contribution calendar HTML endpoint.

### Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Recommended in production | Public origin used for share links, canonical URLs, sitemap and Open Graph images. |
| `GITHUB_TOKEN` | Optional | Server-only GitHub token. Raises API limits and enables GraphQL contribution breakdowns (commits, PRs opened, issues opened and reviews). Never exposed to the browser. |
| `GITHUB_CLIENT_ID` | Optional | GitHub OAuth App client ID for optional sign-in and private contribution counts. |
| `GITHUB_CLIENT_SECRET` | Optional | GitHub OAuth App client secret. |
| `AUTH_SECRET` | Required with OAuth | 32+ random characters. Encrypts the session cookie (`openssl rand -hex 32`). |
| `GITHUB_API_BASE_URL` | Internal / tests only | Override the REST/GraphQL base URL. |
| `GITHUB_WEB_BASE_URL` | Internal / tests only | Override the GitHub web base used for the public calendar fallback. |

OAuth callback URL: `http://localhost:3000/api/auth/callback` (replace the origin in production).

## Scripts

```bash
npm run dev        # start development server
npm run build      # production build
npm run start      # serve the production build
npm run lint       # ESLint
npm run typecheck  # tsc --noEmit
npm run test       # Vitest
npm run test:e2e   # Playwright
```

## Poster API

```text
GET /api/card?username=<login>&year=<year>&format=<story|square|landscape>&theme=<sunset|midnight|mission|wanted|character>
```

Add `download=1` for an attachment. Cards are rendered on the server at full export resolution, use public statistics only, and are cached at the CDN for one hour with stale-while-revalidate.

Poster themes and sizes live in `src/lib/share.ts` and `src/lib/validation.ts`. The client preview is `src/components/wrapped/share/share-poster.tsx`; the server-rendered version is `src/lib/card/render.tsx`.

## Real data rules

- All statistics come from GitHub. The app never generates placeholder or plausible-looking numbers.
- **Annual vs current**: contributions, commits, active days, streaks, opened PRs/issues/reviews, created repositories and active repositories cover the selected year. Follower counts, stars, forks and repository totals are current values at fetch time.
- **Unavailable states**: missing contribution calendars, merged PRs, closed issues, language bytes, PR breakdowns or hourly samples are hidden or labelled "unavailable" / "no intel". They are never estimated.
- **Merged PRs and closed issues** use GitHub search for items authored by the user and closed/merged inside the selected year.
- **Languages** are repository composition (code bytes or primary-repo-language counts), not coding time.
- **Hourly activity** is shown only from the rolling public-events sample (up to 300 events, UTC) and is always labelled as a sample, not a full-year pattern.
- **Wanted Level** is an entertainment-only weighted blend of available metrics. Its formula and weights are visible in `src/lib/wanted.ts` and on the chapter page. Missing criteria are excluded from the average, not scored as zero.
- **Private contributions** appear only in the signed-in owner's view when OAuth and `GITHUB_TOKEN` are configured. Shared links, poster PNGs and OG images use `toShareData`, which strips private counts.
- **Large accounts**: up to 300 recently pushed public repositories are analysed. If the account has more, a warning explains the limit.
- **Empty or small accounts**: chapters still render with honest empty states, zero activity is shown as zero (for example "No public contributions"), and the Ghost archetype covers thin public activity.

## Caching, limits and recovery

- Server-side TTL cache with in-flight request coalescing (`src/lib/cache.ts`): 8 minutes for the current year, 30 minutes for past years.
- GitHub requests retry transient network/5xx failures, use timeouts, read rate-limit headers and surface rate-limit resets.
- Failed non-critical calls (language bytes, merged PRs, closed issues, public events) degrade to unavailable fields with warnings instead of failing the whole report.
- API routes enforce rate limiting and return structured error JSON.
- `/api/validate` checks usernames as the visitor types; `/api/auth/*` handles optional OAuth.

## Sound

Sound starts **off** on every page load. Press the speaker control in the header to enable it. Everything is synthesised in `src/components/audio/sound-provider.tsx` using oscillators and filtered noise. There are no copyrighted GTA soundtracks, radio stations or game sound effects.

## Original visual assets

- `public/characters/maya.jpg`, `diego.jpg`, `roxy.jpg` — original generated loading-screen illustrations (not based on existing game characters).
- `src/components/wrapped/archetype-art.tsx` — original SVG artwork for all nine archetypes.
- `src/components/landing/vice-city-scene.tsx` — original SVG/DOM landing scene.
- Poster and OG artwork are generated from code in `src/components/wrapped/share/share-poster.tsx` and `src/lib/card/render.tsx`.

## Project structure

```text
src/app/                      App Router pages, metadata, sitemap, robots, API routes
src/components/landing/       Vice City scene and username/year form
src/components/wrapped/       Chapter deck, map, loading screen, chapters, share studio
src/components/audio/         Web Audio sound provider and mute control
src/components/motion/        Shared counter and reveal helpers
src/lib/github/               GitHub REST/GraphQL client, schemas, fetch pipeline, calendar parser
src/lib/wrapped/build.ts      Assembles WrappedData from fetched GitHub inputs
src/lib/stats.ts              Contribution, habit, language and repository statistics
src/lib/personality.ts        Deterministic archetype rules
src/lib/wanted.ts             Transparent entertainment score
src/lib/achievements.ts       Achievement rules
src/lib/card/render.tsx       Server-rendered posters and OG cards
src/lib/chapters.ts           Chapter metadata shared by the deck and map
```

## Known limits

- GitHub does not expose coding hours, per-language typing time, historical star timelines or complete yearly commit timestamps. These are never shown as if they exist.
- Hourly patterns are only a recent-events sample for the current year.
- With no `GITHUB_TOKEN`, contribution breakdowns that need GraphQL are unavailable; with no OAuth credentials, private counts cannot be included.
- The map is fictional and decorative; it is not a geographic dataset.
