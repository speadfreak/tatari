"use client";

/* ============================================================
   Hand-built SVG layers of the TATARI cinematic scene.
   Everything is code-generated vector work — no external images,
   no copyright risk, works offline, zero requests.

   Layer depth:
   - AddisSkyline   (far: Entoto hills + city silhouette, slow drift)
   - CranesMid      (mid: tower cranes with swinging arms + site lights)
   - Worker silhouettes (near: idle-breathing figures with tools)
   - TibebRing      (rotating Lalibela-geometry ring behind the headline)
   - Day vignettes  (4 beats of the "A day of work in Addis" sequence)
   ============================================================ */

import * as React from "react";

const GOLD = "#E8A317";

/* ---------- FAR LAYER — Addis Ababa skyline with Entoto hills ---------- */

export function AddisSkyline({ color = "#1B211D", className }: { color?: string; className?: string }) {
  // Baseline y=240; buildings are simple rectangles, towers get thin spires.
  const b = (x: number, w: number, h: number) => (
    <rect key={`${x}-${w}`} x={x} y={240 - h} width={w} height={h} />
  );
  return (
    <svg viewBox="0 0 1600 240" preserveAspectRatio="xMidYMax slice" className={className} aria-hidden="true">
      <g fill={color}>
        {/* Entoto hills on the horizon */}
        <path
          opacity={0.55}
          d="M0 240 L0 168 Q120 122 260 152 Q400 178 540 146 Q680 118 840 150 Q980 176 1120 144 Q1280 114 1420 148 Q1520 168 1600 152 L1600 240 Z"
        />
        {/* City blocks */}
        {b(70, 62, 88)}
        {b(146, 46, 138)}
        <rect x={167} y={240 - 138 - 22} width={4} height={22} />
        {b(208, 74, 66)}
        {b(298, 54, 112)}
        {b(368, 82, 62)}
        {b(468, 50, 148)}
        <rect x={491} y={240 - 148 - 18} width={4} height={18} />
        {b(536, 92, 82)}
        {b(644, 62, 118)}
        {b(722, 102, 68)}
        {/* stepped commercial tower */}
        <rect x={856} y={240 - 118} width={72} height={118} />
        <rect x={872} y={240 - 148} width={40} height={30} />
        <rect x={886} y={240 - 168} width={12} height={20} />
        {b(968, 86, 74)}
        {b(1082, 54, 106)}
        {b(1154, 98, 64)}
        {b(1276, 66, 122)}
        {/* water tower */}
        <circle cx={1309} cy={240 - 122 - 12} r={10} />
        <rect x={1306} y={240 - 122 - 4} width={6} height={8} />
        {b(1382, 92, 78)}
        {b(1488, 72, 94)}
        {/* two distant static cranes */}
        <g opacity={0.7}>
          <rect x={598} y={126} width={3} height={114} />
          <rect x={598} y={126} width={58} height={3} />
          <rect x={612} y={129} width={1.6} height={26} />
          <rect x={410} y={108} width={3} height={132} />
          <rect x={356} y={108} width={57} height={3} />
          <rect x={372} y={111} width={1.6} height={22} />
        </g>
      </g>
    </svg>
  );
}

/* ---------- MID LAYER — construction cranes + scaffolding ---------- */

function LatticeRect({ x, y, w, h, step = 14 }: { x: number; y: number; w: number; h: number; step?: number }) {
  const lines: React.ReactNode[] = [];
  for (let i = y; i < y + h; i += step) {
    lines.push(<line key={`l${i}`} x1={x} y1={i} x2={x + w} y2={i + step / 1.6} />);
    lines.push(<line key={`r${i}`} x1={x + w} y1={i} x2={x} y2={i + step / 1.6} />);
  }
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} />
      {lines}
    </g>
  );
}

