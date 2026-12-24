import type { WrappedData } from "@/lib/types";
import { formatNumber } from "@/lib/utils";

export interface Achievement {
  id: string;
  title: string;
  detail: string;
}

/** Milestones derived strictly from live values in the report. */
export function buildAchievements(data: WrappedData): Achievement[] {
  const earned: Achievement[] = [];
  const joinedYear = data.profile.createdAt ? new Date(data.profile.createdAt).getUTCFullYear() : NaN;
  const total = data.contributions?.total ?? 0;
  const streak = data.contributions?.longestStreak?.length ?? 0;
  const commits = data.impact.commits ?? 0;
  const languages = data.languages.slices.length;
  const stars = data.impact.starsOnYearRepos;
  const merges = data.impact.mergedPullRequests ?? 0;
  const reviews = data.impact.reviews ?? 0;
  const issues = data.impact.issues ?? 0;
  const created = data.repos.createdCount;

  if (Number.isFinite(joinedYear) && joinedYear <= data.year) {
    earned.push({
      id: "account-created",
      title: "Member since " + joinedYear,
      detail: `Public GitHub account opened in ${joinedYear}.`,
    });
  }

  if (total >= 100) earned.push({ id: "century", title: "100+ contributions", detail: `${formatNumber(total)} recorded in ${data.year}.` });
  if (streak >= 7) earned.push({ id: "streak-keeper", title: "7-day streak", detail: `${formatNumber(streak)} consecutive active days.` });
  if (streak >= 30) earned.push({ id: "iron-streak", title: "30-day streak", detail: `${formatNumber(streak)} consecutive active days.` });
  if (commits >= 250) earned.push({ id: "prolific", title: "250+ commits", detail: `${formatNumber(commits)} commits in ${data.year}.` });
  if (languages >= 4) earned.push({ id: "many-tongues", title: "4+ languages", detail: `${formatNumber(languages)} languages across analyzed repositories.` });
  if (stars >= 50) earned.push({ id: "star-maker", title: "50+ stars", detail: `${formatNumber(stars)} current stars on ${data.year} repositories.` });
  if (data.profile.followers >= 100) earned.push({ id: "followers", title: "100+ followers", detail: `${formatNumber(data.profile.followers)} GitHub followers.` });
  if ((data.impact.externalRepos ?? 0) >= 3) earned.push({ id: "external", title: "External contributor", detail: `Commits across ${formatNumber(data.impact.externalRepos)} outside repositories.` });
  if (merges >= 10) earned.push({ id: "merges", title: "10+ merged PRs", detail: `${formatNumber(merges)} pull requests merged.` });
  if (reviews >= 10) earned.push({ id: "reviewer", title: "10+ reviews", detail: `${formatNumber(reviews)} pull request reviews submitted.` });
  if (issues >= 10) earned.push({ id: "issues", title: "10+ issues opened", detail: `${formatNumber(issues)} issues opened.` });
  if (created >= 3) earned.push({ id: "repos", title: "3+ new repositories", detail: `${formatNumber(created)} public repositories created.` });

  return earned.slice(0, 8);
}
