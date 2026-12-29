import { beforeEach, expect, it, vi } from "vitest";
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

it("devolve os fatos e as pessoas só do Turing, com o idioma de cada descrição", async () => {
  const { status, corpo } = await buscar();

  expect(status).toBe(200);
  expect(corpo.fatos).toEqual([
    { id: "nascimento|Q7251", categoria: "nascimento", titulo: "Nascimento", descricao: "Maida Vale", idiomaDescricao: null, dataInicio: "1912-06-23", dataFim: null, idade: 0, urlWikidata: null },
    { id: "Q7251-1", categoria: "formação", titulo: "Universidade de Princeton", descricao: "private university", idiomaDescricao: "en", dataInicio: "1936-01-01", dataFim: "1938-01-01", idade: 23, urlWikidata: "https://www.wikidata.org/wiki/Q21578" },
  ]);
  expect(corpo.pessoas).toMatchObject([
    { id: "Q7251", nome: "Alan Turing", descricao: "matemático britânico", idiomaDescricao: "pt", relacoes: ["o próprio protagonista"] },
    { id: "Q92741", nome: "Alonzo Church", idiomaDescricao: null, relacoes: ["orientador de doutorado do protagonista"], dataNascimento: "1903-06-14", dataMorte: "1995-08-11", artigoWikipedia: "https://pt.wikipedia.org/wiki/Alonzo_Church" },
  ]);
});

it("separa as relações de quem tem mais de uma", async () => {
  databricks.tabelas.set("medallion_gold.wikidata.perfil_personagens", [
    pessoa({ nome: "Max Newman", relacoes: "influenciou o protagonista; professor do protagonista" }),
  ]);

  expect((await buscar()).corpo.pessoas[0].relacoes).toEqual(["influenciou o protagonista", "professor do protagonista"]);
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

it("é recusada no site público, sem ler nada", async () => {
  vi.stubEnv("NEXT_PUBLIC_SITE_PUBLICO", "1");
  const r = await buscar();

  expect(r).toMatchObject({ status: 404, corpo: { erro: "Agente não encontrado." } });
  expect(databricks.chamadas).toBe(0);
});
