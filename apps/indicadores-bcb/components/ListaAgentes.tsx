"use client";

import { useRef } from "react";
import { DESKTOP, MOTION, gsap, useGSAP } from "@/lib/gsap";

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
          cartoes.forEach((c) =>
            gsap.fromTo(
              c,
              { opacity: 0, y: 60, rotate: -2 },
              { opacity: 1, y: 0, rotate: 0, duration: 0.8, ease: "power3.out", scrollTrigger: { trigger: c, start: "top 88%", once: true } },
            ),
          );
          return;
        }
        const gatilho = {
          trigger: lista.current,
          start: "top 95%",
          // The cards must align wherever the page can stop: 260 px is about where a link to #agentes leaves the list, which
          // is past 35% of a short window; clamp covers a very tall one, where the page may end before the list gets there.
          end: () => `clamp(top ${Math.max(window.innerHeight * 0.35, 260)}px)`,
          scrub: 0.6,
        };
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
