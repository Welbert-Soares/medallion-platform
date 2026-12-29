"use client";

import { useRef } from "react";
import { DESKTOP, MOTION, gsap, reveal, useGSAP } from "@/lib/gsap";

/**
 * The home's cards (`<li>` children, drawn on the server). Side by side, they arrive together, a little tilted, and
 * open with the scroll; stacked on a phone, or alone, each one rises when it enters the screen.
 */
export function ListaAgentes({ className, children }: { className: string; children: React.ReactNode }) {
  const lista = useRef<HTMLUListElement>(null);

  useGSAP(
    () => {
      gsap.matchMedia().add({ movimento: MOTION, computador: DESKTOP }, (contexto) => {
        const { movimento, computador } = contexto.conditions!;
        if (!movimento) return;
        const cartoes = gsap.utils.toArray<HTMLElement>("li", lista.current);
        if (!computador || cartoes.length < 2) {
          cartoes.forEach((c) => reveal(c, c, { y: 60, duration: 0.8 }));
          return;
        }
        // clamp: on a very tall screen the page may end before the list gets that high, and the cards must still align.
        const gatilho = { trigger: lista.current, start: "top 95%", end: "clamp(top 35%)", scrub: 0.6 };
        cartoes.forEach((c, i) => {
          const lado = i % 2 ? -1 : 1; // the left one comes from the right, and the other way round
          gsap.fromTo(
            c,
            { xPercent: 52 * lado, rotate: -5 * lado, y: 60 },
            { xPercent: 0, rotate: 0, y: 0, ease: "power1.out", scrollTrigger: gatilho },
          );
        });
      });
    },
    { scope: lista },
  );

  return <ul ref={lista} className={className}>{children}</ul>;
}
