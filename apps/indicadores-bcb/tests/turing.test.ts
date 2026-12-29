import { beforeEach, describe, expect, it, vi } from "vitest";
import { FakeDatabricks, type Linha } from "./fakes/databricks";

// GET /api/alan-turing over the two gold tables. Only the network is fake; the columns are the ones in the
// dbt contracts (dbt/models/gold/wikidata/marts).

vi.mock("next/server", () => ({ connection: async () => {} }));

const fato = (campos: Linha): Linha => ({
  evento_id: "e", protagonista_id: "Q7251", protagonista_nome: "Alan Turing", categoria: "formação", titulo: null,
  descricao: null, idioma_descricao: null, data_inicio: null, data_fim: null, ano: null, idade_protagonista: null,
  resumo: "", url_wikidata: null, updated_at: "2026-12-28T09:10:00.000Z", ...campos,
});
const pessoa = (campos: Linha): Linha => ({
  perfil_id: "p", protagonista_id: "Q7251", protagonista_nome: "Alan Turing", pessoa_id: "Q1", nome: "", descricao: null,
  idioma_descricao: null, relacoes: "", data_nascimento: null, data_morte: null, idade_ao_morrer: null,
  local_nascimento: null, local_morte: null, nacionalidades: null, ocupacoes: null, artigo_wikipedia_pt: null,
  url_wikidata: "", updated_at: "2026-12-28T09:10:00.000Z", ...campos,
});

let databricks: FakeDatabricks;

beforeEach(() => {
  vi.resetModules();
  vi.stubEnv("NEXT_PUBLIC_SITE_PUBLICO", "");
  vi.stubEnv("VERCEL", "");
  vi.stubEnv("DATABRICKS_WAREHOUSE_ID", "w1");
  databricks = new FakeDatabricks();
  databricks.tabelas.set("medallion_gold.wikidata.linha_do_tempo", [
    fato({ evento_id: "nascimento|Q7251", categoria: "nascimento", titulo: "Nascimento", descricao: "Maida Vale", data_inicio: "1912-06-23", ano: 1912, idade_protagonista: 0 }),
    fato({ evento_id: "Q7251-1", titulo: "Universidade de Princeton", descricao: "private university", idioma_descricao: "en", data_inicio: "1936-01-01", data_fim: "1938-01-01", ano: 1936, idade_protagonista: 23, url_wikidata: "https://www.wikidata.org/wiki/Q21578" }),
    fato({ evento_id: "Q9-1", protagonista_id: "Q9", titulo: "De outro protagonista" }),
  ]);
  databricks.tabelas.set("medallion_gold.wikidata.perfil_personagens", [
    pessoa({ pessoa_id: "Q7251", nome: "Alan Turing", descricao: "matemático britânico", idioma_descricao: "pt", relacoes: "o próprio protagonista" }),
    pessoa({ pessoa_id: "Q92741", nome: "Alonzo Church", relacoes: "orientador de doutorado do protagonista", data_nascimento: "1903-06-14", data_morte: "1995-08-11", artigo_wikipedia_pt: "https://pt.wikipedia.org/wiki/Alonzo_Church", url_wikidata: "https://www.wikidata.org/wiki/Q92741" }),
    pessoa({ protagonista_id: "Q9", pessoa_id: "Q10", nome: "De outro protagonista" }),
  ]);
});

async function buscar() {
  const { GET } = await import("@/app/api/alan-turing/route");
  const r = await GET();
  return { status: r.status, corpo: await r.json(), cache: r.headers.get("Cache-Control") };
}

const fatos = (...linhas: Linha[]) => databricks.tabelas.set("medallion_gold.wikidata.linha_do_tempo", linhas.map(fato));
const pessoas = (...linhas: Linha[]) => databricks.tabelas.set("medallion_gold.wikidata.perfil_personagens", linhas.map(pessoa));

