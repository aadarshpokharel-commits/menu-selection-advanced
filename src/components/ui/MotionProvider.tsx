"use client";

import { MotionConfig } from "framer-motion";
import type { ReactNode } from "react";

/**
 * Honour prefers-reduced-motion globally: Framer skips transform/layout
 * animations for those users while keeping opacity fades. Using this instead of
 * per-component `useReducedMotion()` keeps server and client markup identical.
 */
export function MotionProvider({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
