import Link from "next/link";
import type { ReactNode } from "react";
import { indicadores } from "@/lib/cadastro";
import { PassoTour } from "./PassoTour";

// The path of one value, the meta Selic of 2026-11-30, from the source to the agent's answer. A fixed copy taken on
// 2026-12-29: the source's own answer, the real row of each Layer and a real answer of the public agent. It is fixed so that the steps always
// match each other, the visit never reaches the warehouse or the agent, and the site needs no access to raw and bronze.

type Passo = { nome: string; cor: string; frase: string; dado: ReactNode; detalhe: string; onde: string; codigo: string };

const VERDE = "rounded bg-primary/15 px-1.5 text-primary-strong dark:text-emerald-300";
const DETALHE = "Ver o detalhe técnico";

const PASSOS: Passo[] = [
  {
    nome: "Banco Central",
    cor: "bg-primary",
    frase: "Publica a meta Selic de cada dia em um serviço aberto.",
    dado: <pre className="py-1.5 font-mono text-sm leading-relaxed">{`{ "data": "30/11/2026",\n  "valor": "13.75" }`}</pre>,
    detalhe: DETALHE,
    onde: "API do SGS, série 432",
    codigo: `GET https://api.bcb.gov.br
  /dados/serie/bcdata.sgs.432/dados
  ?formato=json
  &dataInicial=30/11/2026
  &dataFinal=30/11/2026`,
  },
  {
    nome: "Raw",
    cor: "bg-gray-400",
    frase: "Guarda o registro como veio e anota quando ele chegou.",
    dado: (
      <Linha>
        <Campo nome="data" valor={'"30/11/2026"'} texto />
        <Campo nome="valor" valor={'"13.75"'} texto />
        <Campo nome="chegou em" valor="11/12/2026, 18:47" mudou="tudo" />
      </Linha>
    ),
    detalhe: DETALHE,
    onde: "medallion_raw.bcb.selic_meta",
    codigo: `data          30/11/2026   (texto)
valor         13.75        (texto)
_run_id       456268260610115
_ingested_at  2026-12-11T21:47:48.818Z`,
  },
  {
    nome: "Bronze",
    cor: "bg-bronze",
    frase: "Transforma o texto em data e número. Se algo chega repetido, fica só o mais recente.",
    dado: (
      <Linha>
        <Campo nome="data" valor="30 nov. 2026" mudou="valor" />
        <Campo nome="valor" valor="13,75" mudou="valor" />
      </Linha>
    ),
    detalhe: DETALHE,
    onde: "medallion_bronze.bcb.selic_meta",
    codigo: `select
  to_date(data, 'dd/MM/yyyy') as data,
  cast(valor as decimal(6,2)) as valor
qualify row_number() over (
  partition by data
  order by _ingested_at desc) = 1`,
  },
  {
    nome: "Silver",
    cor: "bg-silver",
    frase: "Dá aos campos nomes que dizem o que eles são.",
    dado: (
      <Linha>
        <Campo nome="data de referência" valor="30 nov. 2026" mudou="nome" />
        <Campo nome="taxa, em % ao ano" valor="13,75" mudou="nome" />
      </Linha>
    ),
    detalhe: DETALHE,
    onde: "medallion_silver.bcb.selic_meta",
    codigo: `select
  data  as reference_date,
  valor as taxa_percentual_aa

2026-11-30 | 13.75`,
  },
  {
    nome: "Gold",
    cor: "bg-gold",
    frase: "Junta o valor do último dia do mês à inflação e ao dólar, em uma linha só.",
    dado: (
      <Linha>
        <Campo nome="Selic em nov/2026" valor="13,75% a.a." />
        <Campo nome="IPCA do mês" valor="0,36%" mudou="tudo" />
        <Campo nome="dólar médio" valor="R$ 5,6645" mudou="tudo" />
      </Linha>
    ),
    detalhe: DETALHE,
    onde: "medallion_gold.bcb.indicadores_mensais",
    codigo: `reference_month         2026-11-01
selic_meta_fim_mes      13.75
ipca_mensal             0.36
dolar_ptax_medio        5.6645
dias_uteis_com_cotacao  19`,
  },
  {
    nome: "Agente",
    cor: "bg-primary",
    frase: "Recebe a pergunta em português e busca a resposta na gold.",
    dado: (
      <div className="flex flex-col gap-2 py-1.5 text-sm">
        <p className="max-w-[90%] self-end rounded-2xl rounded-br-sm bg-primary-strong px-3.5 py-2 text-white">
          Qual era a meta Selic em novembro de 2026?
        </p>
        <p className="max-w-[95%] rounded-2xl rounded-bl-sm bg-white px-3.5 py-2 shadow-sm dark:bg-gray-800">
          A meta Selic em novembro de 2026 era de <strong>13,75%</strong> ao ano. O dado corresponde ao valor do final do mês de novembro de 2026.
        </p>
      </div>
    ),
    detalhe: "Ver a consulta",
    onde: "SQL gerado pelo agente",
    codigo: `SELECT round(\`selic_meta_fim_mes\`, 2)
  AS selic_meta_pct
FROM \`medallion_gold\`.\`bcb\`
  .\`indicadores_mensais\`
WHERE \`reference_month\` = '2026-11-01'
  AND \`selic_meta_fim_mes\` IS NOT NULL`,
  },
];

