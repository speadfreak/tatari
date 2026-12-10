import type { Metadata } from "next";
import { getLocale } from "@/lib/i18n/server";
import { getDictionary } from "@/lib/i18n/dict-server";
import { LegalPage } from "@/components/site/legal-page";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How Tatari collects, uses and protects personal data (draft for legal review before launch).",
  alternates: { canonical: "/privacy" },
};

export default async function PrivacyPage() {
  const d = getDictionary(await getLocale());
  return (
    <LegalPage
      title={d.legal.privacyTitle}
      updated="December 2025"
      extraNote="Data protection in Ethiopia is governed by the Personal Data Protection Proclamation No. 1287/2023. This draft is prepared to align with it and must be confirmed by a qualified Ethiopian lawyer before launch."
      sections={[
        {
          heading: "What we collect (minimum principle)",
          paragraphs: ["We collect only what the marketplace needs to function:"],
          bullets: [
            "Account basics: name, username, and one contact channel (phone and/or email).",
            "Profile content you choose to add: skills, experience, expected pay, portfolio notes, sub-city and working radius.",
            "Verification data you submit (e.g. an ID document) — stored in private storage with minimal retention and access limited to authorized verifiers.",
            "Operational records: applications, bookings, quotations, messages you send in the platform, and audit logs required for trust and safety.",
          ],
        },
        {
          heading: "What we never do",
          paragraphs: [
            "We do not sell personal data. We do not run advertising networks or third-party trackers. We do not collect sensitive information beyond what verification strictly requires, and only with your explicit consent.",
          ],
        },
        {
          heading: "Cookies",
          paragraphs: [
            "One essential session cookie keeps you signed in. One preference cookie remembers your language and theme. No tracking cookies. See the Cookie Notice page for details.",
          ],
        },
        {
          heading: "Your rights",
          paragraphs: [
            "You can access and correct your profile, download your data (data export), delete your account, and withdraw consent for optional verification documents at any time. ID documents are deleted after review unless you ask us to keep a verification record. Requests are handled via the contact page.",
          ],
        },
        {
          heading: "Security",
          paragraphs: [
            "Passwords are hashed (never stored in plain text). Sessions are opaque tokens stored hashed, with secure cookie flags. Sensitive actions are audit-logged. Documents are stored privately, not publicly accessible. Rate limiting and brute-force protections apply to authentication.",
          ],
        },
        {
          heading: "Assisted registration (Tatari Agents)",
          paragraphs: [
            "If you are registered by an agent, your consent is recorded and audit-logged. The agent cannot access your account afterward without your explicit permission.",
          ],
        },
      ]}
    />
  );
}
