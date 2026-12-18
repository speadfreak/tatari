import type { Metadata } from "next";
import { LogoMark, LogoFull, LogoStacked, Wordmark } from "@/components/brand/logo";
import { VerifiedBadge } from "@/components/brand/verified-badge";
import { TatariBadge } from "@/components/site/tatari-badge";

export const metadata: Metadata = {
  title: "Tatari brand preview (internal)",
  robots: { index: false, follow: false, nocache: true },
};

const SIZES = [512, 64, 32, 16] as const;

function Tile({ dark, children, className }: { dark?: boolean; children: React.ReactNode; className?: string }) {
  return (
    <div
      className={
        dark
          ? `flex items-center justify-center rounded-2xl border border-line bg-[#101114] p-4 ${className ?? ""}`
          : `flex items-center justify-center rounded-2xl border border-line bg-[#F4F1E9] p-4 text-[#101114] ${className ?? ""}`
      }
    >
      {children}
    </div>
  );
}

function SizeRow({ dark }: { dark: boolean }) {
  return (
    <Tile dark={dark} className="gap-5 overflow-hidden">
      {SIZES.map((s) => (
        <LogoMark key={s} size={s} variant="color" />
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
        <h1 className="mt-2 font-display text-3xl font-bold sm:text-4xl">Tatari identity — v3 Solar Orbit</h1>
        <p className="mt-3 max-w-3xl text-muted">
          The official visual identity: a monumental T monogram, a rising sun on the horizon beam, an
          orbital ring with a Lalibela-diamond node and a tibeb foundation. Shown at 512 / 64 / 32 / 16 px on
          dark and light. All geometry is original and hand-authored on a 64-unit grid; the wordmark is real
          vector lettering extracted from the self-hosted fonts. Every asset — favicon, PWA icons, OG image,
          splash and preloader — is regenerated from the same geometry.
        </p>
      </header>

      <section className="lattice-corner rounded-3xl border border-line bg-surface/40 p-5 sm:p-8">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="font-display text-2xl font-bold">
            Solar Orbit <span className="font-ethiopic text-lg text-gold" lang="am">· ኦፊሺያል ምልክት</span>
          </h2>
          <span className="rounded-full bg-gold-soft px-3 py-1 text-xs font-bold text-gold">Shipped identity</span>
        </div>

        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted">
          The T is a custom geometric monogram — a chamfered horizon beam over a monumental stem. The sun
          rises exactly on that beam: opportunity appearing over the horizon of hard work. The thin orbital
          ring wraps the stem and carries one diamond node — workers, businesses and customers orbiting one
          connected marketplace; deliberately subordinate to the monogram. The three tibeb ticks under the
          base carry the Ethiopian weaving motif — identity without a flag.
        </p>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted" lang="am">
          ምልክቱ የታታሪን ታሪክ ያሳያል፦ ጠንካራና የተጠረጠረ T፣ በአድማስ ላይ የሚወጣ ፀሐይ፣ ሠራተኞችንና ንግዶችን የሚያገናኝ ክብ፣ እንዲሁም የኢትዮጵያን ባህል የሚያሳይ የቲበብ መሰረት።
        </p>

        {/* Size matrix — dark and light, 512 → 16 */}
        <div className="mt-6 space-y-4">
          <SizeRow dark />
          <SizeRow dark={false} />
        </div>

        {/* Lockups and variants */}
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <Tile dark>
            <LogoFull size={40} animated />
          </Tile>
          <Tile dark>
            <LogoStacked size={52} />
          </Tile>
          <Tile dark>
            <span className="rounded-xl bg-gold p-4 text-[#171105]">
              <LogoMark size={40} variant="onGold" />
            </span>
            <LogoMark size={40} variant="mono" className="text-white" />
            <Wordmark />
          </Tile>
        </div>
      </section>

      {/* Verified badge — diamond frame */}
      <section className="mt-14 rounded-3xl border border-line bg-surface/40 p-5 sm:p-8">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="font-display text-2xl font-bold">
            Tatari Verified <span className="font-ethiopic text-lg text-gold" lang="am">· የተረጋገጠ</span>
          </h2>
          <span className="rounded-full bg-gold-soft px-3 py-1 text-xs font-bold text-gold">Diamond frame — Lalibela lattice</span>
        </div>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted">
          Nested double lozenges (the Lalibela lattice motif) frame a bold verification check — the same
          diamond that rides the orbit of the mark. Ships in the forged-metal tile on worker profiles and
          dashboards, and as a standalone inline mark next to names.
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
        <h2 className="font-display text-xl font-bold">Rules applied to the mark</h2>
        <ul className="mt-4 grid gap-2 text-sm text-muted sm:grid-cols-2">
          <li>• Original geometry — no existing brand imitated.</li>
          <li>• 64-unit grid, 0.5-step snapping, chamfers at 2.4 units.</li>
          <li>• The orbit is subordinate — it never overpowers the monogram.</li>
          <li>• One-color readable (mono white / black / gold variants).</li>
          <li>• Imperial Gold #D9A321 sun &amp; orbit; tibeb green #087A49 / red #C23F27 only at the base.</li>
          <li>• No drop shadows or effects baked into the mark.</li>
          <li>• Small-size bold variant (favicon) drops rays + orbit, keeps the silhouette.</li>
          <li>• Wordmark is vector lettering — never a font-dependent render.</li>
        </ul>
        <p className="mt-4 text-xs text-muted">
          Full guidelines: docs/BRAND_GUIDELINES.md — construction grid, clear space, minimum sizes, palette,
          do &amp; don&apos;t, and the story behind the mark in English and አማርኛ.
        </p>
      </section>
    </div>
  );
}
