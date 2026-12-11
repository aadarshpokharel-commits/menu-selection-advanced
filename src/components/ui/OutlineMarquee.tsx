import { clsx } from "clsx";

/** Large outlined display-type marquee, slightly skewed. Used around the split-screen and as section dividers. */
export function OutlineMarquee({
  words,
  reverse,
  className,
  strokeClass = "text-outline-tan",
  duration = 36,
  skew = -2,
}: {
  words: readonly string[];
  reverse?: boolean;
  className?: string;
  strokeClass?: string;
  duration?: number;
  skew?: number;
}) {
  const half = (hidden: boolean) => (
    <div className="flex shrink-0 items-center" aria-hidden={hidden || undefined}>
      {[...words, ...words].map((w, i) => (
        <span key={i} className="flex items-center">
          <span className={clsx("display px-6 text-6xl italic sm:text-8xl lg:text-[9rem]", strokeClass)}>{w}</span>
          <span aria-hidden className="h-3 w-3 rotate-45 bg-mustard sm:h-4 sm:w-4" />
        </span>
      ))}
    </div>
  );
  return (
    <div className={clsx("marquee py-2", className)} style={{ transform: `skewY(${skew}deg)` }}>
      <p className="sr-only">{words.join(", ")}</p>
      <div
        className="marquee-track"
        data-direction={reverse ? "reverse" : undefined}
        style={{ ["--marquee-duration" as string]: `${duration}s` }}
        aria-hidden
      >
        {half(false)}
        {half(true)}
      </div>
    </div>
  );
}
