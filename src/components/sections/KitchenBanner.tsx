import { PhotoArt } from "@/components/art/PhotoArt";
import { photo } from "@/data/photos";
import { ButtonLink } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";

/** 7a: wide moody kitchen banner. */
export function KitchenBanner() {
  return (
    <section aria-labelledby="kitchen-title" className="bg-white px-3 pb-3 sm:px-5 sm:pb-5">
      <div className="relative isolate overflow-hidden rounded-[28px] bg-maroon-ink">
        <PhotoArt
          spec={{ motif: "flames", tone: ["#120404", "#5A1408"], accent: "#FF7A1A" }}
          seed="kitchen"
          src={photo("scenes", "kitchen")}
          sizes="100vw"
          className="absolute inset-0 -z-10 opacity-90 [&>svg:first-child]:translate-x-[22%] max-md:[&>svg:first-child]:translate-x-0 max-md:[&>svg:first-child]:translate-y-[18%]"
        />
        <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-r from-maroon-ink via-maroon-ink/70 to-transparent max-md:bg-gradient-to-b" />
        <div className="mx-auto flex min-h-[70svh] max-w-[1440px] flex-col justify-center px-6 py-20 sm:px-10 lg:min-h-[560px] lg:px-14">
          <Reveal>
            <p className="eyebrow text-mustard">The kitchen</p>
            <h2 id="kitchen-title" className="display mt-4 max-w-[12ch] text-[clamp(3rem,7vw,7rem)] text-paper">
              Clean flavours, <span className="text-mustard">fierce fire,</span> honest ingredients
            </h2>
            <p className="mt-5 max-w-md text-paper/75">
              Two woks, one roast oven, a wall of bamboo steamers and a team who would rather cook it twice than serve it wrong.
            </p>
            <ButtonLink href="#menu" arrow className="mt-8">
              See the menu
            </ButtonLink>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
