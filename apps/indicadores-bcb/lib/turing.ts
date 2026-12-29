import { comCache } from "./cache";
import { data } from "./formato";
import { num, query, str, type Row } from "./sql";

// Alan Turing's data, arranged as his page shows it. It comes from the two gold tables his Genie Agent reads
// (genie/historia_turing.geniespace.json). They can hold other protagonists, so every query keeps only his
// Wikidata id.
const PROTAGONISTA = "Q7251";

const FATOS = `
SELECT evento_id, categoria, titulo, descricao, idioma_descricao, data_inicio, data_fim, idade_protagonista,
       url_wikidata
FROM medallion_gold.wikidata.linha_do_tempo
WHERE protagonista_id = '${PROTAGONISTA}'`;

const PESSOAS = `
SELECT pessoa_id, nome, descricao, idioma_descricao, relacoes, data_nascimento, data_morte,
       artigo_wikipedia_pt, url_wikidata
FROM medallion_gold.wikidata.perfil_personagens
WHERE protagonista_id = '${PROTAGONISTA}'`;

type Item = {
  id: string;
  titulo: string;
  /** Only in Portuguese: Wikidata falls back to English, and those are left out. */
  descricao: string | null;
  url: string | null;
};

/** A dated fact of his life. */
export type Marco = {
  id: string;
  /** nascimento, morte, formação, trabalho... (accepted values in the dbt model). */
  categoria: string;
  titulo: string;
  /** "1936", "1948–1952" or "desde 1927". */
  quando: string;
  /** Description, exact date and age, whichever are known. */
  detalhe: string | null;
  /** Years it covers. */
  inicio: number;
  fim: number | null;
  url: string | null;
};

export type Pessoa = {
  id: string;
  nome: string;
  /** "1903–1995", or the only year known. */
  anos: string | null;
  /** Every relation to Turing; null when the group's title already says it. */
  papel: string | null;
  descricao: string | null;
  link: { nome: "Wikipédia" | "Wikidata"; url: string };
};

export type Turing = {
  ocupacoes: string[];
  vida: Marco[];
  /** Ideas and works with no date. */
  obras: Item[];
  /** Only the groups that have someone. */
  pessoas: { titulo: string; pessoas: Pessoa[] }[];
  /** What bears his name, without what is already among the ideas and works. */
  legado: { comData: (Item & { ano: number })[]; semData: Item[] };
  geradoEm: string;
};

const maiuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const ano = (iso: string) => Number(iso.slice(0, 4));
const porTitulo = (a: { titulo: string }, b: { titulo: string }) => a.titulo.localeCompare(b.titulo, "pt");
const emPortugues = (r: Row) => (r.descricao !== null && r.idioma_descricao === "pt" ? maiuscula(String(r.descricao)) : null);

const asItem = (r: Row): Item => ({
  id: String(r.evento_id),
  titulo: maiuscula(String(r.titulo)),
  descricao: emPortugues(r),
  url: str(r.url_wikidata),
});

/** His birth opens its year, before the facts known only by that year. */
const ordemNaVida = (r: Row) => `${ano(String(r.data_inicio))}${r.categoria === "nascimento" ? 0 : 1}${r.data_inicio}${r.titulo}`;

function asMarco(r: Row): Marco {
  const categoria = String(r.categoria);
  const comeco = String(r.data_inicio);
  const inicio = ano(comeco);
  const fim = r.data_fim === null ? null : ano(String(r.data_fim));
  // Wikidata keeps a date it only knows by year as January 1st.
  const diaConhecido = r.data_fim === null && !comeco.endsWith("-01-01");
  const idade = num(r.idade_protagonista);
  // In birth and death the description is a place name, which has no language.
  const lugar = categoria === "nascimento" || categoria === "morte" ? str(r.descricao) : null;
  const detalhes = [
    lugar ?? emPortugues(r),
    diaConhecido ? data(comeco) : null,
    diaConhecido && idade !== null && categoria !== "nascimento" ? `aos ${idade} anos` : null,
  ];
  return {
    id: String(r.evento_id),
    categoria,
    titulo: maiuscula(String(r.titulo)),
    quando: fim !== null && fim !== inicio ? `${inicio}–${fim}` : fim === null && categoria === "residência" ? `desde ${inicio}` : `${inicio}`,
    detalhe: detalhes.filter(Boolean).join(" · ") || null,
    inicio,
    fim,
    url: str(r.url_wikidata),
  };
}

const INFLUENCIADO = "foi influenciado pelo protagonista";

