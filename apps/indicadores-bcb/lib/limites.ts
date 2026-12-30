import { databricks } from "./databricks";

// Limits for the public site (NEXT_PUBLIC_SITE_PUBLICO=1, e.g. on Vercel). Inside Databricks Apps
// every visitor is a signed-in workspace user, so none of this runs there.
//
// Every limit counts each agent (each Genie space) on its own:
//
// - per visitor: LIMITE_POR_HORA questions per IP per hour (in memory, so per server instance);
// - per day: LIMITE_CONVERSAS_DIA new conversations, counted from the Genie API itself, so the
//   count is shared by every instance and needs no database;
// - per conversation: LIMITE_POR_CONVERSA questions, also counted by the Genie API.
// The Genie API's own per-workspace throughput limit sits on top of all three.

// Everything on Vercel is open to visitors, previews included: its system variable VERCEL=1 also counts,
// so limits and closed agents hold where NEXT_PUBLIC_SITE_PUBLICO was forgotten. Server only.
export const sitePublico = process.env.NEXT_PUBLIC_SITE_PUBLICO === "1" || process.env.VERCEL === "1";

const perguntas = (n: number) => `${n} ${n === 1 ? "pergunta" : "perguntas"}`;

const inteiro = (valor: string | undefined, padrao: number) => {
  const n = Number(valor);
  return Number.isInteger(n) && n > 0 ? n : padrao;
};

export const LIMITES = {
  porHora: inteiro(process.env.LIMITE_POR_HORA, 5),
  conversasDia: inteiro(process.env.LIMITE_CONVERSAS_DIA, 40),
  porConversa: inteiro(process.env.LIMITE_POR_CONVERSA, 5),
};

/** What the chat shows when a question is refused by a limit. */
export type Limite = {
  titulo: string;
  orientacao: string;
  /** When asking works again ("em 42 min", "amanhã"); null when a new conversation is enough. */
  volte: string | null;
  /** Minutes until the chat may offer the field again by itself; null when only a new conversation does. */
  esperaMin: number | null;
};

export class LimiteExcedido extends Error {
  constructor(readonly limite: Limite) {
    super(`${limite.titulo} ${limite.orientacao}`);
  }
}

const HORA_MS = 60 * 60 * 1000;
/** Question times by agent and visitor. */
const porVisitante = new Map<string, number[]>();

export function visitante(request: Request): string {
  const h = request.headers;
  return (h.get("x-forwarded-for")?.split(",")[0] ?? h.get("x-real-ip") ?? "desconhecido").trim();
}

function registrarVisitante(space: string, ip: string) {
  const chave = `${space} ${ip}`;
  const agora = Date.now();
  const recentes = (porVisitante.get(chave) ?? []).filter((t) => agora - t < HORA_MS);
  if (recentes.length >= LIMITES.porHora) {
    const minutos = Math.ceil((HORA_MS - (agora - recentes[0])) / 60_000);
    throw new LimiteExcedido({
      titulo: `Você já fez ${perguntas(LIMITES.porHora)} na última hora.`,
      orientacao: `Tente de novo em ${minutos} min.`,
      volte: `em ${minutos} min`,
      esperaMin: minutos,
    });
  }
  recentes.push(agora);
  porVisitante.set(chave, recentes);
  if (porVisitante.size > 5000) {
    for (const [chave, ts] of porVisitante) if (ts.every((t) => agora - t >= HORA_MS)) porVisitante.delete(chave);
  }
}

/** Midnight in Brasília (UTC-3, no daylight saving since 2019), in epoch ms. */
function inicioDoDia(agora = Date.now()): number {
  const brt = agora - 3 * HORA_MS;
  return brt - (brt % (24 * HORA_MS)) + 3 * HORA_MS;
}

type Conversas = {
  conversations?: { conversation_id: string; created_timestamp: number }[];
  next_page_token?: string;
};

const contagens = new Map<string, { dia: number; total: number; em: number }>();

async function conversasHoje(space: string): Promise<number> {
  const dia = inicioDoDia();
  const contagem = contagens.get(space);
  if (contagem && contagem.dia === dia && Date.now() - contagem.em < 30_000) return contagem.total;
  let total = 0;
  let token: string | undefined;
  // Newest first: stop at the first conversation from before today.
  paginas: for (let pagina = 0; pagina < 10; pagina++) {
    const qs = new URLSearchParams({ page_size: "100", ...(token ? { page_token: token } : {}) });
    const r = await databricks<Conversas>(`/api/2.0/genie/spaces/${space}/conversations?${qs}`);
    for (const c of r.conversations ?? []) {
      if (c.created_timestamp < dia) break paginas;
      total++;
    }
    token = r.next_page_token;
    if (!token) break;
  }
  contagens.set(space, { dia, total, em: Date.now() });
  return total;
}

async function perguntasNaConversa(space: string, conversationId: string): Promise<number> {
  const r = await databricks<{ messages?: unknown[] }>(
    `/api/2.0/genie/spaces/${space}/conversations/${encodeURIComponent(conversationId)}/messages?page_size=100`,
  );
  return r.messages?.length ?? 0;
}

async function verificarConversa(space: string, conversationId: string) {
  if ((await perguntasNaConversa(space, conversationId)) < LIMITES.porConversa) return;
  throw new LimiteExcedido({
    titulo: `Esta conversa chegou a ${perguntas(LIMITES.porConversa)}.`,
    orientacao: 'Clique em "Nova conversa" para continuar.',
    volte: null,
    esperaMin: null,
  });
}

async function verificarDia(space: string) {
  if ((await conversasHoje(space)) < LIMITES.conversasDia) return;
  throw new LimiteExcedido({
    titulo: "O agente atingiu o limite de conversas de hoje no site público.",
    orientacao: "Volte amanhã!",
    volte: "amanhã",
    esperaMin: null,
  });
}

/** Throws LimiteExcedido when this question would go over a limit; otherwise counts it. */
export async function verificarLimites(request: Request, space: string, conversationId?: string) {
  if (!sitePublico) return;
  if (conversationId) return verificarConversa(space, conversationId);

  await verificarDia(space);
  registrarVisitante(space, visitante(request));
  const contagem = contagens.get(space);
  if (contagem) contagem.total++;
}