it("lê só os fatos e as pessoas do Turing", async () => {
  const { status, corpo } = await buscar();

  expect(status).toBe(200);
  expect(corpo.vida.map((f: { titulo: string }) => f.titulo)).toEqual(["Nascimento", "Universidade de Princeton"]);
  expect(corpo.pessoas).toMatchObject([{ titulo: "Mestres", pessoas: [{ nome: "Alonzo Church" }] }]);
});

describe("linha do tempo", () => {
  it("mostra só o ano de uma data em 1º de janeiro, e a data inteira com a idade das outras", async () => {
    fatos(
      { categoria: "prêmio", titulo: "Prêmio Smith", data_inicio: "1936-01-01", idade_protagonista: 23 },
      { categoria: "prêmio", titulo: "Oficial da Ordem", data_inicio: "1946-06-24", idade_protagonista: 34 },
    );

    expect((await buscar()).corpo.vida).toMatchObject([
      { titulo: "Prêmio Smith", quando: "1936", detalhe: null },
      { titulo: "Oficial da Ordem", quando: "1946", detalhe: "24/06/1946 · aos 34 anos" },
    ]);
  });

  it("escreve um período pelos anos, e uma residência sem fim como desde", async () => {
    fatos(
      { categoria: "trabalho", titulo: "Manchester", data_inicio: "1948-03-01", data_fim: "1952-01-01", idade_protagonista: 35 },
      { categoria: "residência", titulo: "Guildford", data_inicio: "1927-01-01" },
      { categoria: "cargo", titulo: "Curto", data_inicio: "1950-02-01", data_fim: "1950-09-01" },
    );

    expect((await buscar()).corpo.vida).toMatchObject([
      { titulo: "Guildford", quando: "desde 1927", inicio: 1927, fim: null },
      { titulo: "Manchester", quando: "1948–1952", detalhe: null, inicio: 1948, fim: 1952 },
      { titulo: "Curto", quando: "1950", detalhe: null },
    ]);
  });

  it("começa pelo nascimento, com o lugar e sem idade, mesmo que outro fato tenha só aquele ano", async () => {
    fatos(
      { categoria: "morte", titulo: "Morte", descricao: "Wilmslow", data_inicio: "1954-06-07", idade_protagonista: 41 },
      { categoria: "residência", titulo: "Maida Vale", data_inicio: "1912-01-01", data_fim: "1927-01-01" },
      { categoria: "nascimento", titulo: "Nascimento", descricao: "Maida Vale", data_inicio: "1912-06-23", idade_protagonista: 0 },
    );

    expect((await buscar()).corpo.vida).toMatchObject([
      { titulo: "Nascimento", detalhe: "Maida Vale · 23/06/1912" },
      { titulo: "Maida Vale" },
      { titulo: "Morte", detalhe: "Wilmslow · 07/06/1954 · aos 41 anos" },
    ]);
  });

  it("deixa de fora o fato sem data de início e o legado", async () => {
    fatos(
      { categoria: "formação", titulo: "Hazlehurst", data_fim: "1926-01-01" },
      { categoria: "legado", titulo: "Prémio Turing", data_inicio: "1966-01-01" },
      { categoria: "formação", titulo: "King's College", data_inicio: "1931-01-01", data_fim: "1934-01-01" },
    );

    expect((await buscar()).corpo.vida).toMatchObject([{ titulo: "King's College" }]);
  });
});

