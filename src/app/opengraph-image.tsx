import { ImageResponse } from "next/og";

/**
 * Dynamic Open Graph image (1200×630) — generated from code, no binary asset
 * in the repo. Renders the "Rising Beam" brand mark (pure div geometry,
 * identical to src/components/brand/logo.tsx Concept 1) and the bilingual
 * tagline. Loads Noto Sans Ethiopic (TTF) at runtime so ታታሪ renders.
 */
export const runtime = "nodejs";
export const alt = "Tatari (ታታሪ) — Your skill is your treasure. · ችሎታዎ ሀብትዎ ነው።";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const GOLD = "#E8A317";
const GREEN = "#1E9E5A";
const RED = "#D64A2F";
const INK = "#F4F1EA";
const MUTED = "#A9B0AB";

/* "Girder Sunrise" mark built from divs (satori has no arbitrary SVG):
   5 rotated rays + stepped half-disc (dome + tier) + chamfer-free girder
   + base flange + green/gold/red foundation stripe. Mirrors
   src/components/brand/logo.tsx Concept 4. */
function Mark({ scale = 1 }: { scale?: number }) {
  const u = (n: number) => `${n * scale}px`;
  const ray = (cx: number, cy: number, angle: number) => (
    <div
      key={`${cx}-${cy}`}
      style={{
        position: "absolute",
        left: u(cx - 1.5),
        top: u(cy - 2),
        width: u(3),
        height: u(4),
        background: GOLD,
        ...(angle ? { transform: `rotate(${angle}deg)` } : {}),
      }}
    />
  );
  /* ray centres = the centred ray rotated about the sun centre (32,18) */
  const rayCenters: Array<[number, number, number]> = [
    [32, 6.6, 0],
    [37.7, 8.13, 30],
    [26.3, 8.13, -30],
    [41.87, 12.3, 60],
    [22.13, 12.3, -60],
  ];
  const box = (left: number, top: number, width: number, height: number, bg: string, extra: React.CSSProperties = {}) => (
    <div style={{ position: "absolute", left: u(left), top: u(top), width: u(width), height: u(height), background: bg, ...extra }} />
  );
  return (
    <div style={{ width: u(64), height: u(64), position: "relative", display: "flex" }}>
      {rayCenters.map(([cx, cy, a]) => ray(cx, cy, a))}
      {/* stepped half-disc — dome + tier */}
      {box(25, 11, 14, 7, GOLD, { borderTopLeftRadius: u(7), borderTopRightRadius: u(7) })}
      {box(22, 18, 20, 4, GOLD)}
      {/* stem (web) */}
      {box(27, 22, 10, 27, INK)}
      {/* base flange */}
      {box(19, 49, 26, 7, INK)}
      {/* crossbar (chamfers omitted — satori-safe rect) */}
      {box(7, 22, 50, 9, INK)}
      {/* foundation stripe — green / gold / red */}
      {box(10, 59, 14.5, 2, GREEN)}
      {box(24.5, 59, 15, 2, GOLD)}
      {box(39.5, 59, 14.5, 2, RED)}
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
          {/* Official brand tagline — EN + አማርኛ (docs/BRAND_GUIDELINES.md) */}
          <div style={{ fontSize: 44, fontWeight: 600, color: INK }}>Your skill is your treasure.</div>
          <div style={{ fontSize: 36, color: GOLD, fontFamily: "Ethiopic" }}>ችሎታዎ ሀብትዎ ነው።</div>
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
