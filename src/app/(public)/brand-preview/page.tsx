import type { Metadata } from "next";
import { LogoMark, LogoFull, LogoStacked, Wordmark } from "@/components/brand/logo";
import { VerifiedBadge } from "@/components/brand/verified-badge";
import { TatariBadge } from "@/components/site/tatari-badge";

export const metadata: Metadata = {
  title: "Tatari brand preview (internal)",
  robots: { index: false, follow: false, nocache: true },
};

type Mark = { id: 1 | 4 | 5 | 6; name: string; am: string; status: string; rationale: string; rationaleAm: string };

const MARKS: Mark[] = [
  {
    id: 1,
    name: "Rising Beam (v1)",
    am: "የሚወጣ ባለ",
    status: "Previous — kept for comparison",
    rationale:
      "The v1 mark: rounded pills, a plain half-disc sunrise and two floating tibeb dots. Friendly, but the pill ends read soft and the dots drift. Shown here as the 'before' reference for the v2 refinement.",
    rationaleAm:
      "የቀድሞው ምልክት፦ ራውንድ ክብ ጫፎች፣ ቀላል የፀሐይ ክብ እና ሁለት የቲበብ ነጥቦች። ለማስተካከል እንደ «በፊት» ማጣቀሻ አሳይተናል።",
  },
  {
    id: 4,
    name: "Girder Sunrise (v2)",
    am: "የብረት ግንብ ወጣ ፀሐይ",
    status: "Shipped default — recommended",
    rationale:
      "The refined mark. The T is a real steel girder: chamfered crossbar ends, a bolder web and a chamfered base flange under the stem. The sun is a stepped half-disc (two tiers, Lalibela-step profile) crowned by five short rays legible at 16 px. Under the base, a thin green/gold/red foundation stripe replaces the old floating dots.",
    rationaleAm:
      "የተሻሻለው ምልክት። T እውነተኛ የብረት ግንብ ነው፦ ጫፎቹ በጥረት ተቆርጠዋል፣ የበለጠ ጥንካሬ ያለው ወጳጫፊ እና በቁልሉ ሥር የተጠረጠረ የመሰረት ማገጃ አለው። ፀሐይ በሁለት ደረጃ ተመጣጥና አምስት አጭር ብልጭ በሚሉ ጨረሮች ተሸምቓለች። ከታች ቀጭን አረንጓዴ፣ ወርቅ እና ቀይ የመሰረት መስመር የቀደሙትን ነጥቦች ተክቷል።",
  },
  {
    id: 5,
    name: "Crested Girder (v2)",
    am: "የተዠመረ ግንብ",
    status: "Alternate",
    rationale:
      "Same girder language with a regal posture: a shorter beam, a wider web, a flared 45° base plate and a taller five-ray fan cresting the stepped sun. Reads slightly more ceremonial — strongest as a large-format mark.",
    rationaleAm:
      "ተመሳሳይ የግንብ ቋሚ ቅርጽ በክብር አቀራረብ፦ አጭር ግንብ፣ ሰፊ ወጳጫፊ፣ የተጠረጠረ የ45° መሰረት ሰሌዳ እና የፀሐይን ላይ የሚከብብ ረዣዥም የአምስት ጨረር አበባ።",
  },
  {
    id: 6,
    name: "Twin Flange (v2)",
    am: "ሁለት ማገጃ ግንብ",
    status: "Alternate",
    rationale:
      "The literal I-beam silhouette: chamfered top and bottom flanges joined by a web, with the stepped sun rising behind the top flange and the foundation stripe under the foot. The most industrial of the three.",
    rationaleAm:
      "ትክክለኛው የI-ቢም ቅርጽ፦ በጥረት የተጠረጠሩ የላይኛው እና የታችኛው ማገጃዎች በወጳጫፊ የተገናኙ ሲሆን የተመጣጠነው ፀሐይ ከላይኛው ማገጃ ከኋላ ትወጣለች።",
  },
];

const SIZES = [512, 64, 32, 16] as const;

function Tile({ dark, children, className }: { dark?: boolean; children: React.ReactNode; className?: string }) {
  return (
    <div
      className={
        dark
          ? `flex items-center justify-center rounded-2xl border border-line bg-[#0B0D0C] p-4 ${className ?? ""}`
          : `flex items-center justify-center rounded-2xl border border-line bg-[#F4F1EA] p-4 text-[#10130F] ${className ?? ""}`
      }
    >
      {children}
    </div>
  );
}

function SizeRow({ mark, dark }: { mark: Mark; dark: boolean }) {
  return (
    <Tile dark={dark} className="gap-5 overflow-hidden">
      {SIZES.map((s) => (
        <LogoMark key={s} size={s} variant="color" concept={mark.id} />
      ))}
      <span className="ml-1 self-end pb-1 text-[10px] text-muted">px</span>
    </Tile>
  );
}

