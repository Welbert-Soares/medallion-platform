"use client";

import { useRef } from "react";
import { MOTION, gsap, useGSAP } from "@/lib/gsap";

/**
 * Two rows of headline facts that slide in opposite directions as the page scrolls past them
 * (scrubbed, so they move only while scrolling). Static under "reduce motion".
 */
export function Faixa({ itens }: { itens: string[] }) {
  const raiz = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      gsap.matchMedia().add(MOTION, () => {
        const [a, b] = raiz.current!.querySelectorAll("[data-linha]");
        const gatilho = { trigger: raiz.current, start: "top bottom", end: "bottom top", scrub: 0.8 };
        gsap.fromTo(a, { xPercent: 0 }, { xPercent: -25, ease: "none", scrollTrigger: gatilho });
        gsap.fromTo(b, { xPercent: -25 }, { xPercent: 0, ease: "none", scrollTrigger: gatilho });
      });
    },
    { scope: raiz },
  );

  const linha = [...itens, ...itens, ...itens];
  return (
    <div ref={raiz} aria-hidden="true" className="overflow-hidden border-y border-gray-200 py-6 dark:border-gray-800">
      {[0, 1].map((i) => (
        <div key={i} data-linha className="flex w-max gap-10 whitespace-nowrap py-1 text-2xl font-bold tracking-tight md:text-4xl">
          {linha.map((t, j) => (
            <span key={j} className={(j + i) % 2 === 0 ? "text-primary" : "text-gray-300 dark:text-gray-700"}>
              {t} <span className="text-gold">✦</span>
            </span>
          ))}
        </div>
      ))}
    </div>
  );
}
