import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import "./globals.css";
import { Providers } from "@/components/site/providers";
import { SmoothScroll } from "@/components/site/smooth-scroll";
import { BackToTop } from "@/components/site/back-to-top";
import { AiChatWidget } from "@/components/site/ai-chat-widget";
import { CookieBanner } from "@/components/site/cookie-banner";
import { AdminGate } from "@/components/site/admin-gate";
import { dialogKeyframes } from "@/components/ui/dialog";
import { getLocale } from "@/lib/i18n/server";
import { flags } from "@/lib/flags";

/* Self-hosted fonts: variable woff2 files downloaded at build time by
   scripts/fetch-fonts.mjs and declared in src/app/fonts.css (unicode-range
   aware, font-display swap, served from our own origin). */

const APP_URL = process.env.APP_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(APP_URL),
  title: {
    default: "Tatari (ታታሪ) — Your skill is your strength.",
    template: "%s | Tatari",
  },
  description:
    "Your skill is your strength. Tatari connects Ethiopia's skilled workers, businesses and customers in one trusted marketplace. Verified skills, real opportunities, fair work — launching in Addis Ababa.",
  keywords: ["Tatari", "ታታሪ", "Ethiopia jobs", "Addis Ababa workers", "skilled workforce", "hire workers Ethiopia", "book professionals Addis Ababa"],
  authors: [{ name: "Joseph James", url: APP_URL }],
  creator: "Joseph James",
  publisher: "Tatari",
  openGraph: {
    type: "website",
    locale: "en_US",
    alternateLocale: "am_ET",
    url: APP_URL,
    siteName: "Tatari (ታታሪ)",
    title: "Tatari (ታታሪ) — Your skill is your strength.",
    description: "Your skill is your strength · ችሎታዎ ጥንካሬዎ ነው። — the unified skilled-workforce and services marketplace of Ethiopia. Launching in Addis Ababa.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Tatari (ታታሪ) — Your skill is your strength.",
    description: "Your skill is your strength · ችሎታዎ ጥንካሬዎ ነው። — Ethiopia's unified skilled-workforce & services marketplace.",
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "48x48", type: "image/x-icon" },
      { url: "/icon.svg", type: "image/svg+xml" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
    other: [{ rel: "mask-icon", url: "/safari-pinned-tab.svg", color: "#D9A321" }],
  },
  manifest: "/manifest.webmanifest",
  robots: { index: true, follow: true },
  other: {
    "msapplication-TileColor": "#0B0D0C",
    "msapplication-TileImage": "/icons/mstile-144.png",
    /* The site is natively bilingual (EN/አማርኛ) — browser machine
       translation mistranslates brand names and Ethiopic text, so it is
       disabled site-wide. Our own language switcher is the only path. */
    google: "notranslate",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#0B0D0C" },
    { media: "(prefers-color-scheme: light)", color: "#F7F3EA" },
  ],
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
};

async function getTheme(): Promise<"dark" | "black" | "light"> {
  const jar = await cookies();
  const t = jar.get("tatari_theme")?.value;
  return t === "light" ? "light" : t === "black" ? "black" : "dark";
}

const orgJsonLd = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: "Tatari (ታታሪ)",
  alternateName: "ታታሪ",
  url: APP_URL,
  slogan: "Your skill is your strength.",
  foundingLocation: { "@type": "Place", name: "Addis Ababa, Ethiopia" },
  founder: { "@type": "Person", name: "Joseph James" },
  description:
    "Unified skilled-workforce and services marketplace of Ethiopia — connecting skilled workers, businesses and customers with a skills-verification trust layer.",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [locale, theme] = await Promise.all([getLocale(), getTheme()]);

  return (
    <html
      lang={locale}
      className={theme === "light" ? "light" : theme === "black" ? "dark black" : "dark"}
      style={{ colorScheme: theme === "black" ? "dark" : theme }}
      translate="no"
      suppressHydrationWarning
    >
      <body className="grain min-h-dvh bg-bg text-ink">
        {/* Font preloads — start the woff2 fetches at the top of the request
            waterfall so font-display:optional lands within its ~100ms window.
            Ethiopic is only preloaded for Amharic visitors (unicode-range makes
            it a no-op for Latin-only pages anyway). React 19 hoists these. */}
        <link rel="preload" href="/fonts/inter-latin.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <link rel="preload" href="/fonts/space-grotesk-latin.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        {locale === "am" && (
          <link rel="preload" href="/fonts/noto-ethiopic-ethiopic.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        )}
        {/* iOS PWA splash screens (media-keyed by device size) */}
        <link rel="apple-touch-startup-image" media="(device-width: 430px) and (device-height: 932px) and (-webkit-device-pixel-ratio: 3)" href="/splash/iphone-1290x2796.png" />
        <link rel="apple-touch-startup-image" media="(device-width: 390px) and (device-height: 844px) and (-webkit-device-pixel-ratio: 3)" href="/splash/iphone-1170x2532.png" />
        <link rel="apple-touch-startup-image" media="(device-width: 820px) and (device-height: 1180px)" href="/splash/ipad-2048x2732.png" />
        <Providers locale={locale} theme={theme}>
          <SmoothScroll />
          <AdminGate />
          {children}
          <BackToTop />
          <AiChatWidget />
          <CookieBanner />
          <style dangerouslySetInnerHTML={{ __html: dialogKeyframes }} />
        </Providers>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(orgJsonLd) }}
        />
        {flags.pwa && (
          <script
            dangerouslySetInnerHTML={{
              __html: `if ('serviceWorker' in navigator && location.protocol === 'https:') { window.addEventListener('load', function () { navigator.serviceWorker.register('/sw.js').catch(function(){}); }); }`,
            }}
          />
        )}
      </body>
    </html>
  );
}
