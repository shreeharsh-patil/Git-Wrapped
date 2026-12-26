import { ImageResponse } from "next/og";
import { type NextRequest } from "next/server";
import { z } from "zod";
import { errorResponse } from "@/lib/api";
import { avatarDataUri, loadCardFonts } from "@/lib/card/render";
import { comparePassports } from "@/lib/compare";
import { AppError } from "@/lib/errors";
import { getWrappedData } from "@/lib/github/fetch-wrapped";
import { enforceRateLimit } from "@/lib/rate-limit";
import type { WrappedData } from "@/lib/types";
import { formatNumber } from "@/lib/utils";
import { usernameSchema, yearSchema } from "@/lib/validation";

export const runtime = "nodejs";

const paramsSchema = z.object({
  a: usernameSchema,
  b: usernameSchema,
  year: yearSchema,
  /** `portrait` is for saving and posting; `og` is the preview shown when the link is pasted. */
  format: z.enum(["portrait", "og"]).default("portrait"),
});

function Cover({ data, avatar, score, won, height }: { data: WrappedData; avatar: string | null; score: number; won: boolean; height: number }) {
  const width = Math.round(height * 0.72);
  const name = data.profile.name?.trim() || data.profile.login;

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "space-between",
          width,
          height,
          padding: "28px 24px",
          borderRadius: 18,
          border: `8px solid ${won ? "#f4cb46" : "#2a3b86"}`,
          background: "linear-gradient(158deg, #3c50a4 0%, #2a3b86 48%, #1c2860 100%)",
          color: "#e3e9ff",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", fontFamily: "Anton", fontSize: height * 0.09, lineHeight: 1 }}>
          <div style={{ display: "flex" }}>BUILDER</div>
          <div style={{ display: "flex" }}>PASSPORT</div>
        </div>
        {avatar ? (
          // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
          <img src={avatar} width={width * 0.56} height={width * 0.56} style={{ borderRadius: width }} />
        ) : (
          <div style={{ display: "flex" }} />
        )}
        <div style={{ display: "flex", fontFamily: "Space Grotesk", fontWeight: 700, fontSize: height * 0.048, textTransform: "uppercase" }}>
          {name.slice(0, 18)}
        </div>
      </div>
      <div style={{ display: "flex", alignItems: "baseline", gap: 10, marginTop: 10, color: "#ffffff" }}>
        <div style={{ display: "flex", fontFamily: "Anton", fontSize: height * 0.16 }}>{score}</div>
        <div style={{ display: "flex", fontFamily: "Space Grotesk", fontSize: height * 0.045 }}>points</div>
      </div>
    </div>
  );
}

type Picture = ReturnType<typeof comparePassports> & {
  one: WrappedData;
  two: WrappedData;
  avatarOne: string | null;
  avatarTwo: string | null;
  portrait: boolean;
  headline: string;
};

function picture({ one, two, avatarOne, avatarTwo, rows, score, winner, portrait, headline }: Picture) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: portrait ? 36 : 16,
        width: "100%",
        height: "100%",
        background: "#2e845a",
        fontFamily: "Space Grotesk",
      }}
    >
      <div style={{ display: "flex", fontFamily: "Instrument Serif", fontSize: portrait ? 68 : 52, color: "#ffffff" }}>
        {headline}
      </div>
      <div style={{ display: "flex", gap: portrait ? 72 : 120 }}>
        <Cover data={one} avatar={avatarOne} score={score.a} won={winner === "a"} height={portrait ? 520 : 390} />
        <Cover data={two} avatar={avatarTwo} score={score.b} won={winner === "b"} height={portrait ? 520 : 390} />
      </div>
      {portrait ? (
        <div style={{ display: "flex", flexDirection: "column", width: 920, padding: "14px 36px", borderRadius: 14, background: "#f0ebe1", color: "#1a1917" }}>
          {rows.map((row) => (
            <div key={row.label} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", height: 56, fontSize: 30 }}>
              <div style={{ display: "flex", width: 220, fontWeight: row.winner === "a" ? 700 : 400 }}>{formatNumber(row.a)}</div>
              <div style={{ display: "flex", fontSize: 24, color: "#666159" }}>{row.label}</div>
              <div style={{ display: "flex", justifyContent: "flex-end", width: 220, fontWeight: row.winner === "b" ? 700 : 400 }}>{formatNumber(row.b)}</div>
            </div>
          ))}
        </div>
      ) : null}
      <div style={{ display: "flex", fontSize: 22, color: "#d7eadf" }}>GitHub Wrapped · public activity only</div>
    </div>

  );
}

export async function GET(request: NextRequest) {
  try {
    enforceRateLimit(request);
    const parsed = paramsSchema.safeParse(Object.fromEntries(request.nextUrl.searchParams));
    if (!parsed.success) {
      throw new AppError("bad_request", parsed.error.issues[0]?.message ?? "Invalid comparison.");
    }
    const { a, b, year, format } = parsed.data;
    const [one, two] = await Promise.all([getWrappedData(a, year), getWrappedData(b, year)]);
    const { rows, score, winner } = comparePassports(one, two);
    const [avatarOne, avatarTwo, fonts] = await Promise.all([
      avatarDataUri(one.profile.avatarUrl),
      avatarDataUri(two.profile.avatarUrl),
      loadCardFonts(),
    ]);
    const portrait = format === "portrait";
    const size = portrait ? { width: 1080, height: 1350 } : { width: 1200, height: 630 };
    const champion = winner === "a" ? one : winner === "b" ? two : null;
    const headline = champion ? `@${champion.profile.login} takes ${year}` : `${year} is a dead heat`;

    return new ImageResponse(
      picture({ one, two, avatarOne, avatarTwo, rows, score, winner, portrait, headline }),
      {
        ...size,
        fonts,
        headers: {
          "Cache-Control": "public, max-age=1800, s-maxage=3600, stale-while-revalidate=86400",
          "Content-Disposition": `inline; filename="${one.username}-vs-${two.username}-${year}.png"`,
          "X-Robots-Tag": "noindex",
        },
      },
    );
  } catch (error) {
    return errorResponse(error, { route: "compare-card" });
  }
}
