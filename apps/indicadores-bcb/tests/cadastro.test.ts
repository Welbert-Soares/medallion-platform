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
