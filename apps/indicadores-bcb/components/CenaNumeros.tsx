"use client";

import { useRef } from "react";
import { num } from "@/lib/formato";
import { MOTION, ScrollTrigger, gsap, useGSAP } from "@/lib/gsap";

/**
 * Moves the home's numbers, drawn on the server by components/Numeros.tsx: the bars (`data-barra`) grow and the
 * counts (`data-contagem`, the real value) go up from zero when they enter the screen.
 */
export function CenaNumeros({ className, children }: { className: string; children: React.ReactNode }) {
  const raiz = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      // The section is streamed in after the page, and its list of tables opens and closes: both move what is below.
      ScrollTrigger.refresh();
      const detalhes = raiz.current!.querySelector("details");
      const medir = () => ScrollTrigger.refresh();
      detalhes?.addEventListener("toggle", medir);

      gsap.matchMedia().add(MOTION, () => {
        const barras = gsap.utils.toArray<HTMLElement>("[data-barra]", raiz.current);
        gsap.fromTo(
          barras,
          { scaleX: 0 },
          { scaleX: 1, stagger: 0.12, duration: 1, ease: "power3.out", scrollTrigger: { trigger: barras[0], start: "top 85%", once: true } },
        );

        const contagens = gsap.utils.toArray<HTMLElement>("[data-contagem]", raiz.current);
        contagens.forEach((el) => {
          const contador = { v: 0 };
          el.textContent = "0";
          gsap.to(contador, {
            v: Number(el.dataset.contagem),
            duration: 1.2,
            ease: "power2.out",
            onUpdate: () => {
              el.textContent = num(contador.v, 0);
            },
            scrollTrigger: { trigger: el, start: "top 88%", once: true },
          });
        });
        return () => contagens.forEach((el) => (el.textContent = num(Number(el.dataset.contagem), 0)));
      });
      return () => detalhes?.removeEventListener("toggle", medir);
    },
    { scope: raiz },
  );

  return <div ref={raiz} className={className}>{children}</div>;
}
