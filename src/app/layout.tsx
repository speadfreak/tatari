import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import "./globals.css";
import { Providers } from "@/components/site/providers";
import { SmoothScroll } from "@/components/site/smooth-scroll";
import { BackToTop } from "@/components/site/back-to-top";
import { AiChatWidget } from "@/components/site/ai-chat-widget";
import { CookieBanner } from "@/components/site/cookie-banner";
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
    "Tatari connects Ethiopia's skilled workers, businesses and customers in one trusted marketplace. Verified skills, real opportunities, fair work — launching in Addis Ababa.",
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
    description: "The unified skilled-workforce and services marketplace of Ethiopia. Launching in Addis Ababa.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Tatari (ታታሪ)",
    description: "Transform skills into opportunities. Connect people. Build economic value.",
  },
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }],
  },
  manifest: "/manifest.webmanifest",
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#0B0D0C" },
    { media: "(prefers-color-scheme: light)", color: "#FAF7F0" },
  ],
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

async function getTheme(): Promise<"dark" | "light"> {
  const jar = await cookies();
  return jar.get("tatari_theme")?.value === "light" ? "light" : "dark";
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
      className={theme === "light" ? "light" : "dark"}
      style={{ colorScheme: theme }}
      suppressHydrationWarning
    >
      <body className="grain min-h-dvh bg-bg text-ink">
        <Providers locale={locale} theme={theme}>
          <SmoothScroll />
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
