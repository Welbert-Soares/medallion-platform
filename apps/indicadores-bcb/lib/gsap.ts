"use client";

import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(ScrollTrigger, useGSAP);

/** With "reduce motion" on, nothing matches and content stays in its static final state. */
export const MOTION = "(prefers-reduced-motion: no-preference)";
/** Desktop without "reduce motion": smooth scroll and the heavier scrubbed effects. */
export const DESKTOP = "(min-width: 768px) and (prefers-reduced-motion: no-preference)";

/** Scenes that hold the screen still: never under "reduce motion" nor on short screens. Same condition as the `cena:` styles in globals.css. */
export const CENA = "(prefers-reduced-motion: no-preference) and (min-height: 520px)";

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

/**
 * Opening of an agent's page: the text rises in on load; on desktop, scrolling away moves text and drawing at
 * different speeds (parallax) and fades the text, while the glow drifts. Call it inside `useGSAP`.
 */
export function animarAbertura(raiz: Element) {
  const alvo = (nome: string) => raiz.querySelectorAll(`[data-${nome}]`);
  const mm = gsap.matchMedia();
  mm.add(MOTION, () => {
    gsap.fromTo(alvo("hero"), { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.9, ease: "power3.out", stagger: 0.12 });
    gsap.fromTo(alvo("hero-arte"), { opacity: 0, scale: 0.85 }, { opacity: 1, scale: 1, duration: 1.2, ease: "power3.out", delay: 0.2 });
  });
  mm.add(DESKTOP, () => {
    const gatilho = { trigger: raiz.querySelector("[data-hero-palco]"), start: "top top", end: "bottom top", scrub: 0.6 };
    gsap.to(alvo("hero-texto"), { y: -80, opacity: 0.2, ease: "none", scrollTrigger: gatilho });
    gsap.to(alvo("hero-arte"), { y: 60, rotate: -4, ease: "none", scrollTrigger: gatilho });
    gsap.to(alvo("brilho='a'"), { x: 120, y: 80, ease: "none", scrollTrigger: { ...gatilho, end: "+=1200" } });
    gsap.to(alvo("brilho='b'"), { x: -100, y: -60, ease: "none", scrollTrigger: { ...gatilho, end: "+=1200" } });
  });
}

/** Section titles (components/Titulo.tsx): each word rises in. Call it inside `gsap.matchMedia().add(MOTION, ...)`. */
export function animarTitulos(raiz: Element) {
  raiz.querySelectorAll("[data-titulo]").forEach((el) => {
    gsap.fromTo(
      el.querySelectorAll("[data-palavra]"),
      { opacity: 0, yPercent: 100 },
      { opacity: 1, yPercent: 0, duration: 0.8, ease: "power3.out", stagger: 0.08, scrollTrigger: { trigger: el, start: "top 85%", once: true } },
    );
  });
}

export { gsap, ScrollTrigger, useGSAP };
