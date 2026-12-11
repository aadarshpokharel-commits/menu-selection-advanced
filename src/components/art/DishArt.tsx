import { useId, type ReactNode } from "react";
import Image from "next/image";
import { clsx } from "clsx";
import type { DishArtSpec } from "@/data/types";

/**
 * Original top-down bowl illustration generated from a recipe, used until real
 * dish photos are uploaded. Deterministic (seeded), so server and client match.
 */

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}
function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Round so Node and browser trig (which can differ in the last bit) render identical markup. */
const q = (n: number) => Math.round(n * 100) / 100;

const BOWLS = {
  white: { rim: "#FBF7F0", rim2: "#D9D2C6", line: "#A8123E" },
  black: { rim: "#2A2422", rim2: "#0E0A09", line: "#5A4A44" },
  celadon: { rim: "#CFE0CF", rim2: "#8FAE96", line: "#5E8A6A" },
  blue: { rim: "#F4F6FA", rim2: "#C9D2E2", line: "#2A4A8E" },
};

/** Points spread inside a disc with light jitter (sunflower layout). */
function scatter(n: number, radius: number, r: () => number) {
  const pts: { x: number; y: number; a: number }[] = [];
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < n; i++) {
    const rad = n === 1 ? 0 : radius * Math.sqrt((i + 0.5) / n);
    const th = i * golden + r() * 0.6;
    pts.push({ x: q(100 + rad * Math.cos(th) + (r() - 0.5) * 6), y: q(100 + rad * Math.sin(th) + (r() - 0.5) * 6), a: q(r() * 360) });
  }
  return pts;
}

function Piece({ spec, x, y, a, s, r }: { spec: DishArtSpec; x: number; y: number; a: number; s: number; r: () => number }) {
  const c1 = spec.pieceColor;
  const c2 = spec.pieceColor2 ?? c1;
  const t = `translate(${x} ${y}) rotate(${a}) scale(${s})`;
  switch (spec.piece) {
    case "dumpling":
      return (
        <g transform={t}>
          <ellipse cx="0" cy="2" rx="17" ry="13" fill="#000" opacity="0.18" />
          <path d="M-16 2C-16-9-8-13 0-13S16-9 16 2C10 8 5 10 0 10S-10 8-16 2Z" fill={c1} />
          <path d="M-9-8q3 4 0 9M-3-11q3 5 0 11M3-11q3 5 0 11M9-8q3 4 0 9" stroke={c2} strokeWidth="1.6" fill="none" strokeLinecap="round" opacity="0.9" />
          <ellipse cx="-6" cy="-5" rx="5" ry="2.4" fill="#fff" opacity="0.35" />
        </g>
      );
    case "bun":
      return (
        <g transform={t}>
          <circle r="22" fill="#000" opacity="0.15" cy="2" />
          <circle r="21" fill={c1} />
          <path d="M-6-3l6 6 6-6" stroke={c2} strokeWidth="2.4" fill="none" strokeLinecap="round" />
          <ellipse cx="-8" cy="-9" rx="7" ry="3" fill="#fff" opacity="0.6" />
        </g>
      );
    case "prawn":
      return (
        <g transform={t}>
          <path d="M-12 4C-14-8-4-15 6-12S16 2 10 8" stroke="#000" strokeOpacity="0.2" strokeWidth="11" fill="none" strokeLinecap="round" transform="translate(1 2)" />
          <path d="M-12 4C-14-8-4-15 6-12S16 2 10 8" stroke={c1} strokeWidth="10" fill="none" strokeLinecap="round" />
          <path d="M-8-6l4 3M-1-10l2 4M6-9l0 4M11-3l-3 2" stroke={c2} strokeWidth="1.5" strokeLinecap="round" />
        </g>
      );
    case "chunk": {
      const w = q(14 + r() * 6);
      const h = q(10 + r() * 5);
      return (
        <g transform={t}>
          <rect x={-w / 2 + 1} y={-h / 2 + 2} width={w} height={h} rx="4" fill="#000" opacity="0.2" />
          <rect x={-w / 2} y={-h / 2} width={w} height={h} rx="4" fill={c1} />
          <rect x={-w / 2 + 2} y={-h / 2 + 2} width={w * 0.5} height={h * 0.35} rx="2" fill={c2} opacity="0.7" />
        </g>
      );
    }
    case "floret":
      return (
        <g transform={t}>
          <path d="M0 4l-2 14h4z" fill="#8DBA6A" />
          {[
            [-7, -2, 7],
            [6, -3, 7.5],
            [0, -9, 7],
            [-3, 4, 6],
            [5, 4, 6],
          ].map(([cx, cy, rr], i) => (
            <circle key={i} cx={cx} cy={cy} r={rr} fill={i % 2 ? c1 : c2} />
          ))}
          <circle cx="-3" cy="-8" r="2" fill="#fff" opacity="0.25" />
        </g>
      );
    case "ball":
      return (
        <g transform={t}>
          <circle r="15" cy="2" fill="#000" opacity="0.2" />
          <circle r="14" fill={c1} />
          {Array.from({ length: 10 }, (_, i) => (
            <ellipse key={i} cx={q(Math.cos(i * 2.1) * 8)} cy={q(Math.sin(i * 1.7) * 8)} rx="1.6" ry="0.8" fill={c2} transform={`rotate(${i * 37})`} />
          ))}
          <ellipse cx="-5" cy="-6" rx="4" ry="2" fill="#fff" opacity="0.35" />
        </g>
      );
    case "slice":
      return (
        <g transform={t}>
          <rect x="-22" y="-6" width="44" height="13" rx="3" fill="#000" opacity="0.15" transform="translate(1 2)" />
          <rect x="-22" y="-6" width="44" height="13" rx="3" fill={c2} />
          <rect x="-22" y="-6" width="44" height="5" rx="2.5" fill={c1} />
        </g>
      );
    case "pancake":
      return (
        <g transform={t}>
          <ellipse rx="24" ry="15" fill="#000" opacity="0.15" cy="2" />
          <ellipse rx="23" ry="14" fill={c1} />
          <ellipse rx="10" ry="5" cx="4" fill={c2} opacity="0.8" />
        </g>
      );
    default:
      return null;
  }
}

