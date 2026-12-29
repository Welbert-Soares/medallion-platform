"use client";

import { useRef } from "react";
import { FaInfoCircle } from "react-icons/fa";
import { MOTION, animarAbertura, animarTitulos, gsap, reveal, useGSAP } from "@/lib/gsap";
import type { Pessoa, Turing } from "@/lib/turing";
import { useDados } from "@/lib/useDados";
import { ErroDados } from "./ErroDados";
import { Faixa } from "./Faixa";
import { LinhaDoTempo, MORREU, NASCEU } from "./LinhaDoTempo";
import { LinkExterno } from "./LinkExterno";
import { LinkWikidata } from "./LinkWikidata";
import { Lottie } from "./Lottie";
import { Titulo } from "./Titulo";

const LARGURA = "mx-auto max-w-7xl px-4 sm:px-6 lg:px-8";
const SUBTITULO = "mt-2 text-gray-600 dark:text-gray-300";
const DESCRICAO = "text-sm text-gray-600 dark:text-gray-300";
const FUNDO_VERDE = "bg-gradient-to-br from-primary/5 to-primary/10 dark:from-primary/10 dark:to-primary/5";

/** Alan Turing's page above the chat: the opening, his life, ideas, people and legacy. */
export function Historia() {
  const { dados, falha, tentarDeNovo } = useDados<Turing>("/api/alan-turing");
  const raiz = useRef<HTMLDivElement>(null);
  const secoes = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      animarAbertura(raiz.current!);
      // The timeline's title is there from the start: raising it when the data arrives would make it blink.
      gsap.matchMedia().add(MOTION, () => animarTitulos(raiz.current!));
    },
    { scope: raiz },
  );

  // Facts and lists rise in as they enter the screen, once the data is there.
  const carregado = dados !== null;
  useGSAP(
    () => {
      if (!carregado) return;
      gsap.matchMedia().add(MOTION, () => {
        animarTitulos(secoes.current!);
        raiz.current!.querySelectorAll("[data-marco]").forEach((el) => reveal(el, el, { y: 24 }));
        raiz.current!.querySelectorAll("[data-grupo]").forEach((grupo) => reveal(grupo.children, grupo, { stagger: 0.05 }));
      });
    },
    { scope: raiz, dependencies: [carregado] },
  );

  return (
    <div ref={raiz}>
      <Abertura />

      {dados && dados.ocupacoes.length > 0 && (
        <>
          <p className="sr-only">Ocupações: {dados.ocupacoes.join(", ")}.</p>
          <Faixa itens={dados.ocupacoes} />
        </>
      )}

      <section id="vida" className={`py-16 ${LARGURA}`}>
        <Titulo antes="A" destaque="vida" depois="dele" />
        <p className={SUBTITULO}>Os fatos com data registrada, de {NASCEU} a {MORREU}.</p>
        {falha ? (
          <div className="mt-8">
            <ErroDados
              titulo="Não foi possível carregar a história de Turing."
              mensagem={`${falha.status === null ? "Sem resposta do servidor" : `Erro ${falha.status}`}. A conversa com o agente, logo abaixo, continua disponível.`}
              onTentar={tentarDeNovo}
            />
          </div>
        ) : !dados ? (
          <Carregando />
        ) : (
          <LinhaDoTempo marcos={dados.vida} />
        )}
      </section>

      {dados && (
        <div ref={secoes}>
          <Obras obras={dados.obras} />
          <Pessoas grupos={dados.pessoas} />
          <Legado legado={dados.legado} />
        </div>
      )}
    </div>
  );
}

