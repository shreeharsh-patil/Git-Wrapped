import { ImageResponse } from "next/og";
import { loadCardFonts } from "@/lib/card/render";

export const runtime = "nodejs";
export const alt = "GitHub Wrapped — Developer Passport. Your year in code, stamped.";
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
          backgroundImage: "linear-gradient(140deg, #276e43 0%, #2d7a4c 52%, #1d5735 100%)",
          color: "#f3efe6",
        }}
      >
        {/* Outer cutting mat line */}
        <div
          style={{
            display: "flex",
            position: "absolute",
            inset: 24,
            border: "2px solid rgba(255,255,255,0.28)",
          }}
        />
        {/* Cobalt leather passport card */}
        <div
          style={{
            display: "flex",
            position: "absolute",
            right: 84,
            top: 66,
            width: 320,
            height: 450,
            borderRadius: 20,
            backgroundImage: "linear-gradient(160deg, #32469a 0%, #1d2963 100%)",
            boxShadow: "0 24px 50px rgba(8,26,15,0.55)",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "space-between",
            padding: 36,
            transform: "rotate(4deg)",
          }}
        >
          <div style={{ display: "flex", fontFamily: "Space Grotesk", fontSize: 13, letterSpacing: "0.22em", color: "#dce3fb", opacity: 0.78 }}>
            GITHUB
          </div>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
            <div style={{ display: "flex", fontFamily: "Anton, Impact, sans-serif", fontSize: 44, lineHeight: 0.9, color: "#dce3fb" }}>
              DEVELOPER
            </div>
            <div style={{ display: "flex", fontFamily: "Anton, Impact, sans-serif", fontSize: 44, lineHeight: 0.9, color: "#dce3fb" }}>
              PASSPORT
            </div>
          </div>
          <div style={{ display: "flex", fontFamily: "Space Grotesk", fontSize: 13, letterSpacing: "0.2em", color: "#f6cc44" }}>
            REAL DATA
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 12, fontFamily: "Space Grotesk", fontSize: 15, letterSpacing: "0.22em", textTransform: "uppercase", position: "relative" }}>
          <div style={{ display: "flex", width: 10, height: 10, borderRadius: 99, backgroundColor: "#f6cc44" }} />
          <div style={{ display: "flex", color: "#f3efe6" }}>GitHub Wrapped</div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", position: "relative", maxWidth: 660 }}>
          <div style={{ display: "flex", fontFamily: "Anton, Impact, sans-serif", fontSize: 112, lineHeight: 0.86, letterSpacing: "0.01em", color: "#f3efe6" }}>
            DEVELOPER
          </div>
          <div style={{ display: "flex", fontFamily: "Anton, Impact, sans-serif", fontSize: 112, lineHeight: 0.86, letterSpacing: "0.01em", color: "#f6cc44" }}>
            PASSPORT
          </div>
          <div style={{ display: "flex", marginTop: 18, fontFamily: "Instrument Serif", fontSize: 42, fontStyle: "italic", color: "#f3efe6" }}>
            Your year in code, stamped.
          </div>
        </div>

        <div style={{ display: "flex", fontFamily: "Space Grotesk", fontSize: 14, letterSpacing: "0.14em", textTransform: "uppercase", color: "#d5e7db", position: "relative" }}>
          9 tactile spreads · fold-out calendar · earned postage stamps · PNG export
        </div>
      </div>
    ),
    { ...size, fonts },
  );
}
