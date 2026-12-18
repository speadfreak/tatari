import { ImageResponse } from "next/og";

/**
 * Dynamic Open Graph image (1200×630) — generated from code, no binary asset
 * in the repo. Renders the v3 "Solar Orbit" brand mark (pure div geometry,
 * mirroring src/components/brand/logo.tsx) and the bilingual tagline.
 * Loads Noto Sans Ethiopic (TTF) at runtime so ታታሪ renders.
 */
export const runtime = "nodejs";
export const alt = "Tatari (ታታሪ) — Your skill is your strength. · ችሎታዎ ጥንካሬዎ ነው።";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const GOLD = "#D9A321"; // Imperial Gold
const GREEN = "#087A49"; // Ethiopian Green
const RED = "#C23F27"; // tibeb red
const INK = "#F4F1EA";
const MUTED = "#A9B0AB";

/* "Solar Orbit" mark built from divs (satori has no arbitrary SVG):
   5 rotated rays + half-disc sun + monumental crossbar + stem + tibeb
   ticks + an elliptical orbital ring drawn behind the monogram. */
function Mark({ scale = 1 }: { scale?: number }) {
  const u = (n: number) => `${n * scale}px`;
  /* ray centres = the centred ray rotated about the sun centre (32,20.5) */
  const rayCenters: Array<[number, number, number]> = [
    [32, 9.3, 0],
    [38.26, 11.22, 34],
    [25.74, 11.22, -34],
    [42.38, 16.3, 68],
    [21.62, 16.3, -68],
  ];
  const ray = (cx: number, cy: number, angle: number) => (
    <div
      key={`r${cx}-${cy}`}
      style={{
        position: "absolute",
        left: u(cx - 1.5),
        top: u(cy - 1.9),
        width: u(3),
        height: u(3.8),
        background: GOLD,
        ...(angle ? { transform: `rotate(${angle}deg)` } : {}),
      }}
    />
  );
  const box = (left: number, top: number, width: number, height: number, bg: string, extra: React.CSSProperties = {}) => (
    <div style={{ position: "absolute", left: u(left), top: u(top), width: u(width), height: u(height), background: bg, ...extra }} />
  );
  return (
    <div style={{ width: u(64), height: u(64), position: "relative", display: "flex" }}>
      {/* orbital ring — drawn first so the monogram sits in front of it */}
      <div
        style={{
          position: "absolute",
          left: u(32 - 14),
          top: u(38 - 4.8),
          width: u(28),
          height: u(9.6),
          border: `${Math.max(2, 1.5 * scale)}px solid ${GOLD}`,
          borderRadius: "50%",
          transform: "rotate(-14deg)",
          opacity: 0.75,
        }}
      />
      {rayCenters.map(([cx, cy, a]) => ray(cx, cy, a))}
      {/* half-disc sun rising on the horizon beam */}
      {box(25.5, 14, 13, 6.5, GOLD, { borderTopLeftRadius: u(13), borderTopRightRadius: u(13) })}
      {/* monumental T */}
      {box(11, 20.5, 42, 6.5, INK)}
      {box(28.5, 27, 7, 22, INK)}
      {/* tibeb base — green / gold / red */}
      {box(26.3, 51, 3.2, 2.6, GREEN)}
      {box(30.4, 51, 3.2, 2.6, GOLD)}
      {box(34.5, 51, 3.2, 2.6, RED)}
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
          background: "linear-gradient(115deg, #101114 0%, #131109 55%, #191407 100%)",
          color: INK,
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 30 }}>
          <div style={{ transform: "scale(1.4)", display: "flex", marginRight: 26 }}>
            <Mark scale={1.4} />
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: 84, fontWeight: 700, letterSpacing: 10 }}>TATARI</div>
            <div style={{ fontSize: 52, color: GOLD, fontFamily: "Ethiopic", marginTop: 6 }}>ታታሪ</div>
          </div>
        </div>
        <div style={{ marginTop: 24, fontSize: 24, letterSpacing: 14, color: MUTED }}>
          WORK. GROW. ACHIEVE.
        </div>
        <div style={{ marginTop: 44, display: "flex", flexDirection: "column", gap: 12 }}>
          {/* Official brand tagline — EN + አማርኛ (docs/BRAND_GUIDELINES.md) */}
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
