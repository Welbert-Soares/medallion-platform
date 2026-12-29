"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import { AnimatePresence, m } from "framer-motion";
import { FaClock, FaPaperPlane } from "react-icons/fa";
import { fadeInUp } from "@/lib/animacoes";
import { MOTION, gsap, useGSAP } from "@/lib/gsap";
import { Lottie } from "./Lottie";
import { useTurnstile } from "@/lib/useTurnstile";
import type { Agente } from "@/lib/cadastro";
import type { Resposta } from "@/lib/genie";
import type { Limite } from "@/lib/limites";

type Mensagem =
  | { id: string; autor: "usuario"; texto: string }
  | { id: string; autor: "agente"; resposta: Resposta }
  | { id: string; autor: "limite"; limite: Limite };

/** Numbers in pt-BR; whole numbers (years, counts) without a thousands separator. */
const celula = (v: string | number | null) =>
  v === null ? "–" : typeof v === "number" ? v.toLocaleString("pt-BR", { maximumFractionDigits: 4, useGrouping: !Number.isInteger(v) }) : v;

const PUBLICO = process.env.NEXT_PUBLIC_SITE_PUBLICO === "1";

const INTERVALO_MS = 1500;
const LIMITE_MS = 3 * 60 * 1000;

const pendente = (etapa: string): Resposta => ({
  status: "pendente", etapa, texto: null, sql: null, descricao: null, colunas: [], linhas: [], totalLinhas: 0, sugestoes: [], erro: null,
});
const falha = (erro: string): Resposta => ({ ...pendente("Falhou"), status: "erro", erro });

