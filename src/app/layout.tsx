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
  themeColor: "#F7F6F0",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* Newsreader: editorial serif with optical sizes. Instrument Sans: clean UI sans. */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Instrument+Sans:wght@400;500;600&family=Newsreader:ital,opsz,wght@0,6..72,400..600;1,6..72,400..500&display=swap"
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