function TowerCrane({
  x,
  baseY,
  mastH,
  jibLen = 230,
  flip = false,
}: {
  x: number;
  baseY: number;
  mastH: number;
  jibLen?: number;
  flip?: boolean;
}) {
  const topY = baseY - mastH;
  const dir = flip ? -1 : 1;
  return (
    <g transform={`translate(${x} ${baseY})`}>
      {/* mast */}
      <g stroke="currentColor" strokeWidth={2.4} fill="none">
        <LatticeRect x={-6} y={-mastH} w={12} h={mastH} step={16} />
      </g>
      {/* slewing unit + cab */}
      <rect x={-10} y={-mastH - 12} width={20} height={12} fill="currentColor" />
      <rect x={12} y={-mastH - 10} width={9} height={8} fill="currentColor" />
      {/* jib — animated swing around the pivot */}
      <g
        className="crane-arm"
        style={{
          transformBox: "fill-box",
          transformOrigin: dir === 1 ? "20% 22%" : "80% 22%",
        } as React.CSSProperties}
      >
        <g stroke="currentColor" strokeWidth={2.2} fill="none">
          <line x1={0} y1={-mastH - 6} x2={jibLen * dir} y2={-mastH - 6} />
          <line x1={0} y1={-mastH + 8} x2={jibLen * dir} y2={-mastH + 2} />
          {Array.from({ length: 7 }, (_, i) => {
            const t = ((i + 1) * jibLen) / 8;
            return (
              <line
                key={i}
                x1={t * dir}
                y1={-mastH - 6 + (i % 2) * 2}
                x2={(t + 14) * dir}
                y2={-mastH + 6 - (i % 2) * 2}
              />
            );
          })}
          {/* counter-jib + tie bars */}
          <line x1={0} y1={-mastH - 6} x2={-62 * dir} y2={-mastH - 6} />
          <line x1={0} y1={-mastH - 26} x2={jibLen * 0.72 * dir} y2={-mastH - 6} />
          <line x1={0} y1={-mastH - 26} x2={-52 * dir} y2={-mastH - 6} />
          <rect x={-58 * dir} y={-mastH - 4} width={16} height={10} fill="currentColor" stroke="none" />
        </g>
        {/* trolley + hook line */}
        <rect x={jibLen * 0.62 * dir} y={-mastH - 7} width={12} height={6} fill="currentColor" />
        <line
          x1={jibLen * 0.62 * dir + 6}
          y1={-mastH}
          x2={jibLen * 0.62 * dir + 6}
          y2={-mastH + 58}
          stroke="currentColor"
          strokeWidth={1.4}
        />
        <rect x={jibLen * 0.62 * dir + 1} y={-mastH + 58} width={10} height={7} fill="currentColor" />
        {/* aviation light on the tip */}
        <circle cx={jibLen * 0.96 * dir} cy={-mastH - 8} r={2.6} className="site-light" fill={GOLD} />
      </g>
    </g>
  );
}

export function CranesMid({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 1600 320" preserveAspectRatio="xMidYMax slice" className={className} aria-hidden="true">
      <defs>
        <radialGradient id="tatari-site-light">
          <stop offset="0%" stopColor={GOLD} stopOpacity={0.9} />
          <stop offset="100%" stopColor={GOLD} stopOpacity={0} />
        </radialGradient>
      </defs>
      <g color="#2A312B">
        <TowerCrane x={300} baseY={318} mastH={228} jibLen={250} />
        <TowerCrane x={1240} baseY={318} mastH={186} jibLen={210} flip />
      </g>
      {/* scaffolding frame */}
      <g color="#222823" stroke="currentColor" strokeWidth={2.6} fill="none" opacity={0.9}>
        <rect x={1350} y={188} width={210} height={130} />
        <line x1={1350} y1={231} x2={1560} y2={231} />
        <line x1={1350} y1={274} x2={1560} y2={274} />
        <line x1={1420} y1={188} x2={1420} y2={318} />
        <line x1={1490} y1={188} x2={1490} y2={318} />
        {Array.from({ length: 5 }, (_, i) => (
          <line key={i} x1={1385 + i * 14} y1={188} x2={1372 + i * 14} y2={318} />
        ))}
      </g>
      {/* pulsing amber site lights */}
      <g aria-hidden="true">
        <circle cx={300} cy={96} r={16} fill="url(#tatari-site-light)" className="site-light-glow" />
        <circle cx={300} cy={96} r={2.6} fill={GOLD} className="site-light" />
        <circle cx={1240} cy={136} r={13} fill="url(#tatari-site-light)" className="site-light-glow" style={{ animationDelay: "1.4s" }} />
        <circle cx={1240} cy={136} r={2.2} fill={GOLD} className="site-light" style={{ animationDelay: "1.4s" }} />
        <circle cx={1455} cy={188} r={11} fill="url(#tatari-site-light)" className="site-light-glow" style={{ animationDelay: "0.7s" }} />
        <circle cx={1455} cy={188} r={2} fill={GOLD} className="site-light" style={{ animationDelay: "0.7s" }} />
      </g>
    </svg>
  );
}