export default function BrandPreviewPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-28 sm:px-6">
      <header className="mb-10">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-gold">Internal — not indexed</p>
        <h1 className="mt-2 font-display text-3xl font-bold sm:text-4xl">Tatari mark — v2 girder refinement</h1>
        <p className="mt-3 max-w-3xl text-muted">
          The old mark and the three refined girder options, side by side at 16 / 32 / 64 / 512 px on dark and
          light. All geometry is original and hand-authored on a 64-unit grid. Concept 4 is shipped site-wide
          (favicon, PWA icons, OG image, splash and preloader all regenerated from it); switching is one
          constant in <code className="mx-1 rounded bg-surface-2 px-1.5 py-0.5 text-xs">src/components/site/logo.tsx</code>.
        </p>
      </header>

      <div className="space-y-14">
        {MARKS.map((m) => (
          <section key={m.id} id={`mark-${m.id}`} className="lattice-corner rounded-3xl border border-line bg-surface/40 p-5 sm:p-8">
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="font-display text-2xl font-bold">
                {m.id}. {m.name} <span className="font-ethiopic text-lg text-gold" lang="am">· {m.am}</span>
              </h2>
              <span
                className={
                  m.status.startsWith("Shipped")
                    ? "rounded-full bg-gold-soft px-3 py-1 text-xs font-bold text-gold"
                    : m.status.startsWith("Previous")
                      ? "rounded-full border border-line px-3 py-1 text-xs text-muted"
                      : "rounded-full border border-line px-3 py-1 text-xs text-muted"
                }
              >
                {m.status}
              </span>
            </div>

            <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted">{m.rationale}</p>
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted" lang="am">{m.rationaleAm}</p>

            {/* Size matrix — dark and light, 512 → 16 */}
            <div className="mt-6 space-y-4">
              <SizeRow mark={m} dark />
              <SizeRow mark={m} dark={false} />
            </div>

            {/* Lockups and variants */}
            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              <Tile dark>
                <LogoFull size={40} animated concept={m.id} />
              </Tile>
              <Tile dark>
                <LogoStacked size={52} concept={m.id} />
              </Tile>
              <Tile dark>
                <span className="rounded-xl bg-gold p-4 text-[#171105]">
                  <LogoMark size={40} variant="onGold" concept={m.id} />
                </span>
                <LogoMark size={40} variant="mono" concept={m.id} className="text-white" />
                <Wordmark />
              </Tile>
            </div>
          </section>
        ))}
      </div>

      {/* Verified badge — diamond frame */}
      <section className="mt-14 rounded-3xl border border-line bg-surface/40 p-5 sm:p-8">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="font-display text-2xl font-bold">
            Tatari Verified <span className="font-ethiopic text-lg text-gold" lang="am">· የተረጋገጠ</span>
          </h2>
          <span className="rounded-full bg-gold-soft px-3 py-1 text-xs font-bold text-gold">Diamond frame — Lalibela lattice</span>
        </div>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted">
          Nested double lozenges (the Lalibela lattice motif) frame a bold verification check. Ships in the
          forged-metal tile on worker profiles and dashboards, and as a standalone inline mark next to names.
        </p>
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <Tile dark className="flex-wrap">
            {[44, 32, 22, 16].map((s) => (
              <VerifiedBadge key={s} size={s} />
            ))}
            <VerifiedBadge size={44} variant="mono" className="text-white" />
            <VerifiedBadge size={44} animated />
          </Tile>
          <Tile dark={false} className="flex-wrap">
            {[44, 32, 22, 16].map((s) => (
              <VerifiedBadge key={s} size={s} />
            ))}
            <VerifiedBadge size={44} variant="mono" className="text-black" />
            <TatariBadge level={3} size={44} withLabel />
          </Tile>
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-5">
          {[0, 1, 2, 3, 4].map((l) => (
            <Tile key={l} dark className="py-3">
              <TatariBadge level={l} size={36} withLabel={false} />
            </Tile>
          ))}
        </div>
      </section>

      <section className="mt-14 rounded-3xl border border-line bg-surface/40 p-6 sm:p-8">
        <h2 className="font-display text-xl font-bold">Rules applied to every mark</h2>
        <ul className="mt-4 grid gap-2 text-sm text-muted sm:grid-cols-2">
          <li>• Original geometry — no existing brand imitated.</li>
          <li>• 64-unit grid, 0.5-step snapping, chamfers at 2.5/3/3.5/4 units.</li>
          <li>• No hairlines — the thinnest stroke survives 16 px.</li>
          <li>• One-color readable (mono white / black / gold variants).</li>
          <li>• Gold #E8A317 sun; green #1E9E5A and red #D64A2F only in the foundation stripe.</li>
          <li>• No drop shadows or effects baked into the mark.</li>
        </ul>
        <p className="mt-4 text-xs text-muted">
          Full guidelines: docs/BRAND_GUIDELINES.md — construction grid, clear space, minimum sizes, palette,
          do &amp; don&apos;t, and the story behind the mark in English and አማርኛ.
        </p>
      </section>
    </div>
  );
}
