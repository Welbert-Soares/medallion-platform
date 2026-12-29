import { expect, it, vi } from "vitest";
import { FakeDatabricks } from "./fakes/databricks";

// The real register: app.yaml and the Vercel project already set GENIE_SPACE_ID for this agent.
it("o agente de indicadores responde no site público pelo espaço de GENIE_SPACE_ID", async () => {
  vi.stubEnv("NEXT_PUBLIC_SITE_PUBLICO", "1");
  vi.stubEnv("GENIE_SPACE_ID", "espaco-bcb");
  const genie = new FakeDatabricks("espaco-bcb");
  const { POST } = await import("@/app/api/chat/[agente]/route");
  const request = new Request("http://app/api/chat/indicadores", { method: "POST", body: JSON.stringify({ pergunta: "E a Selic?" }) });

  const r = await POST(request, { params: Promise.resolve({ agente: "indicadores" }) });

  expect(r.status).toBe(200);
  expect(genie.perguntas("espaco-bcb")).toEqual(["E a Selic?"]);
});

it("o agente do Turing responde no Databricks Apps pelo espaço de GENIE_SPACE_ID_TURING", async () => {
  vi.resetModules();
  vi.stubEnv("NEXT_PUBLIC_SITE_PUBLICO", "");
  vi.stubEnv("VERCEL", "");
  vi.stubEnv("GENIE_SPACE_ID_TURING", "espaco-turing");
  const genie = new FakeDatabricks("espaco-turing");
  const { POST } = await import("@/app/api/chat/[agente]/route");
  const request = new Request("http://app/api/chat/alan-turing", { method: "POST", body: JSON.stringify({ pergunta: "Onde você estudou?" }) });

  const r = await POST(request, { params: Promise.resolve({ agente: "alan-turing" }) });

  expect(r.status).toBe(200);
  expect(genie.perguntas("espaco-turing")).toEqual(["Onde você estudou?"]);
});

it.each([
  ["no site público", { NEXT_PUBLIC_SITE_PUBLICO: "1", VERCEL: "" }],
  ["em qualquer ambiente da Vercel, mesmo sem a variável do site público", { NEXT_PUBLIC_SITE_PUBLICO: "", VERCEL: "1" }],
])("o chat do Turing é recusado %s", async (_onde, ambiente) => {
  vi.resetModules();
  for (const [nome, valor] of Object.entries(ambiente)) vi.stubEnv(nome, valor);
  vi.stubEnv("GENIE_SPACE_ID_TURING", "espaco-turing");
  const genie = new FakeDatabricks("espaco-turing");
  const { POST } = await import("@/app/api/chat/[agente]/route");
  const request = new Request("http://app/api/chat/alan-turing", { method: "POST", body: JSON.stringify({ pergunta: "Oi?" }) });

  const r = await POST(request, { params: Promise.resolve({ agente: "alan-turing" }) });

  expect(r.status).toBe(404);
  expect(genie.chamadas).toBe(0);
});
