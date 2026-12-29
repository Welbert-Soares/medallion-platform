import { renderToReadableStream } from "react-dom/server";
import { getRedirectUrl, unstable_getResponseFromNextConfig } from "next/experimental/testing/server";
import { beforeEach, expect, it, vi } from "vitest";
import nextConfig from "@/next.config";
import metricas from "./fakes/metrics.json";

// The home at the site's root, rendered as the server answers it. Only the network and the clock are fake. The
// metrics are the platform's own file, published on 2026-12-28 (tests/fakes/metrics.json); the expected
// numbers are the ones on the approved design.

vi.mock("next/server", () => ({ connection: async () => {} }));

const GERADO_EM = "2026-12-28T21:02:46Z";
let publicado: () => Response | Promise<Response>;
let enderecos: string[];

beforeEach(() => {
  vi.resetModules();
  vi.stubEnv("NEXT_PUBLIC_SITE_PUBLICO", "1");
  vi.stubEnv("VERCEL", "");
  vi.useFakeTimers({ toFake: ["Date"], now: new Date(GERADO_EM) });
  vi.spyOn(console, "error").mockImplementation(() => {});
  publicado = () => Response.json(metricas);
  enderecos = [];
  vi.stubGlobal("fetch", async (url: string) => {
    enderecos.push(String(url));
    return publicado();
  });
  return () => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  };
});

/** The page's visible text, plus its HTML for links. */
async function abrir() {
  const { default: Home } = await import("@/app/page");
  const stream = await renderToReadableStream(Home());
  await stream.allReady;
  const html = await new Response(stream).text();
  return { html, texto: html.replace(/<script.*?<\/script>/g, "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ") };
}

it("tem título, descrição e endereço próprios, e aparece nos buscadores", async () => {
  const { metadata } = await import("@/app/page");

  expect(metadata).toMatchObject({
    title: "Chat with Data",
    description: expect.stringContaining("dados públicos"),
    alternates: { canonical: "/" },
    openGraph: { title: "Chat with Data", url: "/" },
  });
  expect(metadata).not.toHaveProperty("robots");
});

it("o endereço provisório leva à raiz", async () => {
  const r = await unstable_getResponseFromNextConfig({ url: "https://medallion-platform.vercel.app/home", nextConfig });

  expect(r.status).toBe(308);
  expect(getRedirectUrl(r)).toBe("https://medallion-platform.vercel.app/");
});

it("marca o nome do site na barra como a página atual", async () => {
  expect((await abrir()).html).toMatch(/<a (?=[^>]*aria-current="page")[^>]*href="\/"/);
});

it("mostra os números da plataforma, com a data da última atualização", async () => {
  const { texto } = await abrir();

  expect(texto).toMatch(/raw 8 .*bronze 8 .*silver 9 .*gold 5 /);
  expect(texto).toContain("Registros na gold 571");
  expect(texto).toContain("Última atualização 28/12/2026 Às 14:20, no horário de Brasília.");
});

const semRede = () => Promise.reject(new Error("sem rede"));
it.each([
  ["o arquivo falta", () => new Response("Not Found", { status: 404 })],
  ["o arquivo responde com erro, mesmo que traga dados", () => Response.json(metricas, { status: 500 })],
  ["a rede falha", semRede],
  ["o arquivo vem sem a data de geração", () => Response.json({ ...metricas, generated_at: undefined })],
  ["nenhum Run terminou ainda", () => Response.json({ ...metricas, runs: { ...metricas.runs, last_run_at: null } })],
  ["a data da última atualização é inválida", () => Response.json({ ...metricas, runs: { ...metricas.runs, last_run_at: "ontem" } })],
])("esconde os números, e só eles, quando %s", async (_caso, resposta) => {
  publicado = resposta;
  const { texto } = await abrir();

  expect(texto).not.toContain("Os dados por trás");
  expect(texto).toContain("Converse com os dados");
  expect(texto).toContain("Por dentro do projeto");
});

