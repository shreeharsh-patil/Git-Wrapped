import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { Archivo, Inter } from "next/font/google";
import "./globals.css";
import { SITE } from "@/lib/site";
import { SoundProvider } from "@/components/audio/sound-provider";

const archivo = Archivo({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800", "900"],
  variable: "--font-archivo",
  display: "swap",
  preload: true,
  fallback: ["Arial Black", "Impact", "system-ui", "sans-serif"],
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-inter",
  display: "swap",
  preload: true,
  fallback: ["system-ui", "-apple-system", "Segoe UI", "Roboto", "Arial", "sans-serif"],
});

const instrument = localFont({
  src: [
    { path: "../assets/fonts/InstrumentSerif.woff2", weight: "400", style: "normal" },
    { path: "../assets/fonts/InstrumentSerifItalic.woff2", weight: "400", style: "italic" },
  ],
  variable: "--font-instrument",
  display: "swap",
  preload: false,
  fallback: ["Iowan Old Style", "Georgia", "serif"],
});

const mono = localFont({
  src: [{ path: "../assets/fonts/JetBrainsMono.woff2", weight: "100 800", style: "normal" }],
  variable: "--font-jetbrains",
  display: "swap",
  preload: false,
  fallback: ["ui-monospace", "SFMono-Regular", "monospace"],
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: {
    default: SITE.title,
    template: `%s — ${SITE.name}`,
  },
  description: SITE.description,
  applicationName: SITE.name,
  authors: [{ name: "GitHub Wrapped" }],
  creator: "GitHub Wrapped",
  keywords: ["GitHub Wrapped", "GitHub year in review", "developer retrospective", "contribution graph", "open source"],
  openGraph: {
    type: "website",
    siteName: SITE.name,
    title: SITE.title,
    description: SITE.description,
    url: SITE.url,
  },
  twitter: {
    card: "summary_large_image",
    title: SITE.title,
    description: SITE.description,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large" },
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#f5f4ef",
  colorScheme: "light",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      data-motion="force"
      className={`${archivo.variable} ${inter.variable} ${instrument.variable} ${mono.variable}`}
    >
      <body className="min-h-svh bg-[#f5f4ef] font-sans text-[#0f0f0e] antialiased">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-[#0f0f0e] focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-white"
        >
          Skip to content
        </a>
        <SoundProvider>{children}</SoundProvider>
      </body>
    </html>
  );
}
