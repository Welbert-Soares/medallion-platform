import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Agente } from "@/lib/cadastro";
import { FakeDatabricks } from "./fakes/databricks";

// The chat routes, with a register of two agents: one open to the public, one closed. Only the
// network is fake. Modules are reloaded per test because the public-site flag and the in-memory
// counters live in them.

const base = { cartao: { texto: "", pergunta: "", link: "" }, descricao: "", exemplo: "", sugestoes: [], origem: "", chat: { titulo: { antes: "", destaque: "" }, texto: "", aviso: "", continua: "" } };
const AGENTES: Agente[] = [
  { ...base, slug: "aberto", nome: "Aberto", aba: { nome: "Aberto", resumo: "" }, espacoEnv: "ESPACO_ABERTO", publico: true },
  { ...base, slug: "outro", nome: "Outro", espacoEnv: "ESPACO_OUTRO", publico: true },
  { ...base, slug: "fechado", nome: "Fechado", aba: { nome: "Fechado", resumo: "" }, espacoEnv: "ESPACO_FECHADO", publico: false },
];
vi.mock("@/lib/cadastro", () => ({ AGENTES }));

let genie: FakeDatabricks;

beforeEach(() => {
  vi.resetModules();
  vi.stubEnv("NEXT_PUBLIC_SITE_PUBLICO", "");
  vi.stubEnv("ESPACO_ABERTO", "espaco-aberto");
  vi.stubEnv("ESPACO_OUTRO", "espaco-outro");
  vi.stubEnv("ESPACO_FECHADO", "espaco-fechado");
  genie = new FakeDatabricks("espaco-aberto", "espaco-outro", "espaco-fechado");
});

async function perguntar(agente: string, corpo: Record<string, unknown> = {}, ip = "1.1.1.1") {
  const { POST } = await import("@/app/api/chat/[agente]/route");
  const request = new Request("http://app/api/chat", {
    method: "POST",
    headers: { "x-forwarded-for": ip },
    body: JSON.stringify({ pergunta: "Oi?", ...corpo }),
  });
  const r = await POST(request, { params: Promise.resolve({ agente }) });
  return { status: r.status, corpo: await r.json() };
}

async function consultar(agente: string, conversationId: string, messageId: string) {
  const { GET } = await import("@/app/api/chat/[agente]/[conversationId]/[messageId]/route");
  const r = await GET(new Request("http://app/api/chat"), { params: Promise.resolve({ agente, conversationId, messageId }) });
  return { status: r.status, corpo: await r.json() };
}

describe("pergunta", () => {
  it("vai ao espaço do Genie do agente escolhido", async () => {
    const r = await perguntar("outro", { pergunta: "Quem é você?" });

    expect(r.status).toBe(200);
    expect(genie.perguntas("espaco-outro")).toEqual(["Quem é você?"]);
    expect(genie.perguntas("espaco-aberto")).toEqual([]);
  });

  it("é recusada quando o agente não existe", async () => {
    const r = await perguntar("inventado");

    expect(r).toEqual({ status: 404, corpo: { erro: "Agente não encontrado." } });
    expect(genie.chamadas).toBe(0);
  });

  it("é recusada no site público quando o agente está fechado", async () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_PUBLICO", "1");
    const r = await perguntar("fechado");

    expect(r).toEqual({ status: 404, corpo: { erro: "Agente não encontrado." } });
    expect(genie.chamadas).toBe(0);
  });

  it("chega ao agente fechado dentro do Databricks Apps", async () => {
    const r = await perguntar("fechado", { pergunta: "Olá?" });

    expect(r.status).toBe(200);
    expect(genie.perguntas("espaco-fechado")).toEqual(["Olá?"]);
  });
});

