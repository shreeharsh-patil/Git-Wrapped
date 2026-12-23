export interface ChapterMeta {
  index: number;
  title: string;
  short: string;
  district: string;
  scene: string;
}

export const CHAPTERS: ChapterMeta[] = [
  { index: 1, title: "Year Overview", short: "Overview", district: "Executive Summary", scene: "Annual dossier snapshot" },
  { index: 2, title: "Activity Ledger", short: "Activity", district: "Output", scene: "Contributions, commits & streaks" },
  { index: 3, title: "Shipping Log", short: "Shipped", district: "Collaboration", scene: "PRs, issues & code reviews" },
  { index: 4, title: "Language Profile", short: "Languages", district: "Stack", scene: "Repository composition wheel" },
  { index: 5, title: "Repositories", short: "Repos", district: "Portfolio", scene: "Interactive project skyline" },
  { index: 6, title: "Activity Score", short: "Score", district: "Index", scene: "Weighted five-signal breakdown" },
  { index: 7, title: "Contribution Calendar", short: "Calendar", district: "Cadence", scene: "Full-year intensity grid" },
  { index: 8, title: "Community Impact", short: "Impact", district: "Reach", scene: "Stars, forks & followers" },
  { index: 9, title: "Developer Archetype", short: "Profile", district: "Identity", scene: "Deterministic profile dossier" },
  { index: 10, title: "Summary & Posters", short: "Share", district: "Export", scene: "Key highlights & poster studio" },
];

export function chapterTitle(index: number): string {
  return CHAPTERS.find((chapter) => chapter.index === index)?.title ?? "Chapter";
}
