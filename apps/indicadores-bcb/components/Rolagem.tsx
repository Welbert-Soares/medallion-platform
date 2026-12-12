"use client";

import { useEffect, useRef } from "react";
import Lenis from "lenis";
import "lenis/dist/lenis.css";
import { DESKTOP, MOTION, ScrollTrigger, gsap, useGSAP } from "@/lib/gsap";

/**
 * Smooth scroll (Lenis) synced with ScrollTrigger, as on the portfolio: desktop only and never
 * under "reduce motion"; phones keep native scrolling. Also draws the reading progress bar.
 */
export function Rolagem() {
  const barra = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const query = window.matchMedia(DESKTOP);
    let lenis: Lenis | null = null;
    const tick = (time: number) => lenis?.raf(time * 1000);
    const start = () => {
      lenis = new Lenis({ anchors: true });
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);
    };
    const stop = () => {
      gsap.ticker.remove(tick);
      gsap.ticker.lagSmoothing(500, 33);
      lenis?.destroy();
      lenis = null;
    };
    const sync = () => {
      stop();
      if (query.matches) start();
    };
    sync();
    query.addEventListener("change", sync);
    return () => {
      query.removeEventListener("change", sync);
      stop();
    };
  }, []);

  useGSAP(() => {
    gsap.matchMedia().add(MOTION, () => {
      gsap.fromTo(
        barra.current,
        { scaleX: 0 },
        { scaleX: 1, ease: "none", scrollTrigger: { start: 0, end: "max", scrub: 0.3 } },
      );
    });
  });

  return (
    <div
      ref={barra}
      aria-hidden="true"
      className="fixed inset-x-0 top-0 z-50 h-1 origin-left scale-x-0 bg-gradient-to-r from-primary to-gold motion-reduce:hidden"
    />
  );
}
