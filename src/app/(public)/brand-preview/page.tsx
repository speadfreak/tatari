import type { Metadata } from "next";
import { LogoMark, LogoFull, LogoStacked, Wordmark } from "@/components/brand/logo";

export const metadata: Metadata = {
  title: "Tatari brand preview (internal)",
  robots: { index: false, follow: false, nocache: true },
};

const CONCEPTS = [
  {
    id: 1 as const,
    name: "Rising Beam",
    am: "የሚወጣ ባለ",
    shipped: true,
    rationale:
      "A bold geometric T: the crossbar is a steel construction beam, split by a sunrise rising from the junction. The stem is the built column. Stepped tibeb weave ticks sit under the beam ends. It reads three ways at once — the letter T for Tatari, a built structure, and a sunrise over the horizon of a workday. The simplest geometry of the three, so it stays crisp from a 16 px favicon to a 512 px splash icon.",
    rationaleAm:
      "ገለልተኛ የ T ቅርጽ፦ አግዳሚው ግንብ የብረት ማገጃ ሲሆን ፀሐይ መሃሉ ላይ ትወጣለች። ቁልሉ የተጠናቀረ አምድ ነው። ቲበብ ምልክቶች በግንቡ ጫፎች ላይ ይገኛሉ። ት ለታታሪ፣ የተሠራ መዋቅር፣ እና የሥራ ቀን ወጣ ፀሐይ ተብሎ ሶስት መንገዶች ይነበባል።",
  },
  {
    id: 2 as const,
    name: "ታ Sun-Hand",
    am: "ታ የፀሐይ እጅ",
    shipped: false,
    rationale:
      "The Ethiopic syllable ታ — the first letter of ታታሪ — redrawn on a strict geometric grid: right spine, top bar, middle bar. The middle bar reaches out and curves into an open hand that lifts a gold sun disc, completing the letter's foot. Bilingual identity in one mark: Ethiopic letterform plus a universal gesture of lifting. Slightly denser than Concept 1 at very small sizes.",
    rationaleAm:
      "የታታሪ የመጀመሪያው ፊደል ታ በጂኦሜትሪክ መስመሮች ታደስቶ ቀርቧል፦ ቀኝ አግድም፣ የላይኛው እና መሃልኛው አግዳሚ መስመሮች። መሃልኛው መስመር ወደ ክፍት እጅ ተጣምሮ የወርቅ ፀሐይ ይንሳል። የቋንቋዎቹ ሁለቱም ማንነት በአንድ ምልክት ውስጥ።",
  },
  {
    id: 3 as const,
    name: "Diamond Gate",
    am: "የማዘጋጃ በር",
    shipped: false,
    rationale:
      "A Lalibela-lattice diamond gate; inside, clean negative space forms a worker with arms raised against the rising sun. The strongest storytelling — gate, worker, dawn — and the most decorative; the thin diagonal lines need care below 32 px, so it shines as a large-format or badge mark.",
    rationaleAm:
      "የላሊበላ አገዳ ቅርጽ ያለው ማዘጋጃ በር፤ ውስጡ ላይ ክፍተት ቦታ እጅና እገር ከፍ ካለው ሠራተኛ እና ከሚወጣው ፀሐይ ጋር ይቀርጻል። ከሦስቱ በጣም ታሪክ የሚናገር ነው፤ ነገር ግን ከ32px በታች ሲቀንስ መስመሮቹ ይጓደላሉ።",
  },
];

function Card({ children, dark }: { children: React.ReactNode; dark?: boolean }) {
  return (
    <div
      className={
        dark
          ? "flex min-h-40 items-center justify-center gap-4 rounded-2xl border border-line bg-[#0B0D0C] p-6"
          : "flex min-h-40 items-center justify-center gap-4 rounded-2xl border border-line bg-[#F4F1EA] p-6 text-[#10130F]"
      }
    >
      {children}
    </div>
  );
}

export default function BrandPreviewPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-28 sm:px-6">
      <header className="mb-10">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-gold">Internal — not indexed</p>
        <h1 className="mt-2 font-display text-3xl font-bold sm:text-4xl">Tatari brand concepts</h1>
        <p className="mt-3 max-w-2xl text-muted">
          Three original hand-authored marks for ታታሪ. Each is built on a 64-unit grid, reads in one
          color, and survives 16 / 32 / 64 / 512 px. Concept 1 is the shipped default; the owner can
          switch the whole site to another concept by changing one constant in
          <code className="mx-1 rounded bg-surface-2 px-1.5 py-0.5 text-xs">src/components/site/logo.tsx</code>.
        </p>
      </header>

      <div className="space-y-14">
        {CONCEPTS.map((c) => (
          <section key={c.id} id={`concept-${c.id}`} className="lattice-corner rounded-3xl border border-line bg-surface/40 p-5 sm:p-8">
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="font-display text-2xl font-bold">
                {c.id}. {c.name} <span className="font-ethiopic text-lg text-gold" lang="am">· {c.am}</span>
              </h2>
              {c.shipped ? (
                <span className="rounded-full bg-gold-soft px-3 py-1 text-xs font-bold text-gold">Shipped default — recommended</span>
              ) : (
                <span className="rounded-full border border-line px-3 py-1 text-xs text-muted">Alternate</span>
              )}
            </div>

            <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted">{c.rationale}</p>
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted" lang="am">{c.rationaleAm}</p>

            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <Card dark>
                <LogoMark size={64} variant="color" concept={c.id} />
                <LogoMark size={32} variant="color" concept={c.id} />
                <LogoMark size={16} variant="color" concept={c.id} />
                <LogoMark size={64} variant="mono" concept={c.id} className="text-white" />
              </Card>
              <Card>
                <LogoMark size={64} variant="color" concept={c.id} />
                <LogoMark size={32} variant="color" concept={c.id} />
                <LogoMark size={16} variant="color" concept={c.id} />
                <LogoMark size={64} variant="mono" concept={c.id} className="text-black" />
              </Card>
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              <Card dark>
                <LogoFull size={40} animated concept={c.id} />
              </Card>
              <Card dark>
                <LogoStacked size={52} concept={c.id} />
              </Card>
              <Card dark>
                <span className="rounded-xl bg-gold p-4 text-[#171105]">
                  <LogoMark size={40} variant="onGold" concept={c.id} />
                </span>
                <Wordmark />
              </Card>
            </div>
          </section>
        ))}
      </div>

      <section className="mt-14 rounded-3xl border border-line bg-surface/40 p-6 sm:p-8">
        <h2 className="font-display text-xl font-bold">Rules applied to every concept</h2>
        <ul className="mt-4 grid gap-2 text-sm text-muted sm:grid-cols-2">
          <li>• Original geometry — no existing brand imitated.</li>
          <li>• 64-unit grid, 4-unit modules, deliberate 2.5 corner radii.</li>
          <li>• No hairlines — the thinnest stroke survives 16 px.</li>
          <li>• One-color readable (mono white / black / gold variants).</li>
          <li>• Gold #E8A317 hero; green #1E9E5A and red #D64A2F as tiny ticks only.</li>
          <li>• No drop shadows or effects baked into the mark.</li>
        </ul>
        <p className="mt-4 text-xs text-muted">
          Full guidelines: docs/BRAND_GUIDELINES.md — construction grid, clear space, minimum sizes,
          palette, do &amp; don&apos;t, and the story behind the mark in English and አማርኛ.
        </p>
      </section>
    </div>
  );
}
