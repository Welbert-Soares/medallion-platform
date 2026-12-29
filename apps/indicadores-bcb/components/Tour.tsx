import type { ReactNode } from "react";
import { CONVERSA } from "@/lib/conversa";
import { FUNDO_DO_TOUR } from "@/lib/cores";
import { CenaTour, type Etapa } from "./CenaTour";

// The path of one value, the meta Selic of 2026-11-30, from the source to the agent's answer. A fixed copy taken on
// 2026-12-29: what the source answers, the real row of each Layer and a real answer of the public agent. Being fixed,
// the steps always match, a visit never reaches the warehouse or the agent, and the site needs no access to raw and bronze.

/** Meta Selic at the end of each month, January 2020 to November 2026, as `/api/indicadores` answers it. */
const SELIC_POR_MES = [
  4.5, 4.25, 3.75, 3.75, 3, 2.25, 2.25, 2, 2, 2, 2, 2, // 2020
  2, 2, 2.75, 2.75, 3.5, 4.25, 4.25, 5.25, 6.25, 7.75, 7.75, 9.25, // 2021
  9.25, 10.75, 11.75, 11.75, 12.75, 13.25, 13.25, 13.75, 13.75, 13.75, 13.75, 13.75, // 2022
  13.75, 13.75, 13.75, 13.75, 13.75, 13.75, 13.75, 13.25, 12.75, 12.75, 12.25, 11.75, // 2023
  11.75, 11.25, 10.75, 10.75, 10.5, 10.5, 10.5, 10.5, 10.75, 10.75, 11.25, 12.25, // 2024
  13.25, 13.25, 14.25, 14.25, 14.75, 15, 15, 15, 15, 15, 15, 15, // 2025
  15, 15, 14.75, 14.5, 14.5, 14.25, 14.25, 14, 13.75, 13.75, 13.75, // 2026
];

const VERDE = { cor: "#4ade9f", fundo: FUNDO_DO_TOUR };

