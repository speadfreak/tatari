"use client";

import * as React from "react";

/* ============================================================
   Atmosphere canvas — drifting smoke/dust fog + rising gold embers.

   Performance contract:
   - dynamically imported after first paint (never blocks LCP)
   - particle counts capped by quality tier (high/medium/low)
   - fully paused when the hero is off-screen (IntersectionObserver)
     or the tab is hidden (visibilitychange)
   - DPR capped at 1.5, all drawing is cheap (radial gradients + rects)
   - "low" tier never mounts this component at all
   ============================================================ */

export type AtmosphereTier = "high" | "medium";

type Ember = { x: number; y: number; vy: number; drift: number; phase: number; size: number; alpha: number };
type Blob = { x: number; y: number; r: number; vx: number; vy: number; hue: number };

const CONFIG = {
  high: { embers: 52, blobs: 7, dpr: 1.5 },
  medium: { embers: 26, blobs: 4, dpr: 1.25 },
} as const;

export default function Atmosphere({ tier }: { tier: AtmosphereTier }) {
  const canvasRef = React.useRef<HTMLCanvasElement>(null);

  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const cfg = CONFIG[tier];
    let raf = 0;
    let running = false;
    let inView = true;
    let visible = !document.hidden;
    let w = 0;
    let h = 0;

    const dpr = Math.min(window.devicePixelRatio || 1, cfg.dpr);

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      w = rect.width;
      h = rect.height;
      canvas.width = Math.max(1, Math.round(w * dpr));
      canvas.height = Math.max(1, Math.round(h * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const rand = (a: number, b: number) => a + Math.random() * (b - a);

    const embers: Ember[] = Array.from({ length: cfg.embers }, () => ({
      x: rand(0, w),
      y: rand(0, h),
      vy: rand(9, 26),
      drift: rand(6, 18),
      phase: rand(0, Math.PI * 2),
      size: rand(0.8, 2.4),
      alpha: rand(0.25, 0.85),
    }));

    const blobs: Blob[] = Array.from({ length: cfg.blobs }, (_, i) => ({
      x: rand(-0.1, 1.1),
      y: rand(0.35, 1.05),
      r: rand(0.22, 0.42),
      vx: rand(0.006, 0.016) * (i % 2 === 0 ? 1 : -1),
      vy: rand(-0.004, 0.004),
      hue: Math.random() > 0.5 ? 1 : 0,
    }));

    let last = performance.now();

    const draw = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      ctx.clearRect(0, 0, w, h);

      // Drifting fog blobs — soft radial gradients, additive-ish.
      ctx.globalCompositeOperation = "source-over";
      for (const b of blobs) {
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        if (b.x > 1.25) b.x = -0.25;
        if (b.x < -0.3) b.x = 1.2;
        const cx = b.x * w;
        const cy = b.y * h;
        const r = b.r * Math.max(w, 900);
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
        if (b.hue === 1) {
          g.addColorStop(0, "rgba(232, 163, 23, 0.035)");
          g.addColorStop(1, "rgba(232, 163, 23, 0)");
        } else {
          g.addColorStop(0, "rgba(148, 166, 158, 0.045)");
          g.addColorStop(1, "rgba(148, 166, 158, 0)");
        }
        ctx.fillStyle = g;
        ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
      }

      // Rising gold embers with sinusoidal drift and flicker.
      const t = now / 1000;
      ctx.globalCompositeOperation = "lighter";
      for (const e of embers) {
        e.y -= e.vy * dt;
        if (e.y < -8) {
          e.y = h + rand(4, 40);
          e.x = rand(0, w);
        }
        const x = e.x + Math.sin(t * 0.7 + e.phase) * e.drift;
        const flicker = 0.62 + 0.38 * Math.sin(t * 2.2 + e.phase * 3.1);
        const a = e.alpha * flicker;
        ctx.fillStyle = `rgba(240, 182, 66, ${a.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(x, e.y, e.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalCompositeOperation = "source-over";

      raf = requestAnimationFrame(draw);
    };

    const start = () => {
      if (!running && inView && visible) {
        running = true;
        last = performance.now();
        raf = requestAnimationFrame(draw);
      }
    };
    const stop = () => {
      if (running) {
        running = false;
        cancelAnimationFrame(raf);
      }
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting;
        if (inView && visible) start();
        else stop();
      },
      { rootMargin: "120px" },
    );
    io.observe(canvas);

    const onVis = () => {
      visible = !document.hidden;
      if (visible && inView) start();
      else stop();
    };
    document.addEventListener("visibilitychange", onVis);

    const onResize = () => resize();
    window.addEventListener("resize", onResize);

    start();

    return () => {
      stop();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("resize", onResize);
    };
  }, [tier]);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none absolute inset-0 h-full w-full"
      aria-hidden="true"
    />
  );
}
