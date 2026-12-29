"use client";

import { useRef, useState, type CSSProperties, type ReactNode } from "react";
import { VERDE_DA_CENA } from "@/lib/cores";
import { CENA, gsap, useGSAP } from "@/lib/gsap";
import { rolarAte } from "./Rolagem";

export type Etapa = {
  nome: string;
  /** Color of the Layer and, for the whole section, its dark tone. The same in both themes. */
  cor: string;
  fundo: string;
  frase: string;
  quadro: ReactNode;
  /** Label of the button that opens the technical detail. */
  detalhe?: string;
  onde: string;
  codigo: string;
};

const QUADRO = "rounded-[22px] border";
/** Within its unit of the timeline, a step is complete and still at `PARADA`; it counts as the current one `ANTES` it starts. */
const PARADA = 0.6;
const ANTES = 0.12;
const LADO_A_LADO = "min-[900px]:cena:col-start-2 min-[900px]:cena:row-start-1";

/**
 * The tour as a single scene: the screen holds still (`position: sticky`) while the scroll runs through the steps, one
 * unit of the timeline each. The `cena:` styles hold the screen; without them (reduced motion, short screens, no
 * JavaScript) the steps are simply stacked, all complete. Steps out of the scene are only transparent, never hidden
 * from the keyboard or from screen readers. The height (760svh) was set for six steps: change it along with them.
 */
