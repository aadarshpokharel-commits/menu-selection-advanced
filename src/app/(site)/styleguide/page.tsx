import type { Metadata } from "next";
import { themeColors } from "@/config/theme";
import { Button, Chip } from "@/components/ui/Button";
import { SectionTitle } from "@/components/ui/Reveal";
import { Logo } from "@/components/brand/Logo";

export const metadata: Metadata = { title: "Style guide", robots: { index: false } };

const swatches: { token: keyof typeof themeColors; use: string; dark?: boolean }[] = [
  { token: "crimson", use: "Primary, footer, headings on white", dark: true },
  { token: "maroon", use: "Dark sections, splash, booking card", dark: true },
  { token: "mustard", use: "CTAs and highlights" },
  { token: "tan", use: "Hero plate, menu book paper" },
  { token: "paper", use: "Page background" },
  { token: "ink", use: "Body text", dark: true },
  { token: "success", use: "Availability chips", dark: true },
  { token: "ember", use: "Flame accents" },
];

const tilt = ["-rotate-3", "rotate-2", "-rotate-1"];

export default function StyleGuide() {
  return (
    <div className="bg-maroon pt-[var(--nav-h)]">
      <div className="bg-paper">
        <div className="mx-auto max-w-[1440px] space-y-20 px-5 py-16 sm:px-8 lg:px-12 lg:py-24">
          <SectionTitle as="h1" eyebrow="Design system" lines={["The Wok", { text: "style guide", className: "text-ink" }]} />

          <section aria-labelledby="sg-colors">
            <h2 id="sg-colors" className="eyebrow mb-6 text-ink/60">Colour tokens</h2>
            <ul className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              {swatches.map((s) => (
                <li key={s.token} className="overflow-hidden rounded-[var(--radius-card)] bg-white shadow-soft">
                  <div className="h-24" style={{ background: `var(--${s.token})` }} />
                  <div className="p-4">
                    <p className="font-semibold">--{s.token}</p>
                    <p className="text-xs text-ink/60">{themeColors[s.token]}</p>
                    <p className="mt-1 text-sm text-ink/70">{s.use}</p>
                  </div>
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="sg-type" className="grid gap-10 lg:grid-cols-3">
            <h2 id="sg-type" className="sr-only">Typography</h2>
            <div>
              <p className="eyebrow mb-3 text-ink/60">Display · Anton</p>
              <p className="display text-7xl text-crimson">Red oil<br /><span className="text-ink">wontons</span></p>
            </div>
            <div>
              <p className="eyebrow mb-3 text-ink/60">Body · DM Sans</p>
              <p className="text-lg">Fiery, tangy, salty. Hand-folded pork and prawn wontons in chilli oil, black vinegar and garlic.</p>
              <p className="mt-3 text-sm text-ink/60">Small UI text for labels, notes and helper copy.</p>
            </div>
            <div className="rounded-[var(--radius-card)] bg-tan p-6">
              <p className="font-serif text-xs tracking-[0.2em] text-crimson uppercase [font-variant:small-caps]">Dim sum</p>
              <div className="mt-3 flex items-baseline gap-2 font-serif">
                <span className="text-xl">Truffle Siu Mai</span>
                <span aria-hidden className="flex-1 translate-y-[-4px] border-b-2 border-dotted border-ink/30" />
                <span className="text-xl">₹495</span>
              </div>
              <p className="mt-1 text-sm text-ink/70">Pork, prawn, black truffle, tobiko</p>
            </div>
          </section>

          <section aria-labelledby="sg-buttons">
            <h2 id="sg-buttons" className="eyebrow mb-6 text-ink/60">Buttons and chips</h2>
            <div className="flex flex-wrap items-center gap-3">
              <Button arrow>Order to my table</Button>
              <Button variant="crimson">View special</Button>
              <Button variant="ghost-dark">See the menu</Button>
              <Button size="sm" arrow>Book a Table</Button>
              <Chip active>From the Wok</Chip>
              <Chip>Dim Sum</Chip>
              <Chip>Sweets</Chip>
              <span className="inline-flex h-8 items-center gap-1.5 rounded-full bg-success/10 px-3 text-sm font-semibold text-success">
                <span className="h-2 w-2 rounded-full bg-success" /> 4 tables left
              </span>
            </div>
            <div className="mt-6 flex flex-wrap gap-3 rounded-[var(--radius-card)] bg-maroon p-6">
              <Button arrow>Request my table</Button>
              <Button variant="ghost-light">Book the bar</Button>
              <Logo />
            </div>
          </section>

          <section aria-labelledby="sg-cards">
            <h2 id="sg-cards" className="eyebrow mb-6 text-ink/60">Cards</h2>
            <ul className="flex gap-6 overflow-x-auto pb-6 [scrollbar-width:none]">
              {["Jasmine Negroni", "Oolong Fashioned", "Yuzu Sunset"].map((name, i) => (
                <li
                  key={name}
                  className={`${tilt[i]} relative flex h-80 w-60 shrink-0 flex-col justify-between rounded-[var(--radius-card)] bg-crimson p-5 text-paper shadow-lift transition-transform duration-500 ease-[var(--ease-spring)] hover:rotate-0`}
                >
                  <span className="display text-7xl text-mustard">0{i + 1}</span>
                  <div>
                    <p className="display text-3xl">{name}</p>
                    <p className="mt-1 text-sm text-paper/75">Photo arrives in Phase 2</p>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
