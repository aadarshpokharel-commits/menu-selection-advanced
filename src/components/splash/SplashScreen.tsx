"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { siteConfig } from "@/config/site";
import { WokMark } from "@/components/brand/Logo";
import { EmberCanvas } from "./EmberCanvas";
import { useSiteData } from "@/components/providers/SiteData";

export const SPLASH_KEY = "wok:splash-seen";

/**
 * Inline script for <head>: marks returning visitors before first paint so the
 * server-rendered splash is hidden by CSS and never flashes.
 */
export const splashBootScript = `try{if(sessionStorage.getItem("${SPLASH_KEY}")){document.documentElement.dataset.splash="seen"}}catch(e){}`;

function waitForAssets(): Promise<void> {
  const fonts = document.fonts?.ready ?? Promise.resolve();
  const load =
    document.readyState === "complete"
      ? Promise.resolve()
      : new Promise<void>((r) => window.addEventListener("load", () => r(), { once: true }));
  return Promise.all([fonts, load]).then(() => undefined);
}

export function SplashScreen() {
  const [visible, setVisible] = useState(true);
  const { site } = useSiteData();

  useEffect(() => {
    if (document.documentElement.dataset.splash === "seen") {
      setVisible(false);
      return;
    }
    const { minMs, maxMs } = siteConfig.splash;
    const min = new Promise((r) => setTimeout(r, minMs));
    const max = new Promise((r) => setTimeout(r, maxMs));
    let cancelled = false;
    document.body.style.overflow = "hidden";

    Promise.race([Promise.all([min, waitForAssets()]), max]).then(() => {
      if (cancelled) return;
      try {
        sessionStorage.setItem(SPLASH_KEY, "1");
      } catch {}
      setVisible(false);
    });
    return () => {
      cancelled = true;
      document.body.style.overflow = "";
    };
  }, []);

  useEffect(() => {
    if (!visible) document.body.style.overflow = "";
  }, [visible]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="splash"
          data-splash-screen
          className="fixed inset-0 z-[100] grid place-items-center bg-[radial-gradient(ellipse_at_50%_60%,var(--maroon)_0%,var(--maroon-ink)_70%)]"
          initial={false}
          exit={{ opacity: 0, transition: { duration: 0.7, ease: [0.22, 1, 0.36, 1] } }}
          role="status"
          aria-label={`Loading ${site.brandName}`}
        >
          <EmberCanvas className="absolute inset-0 h-full w-full" />
          <motion.div
            className="relative flex flex-col items-center text-paper"
            initial={{ opacity: 0, y: 12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 1.04, transition: { duration: 0.5 } }}
            transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="relative">
              <div aria-hidden className="absolute inset-0 -z-10 scale-150 rounded-full bg-ember/25 blur-3xl" />
              <WokMark flicker className="h-28 w-28 sm:h-36 sm:w-36" />
            </div>
            <p className="display mt-4 text-5xl sm:text-6xl">{site.brandName}</p>
            <p className="eyebrow mt-3 text-mustard/90">{site.tagline}</p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
