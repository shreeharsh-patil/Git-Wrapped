import type { Personality, PersonalityAxis, PersonalityId } from "@/lib/types";
import { clamp, formatNumber, formatPercent, hashString } from "@/lib/utils";

export interface PersonalityInput {
  login: string;
  year: number;
  totalContributions: number | null;
  activeDays: number | null;
  longestStreak: number | null;
  commits: number | null;
  pullRequests: number | null;
  reviews: number | null;
  issues: number | null;
  languages: number;
  stars: number;
  externalRepos: number | null;
  weekendShare: number | null;
  nightShare: number | null;
  reposCreated: number;
  reposActive: number;
}

type AxisId = PersonalityAxis["id"];

interface PersonalityDefinition {
  id: PersonalityId;
  title: string;
  tagline: string;
  accent: string;
  weights: Partial<Record<AxisId, number>>;
  nightWeight?: number;
  soloWeight?: number;
  issueWeight?: number;
  reviewWeight?: number;
  createdWeight?: number;
  externalWeight?: number;
}

/**
 * Nine deterministic archetypes. Weights are fixed; the highest score wins.
 * The Ghost is a guard-rail for accounts with almost no public signal.
 */
const DEFINITIONS: PersonalityDefinition[] = [
  {
    id: "architect",
    title: "The Architect",
    tagline: "You draw the blueprints before you pour the concrete.",
    accent: "#2563A6",
    weights: { craft: 0.34, exploration: 0.26, consistency: 0.22, collaboration: 0.1, volume: 0.08 },
    createdWeight: 0.12,
  },
  {
    id: "night-coder",
    title: "The Night Coder",
    tagline: "The quietest hours produced the loudest work.",
    accent: "#3F3A7A",
    weights: { volume: 0.26, consistency: 0.2, craft: 0.16, exploration: 0.1, collaboration: 0.06 },
    nightWeight: 0.62,
  },
  {
    id: "mastermind",
    title: "The Mastermind",
    tagline: "You read the whole board, then move one piece.",
    accent: "#C8432E",
    weights: { craft: 0.36, collaboration: 0.26, exploration: 0.2, reach: 0.1, consistency: 0.08 },
    reviewWeight: 0.24,
    issueWeight: 0.1,
  },
  {
    id: "ghost",
    title: "The Ghost",
    tagline: "Few public traces. The work happens off the grid.",
    accent: "#1F1F1D",
    weights: { consistency: 0.3, craft: 0.2, exploration: 0.2, collaboration: 0.15, volume: 0.15 },
  },
  {
    id: "open-source-kingpin",
    title: "The Open Source Kingpin",
    tagline: "Your code left home and built a city of its own.",
    accent: "#D94E36",
    weights: { reach: 0.48, collaboration: 0.24, craft: 0.12, volume: 0.08, exploration: 0.08 },
    externalWeight: 0.24,
  },
  {
    id: "bug-hunter",
    title: "The Bug Hunter",
    tagline: "You read the code, then found the flaw everyone missed.",
    accent: "#9C6E10",
    weights: { collaboration: 0.42, craft: 0.28, consistency: 0.16, exploration: 0.14 },
    issueWeight: 0.3,
    reviewWeight: 0.1,
  },
  {
    id: "code-machine",
    title: "The Code Machine",
    tagline: "A year measured in green squares.",
    accent: "#C8432E",
    weights: { volume: 0.46, consistency: 0.36, craft: 0.1, exploration: 0.08 },
  },
  {
    id: "solo-operator",
    title: "The Solo Operator",
    tagline: "One desk, one vision, no committee.",
    accent: "#8F6508",
    weights: { volume: 0.34, craft: 0.26, consistency: 0.18, exploration: 0.14, reach: 0.08 },
    soloWeight: 0.3,
    createdWeight: 0.08,
  },
  {
    id: "polyglot",
    title: "The Polyglot",
    tagline: "Every problem got the language it deserved.",
    accent: "#1D6B62",
    weights: { exploration: 0.58, craft: 0.18, reach: 0.14, volume: 0.1 },
  },
];

export const PERSONALITY_IDS = DEFINITIONS.map((definition) => definition.id);

function logScore(value: number, ceiling: number): number {
  if (value <= 0) return 0;
  return clamp((Math.log10(value + 1) / Math.log10(ceiling + 1)) * 100, 0, 100);
}