export function DishArt({
  spec,
  seed = "dish",
  className,
  title,
  bowl = true,
  src,
  sizes = "(min-width: 1024px) 30vw, 60vw",
  priority,
}: {
  spec: DishArtSpec;
  seed?: string;
  className?: string;
  title?: string;
  /** false renders food only (for plates on the table builder) */
  bowl?: boolean;
  /** Top-down photo with a transparent background; replaces the drawing when set. */
  src?: string | null;
  /** next/image sizes hint, e.g. "(min-width: 1024px) 40vw, 80vw" */
  sizes?: string;
  priority?: boolean;
}) {
  if (src) return <DishPhoto src={src} className={className} title={title} sizes={sizes} priority={priority} />;
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const r = rng(hash(seed));
  const b = BOWLS[spec.bowl];
  const g = (n: string) => `${n}-${uid}`;
  const count = spec.count ?? 8;
  const inner = 70;

  let food: ReactNode = null;
  if (spec.piece === "noodle") {
    food = (
      <g fill="none" strokeLinecap="round">
        {Array.from({ length: 16 }, (_, i) => {
          const y0 = q(50 + i * 6.5 + r() * 3);
          const amp = q(4 + r() * 5);
          const d = `M${q(42 + r() * 8)} ${y0} C 70 ${q(y0 - amp * 2)}, 95 ${q(y0 + amp * 2)}, 120 ${y0} S 150 ${q(y0 - amp)}, ${q(158 - r() * 8)} ${q(y0 + 2)}`;
          return <path key={i} d={d} stroke={i % 3 ? spec.pieceColor : spec.pieceColor2} strokeWidth={4.2} opacity={0.95} />;
        })}
      </g>
    );
  } else if (spec.piece === "rice") {
    food = (
      <g>
        {scatter(170, inner - 6, r).map((p, i) => (
          <ellipse key={i} cx={p.x} cy={p.y} rx="3" ry="1.5" transform={`rotate(${p.a} ${p.x} ${p.y})`} fill={i % 9 === 0 ? spec.pieceColor2 : spec.pieceColor} />
        ))}
      </g>
    );
  } else if (spec.piece === "pudding") {
    food = (
      <g>
        <circle cx="100" cy="103" r="44" fill="#000" opacity="0.12" />
        <circle cx="100" cy="100" r="43" fill={spec.pieceColor} />
        <ellipse cx="86" cy="84" rx="16" ry="7" fill="#fff" opacity="0.7" />
      </g>
    );
  } else {
    const pts = spec.piece === "slice" ? fan(count) : scatter(count, spec.piece === "bun" ? 30 : 46, r);
    const scale = spec.piece === "bun" ? 1 : count > 10 ? 0.9 : 1.1;
    food = (
      <g>
        {pts.map((p, i) => (
          <Piece key={i} spec={spec} x={p.x} y={p.y} a={p.a} s={scale} r={r} />
        ))}
      </g>
    );
  }

  const garnish = (spec.garnish ?? []).map((kind) => {
    const pts = scatter(kind === "sesame" || kind === "pepper" ? 26 : kind === "oil" ? 9 : 9, inner - 10, r);
    return (
      <g key={kind}>
        {pts.map((p, i) => {
          switch (kind) {
            case "scallion":
              return <circle key={i} cx={p.x} cy={p.y} r="3.2" fill="none" stroke="#6BB04A" strokeWidth="1.8" />;
            case "sesame":
              return <ellipse key={i} cx={p.x} cy={p.y} rx="1.6" ry="0.9" fill="#F4E6C4" transform={`rotate(${p.a} ${p.x} ${p.y})`} />;
            case "pepper":
              return <circle key={i} cx={p.x} cy={p.y} r="1.1" fill="#1A1412" />;
            case "chili":
              return <ellipse key={i} cx={p.x} cy={p.y} rx="3.4" ry="1.6" fill="#D21E1E" transform={`rotate(${p.a} ${p.x} ${p.y})`} />;
            case "peanut":
              return <ellipse key={i} cx={p.x} cy={p.y} rx="3.2" ry="2.3" fill="#D9A15A" transform={`rotate(${p.a} ${p.x} ${p.y})`} />;
            case "herb":
              return <path key={i} d={`M${p.x} ${p.y}q4 -5 8 0q-4 5 -8 0z`} fill="#4E9A3A" transform={`rotate(${p.a} ${p.x} ${p.y})`} />;
            case "mango":
              return <rect key={i} x={p.x - 3} y={p.y - 3} width="6" height="6" rx="1.5" fill="#F4A81A" transform={`rotate(${p.a} ${p.x} ${p.y})`} />;
            case "oil":
              return <circle key={i} cx={p.x} cy={p.y} r={2 + (i % 3)} fill="#FF6A1A" opacity="0.45" />;
            default:
              return null;
          }
        })}
      </g>
    );
  });

  return (
    <svg viewBox="0 0 200 200" className={className} role={title ? "img" : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      <defs>
        <radialGradient id={g("rim")} cx="40%" cy="35%" r="75%">
          <stop offset="0" stopColor={b.rim} />
          <stop offset="1" stopColor={b.rim2} />
        </radialGradient>
        <radialGradient id={g("base")} cx="45%" cy="40%" r="70%">
          <stop offset="0" stopColor={spec.base} />
          <stop offset="1" stopColor={spec.base2} />
        </radialGradient>
        <clipPath id={g("clip")}>
          <circle cx="100" cy="100" r={inner} />
        </clipPath>
      </defs>
      {bowl ? (
        <>
          <circle cx="104" cy="108" r="96" fill="#000" opacity="0.28" />
          <circle cx="100" cy="100" r="96" fill={`url(#${g("rim")})`} />
          <circle cx="100" cy="100" r="88" fill="none" stroke={b.line} strokeWidth="1.2" opacity="0.5" strokeDasharray="2 5" />
          <circle cx="100" cy="100" r={inner + 2} fill="#000" opacity="0.18" />
        </>
      ) : null}
      <g clipPath={`url(#${g("clip")})`}>
        <circle cx="100" cy="100" r={inner} fill={`url(#${g("base")})`} />
        {food}
        {garnish}
        <ellipse cx="78" cy="70" rx="30" ry="14" fill="#fff" opacity="0.08" />
      </g>
    </svg>
  );
}

function fan(n: number) {
  return Array.from({ length: n }, (_, i) => {
    const t = (i - (n - 1) / 2) * 0.22;
    return { x: q(100 + Math.sin(t) * 18), y: q(70 + i * (60 / n) + Math.cos(t) * 4), a: q(-12 + t * 30) };
  });
}

function DishPhoto({ src, className, title, sizes, priority }: { src: string; className?: string; title?: string; sizes: string; priority?: boolean }) {
  return (
    <div className={clsx("relative aspect-square", className)} role={title ? "img" : undefined} aria-label={title}>
      <Image src={src} alt="" fill sizes={sizes} priority={priority} className="object-contain" draggable={false} />
    </div>
  );
}