/* ---------- NEAR LAYER — worker silhouettes ---------- */

type WorkerProps = { color: string };

function HardHatWorker({ color }: WorkerProps) {
  return (
    <g fill={color} stroke={color}>
      {/* helmet + brim */}
      <path d="M46 55 A14 14 0 0 1 74 55 Z" />
      <rect x={42} y={54} width={36} height={5} rx={2.5} />
      <circle cx={60} cy={68} r={11} />
      {/* torso */}
      <path d="M44 82 Q60 76 76 82 L80 148 Q60 156 40 148 Z" />
      {/* arms */}
      <rect x={70} y={84} width={10} height={40} rx={5} transform="rotate(28 75 86)" />
      <rect x={40} y={84} width={10} height={42} rx={5} transform="rotate(-14 45 86)" />
      {/* shovel */}
      <line x1={88} y1={66} x2={99} y2={178} strokeWidth={4.6} />
      <path d="M90 176 L108 176 L104 198 Q98 205 93 198 Z" strokeWidth={1.5} />
      {/* legs + boots */}
      <path d="M48 150 L45 226 L57 226 L59 152 Z" />
      <path d="M64 150 L72 226 L84 226 L75 152 Z" />
      <rect x={42} y={225} width={18} height={7} rx={2.5} />
      <rect x={69} y={225} width={18} height={7} rx={2.5} />
    </g>
  );
}

function MasonWorker({ color }: WorkerProps) {
  return (
    <g fill={color} stroke={color}>
      {/* cap */}
      <path d="M46 54 A14 14 0 0 1 74 54 L74 58 L46 58 Z" />
      <rect x={44} y={56} width={32} height={4} rx={2} />
      <circle cx={60} cy={67} r={11} />
      <path d="M44 82 Q60 76 76 82 L80 150 Q60 158 40 150 Z" />
      {/* right arm raised with trowel */}
      <rect x={68} y={78} width={10} height={38} rx={5} transform="rotate(-42 73 82)" />
      <path d="M96 44 L110 52 L100 60 L92 54 Z" strokeWidth={1.6} />
      <line x1={92} y1={58} x2={86} y2={72} strokeWidth={4} />
      {/* left arm holding brick */}
      <rect x={40} y={84} width={10} height={40} rx={5} transform="rotate(24 45 88)" />
      <rect x={22} y={116} width={24} height={12} rx={1.5} strokeWidth={1.4} />
      {/* legs */}
      <path d="M47 152 L44 226 L56 226 L59 154 Z" />
      <path d="M63 152 L74 226 L86 226 L75 154 Z" />
      <rect x={41} y={225} width={18} height={7} rx={2.5} />
      <rect x={71} y={225} width={18} height={7} rx={2.5} />
    </g>
  );
}

function CleanerWorker({ color }: WorkerProps) {
  return (
    <g fill={color} stroke={color}>
      {/* headwrap + head */}
      <circle cx={60} cy={62} r={11} />
      <path d="M48 52 Q60 42 72 52 L72 48 Q60 38 48 48 Z" />
      <path d="M44 80 Q60 74 76 80 L80 152 Q60 160 40 152 Z" />
      {/* arms on broom */}
      <rect x={70} y={82} width={10} height={42} rx={5} transform="rotate(14 75 86)" />
      <rect x={40} y={82} width={10} height={44} rx={5} transform="rotate(-20 45 86)" />
      {/* broom */}
      <line x1={78} y1={58} x2={92} y2={196} strokeWidth={4} />
      <path d="M82 196 L102 196 L106 226 L78 226 Z" strokeWidth={1.6} />
      {Array.from({ length: 5 }, (_, i) => (
        <line key={i} x1={85 + i * 4} y1={206} x2={84 + i * 5} y2={224} strokeWidth={1.6} />
      ))}
      {/* legs */}
      <path d="M48 154 L46 226 L58 226 L59 156 Z" />
      <path d="M62 154 L70 226 L82 226 L74 156 Z" />
      <rect x={43} y={225} width={18} height={7} rx={2.5} />
      <rect x={67} y={225} width={18} height={7} rx={2.5} />
    </g>
  );
}

