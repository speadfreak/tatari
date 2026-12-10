import type { Metadata } from "next";
import { Clock, Mail, MapPin, Phone, Send } from "lucide-react";
import { getLocale } from "@/lib/i18n/server";
import { getDictionary } from "@/lib/i18n/dict-server";
import { LeadForm } from "@/components/site/lead-form";

export const metadata: Metadata = {
  title: "Contact & help",
  description: "Contact the Tatari team, search the help center, or report a problem. We answer as humans.",
  alternates: { canonical: "/contact" },
};

export default async function ContactPage() {
  const d = getDictionary(await getLocale());
  const p = d.contact;

  return (
    <div className="px-4 pb-24 pt-32 sm:px-6">
      <section className="mx-auto max-w-4xl text-center">
        <h1 className="font-display text-balance text-4xl font-bold sm:text-6xl">{p.title}</h1>
        <p className="mx-auto mt-4 max-w-2xl text-lg text-muted">{p.subtitle}</p>
      </section>

      <section className="mx-auto mt-16 grid max-w-6xl gap-8 lg:grid-cols-[1.4fr_1fr]">
        <div className="lattice-corner rounded-3xl border border-line bg-surface/70 p-8">
          <h2 className="font-display text-2xl font-bold">{p.formTitle}</h2>
          <p className="mt-2 text-sm text-muted">{p.formNote}</p>
          <div className="mt-6">
            <LeadForm type="CONTACT" />
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-2xl border border-line bg-surface/70 p-6">
            <h2 className="font-display text-lg font-semibold">{p.reportTitle}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">{p.reportNote}</p>
          </div>
          <div className="rounded-2xl border border-line bg-surface/70 p-6">
            <h2 className="font-display text-lg font-semibold">{d.nav.help}</h2>
            <p className="mt-2 text-sm text-muted">{p.helpSubtitle}</p>
            <a href="/help" className="mt-3 inline-flex items-center gap-2 text-sm font-medium text-gold hover:underline">
              {d.nav.help} →
            </a>
          </div>
          <ul className="space-y-3 rounded-2xl border border-line bg-surface/70 p-6 text-sm">
            <li className="flex items-center gap-3 text-muted">
              <Phone className="size-4 text-gold" aria-hidden="true" /> {p.phoneLabel}: <span className="text-ink">+251 (to be published at launch)</span>
            </li>
            <li className="flex items-center gap-3 text-muted">
              <Mail className="size-4 text-gold" aria-hidden="true" /> hello@tatari.et
            </li>
            <li className="flex items-center gap-3 text-muted">
              <Send className="size-4 text-gold" aria-hidden="true" /> Telegram: <span className="text-ink">@tatari</span>
            </li>
            <li className="flex items-center gap-3 text-muted">
              <Clock className="size-4 text-gold" aria-hidden="true" /> {p.hours}
            </li>
            <li className="flex items-center gap-3 text-muted">
              <MapPin className="size-4 text-gold" aria-hidden="true" /> Addis Ababa, Ethiopia
            </li>
          </ul>
        </div>
      </section>
    </div>
  );
}