// The line that leaves a step takes the color of the next one: it lights up when the reader gets there.
const LIGACAO = "bg-primary transition-colors duration-500 motion-safe:group-has-[+li[data-apagado]]:bg-primary/20";

/** The home's tour: six steps that light up one by one with the scroll. */
export function Tour() {
  return (
    <section
      id="tour"
      aria-labelledby="titulo-tour"
      className="bg-gradient-to-br from-primary/5 to-primary/10 py-16 dark:from-primary/10 dark:to-primary/5"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <h2 id="titulo-tour" className="text-3xl font-bold md:text-4xl">
          O caminho de um <span className="text-primary">dado</span>
        </h2>
        <p className="mt-2 max-w-2xl text-gray-600 dark:text-gray-300">
          Siga a meta Selic de novembro de 2026, da fonte até a resposta do agente. O que muda em cada passo aparece em{" "}
          <mark className={VERDE}>verde</mark>
        </p>
        <ol className="mt-10 grid grid-cols-1 md:grid-cols-2 md:gap-x-6 md:gap-y-8 lg:grid-cols-3">
          {PASSOS.map((p, i) => (
            <PassoTour key={p.nome} className="relative flex min-w-0 gap-4 pb-6 md:flex-col md:gap-3 md:pb-0">
              {i < PASSOS.length - 1 && <span aria-hidden="true" className={`absolute bottom-0 left-[1.05rem] top-9 w-0.5 md:hidden ${LIGACAO}`} />}
              <div className="flex shrink-0 items-center gap-3 self-start md:self-stretch">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-strong text-sm font-bold text-white transition-colors duration-500 motion-safe:group-data-apagado:bg-white motion-safe:group-data-apagado:text-gray-500 dark:motion-safe:group-data-apagado:bg-gray-900 dark:motion-safe:group-data-apagado:text-gray-400">
                  {i + 1}
                </span>
                {i < PASSOS.length - 1 && <span aria-hidden="true" className={`hidden h-0.5 flex-1 md:block ${LIGACAO}`} />}
              </div>
              <Cartao passo={p} />
            </PassoTour>
          ))}
        </ol>
        <div className="mt-8 flex flex-col items-start gap-5 md:mt-10 md:flex-row md:items-center md:justify-between">
          <p className="max-w-xl text-sm text-gray-600 dark:text-gray-300">
            Valores reais, copiados da plataforma em 29/12/2026. A cópia é fixa, para os seis passos sempre combinarem.
          </p>
          <Link
            href={`/${indicadores.slug}#chat`}
            className="inline-flex shrink-0 items-center gap-2 rounded-md bg-primary-strong px-5 py-2.5 text-sm font-medium text-white transition-colors duration-200 hover:bg-primary-stronger"
          >
            Perguntar ao agente <span aria-hidden="true">→</span>
          </Link>
        </div>
      </div>
    </section>
  );
}

function Cartao({ passo: { nome, cor, frase, dado, detalhe, onde, codigo } }: { passo: Passo }) {
  return (
    // Lit on keyboard focus too, which can reach a step before the scroll does.
    <div className="flex min-w-0 flex-1 flex-col rounded-lg bg-white p-5 shadow-md transition-opacity duration-500 focus-within:opacity-100! motion-safe:group-data-apagado:opacity-40 dark:bg-gray-900">
      <h3 className="flex items-center gap-2 text-lg font-semibold">
        <span aria-hidden="true" className={`h-2.5 w-2.5 rounded-full ${cor}`} />
        {nome}
      </h3>
      <p className="mt-1 text-sm text-gray-600 md:min-h-10 dark:text-gray-300">{frase}</p>
      <div className="mb-4 mt-4 rounded-lg bg-gray-50 px-4 py-2 dark:bg-gray-800/50">{dado}</div>
      <details className="mt-auto text-sm">
        <summary className="cursor-pointer font-medium text-primary-strong dark:text-primary">
          {detalhe}
          <span className="sr-only">: {nome}</span>
        </summary>
        <p className="mt-3 break-words text-xs text-gray-600 dark:text-gray-300">{onde}</p>
        <pre className="mt-2 overflow-x-auto rounded-lg bg-gray-100 p-3 font-mono text-xs leading-relaxed dark:bg-gray-800">{codigo}</pre>
      </details>
    </div>
  );
}

function Linha({ children }: { children: ReactNode }) {
  return <dl className="divide-y divide-gray-200 text-sm dark:divide-gray-700">{children}</dl>;
}

/** A field of the row. `mudou` marks in green what this step changed; `texto` shows a value still stored as text. */
function Campo({ nome, valor, mudou, texto = false }: { nome: string; valor: string; mudou?: "nome" | "valor" | "tudo"; texto?: boolean }) {
  const marcar = (parte: "nome" | "valor", conteudo: string) =>
    mudou === parte || mudou === "tudo" ? <mark className={`-mx-1.5 ${VERDE}`}>{conteudo}</mark> : conteudo;
  return (
    <div className="flex items-baseline justify-between gap-4 py-1.5">
      <dt className="text-gray-600 dark:text-gray-300">{marcar("nome", nome)}</dt>
      <dd className={`text-right font-semibold ${texto ? "font-mono" : ""}`}>{marcar("valor", valor)}</dd>
    </div>
  );
}
