"use client";

import { LazyMotion, MotionConfig, domAnimation } from "framer-motion";

/** Lazy Framer features: components use `m.*`, never `motion.*`. */
export function MotionProvider({ children }: { children: React.ReactNode }) {
  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </LazyMotion>
  );
}
