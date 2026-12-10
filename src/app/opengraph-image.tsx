import { ImageResponse } from "next/og";

/**
 * Dynamic Open Graph image (1200×630) — generated from code, no binary asset
 * in the repo. Loads Noto Sans Ethiopic (TTF) at runtime so ታታሪ renders.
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
        <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
          <div
            style={{
              width: 96,
              height: 96,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              border: `4px solid ${GOLD}`,
              transform: "rotate(45deg)",
              borderRadius: 8,
              marginRight: 20,
            }}
          >
            <div style={{ width: 52, height: 52, border: `3px solid ${GREEN}`, borderRadius: 4 }} />
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: 84, fontWeight: 700, letterSpacing: 6 }}>TATARI</div>
            <div style={{ fontSize: 52, color: GOLD, fontFamily: "Ethiopic" }}>ታታሪ</div>
          </div>
        </div>
        <div style={{ marginTop: 48, display: "flex", flexDirection: "column", gap: 12 }}>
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
