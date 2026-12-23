import type { WrappedData } from "@/lib/types";

/**
 * Shared links, Open Graph images and downloadable cards must never reveal
 * private contribution counts, even when the server holds a token that can see
 * them. Every share surface renders from this sanitized view.
 */
export function toShareData(data: WrappedData): WrappedData {
  return {
    ...data,
    impact: { ...data.impact, privateContributions: null },
    sources: { ...data.sources, privateContributions: false },
    warnings: data.warnings.filter((warning) => !/private/i.test(warning)),
  };
}
