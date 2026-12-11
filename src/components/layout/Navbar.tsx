"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { clsx } from "clsx";
import { siteConfig } from "@/config/site";
import { Logo } from "@/components/brand/Logo";
import { ButtonLink } from "@/components/ui/Button";
import { useSiteData } from "@/components/providers/SiteData";

function AccountIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className="h-5 w-5">
      <circle cx="12" cy="8.5" r="3.75" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <path d="M4.5 20c1.3-3.6 4.2-5.5 7.5-5.5s6.2 1.9 7.5 5.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function MenuToggle({ open }: { open: boolean }) {
  return (
    <span className="relative block h-4 w-6" aria-hidden>
      <span className={clsx("absolute left-0 h-0.5 w-6 rounded bg-current transition-all duration-300", open ? "top-[7px] rotate-45" : "top-0")} />
      <span className={clsx("absolute top-[7px] left-0 h-0.5 w-6 rounded bg-current transition-opacity duration-200", open && "opacity-0")} />
      <span className={clsx("absolute left-0 h-0.5 w-6 rounded bg-current transition-all duration-300", open ? "top-[7px] -rotate-45" : "top-[14px]")} />
    </span>
  );
}

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const reduce = useReducedMotion();
  const { site } = useSiteData();
  const toggleRef = useRef<HTMLButtonElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Lock scroll, close on Escape, keep focus inside the overlay while open.
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
      if (e.key === "Tab" && overlayRef.current) {
        const nodes = overlayRef.current.querySelectorAll<HTMLElement>("a,button");
        const all = [toggleRef.current, ...Array.from(nodes)].filter(Boolean) as HTMLElement[];
        const first = all[0];
        const last = all[all.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const close = () => mq.matches && setOpen(false);
    mq.addEventListener("change", close);
    return () => mq.removeEventListener("change", close);
  }, []);

  const solid = scrolled || open;

  return (
    <header
      className={clsx(
        "fixed inset-x-0 top-0 z-50 transition-[background-color,backdrop-filter,box-shadow] duration-500",
        solid && !open ? "bg-maroon/75 shadow-[0_8px_30px_-12px_rgb(0_0_0/0.5)] backdrop-blur-md" : "bg-transparent",
      )}
    >
      <nav
        aria-label="Main"
        className="mx-auto flex h-[var(--nav-h)] max-w-[1440px] items-center justify-between gap-4 px-5 sm:px-8 lg:px-12"
      >
        <Link href="/" aria-label={`${site.brandName}, home`} className="relative z-10 rounded-md" onClick={() => setOpen(false)}>
          <Logo name={site.brandName} />
        </Link>

        <ul className="hidden items-center gap-1 lg:flex">
          {siteConfig.nav.map((l) => (
            <li key={l.href + l.label}>
              <Link
                href={l.href}
                className="relative rounded-full px-4 py-2 text-sm font-medium text-paper/85 transition-colors hover:text-mustard"
              >
                {l.label}
              </Link>
            </li>
          ))}
        </ul>

        <div className="relative z-10 flex items-center gap-2 sm:gap-3">
          <span className="hidden sm:block">
            <ButtonLink href={siteConfig.bookCta.href} size="sm" arrow>
              {siteConfig.bookCta.label}
            </ButtonLink>
          </span>
          <Link
            href={siteConfig.accountHref}
            aria-label="Sign in"
            className="grid h-10 w-10 place-items-center rounded-full text-paper/90 ring-1 ring-paper/25 transition-colors hover:bg-paper hover:text-ink"
          >
            <AccountIcon />
          </Link>
          <button
            ref={toggleRef}
            type="button"
            className="grid h-10 w-10 place-items-center rounded-full text-paper ring-1 ring-paper/25 lg:hidden"
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((o) => !o)}
          >
            <MenuToggle open={open} />
          </button>
        </div>
      </nav>

      <AnimatePresence>
        {open && (
          <motion.div
            ref={overlayRef}
            id="mobile-menu"
            role="dialog"
            aria-modal="true"
            aria-label="Site menu"
            className="fixed inset-0 z-0 flex flex-col overflow-y-auto bg-maroon px-6 pt-[calc(var(--nav-h)+2rem)] pb-10 lg:hidden"
            initial={reduce ? { opacity: 0 } : { clipPath: "circle(0% at calc(100% - 44px) 36px)" }}
            animate={reduce ? { opacity: 1 } : { clipPath: "circle(150% at calc(100% - 44px) 36px)" }}
            exit={reduce ? { opacity: 0 } : { clipPath: "circle(0% at calc(100% - 44px) 36px)" }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          >
            {/* decorative tan plate */}
            <div aria-hidden className="plate-rings pointer-events-none absolute -right-40 -bottom-40 h-[28rem] w-[28rem] rounded-full opacity-15" />
            <ul className="relative flex flex-col gap-1">
              {siteConfig.nav.map((l, i) => (
                <motion.li
                  key={l.href + l.label}
                  initial={reduce ? false : { opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.12 + i * 0.06, duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                >
                  <Link
                    href={l.href}
                    onClick={() => setOpen(false)}
                    className="display group flex items-baseline gap-3 py-1 text-[3.25rem] text-paper transition-colors hover:text-mustard sm:text-6xl"
                  >
                    <span className="font-sans text-xs font-semibold tracking-widest text-mustard/80">0{i + 1}</span>
                    {l.label}
                  </Link>
                </motion.li>
              ))}
            </ul>
            <motion.div
              className="relative mt-auto space-y-6 pt-10"
              initial={reduce ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.45 }}
            >
              <ButtonLink href={siteConfig.bookCta.href} size="lg" arrow className="w-full" onClick={() => setOpen(false)}>
                {siteConfig.bookCta.label}
              </ButtonLink>
              <div className="flex flex-wrap justify-between gap-4 text-sm text-paper/70">
                <a href={site.phoneHref} className="hover:text-mustard">{site.phone}</a>
                <a href={site.instagram.href} className="hover:text-mustard" target="_blank" rel="noreferrer">
                  {site.instagram.handle}
                </a>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
