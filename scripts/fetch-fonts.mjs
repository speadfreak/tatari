/**
 * Prebuild font fetcher — self-hosts Tatari's fonts.
 * Resolves the latest subset URLs from the Google Fonts CSS API at build
 * time (version-proof), downloads the variable woff2 files into public/fonts,
 * and serves them from our own origin. Files are NOT committed to git.
 * On failure: exits 0 — the CSS font stack falls back gracefully.
 */
import { mkdirSync, writeFileSync, existsSync, statSync } from "node:fs";
import { join } from "node:path";

const FDIR = join(process.cwd(), "public", "fonts");
mkdirSync(FDIR, { recursive: true });
const UA =
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36";

// family css2 query -> [file target, subset matcher] (largest match wins = the full subset file)
const FAMILIES = [
  {
    css: "https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&display=swap",
    targets: [{ dest: "space-grotesk-latin.woff2", contains: "latin", exclude: "ext" }],
  },
  {
    css: "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&display=swap",
    targets: [{ dest: "inter-latin.woff2", contains: "latin", exclude: "ext" }],
  },
  {
    css: "https://fonts.googleapis.com/css2?family=Noto+Sans+Ethiopic:wght@400;600;700&display=swap",
    targets: [
      { dest: "noto-ethiopic-ethiopic.woff2", contains: "ethiopic", exclude: null },
      { dest: "noto-ethiopic-latin.woff2", contains: "latin", exclude: "ext" },
    ],
  },
];

// Fallbacks (pinned) in case the CSS API is unreachable — updated periodically.
const PINNED = {
  "space-grotesk-latin.woff2": "https://fonts.gstatic.com/s/spacegrotesk/v21/V8mDoQDjQSkFtoMM3T6r8E7mPbF4Cw.woff2",
  "inter-latin.woff2": "https://fonts.gstatic.com/s/inter/v18/UcC73FwrK3iLTeHuS_nVMrMxCp50SjIa1ZL7.woff2",
  "noto-ethiopic-ethiopic.woff2": "https://fonts.gstatic.com/s/notosansethiopic/v50/7cHAv50vjIepfJVOZZgcpQ5B9FBTH9KGNfhSTgtoow1KVnIv4gckut2Q.woff2",
  "noto-ethiopic-latin.woff2": "https://fonts.gstatic.com/s/notosansethiopic/v50/7cHAv50vjIepfJVOZZgcpQ5B9FBTH9KGNfhSTgtoow1KVnIv4hYkug.woff2",
};

async function fetchText(url, tries = 2) {
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch(url, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(20_000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.text();
    } catch {
      await new Promise((r) => setTimeout(r, 1200));
    }
  }
  return null;
}

async function download(url, dest, tries = 3) {
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(25_000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.byteLength < 1000) throw new Error("file too small");
      writeFileSync(dest, buf);
      console.log(`✓ ${dest.split("/").pop()} (${(buf.byteLength / 1024).toFixed(0)} KB)`);
      return true;
    } catch (e) {
      console.warn(`  retry ${i + 1}: ${e.message}`);
      await new Promise((r) => setTimeout(r, 1500));
    }
  }
  return false;
}

let ok = 0;
let total = 0;

for (const fam of FAMILIES) {
  const css = await fetchText(fam.css);
  for (const target of fam.targets) {
    total++;
    const dest = join(FDIR, target.dest);
    if (existsSync(dest) && statSync(dest).size > 1000) {
      ok++;
      console.log(`• ${target.dest} already present`);
      continue;
    }
    let url = null;
    if (css) {
      // pick the woff2 url whose preceding subset comment matches
      const blocks = css.split("@font-face");
      const candidates = [];
      for (const b of blocks) {
        const m = b.match(/\/\*\s*([a-z-]+)\s*\*\/[\s\S]*?url\((https:\/\/[^)]+\.woff2)\)/);
        if (m) candidates.push({ subset: m[1], url: m[2] });
      }
      const match = candidates.find(
        (c) =>
          c.subset.includes(target.contains) &&
          (!target.exclude || !c.subset.includes(target.exclude)),
      );
      if (match) url = match.url;
    }
    if (!url) url = PINNED[target.dest];
    if (url && (await download(url, dest))) ok++;
  }
}

if (ok < total) {
  console.warn(`⚠ ${total - ok}/${total} font(s) unavailable — CSS fallback stacks apply. Build continues.`);
} else {
  console.log(`✓ all ${total} fonts self-hosted`);
}
process.exit(0);
