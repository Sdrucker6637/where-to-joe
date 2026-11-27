import type { Metadata, Viewport } from "next";
import "./globals.css";
import { BRAND, pageTitle } from "@/lib/brand";
import { CafesProvider } from "@/lib/cafes-context";
import { LocationProvider } from "@/lib/location-context";
import { CompareProvider } from "@/lib/compare-context";
import Shell from "@/components/Shell";
import { Archivo, Young_Serif } from "next/font/google";

// Self-hosted at build time by next/font (no runtime call to Google Fonts).
// Young Serif: chunky, warm cover lettering for names and headlines.
// Archivo: a grotesque with a width axis; condensed for score columns,
// slightly expanded for small labels.
const serif = Young_Serif({ weight: "400", subsets: ["latin"], variable: "--font-young-serif", display: "swap" });
const sans = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--font-archivo", display: "swap" });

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
  themeColor: "#AABA96",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${serif.variable} ${sans.variable}`}>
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