export function personalityAxes(input: PersonalityInput): PersonalityAxis[] {
  const activeDays = input.activeDays ?? 0;
  const consistency = clamp((activeDays / 275) * 100, 0, 100);
  const volume = logScore(input.totalContributions ?? input.commits ?? 0, 3200);
  const collaborationSignals = (input.pullRequests ?? 0) + (input.issues ?? 0) * 0.7 + (input.reviews ?? 0) * 1.15;
  const collaboration = logScore(collaborationSignals, 350);
  const craftSignals = (input.reviews ?? 0) * 1.4 + (input.longestStreak ?? 0) * 0.35 + (input.commits ?? 0) * 0.02;
  const craft = logScore(craftSignals, 300);
  const exploration = clamp(input.languages * 11 + Math.min(input.reposCreated, 8) * 4, 0, 100);
  const reach = logScore((input.stars ?? 0) + (input.externalRepos ?? 0) * 3, 900);

  return [
    { id: "consistency", label: "Consistency", value: Math.round(consistency) },
    { id: "volume", label: "Volume", value: Math.round(volume) },
    { id: "collaboration", label: "Collaboration", value: Math.round(collaboration) },
    { id: "craft", label: "Craft", value: Math.round(craft) },
    { id: "exploration", label: "Exploration", value: Math.round(exploration) },
    { id: "reach", label: "Reach", value: Math.round(reach) },
  ];
}

function scoreDefinition(definition: PersonalityDefinition, input: PersonalityInput, axes: PersonalityAxis[]): number {
  const axisValue = (id: AxisId) => axes.find((axis) => axis.id === id)?.value ?? 0;
  const axisScore = axes.reduce((sum, axis) => sum + axis.value * (definition.weights[axis.id] ?? 0), 0);
  let bonus = definition.nightWeight ? (input.nightShare ?? 0) * 100 * definition.nightWeight : 0;
  // Without PR and review counts nobody can say how much someone works alone.
  const collaborationKnown = input.pullRequests !== null || input.reviews !== null || input.issues !== null;
  if (definition.soloWeight && collaborationKnown) bonus += (100 - axisValue("collaboration")) * definition.soloWeight;
  if (definition.issueWeight) bonus += logScore(input.issues ?? 0, 150) * definition.issueWeight;
  if (definition.reviewWeight) bonus += logScore(input.reviews ?? 0, 200) * definition.reviewWeight;
  if (definition.createdWeight) bonus += clamp(input.reposCreated * 14, 0, 100) * definition.createdWeight;
  if (definition.externalWeight) bonus += logScore(input.externalRepos ?? 0, 100) * definition.externalWeight;
  return axisScore + bonus;
}

function buildDescription(id: PersonalityId, input: PersonalityInput, axes: PersonalityAxis[]): string {
  const languages = input.languages;
  const contributions = input.totalContributions ?? 0;
  const topAxis = [...axes].sort((a, b) => b.value - a.value)[0];

  switch (id) {
    case "architect":
      return `Your year leans on ${languages} ${languages === 1 ? "language" : "languages"} and long stretches of uninterrupted work. ${topAxis?.label ?? "Craft"} scored ${topAxis?.value ?? 0}/100, and you started ${formatNumber(input.reposCreated)} new ${input.reposCreated === 1 ? "repository" : "repositories"}.`;
    case "night-coder":
      return `${formatPercent((input.nightShare ?? 0) * 100, 0)} of your sampled public events landed between 22:00 and 05:00 UTC. ${formatNumber(contributions)} contributions across ${formatNumber(input.activeDays ?? 0)} active days did the rest.`;
    case "mastermind":
      return `You left ${formatNumber(input.reviews ?? 0)} reviews and opened ${formatNumber(input.issues ?? 0)} issues. Reading, probing and improving other people's work was your clearest edge.`;
    case "ghost":
      return `Public activity was quiet this year: ${formatNumber(contributions)} contributions, ${formatNumber(input.activeDays ?? 0)} active days and ${formatNumber(input.reposActive)} recently active ${input.reposActive === 1 ? "repository" : "repositories"}. Private work is not visible in public data, so this reads the thin public trail that exists.`;
    case "open-source-kingpin":
      return `Your work reached ${formatNumber(input.externalRepos ?? 0)} repositories beyond your own, with ${formatNumber(input.stars)} stars currently on projects touched this year. Reach scored ${axes.find((a) => a.id === "reach")?.value ?? 0}/100.`;
    case "bug-hunter":
      return `You opened ${formatNumber(input.issues ?? 0)} issues and left ${formatNumber(input.reviews ?? 0)} reviews. Finding the flaw before it shipped was your highest-leverage habit.`;
    case "code-machine":
      return `${formatNumber(contributions)} contributions across ${formatNumber(input.activeDays ?? 0)} active days${input.commits !== null ? ` and ${formatNumber(input.commits)} commits` : ""}. Sustained volume, not one sprint, defined your year.`;
    case "solo-operator":
      return `${formatNumber(input.reposCreated)} new ${input.reposCreated === 1 ? "repository" : "repositories"} and ${formatNumber(contributions)} contributions, mostly on your own terms. You shipped first and asked for permission later.`;
    case "polyglot":
      return `${languages} languages appear across the repositories analysed this year. Exploration scored ${axes.find((a) => a.id === "exploration")?.value ?? 0}/100 — breadth was the strategy.`;
    default:
      return "";
  }
}

