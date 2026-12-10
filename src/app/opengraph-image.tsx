import { ImageResponse } from "next/og";

/**
 * Dynamic Open Graph image (1200×630) — generated from code, no binary asset
 * in the repo. Renders the "Rising Beam" brand mark (pure div geometry,
 * identical to src/components/brand/logo.tsx Concept 1) and the bilingual
 * tagline. Loads Noto Sans Ethiopic (TTF) at runtime so ታታሪ renders.
 */
export const runtime = "nodejs";
export const alt = "Tatari (ታታሪ) — Your skill is your strength.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const GOLD = "#E8A317";
const GREEN = "#1E9E5A";
const RED = "#D64A2F";
const INK = "#F4F1EA";
const MUTED = "#A9B0AB";

/* Rising Beam mark built from divs (satori has no arbitrary SVG):
   sun half-disc + two beam segments + stem + tibeb ticks. */
function Mark({ scale = 1 }: { scale?: number }) {
  const u = (n: number) => `${n * scale}px`;
  return (
    <div style={{ width: u(64), height: u(64), position: "relative", display: "flex" }}>
      <div style={{ position: "absolute", left: u(24), top: u(14), width: u(16), height: u(8), background: GOLD, borderTopLeftRadius: u(8), borderTopRightRadius: u(8) }} />
      <div style={{ position: "absolute", left: u(7), top: u(22), width: u(20), height: u(9), background: INK, borderRadius: u(2.5) }} />
      <div style={{ position: "absolute", left: u(37), top: u(22), width: u(20), height: u(9), background: INK, borderRadius: u(2.5) }} />
      <div style={{ position: "absolute", left: u(28), top: u(22), width: u(8), height: u(28), background: INK, borderRadius: u(2.5) }} />
      <div style={{ position: "absolute", left: u(7), top: u(32.5), width: u(3.5), height: u(3.5), background: GREEN, borderRadius: 1 }} />
      <div style={{ position: "absolute", left: u(53.5), top: u(32.5), width: u(3.5), height: u(3.5), background: RED, borderRadius: 1 }} />
    </div>
  );
}

export default async function OgImage() {
  const fontData = await fetch(
    "https://github.com/notofonts/notofonts.github.io/raw/main/fonts/NotoSansEthiopic/hinted/ttf/NotoSansEthiopic-Bold.ttf",
    { cache: "force-cache" },
  ).then((r) => r.arrayBuffer());

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "64px 96px",
          background: "linear-gradient(115deg, #0B0D0C 0%, #14120A 55%, #1A1508 100%)",
          color: INK,
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 28 }}>
          <div style={{ transform: "scale(1.4)", display: "flex", marginRight: 26 }}>
            <Mark scale={1.4} />
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: 84, fontWeight: 700, letterSpacing: 10 }}>TATARI</div>
            <div style={{ fontSize: 52, color: GOLD, fontFamily: "Ethiopic", marginTop: 6 }}>ታታሪ</div>
          </div>
        </div>
        <div style={{ marginTop: 52, display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ fontSize: 44, fontWeight: 600, color: INK }}>Your skill is your strength.</div>
          <div style={{ fontSize: 36, color: GOLD, fontFamily: "Ethiopic" }}>ችሎታዎ ጥንካሬዎ ነው።</div>
        </div>
        <div style={{ marginTop: 44, display: "flex", alignItems: "center", gap: 14 }}>
          <div style={{ width: 210, height: 8, background: GOLD }} />
          <div style={{ width: 64, height: 8, background: GREEN }} />
          <div style={{ width: 44, height: 8, background: RED }} />
        </div>
        <div style={{ marginTop: 24, fontSize: 26, color: MUTED }}>
          Skilled-workforce &amp; services marketplace of Ethiopia · Addis Ababa
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [{ name: "Ethiopic", data: fontData, weight: 700, style: "normal" }],
    },
  );
}
