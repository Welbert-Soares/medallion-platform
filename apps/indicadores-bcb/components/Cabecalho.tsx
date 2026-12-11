"use client";

import { useEffect, useState } from "react";
import { FaMoon, FaSun } from "react-icons/fa";

/** Sticky bar that gets shorter, blurrier and shadowed after 8px of scroll, with the theme toggle. */
export function Cabecalho() {
  const [rolou, setRolou] = useState(false);

  useEffect(() => {
    const onScroll = () => setRolou(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const alternarTema = () => {
    const escuro = document.documentElement.classList.toggle("dark");
    localStorage.setItem("theme", escuro ? "dark" : "light");
  };

  return (
    <header
      className={`sticky top-0 z-40 border-b transition-all duration-300 ${
        rolou
          ? "border-gray-200/70 bg-white/70 py-2 shadow-sm backdrop-blur-md dark:border-gray-800/70 dark:bg-gray-950/70"
          : "border-transparent bg-transparent py-4"
      }`}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <a href="#" className="flex items-center gap-2 font-semibold">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-primary-strong text-sm font-bold text-white">
            BC
          </span>
          <span>
            Indicadores <span className="text-primary">BCB</span>
          </span>
        </a>
        <nav className="flex items-center gap-1 text-sm">
          <a href="#painel" className="hidden rounded-md px-3 py-1.5 text-gray-600 hover:text-primary sm:block dark:text-gray-300">
            Painel
          </a>
          <a href="#chat" className="hidden rounded-md px-3 py-1.5 text-gray-600 hover:text-primary sm:block dark:text-gray-300">
            Pergunte ao agente
          </a>
          <button
            onClick={alternarTema}
            aria-label="Alternar tema claro e escuro"
            className="ml-2 inline-flex h-9 w-9 items-center justify-center rounded-full border border-gray-200 text-gray-700 transition-colors hover:border-primary hover:text-primary dark:border-gray-700 dark:text-gray-200"
          >
            <FaMoon aria-hidden="true" className="h-4 w-4 rotate-0 transition-transform duration-500 dark:hidden" />
            <FaSun aria-hidden="true" className="hidden h-4 w-4 transition-transform duration-500 dark:block dark:rotate-180" />
          </button>
        </nav>
      </div>
    </header>
  );
}
