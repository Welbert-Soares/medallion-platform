"use client";

import { useRef } from "react";
import type { IconType } from "react-icons";
import { m } from "framer-motion";
import { cardHover } from "@/lib/animacoes";
import { MOTION, gsap, useGSAP } from "@/lib/gsap";

type Props = {
  icone: IconType;
  titulo: string;
  valor: number | null;
  formatar: (v: number) => string;
  unidade?: string;
  comparacao?: string;
  periodo: string;
};

/** One headline number (counts up from zero on first view) with unit, comparison, period and source. */
export function Kpi({ icone: Icone, titulo, valor, formatar, unidade, comparacao, periodo }: Props) {
  const numero = useRef<HTMLSpanElement>(null);

  useGSAP(
    () => {
      if (valor === null || !numero.current) return;
      const el = numero.current;
      const mm = gsap.matchMedia();
      mm.add(MOTION, () => {
        const contador = { v: 0 };
        gsap.to(contador, {
          v: valor,
          duration: 1.4,
          ease: "power3.out",
          delay: 0.2,
          scrollTrigger: { trigger: el, start: "top 90%", once: true },
          onUpdate: () => {
            el.textContent = formatar(contador.v);
          },
        });
        return () => {
          el.textContent = formatar(valor);
        };
      });
    },
    { dependencies: [valor] },
  );

  return (
    // GSAP reveals the wrapper; Framer lifts the card: never both on the same transform.
    <div data-reveal className="flex">
    <m.div
      {...cardHover}
      className="flex w-full flex-col gap-1 rounded-lg bg-white p-6 shadow-md transition-shadow hover:shadow-xl dark:bg-dark/50"
    >
      <div className="mb-3 inline-flex h-11 w-11 items-center justify-center rounded-lg bg-primary/10">
        <Icone aria-hidden="true" className="h-5 w-5 text-primary" />
      </div>
      <h3 className="text-sm font-medium text-gray-600 dark:text-gray-300">{titulo}</h3>
      <p className="text-4xl font-bold tracking-tight text-primary">
        <span ref={numero}>{valor === null ? "–" : formatar(valor)}</span>
        {unidade && <span className="ml-1 text-base font-medium text-gray-500 dark:text-gray-400">{unidade}</span>}
      </p>
      {comparacao && <p className="text-sm font-medium text-gray-900 dark:text-white">{comparacao}</p>}
      <p className="mt-auto pt-3 text-xs text-gray-500 dark:text-gray-400">{periodo} · Banco Central (SGS)</p>
    </m.div>
    </div>
  );
}

export function KpiCarregando() {
  return (
    <div className="flex h-48 flex-col gap-3 rounded-lg bg-white p-6 shadow-md dark:bg-dark/50" aria-busy="true">
      <div className="h-11 w-11 animate-pulse rounded-lg bg-primary/10" />
      <div className="h-4 w-24 animate-pulse rounded bg-gray-100 dark:bg-gray-800" />
      <div className="h-9 w-32 animate-pulse rounded bg-gray-100 dark:bg-gray-800" />
      <div className="h-4 w-40 animate-pulse rounded bg-gray-100 dark:bg-gray-800" />
    </div>
  );
}
