"use client";

import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(ScrollTrigger, useGSAP);

/** With "reduce motion" on, nothing matches and content stays in its static final state. */
export const MOTION = "(prefers-reduced-motion: no-preference)";
/** Desktop without "reduce motion": smooth scroll and the heavier scrubbed effects. */
export const DESKTOP = "(min-width: 768px) and (prefers-reduced-motion: no-preference)";

/** Reveals the targets once, when the trigger enters the screen (same easing as the portfolio). */
export function reveal(targets: gsap.TweenTarget, trigger: Element, { y = 40, ...vars }: gsap.TweenVars = {}) {
  return gsap.fromTo(
    targets,
    { opacity: 0, y },
    {
      opacity: 1,
      y: 0,
      duration: 0.9,
      ease: "power3.out",
      stagger: 0.12,
      scrollTrigger: { trigger, start: "top 85%", once: true },
      ...vars,
    },
  );
}

export { gsap, ScrollTrigger, useGSAP };