describe("resposta", () => {
  it("vem do espaço do Genie do agente escolhido", async () => {
    const { corpo } = await perguntar("outro", { pergunta: "Quem é você?" });
    const r = await consultar("outro", corpo.conversationId, corpo.messageId);

    expect(r.status).toBe(200);
    expect(r.corpo).toMatchObject({ status: "concluida", texto: "espaco-outro respondeu: Quem é você?" });
  });

  it("é recusada quando o agente não existe", async () => {
    const r = await consultar("inventado", "c1", "m1");

    expect(r).toEqual({ status: 404, corpo: { erro: "Agente não encontrado." } });
    expect(genie.chamadas).toBe(0);
  });

  it("é recusada no site público quando o agente está fechado", async () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_PUBLICO", "1");
    const r = await consultar("fechado", "c1", "m1");

    expect(r).toEqual({ status: 404, corpo: { erro: "Agente não encontrado." } });
    expect(genie.chamadas).toBe(0);
  });

  it("do agente fechado chega dentro do Databricks Apps", async () => {
    const { corpo } = await perguntar("fechado", { pergunta: "Olá?" });
    const r = await consultar("fechado", corpo.conversationId, corpo.messageId);

    expect(r.corpo).toMatchObject({ status: "concluida", texto: "espaco-fechado respondeu: Olá?" });
  });
});

describe("abas da barra", () => {
  const abas = async () => (await import("@/lib/agentes")).abas().map((a) => a.slug);

  it("não têm o agente fechado no site público, nem agente sem página", async () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_PUBLICO", "1");
    expect(await abas()).toEqual(["aberto"]);
  });

  it("têm o agente fechado dentro do Databricks Apps", async () => {
    expect(await abas()).toEqual(["aberto", "fechado"]);
  });
});

describe("limites do site público", () => {
  beforeEach(() => vi.stubEnv("NEXT_PUBLIC_SITE_PUBLICO", "1"));

  it("5 perguntas por hora por visitante, contadas por agente", async () => {
    for (let i = 0; i < 5; i++) expect((await perguntar("aberto")).status).toBe(200);

    expect((await perguntar("aberto")).status).toBe(429);
    expect((await perguntar("aberto", {}, "2.2.2.2")).status).toBe(200);
    expect((await perguntar("outro")).status).toBe(200);
  });

  it("a recusa por hora traz o aviso com a espera", async () => {
    vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-12-29T12:00:00Z") });
    try {
      for (let i = 0; i < 5; i++) await perguntar("aberto");
      vi.setSystemTime(new Date("2026-12-29T12:18:00Z"));

      expect(await perguntar("aberto")).toEqual({
        status: 429,
        corpo: {
          erro: "Você já fez 5 perguntas na última hora. Tente de novo em 42 min.",
          limite: { titulo: "Você já fez 5 perguntas na última hora.", orientacao: "Tente de novo em 42 min.", volte: "em 42 min", esperaMin: 42 },
        },
      });
    } finally {
      vi.useRealTimers();
    }
  });

  it("40 conversas novas por dia, contadas por agente", async () => {
    for (let i = 0; i < 40; i++) expect((await perguntar("aberto", {}, `10.0.0.${i}`)).status).toBe(200);

    expect(await perguntar("aberto", {}, "2.2.2.2")).toMatchObject({ status: 429, corpo: { limite: { volte: "amanhã" } } });
    expect((await perguntar("outro", {}, "2.2.2.2")).status).toBe(200);
  });

  it("uma conversa nova em um agente não gasta o limite diário do outro", async () => {
    for (let i = 0; i < 39; i++) expect((await perguntar("aberto", {}, `10.0.0.${i}`)).status).toBe(200);
    expect((await perguntar("outro", {}, "3.3.3.3")).status).toBe(200);

    expect((await perguntar("aberto", {}, "4.4.4.4")).status).toBe(200);
    expect((await perguntar("aberto", {}, "5.5.5.5")).status).toBe(429);
  });

  it("5 perguntas por conversa", async () => {
    const { corpo } = await perguntar("aberto", {}, "10.0.0.0");
    const { conversationId } = corpo;
    for (let i = 1; i < 5; i++) expect((await perguntar("aberto", { conversationId }, `10.0.0.${i}`)).status).toBe(200);

    expect(await perguntar("aberto", { conversationId }, "2.2.2.2")).toMatchObject({ status: 429, corpo: { limite: { volte: null } } });
    expect(genie.perguntas("espaco-aberto")).toHaveLength(5);
  });
});
