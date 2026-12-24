import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { Archivo, Fraunces, Inter, Inter_Tight, Permanent_Marker, Space_Mono } from "next/font/google";
import "./globals.css";
import { SITE } from "@/lib/site";
import { SoundProvider } from "@/components/audio/sound-provider";

const anton = localFont({
  src: [{ path: "../assets/fonts/Anton-Regular.ttf", weight: "400", style: "normal" }],
  variable: "--font-anton",
  display: "swap",
  preload: true,
  fallback: ["Impact", "Arial Narrow", "sans-serif"],
});

const fraunces = Fraunces({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--font-fraunces",
  display: "swap",
  preload: true,
  fallback: ["Georgia", "Times New Roman", "serif"],
});

const spaceMono = Space_Mono({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-space-mono",
  display: "swap",
  preload: true,
  fallback: ["ui-monospace", "Menlo", "monospace"],
});

const interTight = Inter_Tight({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-inter-tight",
  display: "swap",
  preload: true,
  fallback: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"],
});

const permanentMarker = Permanent_Marker({
  subsets: ["latin"],
  weight: ["400"],
  variable: "--font-permanent-marker",
  display: "swap",
  preload: false,
  fallback: ["Marker Felt", "cursive"],
});

const archivo = Archivo({
  subsets: ["latin"],
  weight: ["700", "800", "900"],
  variable: "--font-archivo",
  display: "swap",
  preload: false,
  fallback: ["Arial Narrow", "Impact", "sans-serif"],
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-inter",
  display: "swap",
  preload: true,
  fallback: ["system-ui", "-apple-system", "Segoe UI", "Roboto", "sans-serif"],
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
  keywords: [
    "GitHub Wrapped",
    "Builder Passport",
    "Developer Passport",
    "GitHub year in review",
    "contribution graph",
  ],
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
  themeColor: "#2e845a",
  colorScheme: "light",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      data-motion="force"
      className={`${anton.variable} ${fraunces.variable} ${spaceMono.variable} ${interTight.variable} ${permanentMarker.variable} ${archivo.variable} ${inter.variable}`}
    >
      <body className="min-h-svh bg-[#2e845a] font-sans text-[#1c1c1c] antialiased">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[120] focus:rounded-full focus:bg-[#1f1f1f] focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-[#fcfcfc]"
        >
          Skip to content
        </a>
        <SoundProvider>{children}</SoundProvider>
      </body>
    </html>
  );
}
