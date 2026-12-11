import { clsx } from "clsx";
import { siteConfig } from "@/config/site";

type MarkProps = { className?: string; flicker?: boolean; title?: string };

/** Original flaming-wok mark: a wok bowl with handle, three flame tongues above. */
export function WokMark({ className, flicker = false, title }: MarkProps) {
  return (
    <svg
      viewBox="0 0 64 64"
      className={className}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      <defs>
        <linearGradient id="wok-flame" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="var(--crimson)" />
          <stop offset="0.45" stopColor="var(--ember)" />
          <stop offset="1" stopColor="var(--mustard)" />
        </linearGradient>
      </defs>
      <g className={clsx(flicker && "animate-flicker")}>
        <path
          d="M32 6c3 6 9 9 9 17a9 9 0 0 1-18 0c0-4 2-6 3-9 1 3 3 4 4 4-1-5 0-9 2-12z"
          fill="url(#wok-flame)"
        />
        <path d="M20 16c2 4 5 6 5 10a5 5 0 0 1-10 0c0-3 2-5 5-10z" fill="url(#wok-flame)" opacity="0.85" />
        <path d="M44 16c3 5 5 7 5 10a5 5 0 0 1-10 0c0-4 3-6 5-10z" fill="url(#wok-flame)" opacity="0.85" />
      </g>
      {/* wok bowl */}
      <path d="M6 34h52c0 11-11.6 20-26 20S6 45 6 34z" fill="currentColor" />
      <path d="M10 37h44" stroke="var(--maroon)" strokeOpacity="0.35" strokeWidth="1.5" strokeLinecap="round" />
      {/* handle */}
      <path d="M57 36.5 63 34" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M1 34.5h5" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

type LogoProps = {
  className?: string;
  markClassName?: string;
  /** "light" = cream text for dark backgrounds, "dark" = ink text for light backgrounds */
  tone?: "light" | "dark";
  /** Brand name from site settings; defaults to the config name */
  name?: string;
};

export function Logo({ className, markClassName, tone = "light", name = siteConfig.brand.name }: LogoProps) {
  const [first, ...rest] = name.split(" ");
  const hasArticle = rest.length > 0;
  return (
    <span className={clsx("inline-flex items-center gap-2", tone === "light" ? "text-paper" : "text-ink", className)}>
      <WokMark className={clsx("h-9 w-9 shrink-0", markClassName)} />
      <span className="display flex flex-col text-[1.35rem] leading-[0.82]">
        {hasArticle && <span className="text-[0.55em] tracking-[0.3em] text-mustard">{first}</span>}
        <span>{hasArticle ? rest.join(" ") : first}</span>
      </span>
    </span>
  );
}