function Abertura() {
  return (
    <section data-hero-palco className={`relative overflow-hidden py-12 md:py-20 ${FUNDO_VERDE}`}>
      <div data-brilho="a" aria-hidden="true" className="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-primary/20 blur-3xl" />
      <div data-brilho="b" aria-hidden="true" className="pointer-events-none absolute -right-16 top-40 h-72 w-72 rounded-full bg-gold/20 blur-3xl" />
      <div className={`relative grid items-center gap-8 md:grid-cols-[3fr_2fr] md:gap-12 ${LARGURA}`}>
        <div data-hero-texto>
          <p data-hero className="mb-3 text-sm font-semibold uppercase tracking-widest text-primary">Plataforma Medallion · camada gold</p>
          <h1 data-hero className="text-4xl font-bold tracking-tight md:text-6xl">
            Alan <span className="text-primary">Turing</span>
          </h1>
          <p data-hero className="mt-4 max-w-xl text-lg text-gray-600 dark:text-gray-300">
            Matemático, lógico e criptoanalista britânico, o pai da computação. Veja a vida dele em dados e converse com um agente que responde na voz dele.
          </p>
          <p data-hero className="mt-6 flex max-w-xl gap-3 rounded-lg border border-gold/70 bg-white/70 px-4 py-3 text-sm dark:bg-gray-900/60">
            <FaInfoCircle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
            <span>
              <strong className="font-semibold">Não são falas reais de Turing.</strong>{" "}
              <span className="text-gray-600 dark:text-gray-300">É um agente de IA que fala como ele, a partir de dados do Wikidata.</span>
            </span>
          </p>
          <div data-hero className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-4">
            <a
              href="#chat"
              className="inline-flex items-center gap-2 rounded-md bg-primary-strong px-5 py-2.5 text-sm font-medium text-white transition-colors duration-200 hover:bg-primary-stronger"
            >
              Conversar com Turing <span aria-hidden="true">→</span>
            </a>
            <a href="#vida" className="text-sm font-medium text-primary-strong hover:underline dark:text-primary">
              Ver a linha do tempo <span aria-hidden="true">›</span>
            </a>
          </div>
        </div>
        <div data-hero-arte className="order-first md:order-none">
          <Maquina />
        </div>
      </div>
    </section>
  );
}

