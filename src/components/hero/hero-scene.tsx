"use client";

import * as React from "react";
import {
  motion,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from "framer-motion";
import type { MotionTier } from "@/components/hero/quality";
import type { HeroMedia } from "@/lib/experience";
import { useT } from "@/lib/i18n";
import { useTheme } from "@/components/site/providers";
import { AddisSkyline, CranesMid, WorkerCrew, TibebRing } from "@/components/hero/silhouettes";
import { useScrollRecalc } from "@/components/hero/use-scroll-recalc";

/* ============================================================
   HeroScene — the layered, living scene about the Ethiopian
   working day. Option A (code-generated) is the default; Option B
   (licensed photo/video via HeroMediaLayer) upgrades on top and
   falls back here on error / Save-Data / slow networks.

   Performance contract:
   - only transform & opacity are animated
   - canvas atmosphere is lazy-imported after first paint and fully
     paused when off-screen or tab hidden (see atmosphere.tsx)
   - parallax springs settle fast; gyro is permission-gated on iOS
   - "low" tier = static gradient + one SVG layer, zero listeners
   ============================================================ */

const POINTER_FINE = "(pointer: fine)";

/* Theme-aware skies — the work-day metaphor renders in BOTH themes. The
   dark themes keep the smoky charcoal night cycle; light gets a warm-paper
   day cycle (the commit-b546eb8 light-mode promise, now applied to the
   scene itself so theme switching is complete, never partial). The
   dark-fill silhouette SVGs read as honest dark shapes on the bright sky. */
export const HERO_SKIES = {
  dawn: {
    dark: "bg-[radial-gradient(120%_62%_at_50%_100%,rgba(232,120,26,0.20),transparent_58%),linear-gradient(to_top,#13100a_2%,#0B0D0C_62%)]",
    light: "bg-[radial-gradient(120%_62%_at_50%_100%,rgba(232,163,23,0.18),transparent_58%),linear-gradient(to_top,#f3e2c2_2%,#f7f3ea_62%)]",
  },
  golden: {
    dark: "bg-[radial-gradient(130%_68%_at_50%_102%,rgba(240,166,26,0.30),transparent_64%),linear-gradient(to_top,#1a1206_0%,#0B0D0C_64%)]",
    light: "bg-[radial-gradient(130%_68%_at_50%_102%,rgba(240,166,26,0.26),transparent_64%),linear-gradient(to_top,#f2d9a4_0%,#f7f3ea_64%)]",
  },
  dusk: {
    dark: "bg-[radial-gradient(120%_58%_at_50%_100%,rgba(196,74,110,0.13),rgba(232,120,26,0.13)_42%,transparent_62%),linear-gradient(to_top,#0e0b12_0%,#0B0D0C_60%)]",
    light: "bg-[radial-gradient(120%_58%_at_50%_100%,rgba(196,74,110,0.10),rgba(232,120,26,0.12)_42%,transparent_62%),linear-gradient(to_top,#eddcd8_0%,#f7f3ea_60%)]",
  },
  low: {
    dark: "bg-[radial-gradient(120%_60%_at_50%_100%,rgba(232,120,26,0.16),transparent_58%),linear-gradient(to_top,#110d08_0%,#0B0D0C_58%)]",
    light: "bg-[radial-gradient(120%_60%_at_50%_100%,rgba(232,163,23,0.15),transparent_58%),linear-gradient(to_top,#f3e2c2_0%,#f7f3ea_58%)]",
  },
} as const;

const VIGNETTE = {
  dark: "bg-[radial-gradient(135%_135%_at_50%_36%,transparent_50%,rgba(0,0,0,0.5)_100%)]",
  light: "bg-[radial-gradient(135%_135%_at_50%_36%,transparent_55%,rgba(64,48,12,0.16)_100%)]",
  /* Photo mode: the photograph supplies its own depth — a 50% black edge
     wash on top of the scrim crushed it ("uploaded pic not applying").
     Half the strength keeps the composed smoky edge without hiding the
     skyline. */
  photoDark: "bg-[radial-gradient(135%_135%_at_50%_36%,transparent_55%,rgba(0,0,0,0.26)_100%)]",
  photoLight: "bg-[radial-gradient(135%_135%_at_50%_36%,transparent_58%,rgba(64,48,12,0.10)_100%)]",
} as const;

function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = React.useState(false);
  React.useEffect(() => {
    const mq = window.matchMedia(query);
    setMatches(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setMatches(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [query]);
  return matches;
}

/** Lazy-mounted canvas atmosphere (fog + embers), tier-gated. */
const LazyAtmosphere = React.lazy(() => import("@/components/hero/atmosphere"));

export function HeroScene({
  tier,
  cursorGlow,
  photoBackdrop = false,
}: {
  tier: MotionTier;
  cursorGlow: boolean;
  /** Photo mode: a licensed <HeroMedia /> photo renders BEHIND the scene
      (parent renders it first), so the sky gradients, drawn sun, skyline
      and cranes would fight the photograph — they are skipped here, while
      the SVG worker crew, canvas dust/embers, tibeb ring, god-rays and
      vignette stay alive ABOVE the photo. Falls back to the full drawn
      scene automatically when the parent unmounts the photo (Save-Data,
      load error). */
  photoBackdrop?: boolean;
}) {
  const pointerFine = useMediaQuery(POINTER_FINE);
  const enabled = tier !== "low";
  const rich = tier === "high" && pointerFine;
  const t = useT();
  const { theme } = useTheme();
  useScrollRecalc(); // re-measure scroll offsets after fonts/media settle the layout
  const isLight = theme === "light";
  const sky = (k: keyof typeof HERO_SKIES) => (isLight ? HERO_SKIES[k].light : HERO_SKIES[k].dark);

  /* --- Pointer / gyro parallax ---------------------------------- */
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const smx = useSpring(mx, { stiffness: 46, damping: 18, mass: 0.6 });
  const smy = useSpring(my, { stiffness: 46, damping: 18, mass: 0.6 });

  const farX = useTransform(smx, [-1, 1], [-8, 8]);
  const midX = useTransform(smx, [-1, 1], [-16, 16]);
  const nearX = useTransform(smx, [-1, 1], [-24, 24]);
  const nearY = useTransform(smy, [-1, 1], [-6, 6]);

  const [gyroState, setGyroState] = React.useState<"idle" | "needs-permission" | "on">("idle");
  const gyroCleanup = React.useRef<(() => void) | null>(null);

  const attachGyro = React.useCallback(() => {
    const onOrient = (e: DeviceOrientationEvent) => {
      if (e.gamma == null || e.beta == null) return;
      mx.set(Math.max(-1, Math.min(1, e.gamma / 38)));
      my.set(Math.max(-1, Math.min(1, (e.beta - 40) / 38)));
    };
    window.addEventListener("deviceorientation", onOrient);
    gyroCleanup.current = () => window.removeEventListener("deviceorientation", onOrient);
    setGyroState("on");
  }, [mx, my]);

  const requestGyro = React.useCallback(async () => {
    try {
      const DDE = window.DeviceOrientationEvent as unknown as {
        requestPermission?: () => Promise<"granted" | "denied">;
      };
      const res = await DDE.requestPermission?.();
      if (res === "granted") attachGyro();
      else setGyroState("idle");
    } catch {
      setGyroState("idle");
    }
  }, [attachGyro]);

  React.useEffect(() => {
    if (!enabled) return; // low tier: zero listeners
    if (pointerFine) {
      // Desktop path: mouse parallax.
      const onMove = (e: MouseEvent) => {
        mx.set((e.clientX / window.innerWidth - 0.5) * 2);
        my.set((e.clientY / window.innerHeight - 0.5) * 2);
      };
      window.addEventListener("mousemove", onMove, { passive: true });
      return () => window.removeEventListener("mousemove", onMove);
    }
    // Touch path: gyroscope parallax where permitted.
    if (!("DeviceOrientationEvent" in window)) return;
    const DDE = window.DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<"granted" | "denied">;
    };
    if (typeof DDE.requestPermission === "function") setGyroState("needs-permission");
    else attachGyro();
    return () => {
      gyroCleanup.current?.();
      gyroCleanup.current = null;
    };
  }, [enabled, pointerFine, mx, my, attachGyro]);

  /* --- Scroll storytelling: dawn → golden hour → dusk, sun climbs,
         camera pulls back, layers lag at depth ----------------------
         The scene owns its own wrapper ref — a parent's ref would not
         be hydrated when useScroll's effect runs. The un-transformed
         wrapper measures the hero section exactly. */
  const sceneRef = React.useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: sceneRef, offset: ["start start", "end start"] });
  const dawnOpacity = useTransform(scrollYProgress, [0, 0.4], [1, 0]);
  const goldenOpacity = useTransform(scrollYProgress, [0.05, 0.45, 0.75], [0, 1, 0]);
  const duskOpacity = useTransform(scrollYProgress, [0.5, 0.95], [0, 1]);
  const sunY = useTransform(scrollYProgress, [0, 1], [0, -170]);
  const sunGlow = useTransform(scrollYProgress, [0, 0.5, 1], [0.5, 0.9, 0.4]);
  const farLag = useTransform(scrollYProgress, [0, 1], [0, 46]);
  const midLag = useTransform(scrollYProgress, [0, 1], [0, 92]);
  const nearLag = useTransform(scrollYProgress, [0, 1], [0, 150]);
  const sceneScale = useTransform(scrollYProgress, [0, 1], [1, 0.94]);

  /* --- Lazy atmosphere after first paint -------------------------- */
  const [atmoOn, setAtmoOn] = React.useState(false);
  React.useEffect(() => {
    if (tier === "low") return;
    const w = window as unknown as {
      requestIdleCallback?: (cb: () => void) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    let id = 0;
    let timer = 0;
    if (w.requestIdleCallback) {
      id = w.requestIdleCallback(() => setAtmoOn(true));
    } else {
      timer = window.setTimeout(() => setAtmoOn(true), 1400);
    }
    return () => {
      if (w.cancelIdleCallback && id) w.cancelIdleCallback(id);
      window.clearTimeout(timer);
    };
  }, [tier]);

  /* --- Scene ready → preloader progress signal --------------------
     Set a flag first: the preloader registers its listener after this
     component's effect (bottom-up effect order) and would otherwise
     miss the event entirely. */
  React.useEffect(() => {
    (window as unknown as { __tatariHeroReady?: boolean }).__tatariHeroReady = true;
    window.dispatchEvent(new CustomEvent("tatari:hero-ready"));
  }, []);

  /* The measured wrapper always renders (both tiers) so useScroll's
     target ref is hydrated on every path — motion throws an invariant
     otherwise. */
  return (
    <>
      <div ref={sceneRef} className="absolute inset-0">
        {!enabled ? (
          /* LOW TIER — static layer + one SVG layer (the worker crew).
             In photo mode the background is the licensed photo, so the
             drawn sky gradient is skipped. */
          <div
            className={`absolute inset-0 overflow-hidden ${photoBackdrop ? "" : sky("low")}`}
            aria-hidden="true"
          >
            <div className="absolute inset-0" />
            <div className="absolute inset-x-0 bottom-0 h-[42%] opacity-90">
              <WorkerCrew className="h-full w-full" />
            </div>
            <div className={`absolute inset-0 ${isLight ? "bg-[radial-gradient(130%_130%_at_50%_38%,transparent_55%,rgba(64,48,12,0.14)_100%)]" : "bg-[radial-gradient(130%_130%_at_50%_38%,transparent_52%,rgba(0,0,0,0.42)_100%)]"}`} />
          </div>
        ) : (
          <motion.div className="absolute inset-0 overflow-hidden" aria-hidden="true" style={{ scale: sceneScale }}>
      {/* 1 — SKY: crossfading gradients tied to scroll (work-day metaphor).
          Skipped in photo mode — the licensed photo IS the sky; only the
          living layers (crew, dust, embers, ring, rays, vignette) draw. */}
      {!photoBackdrop && (
        <>
          <motion.div
            className={`absolute inset-0 ${sky("dawn")}`}
            style={{ opacity: dawnOpacity }}
          />
          <motion.div
            className={`absolute inset-0 ${sky("golden")}`}
            style={{ opacity: goldenOpacity }}
          />
          <motion.div
            className={`absolute inset-0 ${sky("dusk")}`}
            style={{ opacity: duskOpacity }}
          />

          {/* SUN — rises as you scroll (idle float on the inner disc) */}
          <motion.div
            className="absolute bottom-[16%] left-[16%] size-[24vmin]"
            style={{ y: sunY, opacity: sunGlow }}
          >
            <div className="sun-idle absolute inset-0 rounded-full bg-[radial-gradient(50%_50%_at_50%_50%,rgba(244,196,48,0.95),rgba(232,140,23,0.35)_55%,transparent_72%)] blur-[6px]" />
            <div className="absolute inset-[26%] rounded-full bg-[radial-gradient(50%_50%_at_50%_50%,rgba(252,214,110,0.9),rgba(232,163,23,0.25)_70%,transparent_78%)] blur-md" />
          </motion.div>
        </>
      )}

      {/* GOD RAYS + atmosphere fog/embers canvas */}
      <div className={`god-rays absolute inset-0 ${photoBackdrop ? "opacity-40" : ""}`} aria-hidden="true" />
      {atmoOn && (
        <React.Suspense fallback={null}>
          <LazyAtmosphere tier={tier === "high" ? "high" : "medium"} />
        </React.Suspense>
      )}

      {/* 2+3 — FAR/MID: Addis skyline + cranes (drawn scene only — they
          would fight the real photograph in photo mode). */}
      {!photoBackdrop && (
        <>
          <motion.div className="absolute inset-x-0 bottom-0 h-[44vh]" style={{ y: farLag }}>
            <motion.div
              className="absolute inset-x-[-3%] bottom-0 h-full opacity-70 will-change-transform"
              style={{ x: farX }}
            >
              <div className="skyline-drift h-full w-full">
                <AddisSkyline className="h-full w-full" />
              </div>
            </motion.div>
          </motion.div>

          <motion.div className="absolute inset-x-0 bottom-0 h-[52vh]" style={{ y: midLag }}>
            <motion.div className="absolute inset-x-[-2%] bottom-0 h-full opacity-90 will-change-transform" style={{ x: midX }}>
              <CranesMid className="h-full w-full" />
            </motion.div>
          </motion.div>
        </>
      )}

      {/* 4 — NEAR: worker silhouettes (idle breathing + lag) */}
      <motion.div className="absolute inset-x-0 bottom-0 h-[46vh]" style={{ y: nearLag }}>
        <motion.div className="absolute inset-x-[-2%] bottom-0 h-full will-change-transform" style={{ x: nearX, y: nearY }}>
          <WorkerCrew className="h-full w-full" />
        </motion.div>
      </motion.div>

      {/* 5 — TIBEB GEOMETRY RING behind the headline */}
      <div className="pointer-events-none absolute left-1/2 top-[38%] size-[min(74vmin,600px)] -translate-x-1/2 -translate-y-1/2 opacity-[0.07]">
        <div className="ring-spin size-full">
          <TibebRing className="size-full" />
        </div>
      </div>

      {/* 6 — VIGNETTE (half-strength in photo mode — see VIGNETTE.photo*) */}
      <div
        className={`pointer-events-none absolute inset-0 ${
          photoBackdrop
            ? isLight
              ? VIGNETTE.photoLight
              : VIGNETTE.photoDark
            : isLight
              ? VIGNETTE.light
              : VIGNETTE.dark
        }`}
      />

      {/* DESKTOP CURSOR GLOW — a soft gold light over the scene */}
      {rich && cursorGlow && <CursorGlow />}
          </motion.div>
        )}
      </div>

      {/* Gyroscope permission (iOS) — accessible sibling, not inside aria-hidden */}
      {gyroState === "needs-permission" && (
        <button
          type="button"
          onClick={requestGyro}
          className="absolute bottom-4 left-4 z-10 rounded-full border border-ink/25 bg-black/40 px-3 py-1.5 text-[11px] font-medium text-ink/80 backdrop-blur-sm transition-colors hover:border-gold hover:text-gold"
        >
          {t("hero.motionEnable")}
        </button>
      )}
    </>
  );
}

function CursorGlow() {
  const x = useMotionValue(-400);
  const y = useMotionValue(-400);
  const sx = useSpring(x, { stiffness: 120, damping: 22, mass: 0.4 });
  const sy = useSpring(y, { stiffness: 120, damping: 22, mass: 0.4 });
  React.useEffect(() => {
    const onMove = (e: MouseEvent) => {
      x.set(e.clientX);
      y.set(e.clientY);
    };
    window.addEventListener("mousemove", onMove, { passive: true });
    return () => window.removeEventListener("mousemove", onMove);
  }, [x, y]);
  // The glow is fixed-positioned (viewport coords) but fades with hero scroll.
  const { scrollYProgress } = useScroll();
  const glowOpacity = useTransform(scrollYProgress, [0, 0.3], [1, 0]);
  return (
    <motion.div className="pointer-events-none fixed inset-0 z-[5] overflow-hidden" style={{ opacity: glowOpacity }}>
      <motion.div
        className="absolute size-[520px] rounded-full bg-[radial-gradient(50%_50%_at_50%_50%,rgba(232,163,23,0.13),rgba(232,163,23,0.04)_45%,transparent_70%)] mix-blend-screen"
        style={{ x: sx, y: sy, translateX: "-50%", translateY: "-50%" }}
      />
    </motion.div>
  );
}

/* ---------- Option B upgrade slot: licensed video hero ----------
   Photo mode is handled by <HeroMedia /> (src/components/hero/hero-media.tsx),
   which renders BEHIND the drawn scene; video replaces the scene outright. */

export function HeroMediaLayer({
  media,
  onFail,
}: {
  media: HeroMedia;
  onFail: () => void;
}) {
  const [ready, setReady] = React.useState(false);
  const videoRef = React.useRef<HTMLVideoElement | null>(null);

  // Save-Data or very slow links: fall back to the code-generated scene.
  React.useEffect(() => {
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } })
      .connection;
    if (conn?.saveData || /(^|\-)2g$/.test(conn?.effectiveType ?? "")) onFail();
  }, [onFail]);

  // `canplay` can fire before hydration attaches the handler (poster or
  // cached bytes arrive early) — recover the lost event on mount, and
  // fall back honestly when the element already carries a media error.
  React.useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    if (el.readyState >= 3) setReady(true);
    if (el.error) onFail();
  }, [onFail]);

  return (
    <div className="absolute inset-0 overflow-hidden" aria-hidden="true">
      <video
        ref={videoRef}
        className={`cover-fade size-full object-cover transition-opacity duration-700 ${ready ? "opacity-80" : "opacity-0"}`}
        autoPlay
        muted
        loop
        playsInline
        preload="metadata"
        poster={media.poster || undefined}
        onCanPlay={() => setReady(true)}
        onError={onFail}
      >
        <source src={media.url} />
      </video>
      {/* readability + brand cohesion over media (theme-aware fade) */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(to top, color-mix(in srgb, var(--bg) 95%, transparent) 4%, transparent 58%)",
        }}
      />
      {/* honest attribution */}
      <p className="absolute bottom-3 right-4 z-10 text-[10px] text-ink/50">
        {media.credit} · {media.license}
      </p>
    </div>
  );
}