// `data-destaque` marks what the step changed: it comes in a moment after the step.
const ETAPAS: Etapa[] = [
  {
    ...VERDE,
    nome: "Banco Central",
    frase: "Publica a meta Selic de cada dia em um serviço aberto.",
    quadro: (
      <>
        <Rotulo nome="valor" nota="resposta do serviço" />
        <Texto />
        <Campos>
          <Campo nome="data" valor={'"30/11/2026"'} texto />
        </Campos>
      </>
    ),
    onde: "API do SGS, série 432",
    codigo: `GET https://api.bcb.gov.br
  /dados/serie/bcdata.sgs.432/dados
  ?formato=json
  &dataInicial=30/11/2026
  &dataFinal=30/11/2026

[{ "data": "30/11/2026",
   "valor": "13.75" }]`,
  },
  {
    nome: "Raw",
    cor: "#c3c9d2",
    fundo: "#2b3038",
    frase: "Guarda o registro como veio e anota quando ele chegou.",
    quadro: (
      <>
        <Rotulo nome="valor" nota="ainda é texto" />
        <Texto />
        <Campos>
          <Campo nome="data" valor={'"30/11/2026"'} texto />
          <Campo nome="chegou em" valor="11/12/2026, 18:47" mudou="tudo" />
        </Campos>
      </>
    ),
    onde: "medallion_raw.bcb.selic_meta",
    codigo: `data          30/11/2026   (texto)
valor         13.75        (texto)
_run_id       456268260610115
_ingested_at  2026-12-11T21:47:48.818Z`,
  },
  {
    nome: "Bronze",
    cor: "#e39a63",
    fundo: "#42240f",
    frase: "Transforma o texto em data e número. Se algo chega repetido, fica só o mais recente.",
    quadro: (
      <>
        <Rotulo nome="valor" nota={<Destaque>agora é número</Destaque>} />
        <Numero />
        <Campos>
          <Campo nome="data" valor="30 nov. 2026" mudou="valor" />
        </Campos>
      </>
    ),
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
    cor: "#dbe4f0",
    fundo: "#2f3d52",
    frase: "Dá aos campos nomes que dizem o que eles são.",
    quadro: (
      <>
        <Rotulo nome={<Destaque>taxa, em % ao ano</Destaque>} />
        <Numero />
        <Campos>
          <Campo nome="data de referência" valor="30 nov. 2026" mudou="nome" />
        </Campos>
      </>
    ),
    onde: "medallion_silver.bcb.selic_meta",
    codigo: `select
  data  as reference_date,
  valor as taxa_percentual_aa

2026-11-30 | 13.75`,
  },
  {
    nome: "Gold",
    cor: "#f0c45f",
    fundo: "#463407",
    frase: "Junta o valor do último dia do mês à inflação e ao dólar, em uma linha só. São 83 meses assim, prontos para perguntas.",
    quadro: (
      <>
        <Rotulo nome="Selic em nov/2026" />
        <p className="my-[.1em] whitespace-nowrap text-[min(17cqi,5.8rem)] cena:text-[min(17cqi,5.8rem,24cqb)] font-extrabold leading-[1.1] tracking-[-.05em] sm:leading-none">
          13,75%<small className="ml-[.4em] text-[.36em] font-semibold tracking-tight text-white/80">ao ano</small>
        </p>
        <Grafico />
        <Campos>
          <Campo nome="IPCA do mês" valor="0,36%" mudou="valor" lado="esquerda" />
          <Campo nome="dólar médio" valor="R$ 5,6645" mudou="valor" lado="direita" />
        </Campos>
      </>
    ),
    onde: "medallion_gold.bcb.indicadores_mensais",
    codigo: `reference_month         2026-11-01
selic_meta_fim_mes      13.75
ipca_mensal             0.36
dolar_ptax_medio        5.6645
dias_uteis_com_cotacao  19`,
  },
  {
    ...VERDE,
    nome: "Agente",
    frase: "Recebe a pergunta em português e busca a resposta na gold.",
    quadro: (
      <div className="my-auto flex flex-col gap-2 text-[clamp(.95rem,1.6vw,1.3rem)] leading-snug max-[359px]:text-[.8rem] sm:gap-3.5 apertada:gap-2">
        <p data-destaque className="max-w-[88%] self-end rounded-2xl rounded-br-sm bg-primary-strong px-4 py-2.5">
          {CONVERSA.pergunta}
        </p>
        <p data-destaque className="max-w-[94%] self-start rounded-2xl rounded-bl-sm bg-white px-4 py-2.5 text-gray-900">
          {CONVERSA.resposta.antes}{" "}
          <strong className="text-[1.6em] font-bold leading-none tracking-tight text-primary-strong sm:text-[1.9em]">{CONVERSA.resposta.numero}</strong>{" "}
          {CONVERSA.resposta.depois}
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

/** The home's tour: one scene in which the same number goes through six steps, from the source to the agent's answer. */
export function Tour() {
  return <CenaTour etapas={ETAPAS} titulo="O caminho de um dado" nota={`Valores reais, copiados da plataforma em ${CONVERSA.copiadaEm}.`} />;
}

/** What the step changed. `junto` leaves the entrance to the row around it. */
function Destaque({ junto = false, children }: { junto?: boolean; children: ReactNode }) {
  return (
    <mark data-destaque={junto ? undefined : ""} className="inline-block rounded-[5px] bg-(--cor) px-[.4em] font-semibold text-gray-950">
      {children}
    </mark>
  );
}

function Rotulo({ nome, nota }: { nome: ReactNode; nota?: ReactNode }) {
  return (
    <p className="flex justify-between gap-4 text-[.95rem] text-white/80">
      <span>{nome}</span> {nota && <span>{nota}</span>}
    </p>
  );
}

/** The value while it is still text: monospaced, between quotes. */
function Texto() {
  const aspas = <span className="text-(--cor)">&quot;</span>;
  return (
    <p className="my-auto whitespace-nowrap font-mono text-[min(24cqi,9rem)] cena:text-[min(24cqi,9rem,40cqb)] font-semibold leading-[1.1] tracking-[-.08em]">
      {aspas}13.75{aspas}
    </p>
  );
}

function Numero() {
  return <p className="my-auto whitespace-nowrap text-[min(31cqi,11.5rem)] cena:text-[min(31cqi,11.5rem,45cqb)] font-extrabold leading-[1.1] tracking-[-.05em]">13,75</p>;
}

function Campos({ children }: { children: ReactNode }) {
  return <dl className="text-[.95rem] max-[359px]:text-[.8rem] sm:text-base">{children}</dl>;
}

type PropsDoCampo = { nome: string; valor: string; mudou?: "nome" | "valor" | "tudo"; texto?: boolean; lado?: "esquerda" | "direita" };

/** A field of the row. `mudou` highlights what this step changed; `lado` makes the whole field come in from that side. */
function Campo({ nome, valor, mudou, texto = false, lado }: PropsDoCampo) {
  const marcar = (parte: "nome" | "valor", conteudo: string) =>
    mudou === parte || mudou === "tudo" ? <Destaque junto={mudou === "tudo" || lado !== undefined}>{conteudo}</Destaque> : conteudo;
  return (
    <div
      data-lado={lado}
      data-destaque={mudou === "tudo" ? "" : undefined}
      className="flex items-baseline justify-between gap-4 border-t border-white/15 py-1.5 sm:py-2.5 apertada:py-1"
    >
      <dt className="text-white/80">{marcar("nome", nome)}</dt>
      <dd className={`text-right font-semibold ${texto ? "font-mono" : ""}`}>{marcar("valor", valor)}</dd>
    </div>
  );
}

const TOPO = 15; // the highest rate of the series

/** The monthly series as steps. The scroll uncovers it from left to right (`--falta`) and then shows the last point (`--ponto`). */
function Grafico() {
  const ultimo = SELIC_POR_MES.length - 1;
  const linha = SELIC_POR_MES.map((v, i) => (i === 0 ? `M0 ${TOPO - v}` : `H${i}V${TOPO - v}`)).join("");
  return (
    <>
      <div
        data-grafico
        role="img"
        aria-label="Meta Selic no fim de cada mês, de janeiro de 2020 a novembro de 2026: mínima de 2%, máxima de 15% e 13,75% no último mês"
        className="h-28 border-b border-white/25 pr-2 pt-2 cena:h-auto cena:max-h-42 cena:min-h-4 cena:flex-1"
      >
        <div className="relative h-full">
          <svg
            viewBox={`0 0 ${ultimo} ${TOPO}`}
            preserveAspectRatio="none"
            className="absolute inset-0 h-full w-full overflow-visible"
            style={{ clipPath: "inset(-9px calc(var(--falta, 0) * 100%) -9px -9px)" }}
          >
            <path d={linha} fill="none" stroke="var(--cor)" strokeWidth="3" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
          </svg>
          <span
            className="absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white"
            style={{ left: "100%", top: `${(1 - SELIC_POR_MES[ultimo] / TOPO) * 100}%`, opacity: "var(--ponto, 1)" }}
          />
        </div>
      </div>
      <p aria-hidden="true" className="mb-2 mt-1.5 text-sm text-white/80 apertada:cena:hidden">
        Meta Selic, de jan/2020 a nov/2026
      </p>
    </>
  );
}
