import type { Metadata, Viewport } from "next";
import "./globals.css";
import { BRAND, pageTitle } from "@/lib/brand";
import { CafesProvider } from "@/lib/cafes-context";
import { LocationProvider } from "@/lib/location-context";
import { CompareProvider } from "@/lib/compare-context";
import Shell from "@/components/Shell";
import { Big_Shoulders_Display, Bodoni_Moda, Familjen_Grotesk } from "next/font/google";

// Self-hosted at build time by next/font (no runtime call to Google Fonts).
// The Coffee Paper's three voices:
//  Bodoni Moda ......... the editorial voice: names, headlines, italic asides
//  Big Shoulders ....... the printed numbers: ranks, scores, departments, nav
//  Familjen Grotesk .... the working text: body, controls, metadata
const serif = Bodoni_Moda({ subsets: ["latin"], style: ["normal", "italic"], axes: ["opsz"], variable: "--font-bodoni", display: "swap", adjustFontFallback: false });
const display = Big_Shoulders_Display({ subsets: ["latin"], variable: "--font-shoulders", display: "swap" });
const sans = Familjen_Grotesk({ subsets: ["latin"], style: ["normal", "italic"], variable: "--font-familjen", display: "swap" });

export const metadata: Metadata = {
  title: { default: pageTitle(), template: `%s · ${BRAND.name}` },
  description: BRAND.description,
  applicationName: BRAND.name,
  openGraph: { title: BRAND.name, description: BRAND.tagline, siteName: BRAND.name, type: "website" },
  // Icons come from src/app/icon.svg and src/app/apple-icon.png (Next file conventions).
  appleWebApp: { title: "Where to Joe", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  // Full-bleed on notched phones; the tab bar paints the home-indicator strip.
  viewportFit: "cover",
  themeColor: "#F4EEE0",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${serif.variable} ${display.variable} ${sans.variable}`}>
      <body>
        <CafesProvider>
          <LocationProvider>
            <CompareProvider>
              <Shell>{children}</Shell>
            </CompareProvider>
          </LocationProvider>
        </CafesProvider>
      </body>
    </html>
  );
}
