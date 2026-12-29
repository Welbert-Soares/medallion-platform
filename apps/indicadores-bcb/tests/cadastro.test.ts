import { beforeEach, describe, expect, it, vi } from "vitest";
import { FakeDatabricks } from "./fakes/databricks";

// The real register: each agent answers through the variable that app.yaml and the Vercel project set.

let genie: FakeDatabricks;

beforeEach(() => {
  vi.resetModules();
  vi.stubEnv("NEXT_PUBLIC_SITE_PUBLICO", "");
  vi.stubEnv("VERCEL", "");
  vi.stubEnv("GENIE_SPACE_ID", "espaco-bcb");
  vi.stubEnv("GENIE_SPACE_ID_TURING", "espaco-turing");
  genie = new FakeDatabricks("espaco-bcb", "espaco-turing");
});

async function perguntar(agente: string, pergunta: string) {
  const { POST } = await import("@/app/api/chat/[agente]/route");
  const request = new Request(`http://app/api/chat/${agente}`, { method: "POST", body: JSON.stringify({ pergunta }) });
  return POST(request, { params: Promise.resolve({ agente }) });
}

describe.each([
  ["no Databricks Apps", ""],
  ["no site público", "1"],
])("%s", (_onde, publico) => {
  beforeEach(() => vi.stubEnv("NEXT_PUBLIC_SITE_PUBLICO", publico));

  it("o agente de indicadores responde pelo espaço de GENIE_SPACE_ID", async () => {
    expect((await perguntar("indicadores", "E a Selic?")).status).toBe(200);
    expect(genie.perguntas("espaco-bcb")).toEqual(["E a Selic?"]);
  });

  it("o agente do Turing responde pelo espaço de GENIE_SPACE_ID_TURING", async () => {
    expect((await perguntar("alan-turing", "Onde você estudou?")).status).toBe(200);
    expect(genie.perguntas("espaco-turing")).toEqual(["Onde você estudou?"]);
  });
});
