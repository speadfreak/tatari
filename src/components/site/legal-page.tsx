import { FileWarning } from "lucide-react";
import { HonestNote } from "@/components/site/shared";

export type LegalSection = { heading: string; paragraphs: string[]; bullets?: string[] };

export function LegalPage({
  title,
  updated,
  sections,
  extraNote,
}: {
  title: string;
  updated: string;
  sections: LegalSection[];
  extraNote?: string;
}) {
  return (
    <div className="px-4 pb-24 pt-32 sm:px-6">
      <div className="mx-auto max-w-3xl">
        <h1 className="font-display text-4xl font-bold sm:text-5xl">{title}</h1>
        <p className="mt-3 text-sm text-muted">Last updated: {updated}</p>
        <div className="mt-6">
          <HonestNote>
            <span className="font-semibold">DRAFT —</span> this template must be reviewed and approved by a qualified Ethiopian lawyer before public launch. It is published for transparency, not as final legal advice.
          </HonestNote>
        </div>
        {extraNote && (
          <p className="mt-4 rounded-xl border border-line bg-surface/70 p-3 text-xs leading-relaxed text-muted">{extraNote}</p>
        )}
        <div className="mt-10 space-y-10">
          {sections.map((s, i) => (
            <section key={i}>
              <h2 className="font-display text-xl font-bold">
                <span className="text-gold/70">{String(i + 1).padStart(2, "0")}. </span>
                {s.heading}
              </h2>
              <div className="mt-3 space-y-3">
                {s.paragraphs.map((p, j) => (
                  <p key={j} className="text-sm leading-relaxed text-muted">{p}</p>
                ))}
                {s.bullets && (
                  <ul className="list-disc space-y-1.5 ps-5">
                    {s.bullets.map((b, j) => (
                      <li key={j} className="text-sm leading-relaxed text-muted">{b}</li>
                    ))}
                  </ul>
                )}
              </div>
            </section>
          ))}
        </div>
        <p className="mt-12 flex items-center gap-2 text-xs text-muted/70">
          <FileWarning className="size-3.5" aria-hidden="true" /> Questions? Contact us at hello@tatari.et — we answer as humans.
        </p>
      </div>
    </div>
  );
}
