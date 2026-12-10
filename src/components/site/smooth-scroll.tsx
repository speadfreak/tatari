"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

/**
 * Lenis smooth scrolling — cinematic easing, disabled automatically for
 * users who prefer reduced motion or request low data.
 * The preloader pauses/resumes it via `tatari:scroll-lock` /
 * `tatari:scroll-unlock` events so the intro never scrolls mid-sequence.
 */
export function SmoothScroll() {
  const pathname = usePathname();

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (reduced || conn?.saveData) return;

    let lenis: { raf: (t: number) => void; destroy: () => void; stop: () => void; start: () => void } | null = null;
    let rafId = 0;
    let cancelled = false;

    (async () => {
      const Lenis = (await import("lenis")).default;
      if (cancelled) return;
      const instance = new Lenis({
        lerp: 0.09, // premium, slightly weighty glide
        smoothWheel: true,
        touchMultiplier: 1.35,
      });
      lenis = instance as unknown as { raf: (t: number) => void; destroy: () => void; stop: () => void; start: () => void };
      const raf = (time: number) => {
        instance.raf(time);
        rafId = requestAnimationFrame(raf);
      };
      rafId = requestAnimationFrame(raf);
      // If the preloader is currently locking scroll, pause immediately.
      if (document.documentElement.classList.contains("preloader-lock")) instance.stop();
    })();

    const lock = () => lenis?.stop();
    const unlock = () => lenis?.start();
    window.addEventListener("tatari:scroll-lock", lock);
    window.addEventListener("tatari:scroll-unlock", unlock);

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener("tatari:scroll-lock", lock);
      window.removeEventListener("tatari:scroll-unlock", unlock);
      lenis?.destroy();
    };
  }, []);

  // Reset scroll position on route change (Lenis keeps transform state)
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, [pathname]);

  return null;
}