function buildRationale(id: PersonalityId, axes: PersonalityAxis[], input: PersonalityInput): string {
  const sorted = [...axes].sort((a, b) => b.value - a.value);
  const primary = sorted[0];
  const secondary = sorted[1];
  const extra: Record<PersonalityId, string> = {
    architect: `New repositories (${formatNumber(input.reposCreated)}) and streak length (${formatNumber(input.longestStreak ?? 0)} days) added a bonus.`,
    "night-coder": input.nightShare === null
      ? "No late-hour sample was available, so this title came from the base activity weights alone."
      : `Late-hour share (${formatPercent(input.nightShare * 100, 0)} of sampled events) added a separate weighting.`,
    mastermind: `Reviews and issues added a bonus on top of the base weights.`,
    ghost: "The Ghost rule applies when public activity is too thin to read a stronger pattern.",
    "open-source-kingpin": `Contributions outside your own repositories (${formatNumber(input.externalRepos ?? 0)}) added a bonus.`,
    "bug-hunter": `Issues opened (${formatNumber(input.issues ?? 0)}) and reviews (${formatNumber(input.reviews ?? 0)}) added a bonus.`,
    "code-machine": `Sustained output is weighted above every other signal.`,
    "solo-operator": `Low collaboration relative to output added a bonus.`,
    polyglot: `Breadth across ${formatNumber(input.languages)} languages is weighted at 58% of the base score.`,
  };
  return `Strongest axes: ${primary?.label.toLowerCase()} ${primary?.value}/100 and ${secondary?.label.toLowerCase()} ${secondary?.value}/100. ${extra[id]} Rule set v1.0.`;
}

export function determinePersonality(input: PersonalityInput): Personality {
  const axes = personalityAxes(input);
  const publicSignal =
    (input.totalContributions ?? 0) + (input.commits ?? 0) + (input.reposActive ?? 0) * 12 + (input.stars ?? 0);
  const ghostSignal =
    (input.totalContributions ?? 0) < 15 &&
    (input.commits ?? 0) < 15 &&
    (input.reposActive ?? 0) < 2 &&
    (input.stars ?? 0) < 5 &&
    input.languages < 2;

  const tieBreak = hashString(`${input.login.toLowerCase()}:${input.year}`) % 1000;
  const candidates = DEFINITIONS.filter((definition) => definition.id !== "ghost");
  const scored = candidates.map((definition, index) => {
    const base = scoreDefinition(definition, input, axes);
    // Deterministic jitter only separates genuinely close archetypes.
    const jitter = ((hashString(`${definition.id}:${tieBreak}`) % 100) / 100) * 0.4 + index * 0.0001;
    return { definition, score: base + jitter };
  });
  scored.sort((a, b) => b.score - a.score);

  const useGhost = ghostSignal || publicSignal === 0;
  const chosen = useGhost ? DEFINITIONS.find((definition) => definition.id === "ghost")! : scored[0]!.definition;

  return {
    id: chosen.id,
    title: chosen.title,
    tagline: chosen.tagline,
    description: buildDescription(chosen.id, input, axes),
    accent: chosen.accent,
    axes,
    evidence: [
      { label: "Contributions", value: input.totalContributions === null ? "Unavailable" : formatNumber(input.totalContributions) },
      { label: "Active days", value: input.activeDays === null ? "Unavailable" : formatNumber(input.activeDays) },
      { label: "Longest streak", value: input.longestStreak ? `${input.longestStreak} days` : "None recorded" },
      { label: "Languages", value: formatNumber(input.languages) },
      { label: "Reviews", value: input.reviews === null ? "Unavailable" : formatNumber(input.reviews) },
      { label: "Stars (year repos)", value: formatNumber(input.stars) },
      {
        label: "Late-night share",
        value: input.nightShare === null ? "Not sampled" : formatPercent(input.nightShare * 100, 0),
      },
    ],
    rationale: buildRationale(chosen.id, axes, input),
  };
}
