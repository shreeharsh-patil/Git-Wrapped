import { ImageResponse } from "next/og";
import { getWrappedData } from "@/lib/github/fetch-wrapped";
import { loadCardFonts, renderWrappedCard } from "@/lib/card/render";
import { toShareData } from "@/lib/share-data";
import { usernameSchema, yearSchema } from "@/lib/validation";

export const runtime = "nodejs";
export const alt = "Vice City Wrapped summary card";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

function FallbackCard() {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: 56,
        backgroundColor: "#3b1762",
        backgroundImage: "linear-gradient(140deg, #3b1762 0%, #652d90 48%, #ff5894 100%)",
        color: "#fff0d9",
        fontFamily: "Anton, Impact, sans-serif",
      }}
    >
      <div style={{ display: "flex", fontFamily: "Space Grotesk", fontSize: 16, letterSpacing: "0.24em", textTransform: "uppercase", color: "#ff9866" }}>
        Welcome to Vice City
      </div>
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div style={{ display: "flex", fontSize: 92, lineHeight: 0.88, letterSpacing: "0.01em" }}>GITHUB</div>
        <div style={{ display: "flex", fontSize: 92, lineHeight: 0.88, letterSpacing: "0.01em" }}>WRAPPED</div>
        <div style={{ display: "flex", marginTop: 18, fontFamily: "Instrument Serif", fontSize: 38, fontStyle: "italic", color: "#ff9866" }}>
          Every commit tells a story.
        </div>
      </div>
      <div style={{ display: "flex", fontFamily: "Space Grotesk", fontSize: 15, letterSpacing: "0.16em", textTransform: "uppercase", color: "#f4c8d8" }}>
        Real GitHub data · 10 chapters · Not affiliated with GitHub or Rockstar Games
      </div>
    </div>
  );
}

export default async function Image({ params }: { params: Promise<{ username: string; year: string }> }) {
  const fonts = await loadCardFonts();
  const resolved = await params;
  let decodedUsername: string;
  try {
    decodedUsername = decodeURIComponent(resolved.username);
  } catch {
    return new ImageResponse(<FallbackCard />, { ...size, fonts });
  }
  const username = usernameSchema.safeParse(decodedUsername);
  const year = yearSchema.safeParse(resolved.year);

  if (!username.success || !year.success) {
    return new ImageResponse(<FallbackCard />, { ...size, fonts });
  }

  try {
    const report = await getWrappedData(username.data, year.data, {});
    const data = toShareData(report);
    const element = await renderWrappedCard({ data, format: "landscape", theme: "sunset", og: true });
    return new ImageResponse(element, {
      ...size,
      fonts,
      headers: { "Cache-Control": "public, max-age=1800, s-maxage=3600, stale-while-revalidate=86400" },
    });
  } catch {
    return new ImageResponse(<FallbackCard />, {
      ...size,
      fonts,
      headers: { "Cache-Control": "public, max-age=300" },
    });
  }
}
