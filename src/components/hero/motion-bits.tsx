"use client";

import * as React from "react";
import Link from "next/link";
import {
  motion,
  animate,
  useMotionValue,
  useMotionTemplate,
  useSpring,
  useInView,
  type Variants,
} from "framer-motion";
import { buttonVariants } from "@/components/ui/primitives";

/* ============================================================
   Motion primitives shared by the cinematic experience.
   Only transform & opacity are ever animated.
   ============================================================ */

/* ---------- Split-text reveal (per word, mask rise) ---------- */

export function SplitWords({
  text,
  active,
  className,
  wordClassName,
  delay = 0,
  stagger = 0.09,
  shimmer = false,
}: {
  text: string;
  active: boolean;
  className?: string;
  wordClassName?: string;
  delay?: number;
  stagger?: number;
  shimmer?: boolean;
}) {
  const words = React.useMemo(() => text.split(/\s+/).filter(Boolean), [text]);
  return (
    <span className={className}>
      {words.map((w, i) => (
        <span key={`${w}-${i}`} className="inline-block overflow-hidden align-bottom pb-[0.14em] -mb-[0.14em]">
          <motion.span
            className={`inline-block will-change-transform ${wordClassName ?? ""}`}
            initial={false}
            animate={active ? { y: "0%", opacity: 1 } : { y: "118%", opacity: 0 }}
            transition={{ duration: 0.72, delay: delay + i * stagger, ease: [0.16, 1, 0.3, 1] }}
          >
            {w}
          </motion.span>
          {i < words.length - 1 ? <span className="inline-block">&nbsp;</span> : null}
        </span>
      ))}
      {shimmer && (
        <motion.span
          aria-hidden="true"
          className="shimmer-sweep pointer-events-none absolute inset-0 overflow-hidden"
          initial={false}
          animate={active ? { opacity: 1 } : { opacity: 0 }}
          transition={{ delay: 1.1, duration: 0.3 }}
        >
          <span className="shimmer-bar" />
        </motion.span>
      )}
    </span>
  );
}

/* ---------- Magnetic CTA with glow-follow and ripple ---------- */

type Ripple = { id: number; x: number; y: number };

export function MagneticLink({
  href,
  children,
  className,
  variant = "gold",
  size = "lg",
  pulse = false,
}: {
  href: string;
  children: React.ReactNode;
  className?: string;
  variant?: "gold" | "outline" | "ghost" | "dark" | "green" | "danger";
  size?: "sm" | "default" | "lg" | "icon";
  pulse?: boolean;
}) {
  const wrapRef = React.useRef<HTMLDivElement>(null);
  const [finePointer, setFinePointer] = React.useState(false);
  const [ripples, setRipples] = React.useState<Ripple[]>([]);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const gx = useMotionValue(50);
  const gy = useMotionValue(50);
  const sx = useSpring(x, { stiffness: 190, damping: 15, mass: 0.4 });
  const sy = useSpring(y, { stiffness: 190, damping: 15, mass: 0.4 });
  const glowGradient = useMotionTemplate`radial-gradient(90px 60px at ${gx}% ${gy}%, rgba(255,232,170,0.35), transparent 70%)`;

  React.useEffect(() => {
    setFinePointer(window.matchMedia("(pointer: fine)").matches);
  }, []);

  const onMove = (e: React.MouseEvent) => {
    const rect = wrapRef.current?.getBoundingClientRect();
    if (!rect) return;
    const dx = (e.clientX - (rect.left + rect.width / 2)) / rect.width;
    const dy = (e.clientY - (rect.top + rect.height / 2)) / rect.height;
    x.set(Math.max(-1, Math.min(1, dx)) * 9);
    y.set(Math.max(-1, Math.min(1, dy)) * 7);
    gx.set(((e.clientX - rect.left) / rect.width) * 100);
    gy.set(((e.clientY - rect.top) / rect.height) * 100);
  };
  const onLeave = () => {
    x.set(0);
    y.set(0);
    gx.set(50);
    gy.set(50);
  };
  const addRipple = (e: React.MouseEvent) => {
    const rect = wrapRef.current?.getBoundingClientRect();
    if (!rect) return;
    const id = Date.now() + Math.random();
    setRipples((r) => [...r, { id, x: e.clientX - rect.left, y: e.clientY - rect.top }]);
    window.setTimeout(() => setRipples((r) => r.filter((rp) => rp.id !== id)), 700);
  };

  const link = (
    <Link
      href={href}
      className={`${buttonVariants({ variant, size })} relative overflow-hidden ${className ?? ""}`}
      onPointerDown={addRipple}
    >
      {/* glow follows the cursor (desktop) */}
      {finePointer && (
        <motion.span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background: glowGradient,
            opacity: 0.85,
          }}
        />
      )}
      {ripples.map((r) => (
        <span
          key={r.id}
          aria-hidden="true"
          className="ripple pointer-events-none absolute size-10 rounded-full bg-gold/40"
          style={{ left: r.x - 20, top: r.y - 20 }}
        />
      ))}
      <span className="relative z-10 inline-flex items-center gap-2">{children}</span>
    </Link>
  );

  if (!finePointer) {
    return <div className={className}>{link}</div>;
  }

  return (
    <motion.div
      ref={wrapRef}
      className={`inline-block ${pulse ? "animate-glow-pulse" : ""}`}
      style={{ x: sx, y: sy, willChange: "transform" }}
      onMouseMove={onMove}
      onMouseLeave={onLeave}
    >
      {link}
    </motion.div>
  );
}

/* ---------- Count-up numbers (real database values only) ---------- */

export function CountUp({ value, className }: { value: number; className?: string }) {
  const ref = React.useRef<HTMLParagraphElement>(null);
  const inView = useInView(ref, { once: true, margin: "-40px" });

  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!inView || value === 0) {
      el.textContent = value.toLocaleString();
      return;
    }
    const controls = animate(0, value, {
      duration: 1.6,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => {
        el.textContent = Math.round(v).toLocaleString();
      },
    });
    return () => controls.stop();
  }, [inView, value]);

  return (
    <p ref={ref} className={className} suppressHydrationWarning>
      {value.toLocaleString()}
    </p>
  );
}

/* ---------- Tibeb divider that draws itself on scroll ---------- */

export function TibebDivider({ className }: { className?: string }) {
  return (
    <motion.div
      className={`relative mx-auto flex max-w-3xl flex-col items-center gap-2 px-6 ${className ?? ""}`}
      aria-hidden="true"
      initial={{ opacity: 0 }}
      whileInView={{ opacity: 1 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.5 }}
    >
      <motion.div
        className="tibeb-thin h-px w-full origin-center"
        initial={{ scaleX: 0 }}
        whileInView={{ scaleX: 1 }}
        viewport={{ once: true, margin: "-60px" }}
        transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
      />
      <motion.div
        className="flex items-center gap-2.5"
        initial={{ scale: 0.8, opacity: 0 }}
        whileInView={{ scale: 1, opacity: 1 }}
        viewport={{ once: true, margin: "-60px" }}
        transition={{ delay: 0.55, duration: 0.5 }}
      >
        <span className="size-1.5 rotate-45 bg-gold" />
        <span className="size-1.5 rotate-45 bg-green/80" />
        <span className="size-1.5 rotate-45 bg-red/70" />
      </motion.div>
    </motion.div>
  );
}

/* Shared entrance variants for scroll-reveal cards */
export const revealVariants: Variants = {
  hidden: { opacity: 0, y: 26 },
  show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] } },
};