function ElectricianWorker({ color }: WorkerProps) {
  return (
    <g fill={color} stroke={color}>
      {/* helmet */}
      <path d="M46 55 A14 14 0 0 1 74 55 Z" />
      <rect x={42} y={54} width={36} height={5} rx={2.5} />
      <circle cx={60} cy={68} r={11} />
      <path d="M44 82 Q60 76 76 82 L80 150 Q60 158 40 150 Z" />
      {/* arms — carrying a cable coil at the side */}
      <rect x={68} y={82} width={10} height={42} rx={5} transform="rotate(40 73 86)" />
      <rect x={40} y={82} width={10} height={42} rx={5} transform="rotate(-38 45 86)" />
      {/* cable coil */}
      <circle cx={92} cy={120} r={17} strokeWidth={5} fill="none" strokeDasharray="7 4" />
      <circle cx={92} cy={120} r={8} strokeWidth={3.4} fill="none" />
      <line x1={92} y1={103} x2={98} y2={76} strokeWidth={3.4} />
      {/* legs */}
      <path d="M47 152 L45 226 L57 226 L59 154 Z" />
      <path d="M63 152 L76 226 L88 226 L75 154 Z" />
      <rect x={42} y={225} width={18} height={7} rx={2.5} />
      <rect x={71} y={225} width={18} height={7} rx={2.5} />
    </g>
  );
}

function ForemanWorker({ color }: WorkerProps) {
  return (
    <g fill={color} stroke={color}>
      {/* hard hat */}
      <path d="M46 54 A14 14 0 0 1 74 54 Z" />
      <rect x={41} y={53} width={38} height={5} rx={2.5} />
      <circle cx={60} cy={67} r={11} />
      <path d="M43 82 Q60 75 77 82 L81 150 Q60 158 39 150 Z" />
      {/* crossed arms */}
      <path d="M42 88 Q60 96 78 88 L76 112 Q60 120 44 112 Z" strokeWidth={1.4} />
      {/* legs */}
      <path d="M48 152 L46 226 L58 226 L59 154 Z" />
      <path d="M62 152 L70 226 L82 226 L72 154 Z" />
      <rect x={43} y={225} width={18} height={7} rx={2.5} />
      <rect x={67} y={225} width={18} height={7} rx={2.5} />
    </g>
  );
}

export function WorkerCrew({ className }: { className?: string }) {
  // Each figure: gold rim copy (right edge light) + dark body copy.
  const crew = [
    { C: HardHatWorker, x: 150, s: 0.92, delay: "0s" },
    { C: MasonWorker, x: 400, s: 1.02, delay: "0.9s" },
    { C: CleanerWorker, x: 640, s: 0.88, delay: "1.7s" },
    { C: ElectricianWorker, x: 950, s: 1.0, delay: "0.4s" },
    { C: ForemanWorker, x: 1300, s: 0.96, delay: "1.2s" },
  ] as const;
  return (
    <svg viewBox="0 0 1600 260" preserveAspectRatio="xMidYMax meet" className={className} aria-hidden="true">
      {crew.map(({ C, x, s, delay }, i) => (
        <g key={i} transform={`translate(${x} 244) scale(${s}) translate(-60 -238)`}>
          <g className="worker-idle" style={{ animationDelay: delay } as React.CSSProperties}>
            <g transform="translate(2.6 0)" opacity={0.16}>
              <C color={GOLD} />
            </g>
            <C color="#090B0A" />
          </g>
        </g>
      ))}
      {/* ground shadow line */}
      <line x1={80} y1={252} x2={1520} y2={252} stroke="#E8A317" strokeOpacity={0.14} strokeWidth={2} />
    </svg>
  );
}

