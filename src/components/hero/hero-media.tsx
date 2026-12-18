"use client";

import * as React from "react";
import type { HeroMedia } from "@/lib/experience";

/**
 * <HeroMedia /> — photo mode of the cinematic hero (Option B upgrade).
 *
 * A licensed photograph sits BEHIND the code-generated scene: the SVG
 * worker crew, canvas dust/embers, tibeb ring and vignette (rendered by
 * HeroScene with photoBackdrop) all draw above this layer, so the brand's
 * living scene stays alive over real footage of Ethiopian workers.
 *
 * Contract implemented here:
 *  - Ken Burns slow zoom 1.00 → 1.08 over 20s (globals.css `.ken-burns`),
 *    disabled globally under prefers-reduced-motion.
 *  - <picture>: AVIF + WebP at 1920w/1080w for landscape, a separate
 *    9:16 portrait crop for phones (<= 640px), one universal fallback
 *    raster on <img>.
 *  - Blur placeholder: a ~32px WebP data URI stretched + blurred behind
 *    the image so the LCP paint is never a blank box; the real photo
 *    fades in over it.
 *  - fetchpriority="high" + loading="eager" — the hero photo IS the LCP.
 *  - Dark smoky scrim: charcoal 45% at the top → 72% at the bottom
 *    (theme-aware via --hero-scrim-* vars) — deliberately NOT a 75→90%
 *    wash anymore: that crushed dark photographs (an Addis night skyline
 *    reads as a black screen) into invisibility. AA for the copy is kept
 *    by the localized reading patch behind the text column plus the
 *    .hero-copy-shield text halo on the hero copy itself.
 *  - Warm amber glow at the horizon and film grain stay on top.
 *  - Text contrast: scrim guarantees AA for hero copy in every theme.
 *  - Save-Data / slow 2g: the layer reports failure and the parent falls
 *    back to the code-generated scene; `prefers-reduced-data: reduce`
 *    hides the layer in CSS too (globals.css).
 *  - Honest attribution: photographer + license printed on the hero.
 */
export function HeroMedia({
  media,
  onFail,
}: {
  media: HeroMedia;
  onFail: () => void;
}) {
  const [ready, setReady] = React.useState(false);
  const imgRef = React.useRef<HTMLImageElement | null>(null);

  // Save-Data or a very slow link: hand the hero back to the code scene.
  React.useEffect(() => {
    const conn = (
      navigator as Navigator & {
        connection?: { saveData?: boolean; effectiveType?: string };
      }
    ).connection;
    if (conn?.saveData || /(^|\-)2g$/.test(conn?.effectiveType ?? "")) {
      onFail();
    }
  }, [onFail]);

  // The photo ships in the SSR HTML with fetchpriority=high and is far
  // smaller than the JS bundle — on phone networks it can finish BEFORE
  // hydration attaches React's onLoad. The `load` event is then lost, and
  // the photo would sit at opacity-0 forever (reported as "uploaded pic
  // not applying to the background"). Recover the state on mount: an
  // image that is complete with pixels is ready; complete without pixels
  // means it failed — fall back to the scene honestly.
  React.useEffect(() => {
    const el = imgRef.current;
    if (!el?.complete) return;
    if (el.naturalWidth > 0) setReady(true);
    else onFail();
  }, [onFail]);

  const hasPortrait = Boolean(media.portraitAvif || media.portraitWebp || media.portraitUrl);

  return (
    <div className="absolute inset-0 overflow-hidden" data-hero-media aria-hidden="true">
      {/* Ken Burns wrapper — the photo and its blur placeholder zoom
          together; scrim/glow/grain/attribution stay stable above it. */}
      <div className="ken-burns absolute inset-0 will-change-transform" style={{ transformOrigin: "50% 62%" }}>
        {/* Blur placeholder (instant paint, no blank LCP box) */}
        {media.blur ? (
          <div
            className="absolute inset-0 scale-110 bg-cover bg-center blur-md"
            style={{ backgroundImage: `url("${media.blur}")` }}
          />
        ) : null}

        <picture>
          {hasPortrait ? (
            <>
              {media.portraitAvif ? (
                <source media="(max-width: 640px)" type="image/avif" srcSet={media.portraitAvif} />
              ) : null}
              {media.portraitWebp ? (
                <source media="(max-width: 640px)" type="image/webp" srcSet={media.portraitWebp} />
              ) : null}
            </>
          ) : null}
          {media.avif ? <source type="image/avif" srcSet={media.avif} sizes="100vw" /> : null}
          {media.webp ? <source type="image/webp" srcSet={media.webp} sizes="100vw" /> : null}
          <img
            ref={imgRef}
            src={media.url}
            alt=""
            fetchPriority="high"
            loading="eager"
            decoding="async"
            draggable={false}
            onLoad={() => setReady(true)}
            onError={onFail}
            className={`size-full object-cover brightness-110 saturate-110 transition-opacity duration-700 ${ready ? "opacity-100" : "opacity-0"}`}
          />
        </picture>
      </div>

      {/* Dark smoky scrim — charcoal 45% top → 72% bottom (theme-aware).
          Light enough that the photograph actually shows; the copy keeps
          AA via the reading patch + text halo below. */}
      <div
        className="absolute inset-0"
        style={{
          background: "linear-gradient(to bottom, var(--hero-scrim-top) 0%, var(--hero-scrim-mid) 52%, var(--hero-scrim-bottom) 100%)",
        }}
      />

      {/* Reading patch — a soft, borderless charcoal veil ONLY behind the
          text column (head-to-subtitle zone), so worst-case bright spots
          of the photo behind a glyph still clear AA. The rest of the photo
          stays untouched and visible. Theme-aware: light mode patches with
          warm paper so its dark ink keeps contrast. */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(58% 46% at 50% 44%, var(--hero-patch) 0%, transparent 78%)",
        }}
      />

      {/* Warm amber glow at the horizon — ties the photo to Girder Sunrise. */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(62% 44% at 50% 90%, rgba(232,150,26,0.30) 0%, rgba(232,120,23,0.13) 46%, transparent 74%)",
          mixBlendMode: "screen",
        }}
      />

      {/* Film grain — static fractal noise, overlay-blended (reduced-motion
          safe: no animation, pure texture). */}
      <div className="hero-grain absolute inset-0" aria-hidden="true" />

      {/* Honest attribution — required for the license, mirrored in
          docs/MEDIA_CREDITS.md. */}
      <p className="absolute bottom-3 right-4 z-10 text-[10px] leading-tight text-ink/70 [text-shadow:0_1px_2px_rgba(0,0,0,0.4)]" title={media.sourceUrl}>
        {media.credit} · {media.license}
      </p>
    </div>
  );
}
