import { useId, type ReactNode } from "react";
import Image from "next/image";
import { clsx } from "clsx";
import type { PhotoArtSpec } from "@/data/types";
import { DishArt } from "./DishArt";

/**
 * Moody illustrated stand-in for photography: gradient backdrop, film grain and a
 * simple motif. Every place that shows one also accepts a real `imageUrl` later.
 */
export function PhotoArt({
  spec,
  className,
  label,
  seed = "photo",
  src,
  sizes = "(min-width: 1024px) 33vw, 90vw",
  priority,
}: {
  spec: PhotoArtSpec;
  className?: string;
  label?: string;
  seed?: string;
  /** Real photo; replaces the illustration when set (the gradient stays behind it while loading). */
  src?: string | null;
  sizes?: string;
  priority?: boolean;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const id = (n: string) => `${n}-${uid}`;
  const [c1, c2] = spec.tone;
  const accent = spec.accent ?? "#F4B41A";

  return (
    <div
      className={clsx("isolate overflow-hidden", !/(^|\s)(absolute|fixed)(\s|$)/.test(className ?? "") && "relative", className)}
      style={{ background: `radial-gradient(120% 90% at 50% 75%, ${c2} 0%, ${c1} 70%)` }}
      role={label ? "img" : undefined}
      aria-label={label}
    >
      {src ? (
        <Image src={src} alt="" fill sizes={sizes} priority={priority} className="object-cover" draggable={false} />
      ) : spec.motif === "dish" && spec.dish ? (
        <div className="absolute inset-0 grid place-items-center">
          <DishArt spec={spec.dish} seed={seed} className="w-[78%] max-w-[420px] drop-shadow-2xl" />
        </div>
      ) : (
        <svg viewBox="0 0 300 400" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" aria-hidden>
          <defs>
            <linearGradient id={id("flame")} x1="0" y1="1" x2="0" y2="0">
              <stop offset="0" stopColor="#A8123E" />
              <stop offset="0.45" stopColor="#FF7A1A" />
              <stop offset="1" stopColor="#FFD36A" />
            </linearGradient>
            <linearGradient id={id("liquid")} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={accent} stopOpacity="0.95" />
              <stop offset="1" stopColor={accent} stopOpacity="0.6" />
            </linearGradient>
            <radialGradient id={id("glow")}>
              <stop offset="0" stopColor={accent} stopOpacity="0.55" />
              <stop offset="1" stopColor={accent} stopOpacity="0" />
            </radialGradient>
          </defs>
          <circle cx="150" cy="230" r="170" fill={`url(#${id("glow")})`} />
          <Motif kind={spec.motif} accent={accent} flame={`url(#${id("flame")})`} liquid={`url(#${id("liquid")})`} />
        </svg>
      )}
      {/* grain */}
      <svg className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.18] mix-blend-overlay" aria-hidden>
        <filter id={id("grain")}>
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" stitchTiles="stitch" />
        </filter>
        <rect width="100%" height="100%" filter={`url(#${id("grain")})`} />
      </svg>
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(130%_100%_at_50%_40%,transparent_55%,rgb(0_0_0/0.45))]" />
    </div>
  );
}

function Glass({ children }: { children: ReactNode }) {
  return <g stroke="#FFF7EA" strokeOpacity="0.85" strokeWidth="2.5" fill="none" strokeLinejoin="round">{children}</g>;
}

