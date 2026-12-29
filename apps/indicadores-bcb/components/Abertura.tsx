"use client";

import { useRef } from "react";
import { CONVERSA } from "@/lib/conversa";
import { VERDE_DA_CENA } from "@/lib/cores";
import { CENA, gsap, useGSAP } from "@/lib/gsap";
import { Lottie } from "./Lottie";
import { rolarAte } from "./Rolagem";

const { pergunta, resposta, copiadaEm } = CONVERSA;
const BALAO = "rounded-[18px] px-4 py-2.5 leading-snug";
/** Height, on the scene, where the number stops before the screen goes through it. */
const MEIO = 0.44;
/** Times of the timeline: the text starts to leave; the number does. */
const SAIDA = 1;
const VOO = 1.15;

type Medidas = {
  largura: number;
  /** What is always visible, even with the browser's bar open. */
  altura: number;
  /** Center of the number inside the answer, and its size there relative to the big one. */
  x: number;
  y: number;
  escala: number;
  /** The "1" the screen goes through, from the center of the number, and the scale at which it covers everything. */
  um: number;
  cheia: number;
};

/**
 * The home's opening: the screen holds still while the scroll brings the agent's answer, takes the number out of it
 * and goes through its "1" until the green covers everything. The green goes on in `Frase` and in the tour. Without
 * the `cena:` styles (reduced motion, short screens, no JavaScript) it is a plain section, with the answer written.
 */
