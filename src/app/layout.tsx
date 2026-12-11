import type { Metadata, Viewport } from "next";
import { Archivo } from "next/font/google";
import { SITE } from "@/data/site";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { MobileCtaBar } from "@/components/layout/MobileCtaBar";
import { LegacyHashRedirect } from "@/components/layout/LegacyHashRedirect";
import { AnalyticsBody, AnalyticsHead } from "@/components/analytics/Analytics";
import { CookieConsentBanner } from "@/components/analytics/CookieConsent";
import { ClickTracker } from "@/components/analytics/ClickTracker";
import { AssistantLauncher } from "@/components/assistant/AssistantLauncher";
import { JsonLd } from "@/components/JsonLd";
import { localBusinessJsonLd, websiteJsonLd } from "@/lib/jsonld";
import "./globals.css";

// Preview and local builds would otherwise pollute the studio's real GTM and Cloudflare statistics.
const analyticsEnabled = process.env.VERCEL_ENV === "production";

const archivo = Archivo({
  subsets: ["latin", "latin-ext"],
  axes: ["wdth"],
  style: ["normal", "italic"],
  variable: "--font-archivo",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: {
    default: "SHINE CAR 44: auto detailing Knurów, korekta lakieru, ceramika, pranie tapicerki",
    template: "%s | SHINE CAR 44 Knurów",
  },
  description:
    "Studio auto detailingu w Knurowie. Korekta lakieru, powłoki ceramiczne, pranie tapicerki, mycie detailingowe i folie PPF. Sprawdź ceny w kalkulatorze.",
  applicationName: SITE.name,
  verification: { google: "v3PECBEW0OEqs5v3MXIIRJg8tVHnc0epAPNMoPBsXxw" },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/favicon-48.png", sizes: "48x48", type: "image/png" },
      { url: "/favicon-96.png", sizes: "96x96", type: "image/png" },
      { url: "/favicon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: "/apple-touch-icon.png",
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#0a0a0a",
  colorScheme: "dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pl" className={archivo.variable}>
      <head>{analyticsEnabled ? <AnalyticsHead /> : null}</head>
      <body className="min-h-dvh antialiased">
        {analyticsEnabled ? <AnalyticsBody /> : null}
        <a
          href="#tresc"
          className="sr-only z-50 bg-red px-4 py-3 font-bold text-white focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
        >
          Przejdź do treści
        </a>
        <Header />
        <main id="tresc">{children}</main>
        <Footer />
        <MobileCtaBar />
        <AssistantLauncher />
        <LegacyHashRedirect />
        <ClickTracker />
        <CookieConsentBanner />
        <JsonLd data={localBusinessJsonLd()} />
        <JsonLd data={websiteJsonLd()} />
      </body>
    </html>
  );
}