function Motif({ kind, accent, flame, liquid }: { kind: PhotoArtSpec["motif"]; accent: string; flame: string; liquid: string }) {
  switch (kind) {
    case "flames":
      return (
        <g>
          {[
            [150, 300, 1.4],
            [105, 300, 0.9],
            [198, 300, 1],
            [128, 300, 0.7],
            [176, 300, 0.75],
          ].map(([x, y, s], i) => (
            <path
              key={i}
              d="M0 0C-26 0-34-26-22-50-14-66 2-70 0-100 18-84 30-62 26-40 34-48 36-58 34-66 48-48 44-20 30-8 22 0 10 0 0 0Z"
              transform={`translate(${x} ${y}) scale(${s})`}
              fill={flame}
              opacity={i === 0 ? 1 : 0.85}
            />
          ))}
          <path d="M40 300h220c0 40-50 70-110 70S40 340 40 300z" fill="#120606" />
          <path d="M258 304l36-14" stroke="#120606" strokeWidth="9" strokeLinecap="round" />
          {Array.from({ length: 14 }, (_, i) => (
            <circle key={i} cx={70 + ((i * 53) % 170)} cy={60 + ((i * 37) % 180)} r={1.2 + (i % 3)} fill="#FFC14A" opacity={0.5 + (i % 4) * 0.1} />
          ))}
        </g>
      );
    case "steamer":
      return (
        <g>
          {[0, 1].map((i) => (
            <g key={i} transform={`translate(0 ${i * -62})`}>
              <ellipse cx="150" cy="320" rx="105" ry="26" fill="#6B4A22" />
              <rect x="45" y="270" width="210" height="50" fill="#B8894A" />
              <path d="M45 282h210M45 300h210" stroke="#8A6230" strokeWidth="3" />
              <ellipse cx="150" cy="270" rx="105" ry="26" fill="#D9AE6A" />
              <ellipse cx="150" cy="270" rx="92" ry="20" fill="#A87A3A" />
            </g>
          ))}
          <ellipse cx="150" cy="208" rx="92" ry="20" fill={accent} opacity="0.9" />
          {[-50, -15, 22, 55].map((x, i) => (
            <ellipse key={i} cx={150 + x} cy={205 + (i % 2) * 6} rx="18" ry="11" fill="#FFF6E6" />
          ))}
          {[110, 150, 190].map((x, i) => (
            <path key={x} d={`M${x} 180c-14-18 14-30 0-48s14-30 0-48`} stroke="#fff" strokeOpacity={0.35 - i * 0.05} strokeWidth="7" fill="none" strokeLinecap="round" />
          ))}
        </g>
      );
    case "coupe":
      return (
        <g>
          <path d="M80 150h140c-6 50-36 72-70 72s-64-22-70-72z" fill={liquid} />
          <Glass>
            <path d="M74 140h152c-6 62-40 86-76 86s-70-24-76-86z" />
            <path d="M150 226v92M110 322h80" />
          </Glass>
          <circle cx="214" cy="150" r="20" fill="none" stroke="#F4B41A" strokeWidth="6" />
          <ellipse cx="118" cy="168" rx="20" ry="6" fill="#fff" opacity="0.25" />
        </g>
      );
    case "rocks":
      return (
        <g>
          <rect x="88" y="190" width="124" height="120" rx="8" fill={liquid} />
          <rect x="112" y="196" width="54" height="50" rx="6" fill="#fff" opacity="0.3" transform="rotate(-8 139 221)" />
          <path d="M150 180c30 8 60 2 78-16" stroke="#F08A1A" strokeWidth="10" strokeLinecap="round" fill="none" />
          <Glass>
            <path d="M80 150h140l-8 170H88z" />
            <path d="M88 300h124" />
          </Glass>
        </g>
      );
    case "highball":
      return (
        <g>
          <rect x="108" y="130" width="84" height="200" rx="4" fill={liquid} />
          {Array.from({ length: 12 }, (_, i) => (
            <circle key={i} cx={118 + ((i * 29) % 66)} cy={150 + ((i * 47) % 170)} r={2 + (i % 3)} fill="#fff" opacity="0.5" />
          ))}
          <path d="M168 60l-20 250" stroke="#3E8F3A" strokeWidth="6" strokeLinecap="round" />
          <Glass>
            <path d="M100 100h100v238H100z" />
          </Glass>
        </g>
      );
    case "spritz":
      return (
        <g>
          <path d="M100 150h100c0 50-20 80-50 80s-50-30-50-80z" fill={liquid} />
          {Array.from({ length: 9 }, (_, i) => (
            <circle key={i} cx={120 + ((i * 23) % 60)} cy={170 + ((i * 31) % 50)} r="2.5" fill="#fff" opacity="0.6" />
          ))}
          <circle cx="132" cy="172" r="14" fill="#FFF1F4" />
          <Glass>
            <path d="M92 110h116c0 90-28 128-58 128s-58-38-58-128z" />
            <path d="M150 238v80M112 322h76" />
          </Glass>
        </g>
      );
    case "lantern":
      return (
        <g>
          {[
            [80, 60, 0.8],
            [160, 30, 1.1],
            [235, 90, 0.7],
          ].map(([x, y, s], i) => (
            <g key={i} transform={`translate(${x} ${y}) scale(${s})`}>
              <path d="M0 -60v40" stroke="#1A0606" strokeWidth="3" />
              <rect x="-18" y="-22" width="36" height="8" rx="2" fill="#2A0A0A" />
              <ellipse cx="0" cy="30" rx="50" ry="48" fill="#D6202E" />
              <path d="M-24 -10c-14 30-14 50 0 82M24 -10c14 30 14 50 0 82M0-16v94" stroke="#8A0E18" strokeWidth="2.5" fill="none" />
              <ellipse cx="0" cy="30" rx="30" ry="30" fill={accent} opacity="0.35" />
              <rect x="-18" y="74" width="36" height="8" rx="2" fill="#2A0A0A" />
              <path d="M-6 84v24M0 84v28M6 84v24" stroke={accent} strokeWidth="2" />
            </g>
          ))}
          <rect x="0" y="330" width="300" height="70" fill="#120404" opacity="0.6" />
        </g>
      );
    case "teapot":
      return (
        <g>
          <ellipse cx="150" cy="320" rx="120" ry="16" fill="#000" opacity="0.25" />
          <path d="M90 230c0-50 30-72 60-72s60 22 60 72-30 86-60 86-60-36-60-86z" fill={accent} />
          <path d="M210 240c30-8 42-30 50-46" stroke={accent} strokeWidth="14" strokeLinecap="round" fill="none" />
          <path d="M90 230c-30-6-36 40-4 46" stroke={accent} strokeWidth="10" fill="none" />
          <ellipse cx="150" cy="160" rx="34" ry="8" fill="#6B4A2A" />
          <circle cx="150" cy="148" r="9" fill="#6B4A2A" />
          <path d="M60 300h44l-6 24H66z" fill="#F7F1E4" />
          <path d="M200 300h44l-6 24h-32z" fill="#F7F1E4" />
          <path d="M140 132c-10-16 10-26 0-42M160 128c-10-16 10-26 0-42" stroke="#fff" strokeOpacity="0.3" strokeWidth="5" fill="none" strokeLinecap="round" />
        </g>
      );
    case "noodles":
      return (
        <g>
          <path d="M40 300h220c0 46-50 76-110 76S40 346 40 300z" fill="#F7F1E4" />
          <ellipse cx="150" cy="300" rx="110" ry="20" fill="#7A2A12" />
          <path d="M118 20l18 200M182 20l-18 200" stroke="#3A2414" strokeWidth="7" strokeLinecap="round" />
          {Array.from({ length: 9 }, (_, i) => (
            <path key={i} d={`M${136 + i * 3} 140c${-8 + i * 2} 60 ${10 - i * 3} 110 ${-10 + i * 2} 160`} stroke={accent} strokeWidth="4.5" fill="none" strokeLinecap="round" opacity="0.95" />
          ))}
          {[100, 190, 150].map((x, i) => (
            <circle key={i} cx={x} cy={296 + (i % 2) * 6} r="5" fill="none" stroke="#6BB04A" strokeWidth="3" />
          ))}
        </g>
      );
    case "duck":
      return (
        <g>
          <path d="M0 70h300" stroke="#2A1A10" strokeWidth="6" />
          {[90, 210].map((x, i) => (
            <g key={x} transform={`translate(${x} 70) scale(${i ? 0.85 : 1})`}>
              <path d="M-4 0v40h8V0" fill="#888" />
              <path d="M0 40c-50 10-62 90-40 150 10 28 70 28 80 0 22-60 10-140-40-150z" fill="#8E2A10" />
              <path d="M0 50c-30 10-40 70-26 120" stroke={accent} strokeWidth="6" opacity="0.6" fill="none" strokeLinecap="round" />
              <ellipse cx="0" cy="120" rx="34" ry="60" fill="#C2541E" opacity="0.4" />
            </g>
          ))}
        </g>
      );
    case "sun":
      return (
        <g>
          <circle cx="150" cy="230" r="80" fill={accent} />
          <rect x="0" y="250" width="300" height="150" fill="#3B0D0F" opacity="0.9" />
          {[262, 280, 300, 324].map((y, i) => (
            <path key={y} d={`M${60 - i * 10} ${y}h${180 + i * 20}`} stroke={accent} strokeWidth={6 - i} opacity={0.6 - i * 0.1} strokeLinecap="round" />
          ))}
          <path d="M40 250c20-40 40-70 50-110M90 140c-30-10-50 0-60 14M90 140c20-24 50-20 60-8M90 140c-10-30 10-46 30-46" stroke="#120404" strokeWidth="5" fill="none" strokeLinecap="round" />
        </g>
      );
    case "bar":
      return (
        <g>
          <path d="M40 260V120a110 110 0 0 1 220 0v140" stroke={accent} strokeWidth="5" fill="none" opacity="0.9" />
          <path d="M60 260V126a90 90 0 0 1 180 0v134" stroke="#F23A6A" strokeWidth="3" fill="none" opacity="0.7" />
          {[80, 110, 140, 170, 200].map((x, i) => (
            <path key={x} d={`M${x} 200v-${36 + (i % 3) * 12}h18v${36 + (i % 3) * 12}z`} fill="#120404" opacity="0.85" />
          ))}
          <path d="M70 160h160" stroke="#120404" strokeWidth="4" />
          <rect x="0" y="260" width="300" height="140" fill="#120404" />
          <path d="M0 262h300" stroke={accent} strokeWidth="3" opacity="0.7" />
          {/* figure in sunglasses, silhouette */}
          <circle cx="210" cy="226" r="22" fill="#1A0606" />
          <rect x="196" y="220" width="30" height="8" rx="4" fill="#000" />
          <path d="M180 300c4-40 18-54 30-54s28 14 32 54z" fill="#1A0606" />
          <path d="M120 262v-30M114 232h12" stroke="#FFF7EA" strokeOpacity="0.8" strokeWidth="2.5" />
        </g>
      );
    default:
      return null;
  }
}