export function Abertura({ agente, varios }: { agente: string; varios: boolean }) {
  const secao = useRef<HTMLElement>(null);
  const longe = useRef(false); // the text has left the scene

  useGSAP(
    () => {
      gsap.matchMedia().add(CENA, () => {
        const parte = (nome: string) => secao.current!.querySelector<HTMLElement>(`[data-${nome}]`)!;
        const palco = parte("palco");
        const tela = parte("tela");
        const texto = parte("texto");
        const conversa = parte("conversa");
        const numero = parte("numero");
        const voo = palco.querySelector<SVGSVGElement>("svg[data-voo]")!;
        const grupo = voo.querySelector("g")!;
        const letras = voo.querySelector("text")!;
        const passo = { sai: 0, entra: 0 }; // out of the answer, into the "1"
        let medidas: Medidas;

        // Layout positions, which ignore the transforms the scroll applies.
        const medir = () => {
          const largura = palco.clientWidth;
          const altura = tela.clientHeight;
          let x = numero.offsetWidth / 2;
          let y = numero.offsetHeight / 2;
          for (let el: HTMLElement | null = numero; el && el !== palco; el = el.offsetParent as HTMLElement | null) {
            x += el.offsetLeft;
            y += el.offsetTop;
          }
          const corpo = Math.min(largura * 0.27, 300);
          letras.style.fontSize = `${corpo}px`;
          const primeira = letras.getExtentOfChar(0);
          medidas = {
            largura,
            altura,
            x,
            y,
            escala: numero.offsetWidth / letras.getComputedTextLength(),
            um: primeira.x + primeira.width * 0.6,
            cheia: Math.hypot(largura, palco.clientHeight) / (corpo * 0.1),
          };
        };

        // Scales the text through the `transform` attribute, so it is redrawn sharp; CSS would blow up a bitmap.
        const pintar = () => {
          const entre = gsap.utils.interpolate;
          let escala = entre(medidas.escala, 1, passo.sai);
          let x = entre(medidas.x, medidas.largura / 2, passo.sai);
          let y = entre(medidas.y, medidas.altura * MEIO, passo.sai);
          if (passo.entra > 0) {
            // Exponential growth looks steady. The "1" slides to the center of the screen while it grows.
            escala = medidas.cheia ** passo.entra;
            const centro = Math.min(1, passo.entra * 1.6);
            x = entre(medidas.largura / 2 + medidas.um, medidas.largura / 2, centro) - medidas.um * escala;
            y = entre(medidas.altura * MEIO, medidas.altura / 2, centro);
          }
          grupo.setAttribute("transform", `translate(${x} ${y}) scale(${escala})`);
        };
        const ajustar = () => {
          medir();
          pintar();
        };
        ajustar();
        // Turning the phone, resizing the window or the font arriving moves the number inside the answer.
        const observador = new ResizeObserver(ajustar);
        observador.observe(palco);
        observador.observe(conversa);
        let ativo = true;
        document.fonts.ready.then(() => ativo && ajustar());

        const tl = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: { trigger: secao.current, start: "top top", end: "bottom bottom", scrub: 0.6 },
          onUpdate() {
            pintar();
            longe.current = tl.time() > SAIDA;
            texto.style.pointerEvents = longe.current ? "none" : "";
          },
        });
        tl.to(parte("dica"), { opacity: 0, duration: 0.15 }, 0)
          .to(parte("pontos"), { opacity: 0, duration: 0.1 }, 0.15)
          .fromTo([parte("resposta"), parte("nota")], { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.35 }, 0.2)
          .to(texto, { opacity: 0, y: -90, duration: 0.6 }, SAIDA)
          .set(voo, { visibility: "visible" }, VOO)
          .set(numero, { color: "transparent" }, VOO)
          .to(conversa, { opacity: 0, duration: 0.5 }, 1.2)
          .to(passo, { sai: 1, ease: "power2.inOut", duration: 0.8 }, VOO)
          .fromTo(parte("origem"), { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.35 }, 1.95)
          .to(parte("origem"), { opacity: 0, duration: 0.2 }, 2.8)
          .to(passo, { entra: 1, ease: "power1.in", duration: 0.95 }, 2.85)
          .to(parte("verde"), { opacity: 1, duration: 0.12 }, 3.7)
          .to({}, { duration: 0.15 });

        return () => {
          ativo = false;
          observador.disconnect();
          longe.current = false;
          texto.style.pointerEvents = "";
        };
      });
    },
    { scope: secao },
  );

  // The text that left is only transparent: keyboard focus still reaches its links, so bring them back to the screen.
  const aoFocar = (alvo: Element) => {
    if (longe.current && alvo.matches(":focus-visible")) rolarAte(0);
  };

  return (
    <section
      ref={secao}
      aria-labelledby="titulo-abertura"
      // The scene starts under the bar, whose height at the top of the page is the negative margin.
      className="relative bg-gradient-to-br from-primary/5 to-primary/10 dark:from-primary/10 dark:to-primary/5 cena:-mt-[77px] cena:h-[460svh]"
    >
      {/* As tall as the phone's screen gets when the browser's bar hides (lvh), so the green leaves no strip below; the
          contents keep to what is always visible (svh). */}
      <div
        data-palco
        className="relative py-[clamp(2.5rem,7vw,5.5rem)] cena:sticky cena:top-0 cena:h-lvh cena:overflow-clip cena:py-0"
      >
        <div data-tela className="relative cena:grid cena:h-svh cena:items-center cena:pt-[77px]">
          <div className="mx-auto grid w-full max-w-7xl items-center gap-9 px-4 sm:px-6 lg:px-8 min-[900px]:grid-cols-[1.05fr_1fr] min-[900px]:gap-14 max-sm:cena:mb-8 max-sm:cena:gap-4">
            <div data-texto onFocus={(e) => aoFocar(e.target)}>
              <h1 id="titulo-abertura" className="text-balance text-[2.5rem] font-bold leading-[1.02] tracking-[-.035em] sm:text-[clamp(2.6rem,6.4vw,5rem)]">
                Converse com os dados
              </h1>
              <p className="mt-3 max-w-136 text-[1.05rem] text-gray-600 sm:mt-4.5 sm:text-lg dark:text-gray-300">
                Pergunte com as suas palavras e receba a resposta com a consulta que a gerou.
              </p>
              <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[.92rem] font-medium sm:mt-6 sm:gap-x-6 sm:text-[.95rem]">
                <a
                  href="#agentes"
                  className="inline-flex min-h-11 items-center rounded-md bg-primary-strong px-4 text-white transition-colors duration-200 hover:bg-primary-stronger sm:px-5"
                >
                  {varios ? "Escolher um agente" : "Conhecer o agente"}
                </a>
                <a href="#tour" className="inline-flex min-h-11 items-center text-primary-strong hover:underline dark:text-primary">
                  Seguir um dado
                </a>
              </div>
            </div>

            <div
              data-conversa
              className="grid gap-2.5 rounded-2xl border border-gray-200 bg-white p-3.5 text-base shadow-[0_24px_60px_-30px_#04332566] apertada:text-[.95rem] sm:gap-3 sm:rounded-[20px] sm:p-[clamp(1rem,2vw,1.6rem)] sm:text-[clamp(1rem,1.5vw,1.15rem)] dark:border-gray-800 dark:bg-gray-900"
            >
              <div className="flex items-center gap-2.5 text-[.95rem] font-semibold">
                <Lottie src="/animations/robo.json" className="h-9 w-9 shrink-0 sm:h-13 sm:w-13" />
                {agente}
              </div>
              <p className={`max-w-[88%] justify-self-end rounded-br-sm bg-primary-strong text-white ${BALAO}`}>{pergunta}</p>
              {/* The dots and the answer share the same place. */}
              <div className="grid items-start justify-items-start *:col-start-1 *:row-start-1">
                <p data-pontos aria-hidden="true" className={`hidden rounded-bl-sm bg-gray-100 cena:block dark:bg-gray-800 ${BALAO}`}>
                  {[0, 0.15, 0.3].map((atraso) => (
                    <span
                      key={atraso}
                      className="mx-0.5 inline-block h-2 w-2 animate-[digitando_1.2s_infinite] rounded-full bg-primary"
                      style={{ animationDelay: `${atraso}s` }}
                    />
                  ))}
                </p>
                <p data-resposta className={`max-w-[94%] rounded-bl-sm bg-gray-100 cena:opacity-0 dark:bg-gray-800 ${BALAO}`}>
                  {resposta.antes}{" "}
                  <strong data-numero className="whitespace-nowrap">
                    {resposta.numero}
                  </strong>{" "}
                  {resposta.depois}
                </p>
              </div>
              <p data-nota className="text-[.82rem] text-gray-600 cena:opacity-0 dark:text-gray-300">
                {`Resposta real do agente, em ${copiadaEm}.`}
              </p>
            </div>
          </div>

          <p
            data-dica
            aria-hidden="true"
            className="absolute inset-x-0 bottom-[max(18px,3svh)] hidden text-center text-[.95rem] text-gray-600 cena:block max-[899px]:[@media(max-height:620px)]:cena:hidden dark:text-gray-300"
          >
            Role para ver a resposta <span className="inline-block animate-bounce">↓</span>
          </p>
          <p
            data-origem
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-4 bottom-[22svh] hidden text-center text-[clamp(1.5rem,3.6vw,2.6rem)] font-semibold leading-[1.15] tracking-[-.02em] opacity-0 cena:block"
          >
            De onde veio esse número?
          </p>
        </div>
        <svg data-voo aria-hidden="true" className="pointer-events-none invisible absolute inset-0 hidden h-full w-full cena:block">
          <g>
            <text textAnchor="middle" dominantBaseline="central" className="font-extrabold tracking-[-.05em]" style={{ fill: VERDE_DA_CENA }}>
              {resposta.numero}
            </text>
          </g>
        </svg>
        <div data-verde aria-hidden="true" className="pointer-events-none absolute inset-0 hidden opacity-0 cena:block" style={{ backgroundColor: VERDE_DA_CENA }} />
      </div>
    </section>
  );
}
