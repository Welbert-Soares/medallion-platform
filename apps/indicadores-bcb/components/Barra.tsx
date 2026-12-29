"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { FaCheck, FaChevronDown, FaMoon, FaSun } from "react-icons/fa";
import type { Aba } from "@/lib/agentes";
import { Marca } from "./Marca";

/**
 * Sticky bar of every page: home, one tab per agent and the theme toggle. It gets shorter, blurrier and
 * shadowed after 8px of scroll. On phones the tabs become a list opened by a button with the current agent,
 * or "Agentes" on the home, which has no `atual`. The home's opening (components/Abertura.tsx) starts under it and
 * counts on its height at the top of the page, 77px: change both together.
 */
export function Barra({ abas, atual }: { abas: Aba[]; atual?: string }) {
  const [rolou, setRolou] = useState(false);
  const [aberta, setAberta] = useState(false);
  const lista = useRef<HTMLDivElement>(null);
  const botao = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onScroll = () => setRolou(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // The open list closes with Esc (focus goes back to the button) and with a click or focus elsewhere.
  useEffect(() => {
    if (!aberta) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setAberta(false);
      botao.current?.focus();
    };
    const onFora = (e: Event) => {
      const alvo = e.target as Node;
      if (!lista.current?.contains(alvo) && !botao.current?.contains(alvo)) setAberta(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onFora);
    document.addEventListener("focusin", onFora);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onFora);
      document.removeEventListener("focusin", onFora);
    };
  }, [aberta]);

  const alternarTema = () => {
    const escuro = document.documentElement.classList.toggle("dark");
    localStorage.setItem("theme", escuro ? "dark" : "light");
  };

  const paginaAtual = (slug: string) => (slug === atual ? "page" : undefined);

  return (
    <header
      className={`sticky top-0 z-40 border-b border-gray-200/70 transition-all duration-300 dark:border-gray-800/70 ${
        rolou ? "bg-white/95 py-2 shadow-sm backdrop-blur-md dark:bg-gray-950/95" : "bg-white py-5 dark:bg-gray-950"
      }`}
    >
      <nav aria-label="Principal" className="relative mx-auto flex max-w-7xl items-center px-4 sm:px-6 lg:px-8">
        <Link href="/" aria-current={atual ? undefined : "page"} className="mr-3 flex shrink-0 items-center gap-2 whitespace-nowrap font-semibold">
          <Marca className="h-8 w-8" />
          <span>
            Chat with <span className="text-primary">Data</span>
          </span>
        </Link>

        <ul className="ml-10 hidden gap-7 md:flex">
          {abas.map((a) => (
            <li key={a.slug}>
              <Link
                href={`/${a.slug}`}
                aria-current={paginaAtual(a.slug)}
                className="block border-b-2 border-transparent py-1 text-gray-700 transition-colors hover:text-primary aria-[current=page]:border-primary aria-[current=page]:text-primary-strong dark:text-gray-200 dark:aria-[current=page]:text-primary"
              >
                {a.nome}
              </Link>
            </li>
          ))}
        </ul>

        <button
          ref={botao}
          onClick={() => setAberta(!aberta)}
          aria-expanded={aberta}
          aria-controls="lista-agentes"
          className="ml-auto inline-flex min-w-0 items-center gap-2 rounded-full bg-primary/10 px-3 py-1.5 text-sm font-medium text-primary-strong md:hidden dark:text-primary"
        >
          {atual && <span className="sr-only">Agentes, página atual: </span>}
          <span className="truncate">{abas.find((a) => a.slug === atual)?.nome ?? "Agentes"}</span>
          <FaChevronDown aria-hidden="true" className={`h-3 w-3 shrink-0 transition-transform duration-300 ${aberta ? "rotate-180" : ""}`} />
        </button>

        {/* Right after its button, so Tab goes from one to the other. */}
        <div
          ref={lista}
          id="lista-agentes"
          hidden={!aberta}
          className="absolute inset-x-4 top-full mt-3 rounded-lg bg-white p-2 shadow-xl ring-1 ring-gray-200 sm:inset-x-6 md:hidden dark:bg-gray-900 dark:ring-gray-700"
        >
          <ul>
            {abas.map((a) => (
              <li key={a.slug}>
                <Link
                  href={`/${a.slug}`}
                  aria-current={paginaAtual(a.slug)}
                  onClick={() => setAberta(false)}
                  className="group relative block rounded-md py-2.5 pl-3 pr-9 aria-[current=page]:bg-primary/10"
                >
                  <span className="block text-sm font-medium group-aria-[current=page]:text-primary-strong dark:group-aria-[current=page]:text-primary">{a.nome}</span>
                  <span className="mt-0.5 block text-xs text-gray-600 dark:text-gray-300">{a.resumo}</span>
                  {a.slug === atual && <FaCheck aria-hidden="true" className="absolute right-3 top-1/2 h-3 w-3 -translate-y-1/2 text-primary" />}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <button
          onClick={alternarTema}
          aria-label="Alternar tema claro e escuro"
          className="ml-3 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-gray-200 text-gray-700 transition-colors hover:border-primary hover:text-primary md:ml-auto dark:border-gray-700 dark:text-gray-200"
        >
          <FaMoon aria-hidden="true" className="h-4 w-4 rotate-0 transition-transform duration-500 dark:hidden" />
          <FaSun aria-hidden="true" className="hidden h-4 w-4 transition-transform duration-500 dark:block dark:rotate-180" />
        </button>
      </nav>
    </header>
  );
}
