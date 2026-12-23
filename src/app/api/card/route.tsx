import { ImageResponse } from "next/og";
import { type NextRequest } from "next/server";
import { z } from "zod";
import { getWrappedData } from "@/lib/github/fetch-wrapped";
import { loadCardFonts, renderWrappedCard } from "@/lib/card/render";
import { shareFormatSchema, shareThemeSchema, usernameSchema, yearSchema, SHARE_FORMATS } from "@/lib/validation";
import { toShareData } from "@/lib/share-data";
import { enforceRateLimit } from "@/lib/rate-limit";
import { errorResponse } from "@/lib/api";
import { AppError } from "@/lib/errors";

export const runtime = "nodejs";

const paramsSchema = z.object({
  username: usernameSchema,
  year: yearSchema,
  format: shareFormatSchema.default("story"),
  theme: shareThemeSchema.default("passport"),
  download: z.string().optional(),
});

export async function GET(request: NextRequest) {
  try {
    enforceRateLimit(request);
    const search = request.nextUrl.searchParams;
    const parsed = paramsSchema.safeParse({
      username: search.get("username") ?? "",
      year: search.get("year") ?? "",
      format: search.get("format") ?? "story",
      theme: search.get("theme") ?? "passport",
      download: search.get("download") ?? undefined,
    });

    if (!parsed.success) {
      throw new AppError("bad_request", parsed.error.issues[0]?.message ?? "Invalid card parameters.");
    }

    const { username, year, format, theme, download } = parsed.data;
    const report = await getWrappedData(username, year, {});
    const data = toShareData(report);
    const fonts = await loadCardFonts();
    const spec = SHARE_FORMATS[format];
    const element = await renderWrappedCard({ data, format, theme });
    const filename = `${data.username}-wrapped-${year}-${format}-${theme}.png`;

    return new ImageResponse(element, {
      width: spec.width,
      height: spec.height,
      fonts,
      headers: {
        "Cache-Control": "public, max-age=1800, s-maxage=3600, stale-while-revalidate=86400",
        "Content-Disposition": download ? `attachment; filename="${filename}"` : "inline",
        "X-Robots-Tag": "noindex",
      },
    });
  } catch (error) {
    return errorResponse(error, { route: "card" });
  }
}
