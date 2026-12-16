"use client";

import * as React from "react";

/**
 * Scroll-offset recalculation for pinned scroll stories (day sequence,
 * hero scene).
 *
 * framer-motion's useScroll({ target }) caches the target's document offset
 * when the effect first runs. On phones the layout above the story still
 * shifts for a while after that moment (web fonts swapping in, hero media
 * mounting, the install card appearing), so the cached offset drifts by
 * hundreds of pixels and every beat maps to the wrong scroll window — the
 * classic "the pinned section never changes / changes only partly" bug.
 * The fix: nudge framer's re-measure (it listens for resize) whenever the
 * layout settles — fonts ready, window load, and any body height change.
 */
export function useScrollRecalc(): void {
  React.useEffect(() => {
    const recalc = () => window.dispatchEvent(new Event("resize"));
    document.fonts?.ready?.then(recalc).catch(() => undefined);
    window.addEventListener("load", recalc, { once: true });
    const timers = [setTimeout(recalc, 250), setTimeout(recalc, 1200), setTimeout(recalc, 3000)];
    let raf = 0;
    let last = document.body.offsetHeight;
    const ro = new ResizeObserver(() => {
      const h = document.body.offsetHeight;
      if (h !== last) {
        last = h;
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(recalc);
      }
    });
    ro.observe(document.body);
    return () => {
      window.removeEventListener("load", recalc);
      timers.forEach(clearTimeout);
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, []);
}
