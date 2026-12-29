"use client";

import { Fragment, useRef, type CSSProperties } from "react";
import { FUNDO_DO_TOUR, VERDE_DA_CENA } from "@/lib/cores";
import { CENA, gsap, useGSAP } from "@/lib/gsap";

const PALAVRAS =
  "O Banco Central publica. A plataforma busca todo dia, confere e organiza. Só então o agente responde. Siga o caminho desse número.".split(" ");

/** Between the opening and the tour, on the same green: the sentence lights up word by word, with the screen still. */
export function Frase() {
  const secao = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      gsap.matchMedia().add(CENA, () => {
        gsap
          .timeline({ scrollTrigger: { trigger: secao.current, start: "top 35%", end: "bottom bottom", scrub: 0.6 } })
          .fromTo("[data-palavra]", { opacity: 0.18 }, { opacity: 1, stagger: 0.1, duration: 0.3, ease: "none" })
          .to({}, { duration: 0.4 }); // time to read it whole
      });
    },
    { scope: secao },
  );

  return (
    <section
      ref={secao}
      aria-label="Como o dado chega ao agente"
      className="relative bg-(--verde) text-white cena:h-[220svh] cena:bg-(--tour)"
      style={{ "--verde": VERDE_DA_CENA, "--tour": FUNDO_DO_TOUR } as CSSProperties}
    >
      {/* Fades together with the tour's, in components/CenaTour.tsx. */}
      <div data-chegada aria-hidden="true" className="absolute inset-0 hidden bg-(--verde) cena:block" />
      <div className="py-20 cena:sticky cena:top-0 cena:grid cena:h-svh cena:items-center cena:pb-0 cena:pt-15">
        <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="max-w-272 text-[clamp(2rem,5.6vw,4.4rem)] font-bold leading-[1.12] tracking-[-.03em]">
            {PALAVRAS.map((palavra, i) => (
              <Fragment key={i}>
                <span data-palavra className={i === PALAVRAS.length - 1 ? "text-[#ffd980]" : undefined}>
                  {palavra}
                </span>{" "}
              </Fragment>
            ))}
          </p>
        </div>
      </div>
    </section>
  );
}
