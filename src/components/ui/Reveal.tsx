"use client";

import { motion, type Variants } from "framer-motion";
import type { ReactNode } from "react";
import { clsx } from "clsx";

const ease = [0.22, 1, 0.36, 1] as const;

/** Gentle fade + upward slide when the element enters the viewport. */
export function Reveal({
  children,
  delay = 0,
  y = 28,
  className,
  as = "div",
}: {
  children: ReactNode;
  delay?: number;
  y?: number;
  className?: string;
  as?: "div" | "section" | "li" | "article";
}) {
  const Comp = motion[as];
  return (
    <Comp
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -12% 0px" }}
      transition={{ duration: 0.8, delay, ease }}
    >
      {children}
    </Comp>
  );
}

const line: Variants = {
  hidden: { y: "105%" },
  show: (i: number) => ({ y: "0%", transition: { duration: 0.85, delay: i * 0.08, ease } }),
};

/**
 * Section title whose lines slide up from behind a mask.
 * Pass an array to control line breaks, e.g. ["Set your", "own table"].
 */
export function SectionTitle({
  lines,
  eyebrow,
  tone = "light",
  className,
  as: Tag = "h2",
}: {
  lines: (string | { text: string; className?: string })[];
  eyebrow?: string;
  tone?: "light" | "dark";
  className?: string;
  as?: "h1" | "h2" | "h3";
}) {
  const MotionTag = motion[Tag];
  const color = tone === "light" ? "text-crimson" : "text-paper";
  const label = lines.map((l) => (typeof l === "string" ? l : l.text)).join(" ");
  return (
    <div className={className}>
      {eyebrow && (
        <Reveal y={12}>
          <p className={clsx("eyebrow mb-3", tone === "light" ? "text-ink/60" : "text-mustard")}>{eyebrow}</p>
        </Reveal>
      )}
      <MotionTag
        aria-label={label}
        className={clsx("display text-5xl sm:text-6xl lg:text-8xl", color)}
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, margin: "0px 0px -10% 0px" }}
      >
        {lines.map((l, i) => {
          const text = typeof l === "string" ? l : l.text;
          const cls = typeof l === "string" ? undefined : l.className;
          return (
            <span key={i} aria-hidden className="block overflow-hidden pb-[0.04em]">
              <motion.span
                className={clsx("block", cls)}
                custom={i}
                variants={line}
              >
                {text}
              </motion.span>
            </span>
          );
        })}
      </MotionTag>
    </div>
  );
}
