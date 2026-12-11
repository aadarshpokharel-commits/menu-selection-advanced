import type { SpecialPromo as Special } from "@/data/types";
import { DishArt } from "@/components/art/DishArt";
import { ButtonLink } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";

function Sticker({ text }: { text: string }) {
  const label = `${text} · ${text} · `;
  return (
    <div className="relative grid h-32 w-32 place-items-center sm:h-36 sm:w-36" aria-hidden>
      <svg viewBox="0 0 120 120" className="animate-spin-slow absolute inset-0 h-full w-full">
        <defs>
          <path id="sticker-circle" d="M60 60m-44 0a44 44 0 1 1 88 0a44 44 0 1 1 -88 0" />
        </defs>
        <circle cx="60" cy="60" r="58" fill="var(--mustard)" />
        <text fontSize="12.5" fontWeight="800" letterSpacing="2.5" fill="var(--ink)" style={{ textTransform: "uppercase", fontFamily: "var(--font-sans)" }}>
          <textPath href="#sticker-circle">{label}</textPath>
        </text>
      </svg>
      <span className="font-hand relative rotate-[-8deg] text-3xl leading-none font-bold text-crimson">Chef&apos;s
        <br />pick</span>
    </div>
  );
}

/** 9b: admin-controlled "Today's special" card. */
export function SpecialPromo({ promo }: { promo: Special }) {
  return (
    <section aria-labelledby="special-title" className="bg-white px-3 py-10 sm:px-5 lg:py-16">
      <Reveal className="mx-auto max-w-[1300px]">
        <div className="relative grid overflow-hidden rounded-[32px] bg-crimson text-paper md:grid-cols-[1.1fr_1fr]">
          <div className="relative z-10 p-8 sm:p-12 lg:p-16">
            <p className="font-hand text-4xl text-mustard">{promo.eyebrow}</p>
            <h2 id="special-title" className="display mt-1 text-[clamp(3.25rem,7vw,7rem)]">
              {promo.title}
            </h2>
            <p className="eyebrow mt-4 text-mustard">{promo.badge}</p>
            <p className="mt-3 max-w-md text-paper/85">{promo.line}</p>
            <ButtonLink href="#menu" arrow className="mt-8">
              View special
            </ButtonLink>
          </div>
          <div className="relative grid min-h-[320px] place-items-center p-6">
            <div aria-hidden className="plate-rings absolute -right-24 -bottom-24 h-[130%] w-[130%] rounded-full opacity-90 md:-right-40" />
            <DishArt spec={promo.art} seed={promo.id} src={promo.imageUrl} title="Steamed sea bass with ginger and scallion" className="relative w-[78%] max-w-[420px] drop-shadow-[0_30px_30px_rgba(0,0,0,0.4)]" />
            <div className="absolute top-4 right-4 sm:top-8 sm:right-8">
              <Sticker text={promo.badge} />
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
