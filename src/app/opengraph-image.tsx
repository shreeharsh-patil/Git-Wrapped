import { ImageResponse } from "next/og";
import { loadCardFonts } from "@/lib/card/render";

export const runtime = "nodejs";
export const alt = "GitHub Wrapped — Welcome to Vice City. Every commit tells a story.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image() {
  const fonts = await loadCardFonts();

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          position: "relative",
          overflow: "hidden",
          padding: 58,
          backgroundImage: "linear-gradient(155deg, #1a0b3b 0%, #652d90 46%, #ff5894 78%, #ff9866 100%)",
          color: "#fff0d9",
        }}
      >
        <div
          style={{
            display: "flex",
            position: "absolute",
            right: 100,
            top: 44,
            width: 260,
            height: 260,
            borderRadius: 9999,
            backgroundImage: "linear-gradient(180deg, #fff0d9 0%, #ffb48a 40%, #ff5894 100%)",
            opacity: 0.95,
          }}
        />
        <div style={{ display: "flex", position: "absolute", right: 0, bottom: 0, width: 430, height: 130, backgroundImage: "linear-gradient(180deg, rgba(255,152,102,0.3), rgba(255,88,148,0.12))" }} />

        <div style={{ display: "flex", alignItems: "center", gap: 12, fontFamily: "Space Grotesk", fontSize: 16, letterSpacing: "0.28em", textTransform: "uppercase", position: "relative" }}>
          <div style={{ display: "flex", width: 10, height: 10, backgroundColor: "#ff5894" }} />
          <div style={{ display: "flex", color: "#fff0d9" }}>Welcome to Vice City</div>
          <div style={{ display: "flex", color: "#fff0d9", opacity: 0.55 }}>/</div>
          <div style={{ display: "flex", color: "#ffd9b8" }}>GitHub Wrapped</div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", position: "relative" }}>
          <div style={{ display: "flex", fontFamily: "Anton, Impact, sans-serif", fontSize: 132, lineHeight: 0.82, letterSpacing: "0.01em", color: "#fff0d9" }}>GITHUB</div>
          <div style={{ display: "flex", fontFamily: "Anton, Impact, sans-serif", fontSize: 132, lineHeight: 0.82, letterSpacing: "0.01em", color: "#fff0d9" }}>WRAPPED</div>
          <div style={{ display: "flex", marginTop: 20, fontFamily: "Instrument Serif", fontSize: 42, fontStyle: "italic", color: "#ff9866" }}>
            Every commit tells a story.
          </div>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", position: "relative" }}>
          <div style={{ display: "flex", maxWidth: 660, fontFamily: "Space Grotesk", fontSize: 17, lineHeight: 1.5, color: "#fff0d9", opacity: 0.82 }}>
            Ten cinematic chapters, an interactive city map, a wanted level and five poster designs — all from real GitHub data.
          </div>
          <div style={{ display: "flex", fontFamily: "Space Grotesk", fontSize: 13, letterSpacing: "0.18em", textTransform: "uppercase", color: "#ffd9b8" }}>
            Real data · no sign-in
          </div>
        </div>
      </div>
    ),
    { ...size, fonts },
  );
}
