import { z } from "zod";
import { maxYear, MIN_YEAR } from "@/lib/site";

/**
 * GitHub logins: 1–39 chars, alphanumeric or single hyphens,
 * and never starting or ending with a hyphen.
 */
export const usernameSchema = z
  .string()
  .trim()
  .min(1, "Enter a GitHub username.")
  .max(39, "GitHub usernames are at most 39 characters.")
  .regex(
    /^[a-zA-Z0-9](?:[a-zA-Z0-9]|-(?=[a-zA-Z0-9])){0,38}$/,
    "Use letters, numbers and single hyphens — no spaces or symbols.",
  );

export const yearSchema = z.coerce
  .number()
  .int("Pick a valid year.")
  .min(MIN_YEAR, `Data is available from ${MIN_YEAR} onward.`)
  .refine((year) => year <= maxYear(), "That year hasn't happened yet.");

export const shareFormatSchema = z.enum(["story", "square", "landscape"]);
export type ShareFormat = z.infer<typeof shareFormatSchema>;

export const shareThemeSchema = z.enum(["passport", "sunset", "midnight", "mission", "wanted", "character"]);
export type ShareTheme = z.infer<typeof shareThemeSchema>;

export const SHARE_FORMATS: Record<ShareFormat, { width: number; height: number; label: string; hint: string }> = {
  story: { width: 1080, height: 1920, label: "Story", hint: "1080 × 1920" },
  square: { width: 1080, height: 1080, label: "Post", hint: "1080 × 1080" },
  landscape: { width: 1920, height: 1080, label: "Landscape", hint: "1920 × 1080" },
};

export function parseUsername(value: unknown): string {
  return usernameSchema.parse(value);
}

export function parseYear(value: unknown): number {
  return yearSchema.parse(value);
}
