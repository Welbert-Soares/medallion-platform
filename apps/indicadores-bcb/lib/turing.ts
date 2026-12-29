import { comCache } from "./cache";
import { num, query, str, type Row } from "./sql";

// Alan Turing's data: the two gold tables his Genie Agent reads (genie/historia_turing.geniespace.json).
// They can hold other protagonists, so every query keeps only his Wikidata id.
const PROTAGONISTA = "Q7251";

const FATOS = `
SELECT evento_id, categoria, titulo, descricao, idioma_descricao, data_inicio, data_fim, idade_protagonista,
       url_wikidata
FROM medallion_gold.wikidata.linha_do_tempo
WHERE protagonista_id = '${PROTAGONISTA}'
ORDER BY data_inicio NULLS LAST, categoria, titulo`;

const PESSOAS = `
SELECT pessoa_id, nome, descricao, idioma_descricao, relacoes, data_nascimento, data_morte,
       artigo_wikipedia_pt, url_wikidata
FROM medallion_gold.wikidata.perfil_personagens
WHERE protagonista_id = '${PROTAGONISTA}'
ORDER BY nome`;

/** Wikidata falls back to English when there is no Portuguese (accepted values in the dbt models). */
export type Idioma = "pt" | "en" | null;

export type Fato = {
  id: string;
  /** nascimento, morte, formação, trabalho, obra, legado... (accepted values in the dbt model). */
  categoria: string;
  titulo: string | null;
  /** Short Wikidata description; for nascimento and morte, the place. */
  descricao: string | null;
  /** Null when there is no description, when it is a place name or when it is unknown. */
  idiomaDescricao: Idioma;
  /** ISO dates. January 1st usually means that only the year is known. */
  dataInicio: string | null;
  dataFim: string | null;
  idade: number | null;
  urlWikidata: string | null;
};

export type Pessoa = {
  /** Wikidata id; Q7251 is Turing himself. */
  id: string;
  nome: string;
  descricao: string | null;
  /** Null when there is no description or it is unknown. */
  idiomaDescricao: Idioma;
  relacoes: string[];
  dataNascimento: string | null;
  dataMorte: string | null;
  artigoWikipedia: string | null;
  urlWikidata: string;
};

export type Turing = { fatos: Fato[]; pessoas: Pessoa[]; geradoEm: string };

const asFato = (r: Row): Fato => ({
  id: String(r.evento_id),
  categoria: String(r.categoria),
  titulo: str(r.titulo),
  descricao: str(r.descricao),
  idiomaDescricao: str(r.idioma_descricao) as Idioma,
  dataInicio: str(r.data_inicio),
  dataFim: str(r.data_fim),
  idade: num(r.idade_protagonista),
  urlWikidata: str(r.url_wikidata),
});

const asPessoa = (r: Row): Pessoa => ({
  id: String(r.pessoa_id),
  nome: String(r.nome),
  descricao: str(r.descricao),
  idiomaDescricao: str(r.idioma_descricao) as Idioma,
  relacoes: String(r.relacoes).split("; "),
  dataNascimento: str(r.data_nascimento),
  dataMorte: str(r.data_morte),
  artigoWikipedia: str(r.artigo_wikipedia_pt),
  urlWikidata: String(r.url_wikidata),
});

export const carregarTuring = comCache(async (): Promise<Turing> => {
  const [fatos, pessoas] = await Promise.all([query(FATOS), query(PESSOAS)]);
  return { fatos: fatos.map(asFato), pessoas: pessoas.map(asPessoa), geradoEm: new Date().toISOString() };
});
