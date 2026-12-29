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
  expect(texto).toContain("571 registros na gold, a camada que chega mais pronta para as perguntas.");
  expect(texto).toContain("28/12/2026 Última atualização, às 14:20, no horário de Brasília.");
});

// The number on screen counts up from zero, so it stays out of the accessibility tree and a still copy goes in it.
it("entrega aos leitores de tela o valor final de cada contagem", async () => {
  const { html } = await abrir();
  const contagens = [...html.matchAll(/<span class="sr-only">([\d.]+)[^<]*<\/span><span aria-hidden="true" data-contagem="[^"]*">([\d.]+)<\/span>/g)];

  expect(contagens.map(([, lido, visto]) => [lido, visto])).toEqual([["8", "8"], ["8", "8"], ["9", "9"], ["5", "5"], ["571", "571"]]);
});

it("lista as tabelas de cada camada, com os registros", async () => {
  expect((await abrir()).texto).toMatch(/Ver as tabelas de cada camada .*bcb\.selic_meta .*registros/);
});

it("leva ao artigo e ao código em duas linhas, com título, explicação e convite", async () => {
  expect((await abrir()).texto).toMatch(
    /Por dentro do projeto Meu pipeline ficou 26 dias parado e nenhum teste percebeu O que aconteceu, .* Ler o artigo › .*medallion-platform no GitHub Tudo que está por trás deste site: .* Ver o código ›/,
  );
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
  expect((await abrir()).texto).toContain("571 registros na gold");

  vi.setSystemTime(new Date("2026-12-30T21:02:47Z"));
  expect((await abrir()).texto).not.toContain("Os dados por trás");
});

it("não consulta o Databricks: só lê o arquivo publicado, uma vez para várias visitas", async () => {
  await abrir();
  await abrir();

  expect(enderecos).toEqual(["https://welbert-soares.github.io/medallion-platform/metrics.json"]);
});

// Texts approved with the design (issue #89); the answer is a real one of the public agent, from 2026-12-29.
it("abre com uma pergunta ao agente, a resposta real e a frase que leva ao tour", async () => {
  const { texto } = await abrir();

  expect(texto).toMatch(
    new RegExp(
      [
        "Converse com os dados",
        "Pergunte com as suas palavras e receba a resposta com a consulta que a gerou\\.",
        "Escolher um agente",
        "Seguir um dado",
        "Indicadores do Banco Central",
        "Qual era a meta Selic em novembro de 2026\\?",
        "A meta Selic em novembro de 2026 era de 13,75% ao ano\\. O dado corresponde ao valor do final do mês de novembro de 2026\\.",
        "Resposta real do agente, em 29/12/2026\\.",
        "O Banco Central publica\\. A plataforma busca todo dia, confere e organiza\\. Só então o agente responde\\. Siga o caminho desse número\\.",
        "O caminho de um dado",
      ].join(".*"),
    ),
  );
});

it("os botões da abertura levam aos agentes e ao tour", async () => {
  const { html } = await abrir();
  const destino = (rotulo: string) => html.match(new RegExp(`<a (?=[^>]*href="([^"]+)")[^>]*>${rotulo}`))?.[1];

  expect(destino("Escolher um agente")).toBe("#agentes");
  expect(destino("Seguir um dado")).toBe("#tour");
});

it("deixa fora dos leitores de tela o que é só enfeite na abertura", async () => {
  const { html } = await abrir();

  for (const enfeite of ["Role para ver a resposta", "De onde veio esse número?"]) {
    expect(html).toMatch(new RegExp(`<p [^>]*aria-hidden="true"[^>]*>${enfeite.replace("?", "\\?")}`));
  }
  // The number that flies out of the answer repeats the one written there.
  expect(html).toMatch(/<svg [^>]*aria-hidden="true"[^>]*><g><text[^>]*>13,75%<\/text>/);
});

// The values are the ones captured on 2026-12-29 and approved with the design (issue #88).
it("conta o caminho da Selic de novembro de 2026 em seis etapas, entre a abertura e os agentes", async () => {
  const { html, texto } = await abrir();

  expect(texto).toMatch(
    new RegExp(
      [
        "Converse com os dados",
        "O caminho de um dado",
        'Banco Central .*Publica a meta Selic .*&quot; ?13.75 ?&quot; .*data &quot;30/11/2026&quot;',
        'Raw .*Guarda o registro .*ainda é texto &quot; ?13.75 ?&quot; .*chegou em 11/12/2026, 18:47',
        "Bronze .*Transforma o texto .*agora é número 13,75 data 30 nov. 2026",
        "Silver .*Dá aos campos nomes .*taxa, em % ao ano 13,75 data de referência 30 nov. 2026",
        "Gold .*São 83 meses assim, prontos para perguntas\\. .*13,75% ao ano .*IPCA do mês 0,36% dólar médio R\\$ 5,6645",
        "Agente .*Qual era a meta Selic em novembro de 2026\\? A meta Selic em novembro de 2026 era de 13,75% ao ano",
        "Valores reais, copiados da plataforma em 29/12/2026",
        "Agora, pergunte você",
        "Por dentro do projeto",
      ].join(".*"),
    ),
  );
  for (const [link, alvo] of [['href="#tour"', 'id="tour"'], ['href="#agentes"', 'id="agentes"']]) {
    expect(html).toContain(link);
    expect(html).toContain(alvo);
  }
});

it("descreve em palavras o gráfico da Selic", async () => {
  expect((await abrir()).html).toContain(
    'role="img" aria-label="Meta Selic no fim de cada mês, de janeiro de 2020 a novembro de 2026: mínima de 2%, máxima de 15% e 13,75% no último mês"',
  );
});

it("a trilha tem um botão para cada etapa e marca a primeira como atual", async () => {
  const { html } = await abrir();
  const trilha = html.match(/<nav aria-label="Etapas do caminho"[\s\S]*?<\/nav>/)?.[0] ?? "";
  const botoes = trilha.match(/<button[\s\S]*?<\/button>/g) ?? [];

  expect(botoes.map((b) => b.replace(/<[^>]+>/g, ""))).toEqual(["Banco Central", "Raw", "Bronze", "Silver", "Gold", "Agente"]);
  expect(botoes.map((b) => b.includes('aria-current="step"'))).toEqual([true, false, false, false, false, false]);
});

it("guarda o detalhe técnico de cada etapa fechado, a um clique", async () => {
  const { html } = await abrir();
  const botoes = [...html.matchAll(/<button[^>]*aria-expanded="false"[^>]*aria-controls="(detalhe-[^"]+)"[^>]*>(.*?)<\/button>/g)];
  const codigo = (id: string) => html.slice(html.indexOf(`id="${id}"`)).split("</pre>")[0];

  expect(botoes.map(([, , rotulo]) => rotulo.replace(/<[^>]+>/g, ""))).toEqual([
    "Ver o detalhe técnico: Banco Central",
    "Ver o detalhe técnico: Raw",
    "Ver o detalhe técnico: Bronze",
    "Ver o detalhe técnico: Silver",
    "Ver o detalhe técnico: Gold",
    "Ver a consulta: Agente",
  ]);
  ["bcdata.sgs.432", "_ingested_at", "row_number()", "taxa_percentual_aa", "selic_meta_fim_mes", "medallion_gold"].forEach((trecho, i) =>
    expect(codigo(botoes[i][1])).toContain(trecho),
  );
});

it("com o Turing fechado, mostra só o cartão de indicadores e fala no singular", async () => {
  Object.assign((await import("@/lib/cadastro")).turing, { publico: false });
  const { html, texto } = await abrir();

  expect(texto).toContain("Conhecer o agente");
  expect(texto).toContain("Agora, pergunte você O agente responde só com os dados que conhece.");
  expect(texto).toContain("Abrir os indicadores");
  expect(html).toContain('href="/indicadores"');
  expect(texto).not.toContain("Turing");
  expect(html).not.toContain("alan-turing");
});

it("no site público, mostra um cartão e uma aba para cada agente", async () => {
  const { html, texto } = await abrir();

  expect(texto).toContain("Agora, pergunte você Cada agente responde sobre um assunto, só com os dados que conhece.");
  expect(texto).toMatch(/Abrir os indicadores .*Conversar com Turing /);
  expect(texto).toContain("Quais foram suas principais ideias?");
  // Bar, phone's list and card.
  for (const slug of ["indicadores", "alan-turing"]) expect(html.split(`href="/${slug}"`)).toHaveLength(4);
});

it("abre os outros sites em nova aba e mantém a navegação interna na mesma", async () => {
  const links = (await abrir()).html.match(/<a [^>]*>/g) ?? [];
  const externos = links.filter((a) => a.includes('href="http'));

  expect(externos).toHaveLength(2);
  for (const a of links) expect(a.includes('target="_blank"')).toBe(externos.includes(a));
});
