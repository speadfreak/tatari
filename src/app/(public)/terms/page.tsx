import type { Metadata } from "next";
import { getLocale } from "@/lib/i18n/server";
import { getDictionary } from "@/lib/i18n/dict-server";
import { LegalPage } from "@/components/site/legal-page";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "Tatari Terms of Service (draft for legal review before launch).",
  alternates: { canonical: "/terms" },
};

export default async function TermsPage() {
  const d = getDictionary(await getLocale());
  return (
    <LegalPage
      title={d.legal.termsTitle}
      updated="December 2025"
      sections={[
        {
          heading: "What Tatari is",
          paragraphs: [
            "Tatari (ታታሪ) is a marketplace that connects skilled workers, businesses/employers and individual customers in Ethiopia, starting in Addis Ababa. Tatari provides profiles, verification, listings, quotations, bookings, reviews and communication tools. Tatari is not an employer of record and does not directly employ workers.",
            "Employment arrangements are made between employers and workers; independent service arrangements are made between customers and professionals. Tatari provides the platform, verification layer and records — it does not replace the parties' own judgment and responsibilities.",
          ],
        },
        {
          heading: "Accounts and eligibility",
          paragraphs: [
            "You must provide accurate information and keep your account secure. One person may hold one primary account. Workers register free; employer plans and service commissions are described on the pricing page before any transaction.",
          ],
        },
        {
          heading: "Verification and badges",
          paragraphs: [
            "Verification levels (0–4) indicate which checks were completed. A badge never guarantees qualification, safety or suitability. Users must verify and use their own judgment before hiring or accepting work.",
          ],
        },
        {
          heading: "Prohibited conduct",
          paragraphs: [
            "The following are strictly prohibited and lead to suspension and possible reporting to authorities:",
          ],
          bullets: [
            "Charging workers any upfront fee, or exploitative recruitment.",
            "Deceptive postings: fake jobs, fake pay, bait-and-switch terms.",
            "Fake reviews or rating manipulation; impersonation of another person.",
            "Harassment, discrimination, or misuse of other users' personal data.",
          ],
        },
        {
          heading: "Payments",
          paragraphs: [
            "Online payment processing is not connected at launch. Until a payment provider is verified and integrated, parties record payments manually and confirm them in the app. Records remain clearly marked as not confirmed by a provider.",
          ],
        },
        {
          heading: "Reviews and disputes",
          paragraphs: [
            "Reviews may only be written after a confirmed, completed job or booking. Disputes can be raised per listing or booking; Tatari provides a case view and moderation, with outcomes recorded in an audit log.",
          ],
        },
        {
          heading: "Liability",
          paragraphs: [
            "Tatari provides the marketplace and tools \"as is\". To the maximum extent permitted by law, Tatari is not liable for the acts or omissions of users, nor for losses arising from off-platform dealings. This draft section is subject to Ethiopian law and legal review before launch.",
          ],
        },
      ]}
    />
  );
}