export function CenaTour({ etapas, titulo, nota }: { etapas: Etapa[]; titulo: string; nota: string }) {
  const secao = useRef<HTMLElement>(null);
  const trilha = useRef<HTMLElement>(null);
  const [atual, setAtual] = useState(0);
  const indo = useRef<number | null>(null); // the step a click or the focus is scrolling to

  useGSAP(
    () => {
      const cena = secao.current!;
      const barras = [...trilha.current!.querySelectorAll<HTMLElement>("button")];
      const passos = [...cena.querySelectorAll<HTMLElement>("[data-etapa]")];
      const fim = passos.length;

      gsap.matchMedia().add({ cena: CENA, largo: "(min-width: 900px)" }, ({ conditions }) => {
        if (!conditions!.cena) return;
        const salto = conditions!.largo ? 50 : 15;
        // One tween for the green on both sides of the edge, the sentence's (components/Frase.tsx) and the tour's: no seam.
        gsap.to(document.querySelectorAll("[data-chegada]"), { opacity: 0, ease: "none", scrollTrigger: { trigger: cena, start: "top 60%", end: "top top", scrub: true } });
        const tl = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: { trigger: cena, start: "top top", end: "bottom bottom", scrub: 0.6 },
          onUpdate() {
            const t = tl.time();
            barras.forEach((b, i) => b.style.setProperty("--feito", String(gsap.utils.clamp(0, 1, t - i))));
            const n = Math.min(fim - 1, Math.floor(t + ANTES));
            if (n === indo.current) indo.current = null;
            setAtual(n);
          },
        });

        passos.forEach((passo, i) => {
          const texto = passo.querySelector("[data-texto]");
          const quadro = passo.querySelector("[data-quadro]");
          if (i > 0) {
            tl.to(cena, { backgroundColor: etapas[i].fundo, duration: 0.3 }, i - 0.24)
              .fromTo(texto, { opacity: 0, y: salto }, { opacity: 1, y: 0, duration: 0.16 }, i - 0.1)
              .fromTo(quadro, { opacity: 0, y: i === fim - 1 ? 40 : 14 }, { opacity: 1, y: 0, duration: 0.14 }, i - 0.1);
          }
          if (i < fim - 1) {
            tl.to(texto, { opacity: 0, y: -salto, duration: 0.14 }, i + 0.76).to(quadro, { opacity: 0, y: -14, duration: 0.12 }, i + 0.78);
          }
          const destaques = passo.querySelectorAll("[data-destaque]");
          if (destaques.length) tl.fromTo(destaques, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.14, stagger: 0.18 }, i + 0.12);
          passo.querySelectorAll<HTMLElement>("[data-lado]").forEach((campo) => {
            tl.fromTo(campo, { opacity: 0, x: campo.dataset.lado === "esquerda" ? -140 : 140 }, { opacity: 1, x: 0, duration: 0.18 }, i + 0.32);
          });
          const grafico = passo.querySelector("[data-grafico]");
          if (grafico) {
            tl.fromTo(grafico, { "--falta": 1 }, { "--falta": 0, duration: 0.32 }, i + 0.06)
              .fromTo(grafico, { "--ponto": 0 }, { "--ponto": 1, duration: 0.05 }, i + 0.36);
          }
        });
        tl.to({}, { duration: 0.01 }, fim - 0.01); // the last step gets a whole unit too

        return () => setAtual(0);
      });
    },
    { scope: secao },
  );

  /** Scrolls to where the step is complete and still. */
  const irPara = (i: number) => {
    indo.current = i;
    const { top, height } = secao.current!.getBoundingClientRect();
    rolarAte(top + window.scrollY + ((height - window.innerHeight) * (i + PARADA)) / etapas.length);
  };

  // Keyboard focus reaches steps that are not on the scene: bring them to it. Only the keyboard's: a button clicked
  // before gets the focus back when the window does, and that must not move the page.
  const aoFocar = (i: number, alvo: Element) => {
    if (!alvo.matches(":focus-visible")) return;
    if ((i !== atual || indo.current !== null) && window.matchMedia(CENA).matches) irPara(i);
  };

  return (
    <section
      ref={secao}
      id="tour"
      aria-labelledby="titulo-tour"
      className="relative text-white cena:h-[760svh]"
      style={{ backgroundColor: etapas[0].fundo }}
    >
      {/* The sentence's green, over the first step's background: it fades as the tour arrives. */}
      <div data-chegada aria-hidden="true" className="absolute inset-x-0 top-0 hidden h-svh cena:block" style={{ backgroundColor: VERDE_DA_CENA }} />
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 cena:sticky cena:top-0 cena:grid cena:h-svh cena:grid-rows-[auto_minmax(0,1fr)_auto] cena:gap-[clamp(.5rem,2svh,1.5rem)] cena:overflow-clip cena:pb-2.5 cena:pt-16">
        <h2 id="titulo-tour" className="sr-only">{titulo}</h2>

        <nav ref={trilha} aria-label="Etapas do caminho" className="hidden gap-1.5 cena:flex">
          {etapas.map((e, i) => (
            <button
              key={e.nome}
              type="button"
              onClick={() => irPara(i)}
              aria-current={i === atual ? "step" : undefined}
              className="group min-h-11 flex-1 whitespace-nowrap text-left text-sm text-white/75 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white aria-[current=step]:font-semibold aria-[current=step]:text-white max-sm:min-h-8"
            >
              <span aria-hidden="true" className="mb-1.5 block h-1.5 overflow-hidden rounded-full bg-white/25 max-sm:mb-0 sm:h-1">
                <span className="block h-full origin-left scale-x-(--feito,0) bg-white" />
              </span>
              <span className="max-sm:sr-only">{e.nome}</span>
            </button>
          ))}
        </nav>

        <div className="cena:grid cena:grid-rows-[auto_minmax(0,1fr)] cena:gap-x-16 cena:gap-y-[clamp(.6rem,2.4svh,1.5rem)] min-[900px]:cena:grid-cols-[5fr_7fr] min-[900px]:cena:grid-rows-1">
          {/* The frame that stays while its contents change. */}
          <div
            aria-hidden="true"
            className={`hidden h-full max-h-120 self-center border-white/20 bg-white/10 cena:col-start-1 cena:row-start-2 cena:block ${QUADRO} ${LADO_A_LADO}`}
          />
          <ol className="cena:contents">
            {etapas.map((e, i) => (
              <Passo key={e.nome} etapa={e} numero={i} emCena={i === atual} aoFocar={(alvo) => aoFocar(i, alvo)} />
            ))}
          </ol>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-x-6 text-sm text-white/80 max-sm:flex-nowrap max-sm:text-xs">
          <p>{nota}</p>
          <a href="#agentes" className="inline-flex min-h-11 shrink-0 items-center text-white underline underline-offset-4">
            Pular para os agentes
          </a>
        </div>
      </div>
    </section>
  );
}

