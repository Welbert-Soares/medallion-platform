"use client";

import { useEffect, useState } from "react";

/** `status` is the server's answer; null when it never answered. */
export type Falha = { mensagem: string; status: number | null };

/** Loads a data route once the page opens. `tentarDeNovo` clears the failure and asks again. */
export function useDados<T>(rota: string) {
  const [dados, setDados] = useState<T | null>(null);
  const [falha, setFalha] = useState<Falha | null>(null);
  const [tentativa, setTentativa] = useState(0);

  useEffect(() => {
    let ativo = true;
    (async () => {
      let status: number | null = null;
      try {
        const r = await fetch(rota);
        status = r.status;
        const corpo = await r.json();
        if (!r.ok) throw new Error(corpo.erro ?? `Erro ${r.status}`);
        if (ativo) setDados(corpo as T);
      } catch (e) {
        if (ativo) setFalha({ mensagem: e instanceof Error ? e.message : String(e), status });
      }
    })();
    return () => {
      ativo = false;
    };
  }, [rota, tentativa]);

  const tentarDeNovo = () => {
    setFalha(null);
    setTentativa((t) => t + 1);
  };
  return { dados, falha, tentarDeNovo };
}
