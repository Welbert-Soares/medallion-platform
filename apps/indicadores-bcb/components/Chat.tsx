"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import type { Resposta } from "@/lib/genie";

type Mensagem =
  | { id: string; autor: "usuario"; texto: string }
  | { id: string; autor: "agente"; resposta: Resposta };

const SUGESTOES = [
  "Qual foi a inflação acumulada em cada ano?",
  "Quando o Copom mudou a Selic pela última vez?",
  "Qual é o juro real nos últimos 12 meses?",
  "Em quais meses o dólar mais subiu?",
];

/** Numbers in pt-BR; whole numbers (years, counts) without a thousands separator. */
const celula = (v: string | number | null) =>
  v === null ? "–" : typeof v === "number" ? v.toLocaleString("pt-BR", { maximumFractionDigits: 4, useGrouping: !Number.isInteger(v) }) : v;

const INTERVALO_MS = 1500;
const LIMITE_MS = 3 * 60 * 1000;

const pendente = (etapa: string): Resposta => ({
  status: "pendente", etapa, texto: null, sql: null, descricao: null, colunas: [], linhas: [], totalLinhas: 0, sugestoes: [], erro: null,
});
const falha = (erro: string): Resposta => ({ ...pendente("Falhou"), status: "erro", erro });

export function Chat() {
  const [mensagens, setMensagens] = useState<Mensagem[]>([]);
  const [texto, setTexto] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [conversa, setConversa] = useState<string | null>(null);
  const [usuario, setUsuario] = useState<string | null>(null);
  const fim = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch("/api/whoami")
      .then((r) => r.json())
      .then((b: { email?: string | null }) => setUsuario(b.email ?? null))
      .catch(() => setUsuario(null));
  }, []);

  useEffect(() => {
    fim.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [mensagens]);

  const atualizar = (id: string, resposta: Resposta) =>
    setMensagens((ms) => ms.map((m) => (m.id === id && m.autor === "agente" ? { ...m, resposta } : m)));

  async function enviar(pergunta: string) {
    pergunta = pergunta.trim();
    if (!pergunta || ocupado) return;
    setOcupado(true);
    setTexto("");
    const idAgente = crypto.randomUUID();
    setMensagens((ms) => [
      ...ms,
      { id: crypto.randomUUID(), autor: "usuario", texto: pergunta },
      { id: idAgente, autor: "agente", resposta: pendente("Enviando a pergunta") },
    ]);

    try {
      const r = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pergunta, conversationId: conversa ?? undefined }),
      });
      const inicio = await r.json();
      if (!r.ok) throw new Error(inicio.erro ?? `Erro ${r.status}`);
      setConversa(inicio.conversationId);

      for (let i = 0; i < LIMITE_MS / INTERVALO_MS; i++) {
        await new Promise((ok) => setTimeout(ok, INTERVALO_MS));
        const p = await fetch(`/api/chat/${inicio.conversationId}/${inicio.messageId}`);
        const resposta = await p.json();
        if (!p.ok) throw new Error(resposta.erro ?? `Erro ${p.status}`);
        atualizar(idAgente, resposta as Resposta);
        if (resposta.status !== "pendente") return;
      }
      atualizar(idAgente, falha("O agente demorou mais de 3 minutos. Tente de novo ou simplifique a pergunta."));
    } catch (e) {
      atualizar(idAgente, falha(e instanceof Error ? e.message : String(e)));
    } finally {
      setOcupado(false);
    }
  }

  return (
    <section className="flex flex-col gap-4 rounded-xl border border-borda bg-surface-1 p-4 sm:p-6" aria-label="Chat com o agente">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold">Pergunte ao agente</h2>
          <p className="text-sm text-texto-2">
            O agente &ldquo;Indicadores do Banco Central&rdquo; responde em português consultando as mesmas tabelas do painel.
          </p>
        </div>
        <div className="flex flex-col items-end gap-1 text-xs text-texto-2">
          {usuario && <span className="rounded-full bg-surface-0 px-2 py-0.5">{usuario}</span>}
          <span>As consultas rodam com a identidade do app.</span>
        </div>
      </div>

      {mensagens.length === 0 && (
        <div className="flex flex-col gap-2">
          <p className="text-sm text-texto-2">Experimente:</p>
          <div className="flex flex-wrap gap-2">
            {SUGESTOES.map((s) => (
              <button key={s} onClick={() => enviar(s)} className="rounded-full border border-borda px-3 py-1.5 text-sm hover:bg-surface-0">
                {s}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-col gap-4">
        {mensagens.map((m) =>
          m.autor === "usuario" ? (
            <div key={m.id} className="max-w-[85%] self-end rounded-2xl rounded-br-sm bg-texto px-4 py-2 text-sm text-surface-1">
              {m.texto}
            </div>
          ) : (
            <RespostaAgente key={m.id} resposta={m.resposta} onSugestao={enviar} ocupado={ocupado} />
          ),
        )}
        <div ref={fim} />
      </div>

      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          enviar(texto);
        }}
      >
        <label htmlFor="pergunta" className="sr-only">Sua pergunta</label>
        <input
          id="pergunta"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          placeholder="Ex.: qual foi a Selic média em 2023?"
          maxLength={1000}
          className="flex-1 rounded-lg border border-borda bg-surface-1 px-3 py-2 text-sm outline-none focus:border-serie-1"
        />
        <button
          type="submit"
          disabled={ocupado || !texto.trim()}
          className="rounded-lg bg-serie-1 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
        >
          {ocupado ? "Aguarde…" : "Perguntar"}
        </button>
        {conversa && (
          <button
            type="button"
            disabled={ocupado}
            onClick={() => {
              setConversa(null);
              setMensagens([]);
            }}
            className="rounded-lg border border-borda px-3 py-2 text-sm hover:bg-surface-0 disabled:opacity-50"
          >
            Nova conversa
          </button>
        )}
      </form>
    </section>
  );
}

function RespostaAgente({ resposta, onSugestao, ocupado }: { resposta: Resposta; onSugestao: (s: string) => void; ocupado: boolean }) {
  if (resposta.status === "pendente") {
    return (
      <div className="flex items-center gap-2 text-sm text-texto-2" role="status">
        <span className="h-2 w-2 animate-pulse rounded-full bg-serie-1" />
        {resposta.etapa}…
      </div>
    );
  }
  if (resposta.status === "erro") {
    return (
      <div className="max-w-[85%] rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm" role="alert">
        Não consegui responder: {resposta.erro}
      </div>
    );
  }
  return (
    <div className="flex max-w-full flex-col gap-3 rounded-2xl rounded-bl-sm border border-borda px-4 py-3 text-sm">
      {resposta.texto ? <TextoFormatado texto={resposta.texto} /> : <p className="text-texto-2">O agente não trouxe texto, só o resultado abaixo.</p>}

      {resposta.colunas.length > 0 && (
        <div className="max-h-72 overflow-auto rounded-lg border border-borda">
          <table className="w-full text-left text-xs">
            <thead className="sticky top-0 bg-surface-0">
              <tr>{resposta.colunas.map((c) => <th key={c} className="px-3 py-2 font-medium">{c}</th>)}</tr>
            </thead>
            <tbody>
              {resposta.linhas.map((l, i) => (
                <tr key={i} className="border-t border-borda">
                  {resposta.colunas.map((c) => (
                    <td key={c} className="px-3 py-1.5 whitespace-nowrap">
                      {celula(l[c])}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          {resposta.totalLinhas > resposta.linhas.length && (
            <p className="px-3 py-2 text-xs text-texto-2">Mostrando {resposta.linhas.length} de {resposta.totalLinhas} linhas.</p>
          )}
        </div>
      )}

      {resposta.sql && (
        <details className="rounded-lg bg-surface-0 px-3 py-2">
          <summary className="cursor-pointer text-xs font-medium text-texto-2">SQL gerado pelo agente</summary>
          {resposta.descricao && <p className="mt-2 text-xs text-texto-2">{resposta.descricao}</p>}
          <pre className="mt-2 overflow-x-auto text-xs whitespace-pre-wrap">{resposta.sql}</pre>
        </details>
      )}

      <p className="text-xs text-texto-2">Resposta gerada por IA a partir dos dados do painel. Confira os números antes de usar.</p>

      {resposta.sugestoes.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {resposta.sugestoes.map((s) => (
            <button key={s} disabled={ocupado} onClick={() => onSugestao(s)} className="rounded-full border border-borda px-3 py-1 text-xs hover:bg-surface-0 disabled:opacity-50">
              {s}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** Genie answers use **bold**, "- " bullet lists and line breaks; render just that, never raw HTML. */
function TextoFormatado({ texto }: { texto: string }) {
  const blocos: { tipo: "p" | "ul"; linhas: string[] }[] = [];
  for (const linha of texto.split("\n")) {
    const item = /^\s*[-*]\s+(.*)$/.exec(linha);
    const tipo = item ? "ul" : "p";
    const conteudo = item ? item[1] : linha;
    if (!conteudo.trim()) {
      blocos.push({ tipo: "p", linhas: [] });
      continue;
    }
    const ultimo = blocos[blocos.length - 1];
    if (ultimo && ultimo.tipo === tipo && (tipo === "ul" || ultimo.linhas.length > 0)) ultimo.linhas.push(conteudo);
    else blocos.push({ tipo, linhas: [conteudo] });
  }
  return (
    <div className="flex flex-col gap-2 leading-relaxed">
      {blocos.filter((b) => b.linhas.length > 0).map((b, i) =>
        b.tipo === "ul" ? (
          <ul key={i} className="list-disc pl-5">
            {b.linhas.map((l, j) => <li key={j}><Negrito texto={l} /></li>)}
          </ul>
        ) : (
          <p key={i}><Negrito texto={b.linhas.join(" ")} /></p>
        ),
      )}
    </div>
  );
}

function Negrito({ texto }: { texto: string }) {
  return texto.split(/(\*\*[^*]+\*\*)/g).map((parte, j) =>
    parte.startsWith("**") && parte.endsWith("**") ? <strong key={j}>{parte.slice(2, -2)}</strong> : <Fragment key={j}>{parte}</Fragment>,
  );
}