function Passo({ etapa, numero, emCena, aoFocar }: { etapa: Etapa; numero: number; emCena: boolean; aoFocar: (alvo: Element) => void }) {
  const { nome, cor, frase, quadro, detalhe = "Ver o detalhe técnico", onde, codigo } = etapa;
  const [aberto, setAberto] = useState(false);
  const id = `detalhe-${numero}`;
  // Before the timeline takes over, the scene shows only the first step.
  const cena = `${numero > 0 ? "cena:opacity-0" : ""} ${emCena ? "" : "cena:pointer-events-none"}`;

  return (
    <li
      data-etapa
      onFocus={(e) => aoFocar(e.target)}
      className="grid gap-6 py-8 min-[900px]:grid-cols-[5fr_7fr] min-[900px]:items-center min-[900px]:gap-16 cena:contents"
      style={{ "--cor": cor } as CSSProperties}
    >
      <div data-texto className={`cena:col-start-1 cena:row-start-1 min-[900px]:cena:self-center ${cena}`}>
        <h3 className="text-[clamp(2.4rem,7.5vw,5.6rem)] font-extrabold leading-[.98] apertada:text-[2.4rem] tracking-[-.04em] text-(--cor)">{nome}</h3>
        <p className="mt-3 max-w-120 text-[clamp(1.05rem,1.7vw,1.35rem)] leading-snug text-white/85 apertada:mt-2 apertada:text-base">
          {frase}
        </p>
        <button
          type="button"
          onClick={() => setAberto(!aberto)}
          aria-expanded={aberto}
          aria-controls={id}
          className="mt-2 min-h-11 font-medium underline decoration-(--cor) decoration-2 underline-offset-[6px] sem-js:hidden apertada:mt-0"
        >
          {aberto ? "Voltar ao dado" : detalhe}
          <span className="sr-only">: {nome}</span>
        </button>
      </div>
      <div
        data-quadro
        className={`@container relative flex min-h-80 flex-col border-white/20 bg-white/10 cena:col-start-1 cena:row-start-2 cena:h-full cena:max-h-120 cena:min-h-0 cena:self-center cena:border-transparent cena:bg-transparent cena:[container-type:size] ${QUADRO} ${LADO_A_LADO} ${cena}`}
      >
        <div className={`flex min-h-0 flex-1 flex-col p-[clamp(1.1rem,2.4vw,2.1rem)] apertada:cena:py-3 ${aberto ? "invisible" : ""}`}>
          {quadro}
        </div>
        <div
          id={id}
          role="region"
          aria-label={`Detalhe técnico: ${nome}`}
          tabIndex={0}
          data-lenis-prevent // scrolls by itself; `overscroll-auto` hands the wheel back to the page at the ends
          className={`absolute inset-0 overflow-auto overscroll-auto! rounded-[21px] bg-[#0a1210] p-[clamp(1rem,2vw,1.6rem)] transition-[opacity,visibility] duration-250 sem-js:visible sem-js:static sem-js:opacity-100 ${aberto ? "" : "invisible opacity-0"}`}
        >
          <p className="mb-3 text-sm wrap-anywhere text-(--cor)">{onde}</p>
          <pre className="font-mono text-[clamp(.8rem,1.05vw,.95rem)] leading-relaxed text-[#e8efec]">{codigo}</pre>
        </div>
      </div>
    </li>
  );
}