it("esconde os números quando o arquivo foi gerado há mais de 48 horas", async () => {
  vi.setSystemTime(new Date("2026-12-30T21:02:46Z")); // exactly 48 h later
  expect((await abrir()).texto).toContain("Registros na gold 571");

  vi.setSystemTime(new Date("2026-12-30T21:02:47Z"));
  expect((await abrir()).texto).not.toContain("Os dados por trás");
});

it("não consulta o Databricks: só lê o arquivo publicado, uma vez para várias visitas", async () => {
  await abrir();
  await abrir();

  expect(enderecos).toEqual(["https://welbert-soares.github.io/medallion-platform/metrics.json"]);
});

// The values are the ones captured on 2026-12-29 and approved with the design (issue #69).
it("conta o caminho da Selic de novembro de 2026 em seis passos, depois dos agentes", async () => {
  const { html, texto } = await abrir();

  expect(texto).toMatch(
    new RegExp(
      [
        "Escolha um agente",
        "O caminho de um dado",
        "1 Banco Central .*&quot;valor&quot;: &quot;13.75&quot;",
        "2 Raw .*&quot;13.75&quot; .*chegou em 11/12/2026, 18:47",
        "3 Bronze .*30 nov. 2026 .*13,75",
        "4 Silver .*data de referência 30 nov. 2026 .*13,75",
        "5 Gold .*13,75% a.a. .*0,36% .*R\\$ 5,6645",
        "6 Agente .*Qual era a meta Selic em novembro de 2026\\? .*13,75% ao ano",
        "copiados da plataforma em 29/12/2026",
        "Por dentro do projeto",
      ].join(".*"),
    ),
  );
  expect(html).toContain('href="/indicadores#chat"');
  expect(html).toContain('href="#tour"');
  expect(html).toContain('id="tour"');
});

it("guarda o detalhe técnico de cada passo fechado, a um clique", async () => {
  const { html } = await abrir();
  const tour = html.slice(html.indexOf('id="tour"'), html.indexOf('id="titulo-projeto"'));
  const detalhes = tour.match(/<details[\s\S]*?<\/details>/g) ?? [];

  expect(detalhes).toHaveLength(6);
  expect(detalhes.filter((d) => /^<details[^>]* open/.test(d))).toEqual([]);
  ["bcdata.sgs.432", "_ingested_at", "row_number()", "taxa_percentual_aa", "selic_meta_fim_mes", "medallion_gold"].forEach((trecho, i) =>
    expect(detalhes[i]).toContain(trecho),
  );
});

it("com o Turing fechado, mostra só o cartão de indicadores e fala no singular", async () => {
  Object.assign((await import("@/lib/cadastro")).turing, { publico: false });
  const { html, texto } = await abrir();

  expect(texto).toContain("Conheça o agente");
  expect(texto).toContain("Abrir os indicadores");
  expect(html).toContain('href="/indicadores"');
  expect(texto).not.toContain("Turing");
  expect(html).not.toContain("alan-turing");
});

it("no site público, mostra um cartão e uma aba para cada agente", async () => {
  const { html, texto } = await abrir();

  expect(texto).toContain("Escolha um agente");
  expect(texto).toMatch(/Abrir os indicadores .*Conversar com Turing /);
  expect(texto).toContain("Turing, quais foram suas principais ideias?");
  // Bar, phone's list and card.
  for (const slug of ["indicadores", "alan-turing"]) expect(html.split(`href="/${slug}"`)).toHaveLength(4);
});

it("abre os outros sites em nova aba e mantém a navegação interna na mesma", async () => {
  const links = (await abrir()).html.match(/<a [^>]*>/g) ?? [];
  const externos = links.filter((a) => a.includes('href="http'));

  expect(externos).toHaveLength(2);
  for (const a of links) expect(a.includes('target="_blank"')).toBe(externos.includes(a));
});
