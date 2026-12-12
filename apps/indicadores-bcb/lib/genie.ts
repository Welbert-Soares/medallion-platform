import { databricks } from "./databricks";
import { toRows, type Row, type StatementResponse } from "./sql";

// Genie Conversation API for the "Indicadores do Banco Central" agent (resource "genie-space").
// The browser starts a message, then polls it: Genie takes 10-60 s, more than a proxy
// should hold a single request open.

export function spaceId(): string {
  const id = process.env.GENIE_SPACE_ID;
  if (!id) throw new Error("GENIE_SPACE_ID não configurado");
  return id;
}

type GenieAttachment = {
  attachment_id?: string;
  text?: { content: string };
  query?: { query: string; description?: string; query_result_metadata?: { row_count?: number } };
  suggested_questions?: { questions: string[] };
};

type GenieMessage = {
  id: string;
  conversation_id: string;
  status: string;
  attachments?: GenieAttachment[];
  error?: { error?: string; type?: string };
};

export type Pergunta = { conversationId: string; messageId: string };

export type Resposta = {
  status: "pendente" | "concluida" | "erro";
  etapa: string;
  texto: string | null;
  sql: string | null;
  descricao: string | null;
  colunas: string[];
  linhas: Row[];
  totalLinhas: number;
  sugestoes: string[];
  erro: string | null;
};

const ETAPAS: Record<string, string> = {
  SUBMITTED: "Enviando a pergunta",
  FILTERING_CONTEXT: "Lendo o contexto das tabelas",
  FETCHING_METADATA: "Lendo o contexto das tabelas",
  ASKING_AI: "Montando a consulta",
  PENDING_WAREHOUSE: "Aguardando o SQL warehouse",
  EXECUTING_QUERY: "Executando a consulta",
  COMPLETED: "Concluída",
};

export async function perguntar(pergunta: string, conversationId?: string): Promise<Pergunta> {
  const space = spaceId();
  if (conversationId) {
    const msg = await databricks<GenieMessage>(
      `/api/2.0/genie/spaces/${space}/conversations/${encodeURIComponent(conversationId)}/messages`,
      { method: "POST", body: { content: pergunta } },
    );
    return { conversationId, messageId: msg.id };
  }
  const res = await databricks<{ conversation_id: string; message_id: string }>(
    `/api/2.0/genie/spaces/${space}/start-conversation`,
    { method: "POST", body: { content: pergunta } },
  );
  return { conversationId: res.conversation_id, messageId: res.message_id };
}

const MAX_LINHAS = 200;

export async function resposta(conversationId: string, messageId: string): Promise<Resposta> {
  const base = `/api/2.0/genie/spaces/${spaceId()}/conversations/${encodeURIComponent(conversationId)}/messages/${encodeURIComponent(messageId)}`;
  const msg = await databricks<GenieMessage>(base);
  const vazia: Resposta = {
    status: "pendente", etapa: ETAPAS[msg.status] ?? "Processando", texto: null, sql: null, descricao: null,
    colunas: [], linhas: [], totalLinhas: 0, sugestoes: [], erro: null,
  };

  if (msg.status === "FAILED" || msg.status === "CANCELLED" || msg.status === "QUERY_RESULT_EXPIRED") {
    return { ...vazia, status: "erro", etapa: "Falhou", erro: msg.error?.error ?? `O agente não respondeu (${msg.status}).` };
  }
  if (msg.status !== "COMPLETED") return vazia;

  const attachments = msg.attachments ?? [];
  const texto = attachments.map((a) => a.text?.content).filter(Boolean).join("\n\n") || null;
  const consulta = attachments.find((a) => a.query);
  const sugestoes = attachments.flatMap((a) => a.suggested_questions?.questions ?? []);

  let colunas: string[] = [];
  let linhas: Row[] = [];
  let totalLinhas = 0;
  if (consulta?.attachment_id) {
    const result = await databricks<{ statement_response: StatementResponse }>(
      `${base}/attachments/${consulta.attachment_id}/query-result`,
    );
    const parsed = toRows(result.statement_response);
    colunas = parsed.columns.map((c) => c.name);
    totalLinhas = parsed.rows.length;
    linhas = parsed.rows.slice(0, MAX_LINHAS);
  }

  return {
    ...vazia,
    status: "concluida",
    texto: texto ?? consulta?.query?.description ?? null,
    sql: consulta?.query?.query ?? null,
    descricao: consulta?.query?.description ?? null,
    colunas,
    linhas,
    totalLinhas,
    sugestoes,
  };
}
