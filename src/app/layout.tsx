import type { Metadata, Viewport } from "next";
import "./globals.css";
import { BRAND, pageTitle } from "@/lib/brand";
import { CafesProvider } from "@/lib/cafes-context";
import { LocationProvider } from "@/lib/location-context";
import { CompareProvider } from "@/lib/compare-context";
import Shell from "@/components/Shell";

export const metadata: Metadata = {
  title: { default: pageTitle(), template: `%s · ${BRAND.name}` },
  description: BRAND.description,
  applicationName: BRAND.name,
  openGraph: { title: BRAND.name, description: BRAND.tagline, siteName: BRAND.name, type: "website" },
  icons: { icon: "/icon.svg" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#FBF4E8",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* Instrument Serif: high-contrast display serif with a true italic.
            Bricolage Grotesque: characterful UI sans whose width axis gives
            condensed scoreboard numerals. */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wdth,wght@12..96,75..100,300..800&family=Instrument+Serif:ital@0;1&display=swap"
        />
      </head>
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