it("omite a descrição que não está em português ou de idioma desconhecido", async () => {
  fatos(
    { categoria: "formação", titulo: "Princeton", descricao: "private university", idioma_descricao: "en", data_inicio: "1937-01-01" },
    { categoria: "trabalho", titulo: "GCHQ", descricao: "serviço de inteligência britânico", idioma_descricao: "pt", data_inicio: "1938-01-01" },
    { categoria: "obra", titulo: "grau de Turing", descricao: "measurement", idioma_descricao: "en" },
    { categoria: "legado", titulo: "Lot 03308", descricao: "Kawasan Rumah" },
  );
  pessoas({ nome: "Robin Gandy", descricao: "British mathematician", idioma_descricao: "en", relacoes: "aluno do protagonista" });
  const { corpo } = await buscar();

  expect(corpo.vida.map((f: { detalhe: string | null }) => f.detalhe)).toEqual([null, "Serviço de inteligência britânico"]);
  expect(corpo.obras).toMatchObject([{ titulo: "Grau de Turing", descricao: null }]);
  expect(corpo.legado.semData).toMatchObject([{ titulo: "Lot 03308", descricao: null }]);
  expect(corpo.pessoas[0].pessoas).toMatchObject([{ nome: "Robin Gandy", descricao: null }]);
  expect(JSON.stringify(corpo)).not.toMatch(/private university|measurement|Kawasan|British/);
});

it("separa as obras sem data e o legado, sem repetir no legado o que já é obra", async () => {
  const url = (q: string) => `https://www.wikidata.org/wiki/${q}`;
  fatos(
    { categoria: "legado", titulo: "Turing Institute", data_inicio: "1983-01-01", url_wikidata: url("Q17056310") },
    { categoria: "legado", titulo: "máquina de Turing", data_inicio: "1936-01-01", url_wikidata: url("Q163310") },
    { categoria: "legado", titulo: "Alan Turing: The Enigma", data_inicio: "1983-01-01", url_wikidata: url("Q18574712") },
    { categoria: "legado", titulo: "Turochamp", data_inicio: "1948-01-01", url_wikidata: url("Q18592284") },
    { categoria: "legado", titulo: "salto de Turing", url_wikidata: url("Q6128725") },
    { categoria: "obra", titulo: "teste de Turing", url_wikidata: url("Q189223") },
    { categoria: "obra", titulo: "máquina de Turing", url_wikidata: url("Q163310") },
  );
  const { corpo } = await buscar();

  expect(corpo.obras).toMatchObject([{ titulo: "Máquina de Turing", url: url("Q163310") }, { titulo: "Teste de Turing" }]);
  expect(corpo.legado).toMatchObject({
    comData: [{ titulo: "Turochamp", ano: 1948 }, { titulo: "Alan Turing: The Enigma", ano: 1983 }, { titulo: "Turing Institute", ano: 1983 }],
    semData: [{ titulo: "Salto de Turing" }],
  });
});

it("lista as ocupações em ordem alfabética, seja qual for a do warehouse", async () => {
  fatos({ categoria: "ocupação", titulo: "matemático" }, { categoria: "ocupação", titulo: "lógico" });

  expect((await buscar()).corpo.ocupacoes).toEqual(["Lógico", "Matemático"]);
});