/* ---------- TIBEB / LALIBELA GEOMETRY RING (behind the headline) ---------- */

export function TibebRing({ className }: { className?: string }) {
  const spokes = Array.from({ length: 28 }, (_, i) => (i * 360) / 28);
  return (
    <svg viewBox="0 0 600 600" className={className} aria-hidden="true">
      <defs>
        <radialGradient id="tatari-ring-fade">
          <stop offset="0%" stopColor="#fff" stopOpacity={0} />
          <stop offset="38%" stopColor="#fff" stopOpacity={0.9} />
          <stop offset="78%" stopColor="#fff" stopOpacity={0.5} />
          <stop offset="100%" stopColor="#fff" stopOpacity={0} />
        </radialGradient>
        <mask id="tatari-ring-mask">
          <rect width={600} height={600} fill="url(#tatari-ring-fade)" />
        </mask>
      </defs>
      <g mask="url(#tatari-ring-mask)" stroke={GOLD} fill="none" strokeWidth={1.1}>
        <circle cx={300} cy={300} r={284} strokeDasharray="2 9" />
        <circle cx={300} cy={300} r={258} />
        <circle cx={300} cy={300} r={214} strokeDasharray="16 7" />
        <circle cx={300} cy={300} r={150} strokeDasharray="1 6" />
        <circle cx={300} cy={300} r={118} />
        {spokes.map((a) => (
          <line
            key={a}
            x1={300 + 214 * Math.cos((a * Math.PI) / 180)}
            y1={300 + 214 * Math.sin((a * Math.PI) / 180)}
            x2={300 + 258 * Math.cos((a * Math.PI) / 180)}
            y2={300 + 258 * Math.sin((a * Math.PI) / 180)}
          />
        ))}
        {spokes
          .filter((_, i) => i % 2 === 0)
          .map((a) => (
            <g key={`d${a}`} transform={`rotate(${a} 300 300)`}>
              <path d="M536 294 L542 300 L536 306 L530 300 Z" />
            </g>
          ))}
      </g>
    </svg>
  );
}

/* ---------- DAY SEQUENCE VIGNETTES (4 beats) ---------- */

const ink = "#0A0C0B";

export function VignetteDawn({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 480 260" className={className} aria-hidden="true">
      {/* rising sun disc */}
      <circle cx={96} cy={196} r={54} fill={GOLD} opacity={0.22} />
      <circle cx={96} cy={196} r={38} fill={GOLD} opacity={0.28} />
      {/* road perspective */}
      <g stroke="#E8A317" strokeOpacity={0.25} strokeWidth={2}>
        <line x1={150} y1={252} x2={470} y2={212} />
        <line x1={150} y1={252} x2={470} y2={252} />
      </g>
      {/* waiting workers */}
      {[
        { x: 210, s: 0.42, C: HardHatWorker },
        { x: 262, s: 0.4, C: MasonWorker },
        { x: 310, s: 0.44, C: CleanerWorker },
        { x: 358, s: 0.4, C: ElectricianWorker },
      ].map(({ x, s, C }, i) => (
        <g key={i} transform={`translate(${x} 244) scale(${s}) translate(-60 -238)`}>
          <g transform="translate(2 0)" opacity={0.16}>
            <C color={GOLD} />
          </g>
          <C color={ink} />
        </g>
      ))}
    </svg>
  );
}