/** How each relation of the gold table (stg_silver_wikidata__relacoes) reads on the page, by group. */
const GRUPOS: { titulo: string; relacoes: Record<string, string> }[] = [
  {
    titulo: "Família",
    relacoes: {
      "mãe do protagonista": "mãe",
      "pai do protagonista": "pai",
      "irmão ou irmã do protagonista": "irmão ou irmã",
      "cônjuge do protagonista": "cônjuge",
      "parceiro do protagonista": "parceiro",
    },
  },
  {
    titulo: "Mestres",
    relacoes: {
      "orientador de doutorado do protagonista": "orientador de doutorado",
      "professor do protagonista": "professor",
      "influenciou o protagonista": "influenciou Turing",
    },
  },
  {
    titulo: "Alunos",
    relacoes: { "aluno do protagonista": "aluno", "orientando de doutorado do protagonista": "doutorado com Turing" },
  },
  { titulo: "Quem ele influenciou", relacoes: { [INFLUENCIADO]: "influenciado por Turing" } },
];
const OUTRAS = "Outras pessoas";
const PAPEIS = Object.assign({}, ...GRUPOS.map((g) => g.relacoes)) as Record<string, string>;
const ORDEM_DOS_PAPEIS = Object.keys(PAPEIS);

function papel(relacoes: string[]): string | null {
  if (relacoes.length === 1 && relacoes[0] === INFLUENCIADO) return null;
  const posicao = (r: string) => (r in PAPEIS ? ORDEM_DOS_PAPEIS.indexOf(r) : ORDEM_DOS_PAPEIS.length);
  return maiuscula([...relacoes].sort((a, b) => posicao(a) - posicao(b)).map((r) => PAPEIS[r] ?? r).join(", "));
}

function anos(nascimento: string | null, morte: string | null): string | null {
  if (nascimento && morte) return `${ano(nascimento)}–${ano(morte)}`;
  if (nascimento) return `Nascimento: ${ano(nascimento)}`;
  return morte ? `Morte: ${ano(morte)}` : null;
}

function agrupar(linhas: Row[]): Turing["pessoas"] {
  const grupos = new Map<string, Pessoa[]>([...GRUPOS.map((g) => g.titulo), OUTRAS].map((t) => [t, []]));
  const ordenadas = [...linhas].sort((a, b) => String(a.nome).localeCompare(String(b.nome), "pt"));
  for (const r of ordenadas) {
    if (r.pessoa_id === PROTAGONISTA) continue;
    const relacoes = String(r.relacoes).split("; ");
    const grupo = GRUPOS.find((g) => relacoes.some((x) => x in g.relacoes))?.titulo ?? OUTRAS;
    const artigo = str(r.artigo_wikipedia_pt);
    grupos.get(grupo)!.push({
      id: String(r.pessoa_id),
      nome: String(r.nome),
      anos: anos(str(r.data_nascimento), str(r.data_morte)),
      papel: papel(relacoes),
      descricao: emPortugues(r),
      link: artigo ? { nome: "Wikipédia", url: artigo } : { nome: "Wikidata", url: String(r.url_wikidata) },
    });
  }
  return [...grupos].filter(([, pessoas]) => pessoas.length > 0).map(([titulo, pessoas]) => ({ titulo, pessoas }));
}

export const carregarTuring = comCache(async (): Promise<Turing> => {
  const [linhas, pessoas] = await Promise.all([query(FATOS), query(PESSOAS)]);
  const fatos = linhas.filter((r) => r.titulo !== null);
  const obras = fatos.filter((r) => r.categoria === "obra");
  const enderecosDasObras = new Set(obras.map((r) => r.url_wikidata));
  const legado = fatos.filter((r) => r.categoria === "legado" && (r.url_wikidata === null || !enderecosDasObras.has(r.url_wikidata)));

  return {
    ocupacoes: fatos.filter((r) => r.categoria === "ocupação").map((r) => maiuscula(String(r.titulo))).sort((a, b) => a.localeCompare(b, "pt")),
    vida: fatos
      .filter((r) => r.data_inicio !== null && r.categoria !== "legado")
      .sort((a, b) => ordemNaVida(a).localeCompare(ordemNaVida(b)))
      .map(asMarco),
    obras: obras.filter((r) => r.data_inicio === null).map(asItem).sort(porTitulo),
    pessoas: agrupar(pessoas),
    legado: {
      comData: legado
        .filter((r) => r.data_inicio !== null)
        .sort((a, b) => `${a.data_inicio}${a.titulo}`.localeCompare(`${b.data_inicio}${b.titulo}`, "pt"))
        .map((r) => ({ ...asItem(r), ano: ano(String(r.data_inicio)) })),
      semData: legado.filter((r) => r.data_inicio === null).map(asItem).sort(porTitulo),
    },
    geradoEm: new Date().toISOString(),
  };
});