describe("pessoas", () => {
  it("aparecem uma vez, com todas as relações, no primeiro grupo que lhes cabe", async () => {
    pessoas(
      { pessoa_id: "Q7251", nome: "Alan Turing", relacoes: "o próprio protagonista" },
      { pessoa_id: "Q1", nome: "Max Newman", relacoes: "influenciou o protagonista; professor do protagonista" },
      { pessoa_id: "Q2", nome: "Robin Gandy", relacoes: "aluno do protagonista; foi influenciado pelo protagonista; orientando de doutorado do protagonista" },
      { pessoa_id: "Q3", nome: "Saul Kripke", relacoes: "foi influenciado pelo protagonista" },
      { pessoa_id: "Q4", nome: "Ethel Sara Stoney", relacoes: "mãe do protagonista" },
    );

    expect((await buscar()).corpo.pessoas).toMatchObject([
      { titulo: "Família", pessoas: [{ nome: "Ethel Sara Stoney", papel: "Mãe" }] },
      { titulo: "Mestres", pessoas: [{ nome: "Max Newman", papel: "Professor, influenciou Turing" }] },
      { titulo: "Alunos", pessoas: [{ nome: "Robin Gandy", papel: "Aluno, doutorado com Turing, influenciado por Turing" }] },
      { titulo: "Quem ele influenciou", pessoas: [{ nome: "Saul Kripke", papel: null }] },
    ]);
  });

  it("de relação sem grupo próprio aparecem em outras pessoas", async () => {
    pessoas({ nome: "Joan Clarke", relacoes: "pessoa importante na vida do protagonista" });

    expect((await buscar()).corpo.pessoas).toMatchObject([
      { titulo: "Outras pessoas", pessoas: [{ nome: "Joan Clarke", papel: "Pessoa importante na vida do protagonista" }] },
    ]);
  });

  it("levam à Wikipédia quando há artigo em português, e ao Wikidata quando não há", async () => {
    pessoas(
      { pessoa_id: "Q92741", nome: "Alonzo Church", relacoes: "professor do protagonista", artigo_wikipedia_pt: "https://pt.wikipedia.org/wiki/Alonzo_Church", url_wikidata: "https://www.wikidata.org/wiki/Q92741" },
      { pessoa_id: "Q5", nome: "Outro", relacoes: "professor do protagonista", url_wikidata: "https://www.wikidata.org/wiki/Q5" },
    );

    expect((await buscar()).corpo.pessoas[0].pessoas).toMatchObject([
      { link: { nome: "Wikipédia", url: "https://pt.wikipedia.org/wiki/Alonzo_Church" } },
      { link: { nome: "Wikidata", url: "https://www.wikidata.org/wiki/Q5" } },
    ]);
  });

  it("trazem os anos que se conhecem", async () => {
    pessoas(
      { pessoa_id: "Q1", nome: "A", relacoes: "professor do protagonista", data_nascimento: "1903-06-14", data_morte: "1995-08-11" },
      { pessoa_id: "Q2", nome: "B", relacoes: "professor do protagonista", data_nascimento: "1949-01-01" },
      { pessoa_id: "Q3", nome: "C", relacoes: "professor do protagonista", data_morte: "1950-01-01" },
      { pessoa_id: "Q4", nome: "D", relacoes: "professor do protagonista" },
    );

    expect((await buscar()).corpo.pessoas[0].pessoas.map((p: { anos: string | null }) => p.anos)).toEqual([
      "1903–1995", "Nascimento: 1949", "Morte: 1950", null,
    ]);
  });
});

it("guarda a resposta: a segunda visita não liga o warehouse", async () => {
  const primeira = await buscar();
  const chamadas = databricks.chamadas;
  const segunda = await buscar();

  expect(databricks.chamadas).toBe(chamadas);
  expect(segunda.corpo).toEqual(primeira.corpo);
  expect(primeira.cache).toBe("public, s-maxage=3600, stale-while-revalidate=21600");
});

it("não guarda uma falha: a visita seguinte tenta de novo", async () => {
  const tabela = databricks.tabelas.get("medallion_gold.wikidata.linha_do_tempo")!;
  databricks.tabelas.delete("medallion_gold.wikidata.linha_do_tempo");
  const falha = await buscar();
  databricks.tabelas.set("medallion_gold.wikidata.linha_do_tempo", tabela);

  expect(falha.status).toBe(502);
  expect(falha.cache).toBeNull();
  expect((await buscar()).status).toBe(200);
});

it("responde também no site público", async () => {
  vi.stubEnv("NEXT_PUBLIC_SITE_PUBLICO", "1");

  expect((await buscar()).status).toBe(200);
});

it("com o agente fechado, é recusada no site público, sem ler nada", async () => {
  vi.stubEnv("NEXT_PUBLIC_SITE_PUBLICO", "1");
  Object.assign((await import("@/lib/cadastro")).turing, { publico: false });
  const r = await buscar();

  expect(r).toMatchObject({ status: 404, corpo: { erro: "Agente não encontrado." } });
  expect(databricks.chamadas).toBe(0);
});