export function VignetteMorning({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 480 260" className={className} aria-hidden="true">
      {/* floating job card */}
      <g>
        <rect x={196} y={34} width={128} height={78} rx={10} fill="none" stroke={GOLD} strokeOpacity={0.65} strokeWidth={2} />
        <rect x={208} y={48} width={64} height={7} rx={3.5} fill={GOLD} fillOpacity={0.55} />
        <rect x={208} y={62} width={100} height={4} rx={2} fill="#E8A317" fillOpacity={0.25} />
        <rect x={208} y={72} width={86} height={4} rx={2} fill="#E8A317" fillOpacity={0.25} />
        <circle cx={322} cy={106} r={13} fill={GOLD} fillOpacity={0.85} />
        <path d="M316 106 L321 111 L330 100" stroke="#0B0D0C" strokeWidth={2.6} fill="none" strokeLinecap="round" />
      </g>
      {/* worker + employer handshake */}
      <g transform="translate(120 250) scale(0.62) translate(-60 -238)">
        <g transform="translate(2 0)" opacity={0.16}><HardHatWorker color={GOLD} /></g>
        <HardHatWorker color={ink} />
      </g>
      <g transform="translate(250 252) scale(0.58) translate(-60 -238)">
        <g className="flip-x">
          <g transform="translate(-2 0)" opacity={0.16}><ForemanWorker color={GOLD} /></g>
          <ForemanWorker color={ink} />
        </g>
      </g>
      {/* phone glow */}
      <rect x={396} y={150} width={34} height={62} rx={6} fill="none" stroke={GOLD} strokeOpacity={0.5} strokeWidth={2} />
      <rect x={402} y={162} width={22} height={4} rx={2} fill={GOLD} fillOpacity={0.5} />
      <circle cx={413} cy={144} r={16} fill={GOLD} opacity={0.14} />
    </svg>
  );
}

export function VignetteMidday({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 480 260" className={className} aria-hidden="true">
      {/* sun high */}
      <circle cx={420} cy={44} r={30} fill={GOLD} opacity={0.3} />
      {/* scaffolding */}
      <g stroke={ink} strokeWidth={4} fill="none">
        <rect x={150} y={96} width={210} height={160} />
        <line x1={150} y1={149} x2={360} y2={149} />
        <line x1={150} y1={202} x2={360} y2={202} />
        <line x1={220} y1={96} x2={220} y2={256} />
        <line x1={290} y1={96} x2={290} y2={256} />
        {Array.from({ length: 5 }, (_, i) => (
          <line key={i} x1={176 + i * 12} y1={96} x2={164 + i * 12} y2={256} />
        ))}
      </g>
      {/* mason laying bricks on the middle level */}
      <g transform="translate(258 200) scale(0.44) translate(-60 -238)">
        <g transform="translate(2 0)" opacity={0.18}><MasonWorker color={GOLD} /></g>
        <MasonWorker color={ink} />
      </g>
      {/* gold verified badge */}
      <circle cx={120} cy={120} r={34} fill={GOLD} fillOpacity={0.9} />
      <circle cx={120} cy={120} r={42} fill="none" stroke={GOLD} strokeOpacity={0.4} strokeWidth={2} strokeDasharray="4 6" />
      <path d="M104 120 L116 132 L138 106" stroke="#0B0D0C" strokeWidth={7} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function VignetteEvening({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 480 260" className={className} aria-hidden="true">
      {/* setting sun + early stars */}
      <circle cx={408} cy={216} r={44} fill={GOLD} opacity={0.26} />
      <circle cx={408} cy={216} r={30} fill={GOLD} opacity={0.3} />
      {[
        [70, 40], [130, 66], [220, 30], [300, 56], [370, 84],
      ].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={1.8} fill={GOLD} opacity={0.5} />
      ))}
      {/* completion record card */}
      <g>
        <rect x={196} y={40} width={110} height={84} rx={10} fill="none" stroke={GOLD} strokeOpacity={0.6} strokeWidth={2} />
        {[
          [212, 60, 88], [212, 76, 70], [212, 92, 82],
        ].map(([x, y, w], i) => (
          <g key={i}>
            <rect x={x} y={y} width={w} height={4} rx={2} fill="#E8A317" fillOpacity={0.3} />
            <path d={`M${x + w + 6} ${y + 2} l4 4 l8 -9`} stroke={GOLD} strokeWidth={2.4} fill="none" strokeLinecap="round" />
          </g>
        ))}
        <rect x={212} y={106} width={54} height={7} rx={3.5} fill={GOLD} fillOpacity={0.55} />
      </g>
      {/* worker heading home, toolbox in hand */}
      <g transform="translate(140 252) scale(0.6) translate(-60 -238)">
        <g transform="translate(2 0)" opacity={0.16}><ElectricianWorker color={GOLD} /></g>
        <ElectricianWorker color={ink} />
      </g>
      <rect x={198} y={212} width={30} height={20} rx={3} fill={ink} stroke={GOLD} strokeOpacity={0.5} strokeWidth={1.6} />
    </svg>
  );
}
