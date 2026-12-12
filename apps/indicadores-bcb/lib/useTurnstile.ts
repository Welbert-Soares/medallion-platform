"use client";

import { useCallback, useEffect, useRef } from "react";

// Cloudflare Turnstile in "execute" mode: the widget stays hidden unless Cloudflare needs the
// visitor to click, and a fresh single-use token is requested right before each question.
// Without NEXT_PUBLIC_TURNSTILE_SITE_KEY it does nothing and returns no token.

type Turnstile = {
  render: (el: HTMLElement, opts: Record<string, unknown>) => string;
  execute: (id: string) => void;
  reset: (id: string) => void;
};
declare global {
  interface Window {
    turnstile?: Turnstile;
  }
}

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
const SCRIPT = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

function carregar(): Promise<Turnstile> {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  return new Promise((ok, falha) => {
    let s = document.querySelector<HTMLScriptElement>(`script[src="${SCRIPT}"]`);
    if (!s) {
      s = document.createElement("script");
      s.src = SCRIPT;
      s.async = true;
      document.head.appendChild(s);
    }
    s.addEventListener("load", () => (window.turnstile ? ok(window.turnstile) : falha(new Error("Turnstile indisponível"))));
    s.addEventListener("error", () => falha(new Error("Não foi possível carregar a verificação anti-robô")));
  });
}

export function useTurnstile() {
  const caixa = useRef<HTMLDivElement>(null);
  const widget = useRef<string | null>(null);
  const espera = useRef<((token: string) => void) | null>(null);

  useEffect(() => {
    if (!SITE_KEY || !caixa.current) return;
    let vivo = true;
    carregar()
      .then((t) => {
        if (!vivo || !caixa.current || widget.current) return;
        widget.current = t.render(caixa.current, {
          sitekey: SITE_KEY,
          execution: "execute",
          appearance: "interaction-only",
          language: "pt-br",
          callback: (token: string) => espera.current?.(token),
        });
      })
      .catch(() => {});
    return () => {
      vivo = false;
    };
  }, []);

  const obterToken = useCallback(async (): Promise<string | undefined> => {
    if (!SITE_KEY) return undefined;
    const t = await carregar();
    if (!widget.current) return undefined;
    t.reset(widget.current);
    return new Promise((ok) => {
      const desiste = setTimeout(() => ok(undefined), 20_000); // the server then refuses with a clear message
      espera.current = (token) => {
        clearTimeout(desiste);
        ok(token);
      };
      t.execute(widget.current as string);
    });
  }, []);

  return { caixa, obterToken };
}
