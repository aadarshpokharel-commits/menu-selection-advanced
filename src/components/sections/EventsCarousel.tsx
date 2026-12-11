import type { BarEvent } from "@/data/types";
import { WEEKDAYS } from "@/data/content";
import { PhotoArt } from "@/components/art/PhotoArt";
import { ButtonLink } from "@/components/ui/Button";
import { SectionTitle } from "@/components/ui/Reveal";

function EventCard({ e, hidden }: { e: BarEvent; hidden?: boolean }) {
  return (
    <li className="w-[78vw] max-w-[320px] shrink-0 px-2.5 sm:w-[320px]" aria-hidden={hidden || undefined}>
      <article className="flex h-full flex-col overflow-hidden rounded-[24px] bg-paper text-ink shadow-lift">
        <div className="relative h-48">
          <PhotoArt spec={e.art} seed={`${e.id}${hidden ? "-b" : ""}`} src={e.imageUrl} sizes="(min-width: 1024px) 25vw, 75vw" className="absolute inset-0" />
          <span className="absolute top-4 left-4 rounded-full bg-mustard px-3 py-1 text-xs font-bold tracking-wider text-ink uppercase">{WEEKDAYS[e.weekday]}</span>
        </div>
        <div className="flex flex-1 flex-col p-5">
          <p className="text-xs font-semibold text-ink/50">{e.time}</p>
          <h3 className="display mt-1 text-3xl text-crimson">{e.title}</h3>
          <p className="mt-2 flex-1 text-sm text-ink/70">{e.blurb}</p>
          <ButtonLink href="#book" size="sm" variant="crimson" arrow className="mt-4 self-start" tabIndex={hidden ? -1 : undefined}>
            {e.cta === "RSVP" ? "RSVP" : "Book"}
          </ButtonLink>
        </div>
      </article>
    </li>
  );
}

/** 9c: weekly events. Auto-scrolling marquee of cards, paused on hover or keyboard focus. */
export function EventsCarousel({ events }: { events: BarEvent[] }) {
  return (
    <section id="events" aria-labelledby="events-title" className="overflow-hidden bg-crimson py-16 text-paper lg:py-24">
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
        <SectionTitle eyebrow="At the bar this week" lines={["Every night", { text: "has a mood.", className: "text-mustard" }]} tone="dark" />
      </div>
      <div className="marquee group/events mt-10 focus-within:[&_.marquee-track]:[animation-play-state:paused]">
        <ul className="marquee-track py-4" data-pause-on-hover="true" style={{ ["--marquee-duration" as string]: "55s" }}>
          {events.map((e) => (
            <EventCard key={e.id} e={e} />
          ))}
          {events.map((e) => (
            <EventCard key={`${e.id}-dup`} e={e} hidden />
          ))}
        </ul>
      </div>
    </section>
  );
}
