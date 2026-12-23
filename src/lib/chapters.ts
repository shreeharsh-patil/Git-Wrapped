export interface ChapterMeta {
  index: number;
  title: string;
  short: string;
  district: string;
  scene: string;
  accent: string;
  ink?: string;
}

/**
 * Exact 8-screen Google AI Studio Builder Passport structure:
 * 0 = Front Leather Cover
 * 1 = Nº 01 Your Year (12 Months, Stamped)
 * 2 = Nº 02 What You Built (+ Fold-out THE WALL gatefold)
 * 3 = Nº 03 How You Built It (Marathon bib + spanning sprint track)
 * 4 = Nº 04 What It Took (Yellow tokens/bytes + 2x2 visa stamps + sticker)
 * 5 = Nº 05 Your Rhythm (Cobalt clock + streak + weekday bars + sliding postcard)
 * 6 = Nº 06 Exit Year (Summary pills + SHIP IN next year + EXIT stamp + Gold seal)
 * 7 = Back Cover + End Poster Card (#f3dec2 dot-matrix gift box)
 */
export const PASSPORT_PAGES: ChapterMeta[] = [
  { index: 0, title: "Cover", short: "Cover", district: "Passport", scene: "Royal-blue pebbled leather cover", accent: "#36499e", ink: "#cbd4f2" },
  { index: 1, title: "Your Year", short: "Year", district: "Stamped", scene: "ID page, MRZ strip & 12 month stamps", accent: "#4053e0", ink: "#f2ede3" },
  { index: 2, title: "What You Built", short: "Built", district: "The Wall", scene: "Repositories & fold-out calendar wall", accent: "#f46b71", ink: "#1e1d1a" },
  { index: 3, title: "How You Built It", short: "Output", district: "Marathon", scene: "Commits, average & sprint track", accent: "#72dfb7", ink: "#1e1d1a" },
  { index: 4, title: "What It Took", short: "Skills", district: "Visas", scene: "Code volume, stacks & visa stamps", accent: "#f7cf48", ink: "#1e1d1a" },
  { index: 5, title: "Your Rhythm", short: "Rhythm", district: "Clock", scene: "Peak clock, streak & weekday bars", accent: "#4556e3", ink: "#f2ede3" },
  { index: 6, title: "Exit Year", short: "Exit", district: "Seal", scene: "Summary pills, exit stamp & gold seal", accent: "#e8c664", ink: "#1e1d1a" },
  { index: 7, title: "Next Chapter", short: "2027", district: "Poster", scene: "Leather back cover & next-year poster", accent: "#f3dec2", ink: "#141413" },
];

export const CHAPTERS: ChapterMeta[] = PASSPORT_PAGES.filter((page) => page.index >= 1 && page.index <= 6);

export const MAX_PASSPORT_PAGE = PASSPORT_PAGES.length - 1;

export function chapterTitle(index: number): string {
  return PASSPORT_PAGES.find((chapter) => chapter.index === index)?.title ?? "Page";
}
