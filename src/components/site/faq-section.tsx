"use client";

import { useT } from "@/lib/i18n";
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from "@/components/ui/accordion";

/** Bilingual FAQ — content from dictionaries, later admin-editable (Faq table). */
export function FAQSection() {
  const t = useT();
  const faq = t("faq") as unknown as { q: string; a: string }[];
  return (
    <Accordion type="single" collapsible className="w-full">
      {faq.map((f, i) => (
        <AccordionItem key={i} value={`faq-${i}`}>
          <AccordionTrigger>{f.q}</AccordionTrigger>
          <AccordionContent>{f.a}</AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
}