/** Chat with one agent of the register; the page passes only what the browser needs. */
export function Chat({ agente }: { agente: Pick<Agente, "slug" | "nome" | "sugestoes" | "exemplo"> }) {
  const [mensagens, setMensagens] = useState<Mensagem[]>([]);
  const [texto, setTexto] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [conversa, setConversa] = useState<string | null>(null);
  const [esperaCumprida, setEsperaCumprida] = useState<string | null>(null);
  const [usuario, setUsuario] = useState<string | null>(null);
  const fim = useRef<HTMLDivElement>(null);
  const { caixa: caixaTurnstile, obterToken } = useTurnstile();
  const secao = useRef<HTMLElement>(null);

  // On scroll: the title rises word by word, then the chat card grows into place.
  useGSAP(
    () => {
      gsap.matchMedia().add(MOTION, () => {
        gsap.fromTo(
          "[data-palavra]",
          { opacity: 0, yPercent: 100 },
          { opacity: 1, yPercent: 0, duration: 0.8, ease: "power3.out", stagger: 0.1, scrollTrigger: { trigger: "[data-titulo]", start: "top 85%", once: true } },
        );
        gsap.fromTo(
          "[data-cartao-chat]",
          { opacity: 0.3, scale: 0.92, y: 60 },
          { opacity: 1, scale: 1, y: 0, ease: "none", scrollTrigger: { trigger: "[data-cartao-chat]", start: "top 95%", end: "top 55%", scrub: 0.6 } },
        );
      });
    },
    { scope: secao },
  );

  useEffect(() => {
    fetch("/api/whoami")
      .then((r) => r.json())
      .then((b: { email?: string | null }) => setUsuario(b.email ?? null))
      .catch(() => setUsuario(null));
  }, []);

  // Follow the conversation, but never scroll the page on load (no messages yet).
  useEffect(() => {
    if (mensagens.length > 0) fim.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [mensagens]);

  // A question refused by a limit is always the last message. It holds the field until its wait ends or a new conversation.
  const ultima = mensagens.at(-1);
  const recusa = ultima?.autor === "limite" && ultima.id !== esperaCumprida ? ultima : null;
  const limite = recusa?.limite ?? null;

  useEffect(() => {
    if (!recusa?.limite.esperaMin) return;
    const t = setTimeout(() => setEsperaCumprida(recusa.id), recusa.limite.esperaMin * 60_000);
    return () => clearTimeout(t);
  }, [recusa]);

  const atualizar = (id: string, resposta: Resposta) =>
    setMensagens((ms) => ms.map((m) => (m.id === id && m.autor === "agente" ? { ...m, resposta } : m)));

  async function enviar(pergunta: string) {
    pergunta = pergunta.trim();
    if (!pergunta || ocupado || limite) return;
    setOcupado(true);
    setTexto("");
    const idAgente = crypto.randomUUID();
    setMensagens((ms) => [
      ...ms,
      { id: crypto.randomUUID(), autor: "usuario", texto: pergunta },
      { id: idAgente, autor: "agente", resposta: pendente("Enviando a pergunta") },
    ]);

    try {
      const r = await fetch(`/api/chat/${agente.slug}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pergunta, conversationId: conversa ?? undefined, turnstile: await obterToken() }),
      });
      const inicio = await r.json();
      if (inicio.limite) {
        setMensagens((ms) => ms.map((m) => (m.id === idAgente ? { id: m.id, autor: "limite", limite: inicio.limite } : m)));
        return;
      }
      if (!r.ok) throw new Error(inicio.erro ?? `Erro ${r.status}`);
      setConversa(inicio.conversationId);

      for (let i = 0; i < LIMITE_MS / INTERVALO_MS; i++) {
        await new Promise((ok) => setTimeout(ok, INTERVALO_MS));
        const p = await fetch(`/api/chat/${agente.slug}/${inicio.conversationId}/${inicio.messageId}`);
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
    <section ref={secao} id="chat" aria-label="Chat com o agente" className="relative overflow-hidden bg-gradient-to-br from-primary/5 to-primary/10 py-20 dark:from-primary/10 dark:to-primary/5">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <div className="mb-10 text-center">
          <Lottie src="/animations/robo.json" className="mx-auto mb-2 h-28 w-28" />
          <h2 data-titulo className="overflow-hidden text-3xl font-bold md:text-5xl">
            <span data-palavra className="inline-block">Pergunte</span>{" "}
            <span data-palavra className="inline-block">ao</span>{" "}
            <span data-palavra className="inline-block text-primary">agente</span>
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-gray-600 dark:text-gray-300">
            O agente &ldquo;{agente.nome}&rdquo; responde em português consultando as mesmas tabelas do painel.
          </p>
          <p className="mt-3 text-xs text-gray-500 dark:text-gray-400">
            {usuario ? `Conectado como ${usuario}. ` : ""}As consultas rodam com a identidade do app.
            {PUBLICO ? " Site público, com limite de perguntas por visitante." : ""}
          </p>
        </div>

        <div data-cartao-chat className="rounded-lg bg-white p-4 shadow-md sm:p-6 dark:bg-dark/50">
          <AnimatePresence initial={false}>
            {mensagens.length === 0 && (
              <m.div key="sugestoes" {...fadeInUp} exit={{ opacity: 0, y: -10 }} className="flex flex-col gap-3 pb-4">
                <p className="text-sm font-medium text-gray-600 dark:text-gray-300">Experimente perguntar:</p>
                <div className="flex flex-wrap gap-2">
                  {agente.sugestoes.map((s) => (
                    <button
                      key={s}
                      onClick={() => enviar(s)}
                      className="rounded-full bg-gray-100 px-4 py-2 text-left text-sm text-gray-700 transition-colors duration-200 hover:bg-primary/10 hover:text-primary dark:bg-gray-800 dark:text-gray-200"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </m.div>
            )}
          </AnimatePresence>

          <div className="flex flex-col gap-4" aria-live="polite">
            <AnimatePresence initial={false}>
              {mensagens.map((msg) =>
                msg.autor === "usuario" ? (
                  <m.div
                    key={msg.id}
                    {...fadeInUp}
                    className="max-w-[85%] self-end rounded-2xl rounded-br-sm bg-primary-strong px-4 py-2.5 text-sm text-white"
                  >
                    {msg.texto}
                  </m.div>
                ) : (
                  <m.div key={msg.id} {...fadeInUp} className="max-w-full">
                    {msg.autor === "limite" ? (
                      <AvisoLimite limite={msg.limite} />
                    ) : (
                      <RespostaAgente resposta={msg.resposta} onSugestao={enviar} ocupado={ocupado || limite !== null} />
                    )}
                  </m.div>
                ),
              )}
            </AnimatePresence>
            <div ref={fim} />
          </div>

          <form
            className="mt-4 flex gap-2 border-t border-gray-100 pt-4 dark:border-gray-800"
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
              disabled={limite !== null}
              placeholder={limite ? (limite.volte ? `Volte ${limite.volte}` : "Comece uma nova conversa") : `Ex.: ${agente.exemplo}`}
              maxLength={1000}
              className="min-w-0 flex-1 rounded-md border border-gray-200 bg-white px-3 py-2 text-base outline-none sm:text-sm transition-colors focus:border-primary focus:ring-2 focus:ring-primary/20 dark:border-gray-700 dark:bg-gray-900"
            />
            <button
              type="submit"
              disabled={ocupado || limite !== null || !texto.trim()}
              className="inline-flex min-h-10 min-w-10 shrink-0 items-center justify-center gap-2 rounded-md bg-primary-strong px-3 py-2 text-sm font-medium sm:px-4 text-white transition-colors duration-200 hover:bg-primary-stronger disabled:opacity-50"
            >
              <FaPaperPlane aria-hidden="true" className={`h-3.5 w-3.5 transition-transform duration-300 ${ocupado ? "translate-x-1 -translate-y-1" : ""}`} />
              <span className="sr-only sm:not-sr-only">{ocupado ? "Aguarde…" : "Perguntar"}</span>
            </button>
            {mensagens.length > 0 && (
              <button
                type="button"
                disabled={ocupado}
                onClick={() => {
                  setConversa(null);
                  setMensagens([]);
                }}
                className="rounded-md border border-gray-200 px-3 py-2 text-sm transition-colors hover:border-primary hover:text-primary disabled:opacity-50 dark:border-gray-700"
              >
                Nova conversa
              </button>
            )}
          </form>
          <div ref={caixaTurnstile} className="mt-3 flex justify-center empty:hidden" />
        </div>
      </div>
    </section>
  );
}

function AvisoLimite({ limite }: { limite: Limite }) {
  return (
    <div className="flex max-w-md gap-3 rounded-lg border border-gold bg-gray-50 px-4 py-3 text-sm dark:bg-gray-900/60">
      <FaClock aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
      <div>
        <p className="font-semibold">{limite.titulo}</p>
        <p className="text-gray-600 dark:text-gray-300">
          {limite.orientacao}
          {limite.volte && " O painel continua disponível."}
        </p>
      </div>
    </div>
  );
}

function RespostaAgente({ resposta, onSugestao, ocupado }: { resposta: Resposta; onSugestao: (s: string) => void; ocupado: boolean }) {
  if (resposta.status === "pendente") {
    return (
      <div className="flex items-center gap-3 text-sm text-gray-500 dark:text-gray-400" role="status">
        <span className="flex gap-1" aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <span key={i} className="h-2 w-2 rounded-full bg-primary" style={{ animation: `digitando 1.2s ${i * 0.15}s infinite ease-in-out` }} />
          ))}
        </span>
        {resposta.etapa}…
      </div>
    );
  }
  if (resposta.status === "erro") {
    return (
      <div className="max-w-[85%] rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm dark:border-red-900 dark:bg-red-950/40" role="alert">
        Não consegui responder: {resposta.erro}
      </div>
    );
  }
  return (
    <div className="flex max-w-full flex-col gap-3 rounded-2xl rounded-bl-sm border border-gray-100 bg-gray-50 px-4 py-3 text-sm dark:border-gray-800 dark:bg-gray-900/60">
      {resposta.texto ? <TextoFormatado texto={resposta.texto} /> : <p className="text-gray-500 dark:text-gray-400">O agente não trouxe texto, só o resultado abaixo.</p>}

      {resposta.colunas.length > 0 && (
        <div data-lenis-prevent className="max-h-72 overflow-auto rounded-lg border border-gray-200 dark:border-gray-700">
          <table className="w-full text-left text-xs">
            <thead className="sticky top-0 bg-gray-100 dark:bg-gray-800">
              <tr>{resposta.colunas.map((c) => <th key={c} className="px-3 py-2 font-medium">{c}</th>)}</tr>
            </thead>
            <tbody>
              {resposta.linhas.map((l, i) => (
                <tr key={i} className="border-t border-gray-200 dark:border-gray-700">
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
            <p className="px-3 py-2 text-xs text-gray-500 dark:text-gray-400">Mostrando {resposta.linhas.length} de {resposta.totalLinhas} linhas.</p>
          )}
        </div>
      )}

      {resposta.sql && (
        <details className="rounded-lg bg-gray-100 dark:bg-gray-800 px-3 py-2">
          <summary className="cursor-pointer text-xs font-medium text-gray-500 dark:text-gray-400">SQL gerado pelo agente</summary>
          {resposta.descricao && <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">{resposta.descricao}</p>}
          <pre className="mt-2 overflow-x-auto text-xs whitespace-pre-wrap">{resposta.sql}</pre>
        </details>
      )}

      <p className="text-xs text-gray-500 dark:text-gray-400">Resposta gerada por IA a partir dos dados do painel. Confira os números antes de usar.</p>

      {resposta.sugestoes.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {resposta.sugestoes.map((s) => (
            <button key={s} disabled={ocupado} onClick={() => onSugestao(s)} className="rounded-full border border-gray-200 dark:border-gray-700 px-3 py-1 text-xs hover:bg-primary/10 hover:text-primary disabled:opacity-50">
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