function Obras({ obras }: { obras: Turing["obras"] }) {
  if (obras.length === 0) return null;
  return (
    <section id="ideias" className={`py-16 ${FUNDO_VERDE}`}>
      <div className={LARGURA}>
        <Titulo antes="Ideias e" destaque="obras" />
        <p className={SUBTITULO}>O Wikidata não informa a data delas, por isso ficam fora da linha do tempo.</p>
        <ul data-grupo className="mt-8 grid gap-px overflow-hidden rounded-lg bg-white shadow-md sm:grid-cols-2 lg:grid-cols-3 dark:bg-[#111a26]">
          {obras.map((o) => (
            <li key={o.id} className="flex flex-col justify-center px-5 py-4 ring-1 ring-gray-200 md:min-h-24 dark:ring-gray-800">
              <p><LinkWikidata url={o.url} titulo={o.titulo} /></p>
              {o.descricao && <p className={`mt-1 ${DESCRICAO}`}>{o.descricao}</p>}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function Pessoas({ grupos }: { grupos: Turing["pessoas"] }) {
  if (grupos.length === 0) return null;
  return (
    <section id="pessoas" className={`py-16 ${LARGURA}`}>
      <Titulo antes="Pessoas" destaque="ligadas" depois="a ele" />
      <p className={SUBTITULO}>Família, mestres, alunos e influências.</p>
      <div data-grupo className="mt-8 grid gap-10 sm:grid-cols-2 lg:grid-cols-4 lg:gap-x-6">
        {grupos.map((g) => (
          <div key={g.titulo}>
            <h3 className="border-b border-gray-200 pb-3 font-semibold dark:border-gray-800">{g.titulo}</h3>
            <ul className="mt-5 flex flex-col gap-6">
              {g.pessoas.map((p) => <Cartao key={p.id} pessoa={p} />)}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}

function iniciais(nome: string) {
  const partes = nome.split(" ");
  return (partes[0].charAt(0) + (partes.length > 1 ? partes[partes.length - 1].charAt(0) : "")).toUpperCase();
}

function Cartao({ pessoa: { nome, anos, papel, descricao, link } }: { pessoa: Pessoa }) {
  return (
    <li className="flex gap-3">
      <span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary-strong dark:text-primary">
        {iniciais(nome)}
      </span>
      <div className="min-w-0 text-sm">
        <p className="text-base font-medium leading-snug">{nome}</p>
        {anos && <p className="text-gray-500 dark:text-gray-400">{anos}</p>}
        {papel && <p className={`mt-1 ${DESCRICAO}`}>{papel}</p>}
        {descricao && <p className={`mt-1 ${DESCRICAO}`}>{descricao}</p>}
        <LinkExterno
          href={link.url}
          className={`mt-1.5 inline-block ${
            link.nome === "Wikipédia"
              ? "font-medium text-primary-strong hover:underline dark:text-primary"
              : "text-gray-500 underline underline-offset-2 hover:text-primary dark:text-gray-400"
          }`}
        >
          {link.nome}<span className="sr-only">: {nome}</span> <span aria-hidden="true">›</span>
        </LinkExterno>
      </div>
    </li>
  );
}

const ETIQUETA = "inline-block rounded-full bg-gray-100 px-4 py-2 text-gray-700 dark:bg-gray-800 dark:text-gray-200";

function Legado({ legado: { comData, semData } }: { legado: Turing["legado"] }) {
  if (comData.length + semData.length === 0) return null;
  return (
    <section id="legado" className="border-t border-gray-200 dark:border-gray-800">
      <div className={`py-16 ${LARGURA}`}>
        <Titulo antes="O que leva o" destaque="nome" depois="dele" />
        <p className={`max-w-2xl ${SUBTITULO}`}>Quase tudo veio depois de {MORREU}. Os nomes aparecem como estão no Wikidata.</p>
        <ul data-grupo className="mt-8 grid gap-x-10 sm:grid-cols-2 lg:grid-cols-3">
          {comData.map((f) => (
            <li key={f.id} className="grid grid-cols-[3rem_1fr] gap-3 border-b border-gray-200 py-3 dark:border-gray-800">
              <span className="font-semibold text-primary-strong dark:text-primary">{f.ano}</span>
              <div>
                <LinkWikidata url={f.url} titulo={f.titulo} />
                {f.descricao && <p className={DESCRICAO}>{f.descricao}</p>}
              </div>
            </li>
          ))}
        </ul>
        {semData.length > 0 && (
          <details className="mt-8 rounded-lg border border-gray-200 px-5 py-4 text-sm dark:border-gray-800">
            <summary className="cursor-pointer font-medium">Ver mais {semData.length}, sem data registrada</summary>
            <ul className="mt-4 flex flex-wrap gap-2">
              {semData.map((f) => (
                <li key={f.id}>
                  {f.url ? (
                    <LinkExterno href={f.url} aviso="abre o Wikidata em nova aba" className={`${ETIQUETA} transition-colors hover:bg-primary/10 hover:text-primary`}>
                      {f.titulo}
                    </LinkExterno>
                  ) : (
                    <span className={ETIQUETA}>{f.titulo}</span>
                  )}
                </li>
              ))}
            </ul>
          </details>
        )}
      </div>
    </section>
  );
}

const BLOCO = "rounded bg-gray-100 dark:bg-gray-800";

function Carregando() {
  return (
    <div className="mt-8" aria-busy="true">
      <div role="status" className="mb-6 flex items-center gap-3 text-sm text-gray-600 dark:text-gray-300">
        <Lottie src="/animations/carregando.json" className="h-12 w-12" />
        Consultando o SQL warehouse, pode levar alguns segundos…
      </div>
      {[56, 40, 64, 48, 60].map((largura) => (
        <div key={largura} aria-hidden="true" className="grid grid-cols-[4.75rem_1fr] gap-x-4 md:grid-cols-[7.5rem_1fr_22rem] md:gap-x-6">
          <div className={`ml-auto mt-5 h-4 w-14 ${BLOCO}`} />
          <div className="border-l-2 border-gray-200 pb-5 pl-6 pt-5 md:pl-8 dark:border-gray-800">
            <div className={`h-4 ${BLOCO}`} style={{ width: `${largura}%` }} />
            <div className={`mt-2 h-3 w-1/3 ${BLOCO}`} />
          </div>
          <div className="mt-6 hidden h-2 rounded-full bg-gray-100 md:block dark:bg-gray-800" />
        </div>
      ))}
    </div>
  );
}

/** A Turing machine: the tape runs past the edges and the head sits on one cell. */
function Maquina() {
  return (
    <svg
      viewBox="0 0 400 210"
      role="img"
      aria-label="Desenho de uma máquina de Turing: uma fita com zeros e uns e um cabeçote sobre uma das células"
      className="w-full max-w-[17rem] text-primary md:mx-auto md:max-w-md"
    >
      <defs>
        <linearGradient id="fita">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset=".18" stopColor="#fff" />
          <stop offset=".82" stopColor="#fff" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <mask id="borda">
          <rect width="400" height="210" fill="url(#fita)" />
        </mask>
      </defs>
      <g mask="url(#borda)">
        {["1", "0", "1", "1", "0", "1", "0"].map((n, i) => (
          <g key={i}>
            <rect x={4 + i * 56} y="112" width="56" height="64" fill={i === 3 ? "currentColor" : "none"} stroke="currentColor" strokeWidth="4" />
            <text x={32 + i * 56} y="154" textAnchor="middle" fontSize="28" fontWeight="700" fill={i === 3 ? "#fff" : "currentColor"}>
              {n}
            </text>
          </g>
        ))}
      </g>
      <g className="text-gold" fill="currentColor">
        <path d="M200 102 180 74h40z" />
        <rect x="164" y="34" width="72" height="42" rx="8" />
      </g>
      <circle cx="186" cy="55" r="5" fill="#fff" />
      <circle cx="214" cy="55" r="5" fill="#fff" />
    </svg>
  );
}
