import type { Metadata } from "next";
import { getLocale } from "@/lib/i18n/server";
import { getDictionary } from "@/lib/i18n/dict-server";
import { LegalPage } from "@/components/site/legal-page";

export const metadata: Metadata = {
  title: "Cookie Notice",
  description: "Which cookies Tatari uses and why — no tracking, no ad networks.",
  alternates: { canonical: "/cookies" },
};

export default async function CookiesPage() {
  const d = getDictionary(await getLocale());
  return (
    <LegalPage
      title={d.legal.cookiesTitle}
      updated="December 2025"
      extraNote="We count every cookie. If this table ever changes, this notice changes with it."
      sections={[
        {
          heading: "The complete cookie list",
          paragraphs: ["Tatari uses exactly these cookies:"],
          bullets: [
            "tatari_session (essential) — keeps you signed in. HttpOnly, Secure in production, SameSite=Lax. Expires in 30 days or on logout.",
            "tatari_locale (preference) — remembers whether you browse in English or Amharic. Expires in 1 year.",
            "tatari_theme (preference) — remembers dark or light theme. Expires in 1 year.",
          ],
        },
        {
          heading: "What we don't use",
          paragraphs: [
            "No analytics trackers, no advertising pixels, no social media cookies, no fingerprinting. Local storage is used only for the cookie-consent acknowledgment and cached app assets (PWA).",
          ],
        },
        {
          heading: "Controlling cookies",
          paragraphs: [
            "You can clear cookies at any time in your browser settings. The essential session cookie is required for sign-in; without it, browsing the public marketplace still works.",
          ],
        },
      ]}
    />
  );
}
