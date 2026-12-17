"use client";

import * as React from "react";
import { ImageOff, ImageIcon, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { HeroMedia } from "@/lib/experience";

/**
 * Super Admin hero-media fields (Experience settings).
 *
 * The "bg pics link" setting, upgraded: every field is prefilled from the
 * stored override, the URL is live-previewed with an honest
 * loading / loads-OK / failed-to-load state BEFORE saving, and the
 * optional responsive variant fields (AVIF/WebP srcsets, phone crop,
 * source page) are documented inline. Credit + license stay required —
 * the server refuses media that cannot be attributed.
 */
export function HeroMediaFields({ stored }: { stored: HeroMedia | null }) {
  const [url, setUrl] = React.useState(stored?.url ?? "");
  const [state, setState] = React.useState<"idle" | "loading" | "ok" | "error">("idle");

  // Re-verify whenever the URL changes; data URIs and site-relative paths
  // are valid here (the bundled pack uses /hero/... paths).
  React.useEffect(() => {
    const trimmed = url.trim();
    if (!trimmed) {
      setState("idle");
      return;
    }
    if (!/^(https?:\/\/|\/)/i.test(trimmed)) {
      setState("error");
      return;
    }
    setState("loading");
    let cancelled = false;
    const img = new Image();
    const done = (s: "ok" | "error") => {
      if (!cancelled) setState(s);
    };
    img.onload = () => done("ok");
    img.onerror = () => done("error");
    img.src = trimmed;
    return () => {
      cancelled = true;
      img.onload = null;
      img.onerror = null;
    };
  }, [url]);

  return (
    <div className="grid gap-4 sm:col-span-2">
      {/* Live preview with honest load state */}
      <div className="overflow-hidden rounded-2xl border border-line bg-surface-2">
        <div className="relative aspect-video w-full">
          {url.trim() && state !== "error" ? (
            // Plain <img> intentionally — this is an admin preview of exactly
            // what the URL serves, not the optimized hero pipeline.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={url.trim()}
              alt="Hero media preview"
              className={cn(
                "size-full object-cover transition-opacity duration-300",
                state === "ok" ? "opacity-100" : "opacity-0",
              )}
            />
          ) : (
            <div className="flex size-full flex-col items-center justify-center gap-2 text-muted">
              <ImageIcon className="size-6" aria-hidden="true" />
              <p className="text-xs">
                {state === "error"
                  ? "This URL does not look like an image link (use https://… or a /path on this site)."
                  : "Paste an image or video URL below to preview it here."}
              </p>
            </div>
          )}
          {state === "loading" && (
            <div className="absolute inset-0 flex items-center justify-center gap-2 text-xs text-muted">
              <Loader2 className="size-4 animate-spin" aria-hidden="true" /> loading preview…
            </div>
          )}
        </div>
        <div className="flex items-center gap-2 border-t border-line px-3 py-2 text-xs">
          {state === "ok" && (
            <span className="inline-flex items-center gap-1.5 font-medium text-green">
              <ImageIcon className="size-3.5" aria-hidden="true" /> loads OK
            </span>
          )}
          {state === "error" && (
            <span className="inline-flex items-center gap-1.5 font-medium text-red">
              <ImageOff className="size-3.5" aria-hidden="true" /> failed to load
            </span>
          )}
          {state === "loading" && <span className="text-muted">checking…</span>}
          {state === "idle" && <span className="text-muted">no URL yet — the bundled licensed pack is used</span>}
          <span className="ms-auto text-muted">preview checks the exact URL you are saving</span>
        </div>
      </div>

      <label className="block text-sm">
        <span className="mb-1.5 block font-medium">Hero media URL (only for photo/video modes)</span>
        <input
          name="hero_media_url"
          type="text"
          inputMode="url"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://… or /hero/hero-1080.webp"
          className="h-11 w-full rounded-xl border border-line bg-surface px-4 text-sm"
        />
      </label>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm">
          <span className="mb-1.5 block font-medium">Poster image URL (video mode)</span>
          <input
            name="hero_media_poster"
            type="text"
            defaultValue={stored?.poster ?? ""}
            className="h-11 w-full rounded-xl border border-line bg-surface px-4 text-sm"
          />
        </label>
        <label className="block text-sm">
          <span className="mb-1.5 block font-medium">Source page URL (provenance)</span>
          <input
            name="hero_media_source"
            type="text"
            defaultValue={stored?.sourceUrl ?? ""}
            placeholder="https://… (page where the asset is licensed)"
            className="h-11 w-full rounded-xl border border-line bg-surface px-4 text-sm"
          />
        </label>
        <label className="block text-sm">
          <span className="mb-1.5 block font-medium">Credit (required for any media)</span>
          <input
            name="hero_media_credit"
            defaultValue={stored?.credit ?? ""}
            placeholder="Photographer / videographer"
            className="h-11 w-full rounded-xl border border-line bg-surface px-4 text-sm"
          />
        </label>
        <label className="block text-sm">
          <span className="mb-1.5 block font-medium">License (required for any media)</span>
          <input
            name="hero_media_license"
            defaultValue={stored?.license ?? ""}
            placeholder="e.g. CC BY-SA 4.0 / Pexels License / own footage"
            className="h-11 w-full rounded-xl border border-line bg-surface px-4 text-sm"
          />
        </label>
      </div>

      <details className="rounded-xl border border-line bg-surface-2/60 px-4 py-3">
        <summary className="cursor-pointer text-sm font-medium text-muted">
          Responsive variants (optional — the bundled pack sets these for you)
        </summary>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          <label className="block text-xs">
            <span className="mb-1.5 block font-medium text-ink">AVIF srcset</span>
            <input
              name="hero_media_avif"
              defaultValue={stored?.avif ?? ""}
              placeholder="/hero/hero-1920.avif 1920w, /hero/hero-1080.avif 1080w"
              className="h-11 w-full rounded-xl border border-line bg-surface px-4 font-mono text-xs"
            />
          </label>
          <label className="block text-xs">
            <span className="mb-1.5 block font-medium text-ink">WebP srcset</span>
            <input
              name="hero_media_webp"
              defaultValue={stored?.webp ?? ""}
              placeholder="/hero/hero-1920.webp 1920w, /hero/hero-1080.webp 1080w"
              className="h-11 w-full rounded-xl border border-line bg-surface px-4 font-mono text-xs"
            />
          </label>
          <label className="block text-xs sm:col-span-2">
            <span className="mb-1.5 block font-medium text-ink">Phone crop URL (portrait band, ≤640px)</span>
            <input
              name="hero_media_portrait"
              defaultValue={stored?.portraitUrl ?? ""}
              placeholder="/hero/hero-portrait-828.webp"
              className="h-11 w-full rounded-xl border border-line bg-surface px-4 font-mono text-xs"
            />
          </label>
        </div>
        <p className="mt-3 text-xs leading-relaxed text-muted">
          Without variants the single URL still works — phones get the landscape image cropped by
          object-cover. With them the hero serves AVIF/WebP at the right size, a separate phone crop and
          (bundled pack only) an instant blur placeholder.
        </p>
      </details>
    </div>
  );
}
