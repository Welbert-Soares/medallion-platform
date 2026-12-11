import { query, type Row } from "./sql";

// Same definitions as the Genie Agent's curation (genie/indicadores_bcb.geniespace.json):
// IPCA 12 meses compounds the monthly IPCAs; juro real ex-post = (1 + Selic) / (1 + IPCA 12m) - 1.

const MENSAL = `
SELECT
  cast(reference_month AS string) AS mes,
  ipca_mensal,
  selic_meta_fim_mes AS selic,
  dolar_ptax_medio AS dolar_medio,
  CASE WHEN count(*) OVER w = 12
       THEN round((exp(sum(ln(1 + ipca_mensal / 100)) OVER w) - 1) * 100, 2) END AS ipca_12m
FROM medallion_gold.bcb.indicadores_mensais
WINDOW w AS (ORDER BY reference_month ROWS BETWEEN 11 PRECEDING AND CURRENT ROW)
ORDER BY reference_month`;

const DOLAR_DIARIO = `
SELECT cast(reference_date AS string) AS data, cotacao_venda_brl AS dolar
FROM medallion_silver.bcb.dolar_ptax
ORDER BY reference_date`;

const ATUAL = `
WITH s AS (
  SELECT reference_date, taxa_percentual_aa,
         lag(taxa_percentual_aa) OVER (ORDER BY reference_date) AS anterior
  FROM medallion_silver.bcb.selic_meta
),
selic AS (
  SELECT max(reference_date) AS data, max_by(taxa_percentual_aa, reference_date) AS valor
  FROM medallion_silver.bcb.selic_meta
),
copom AS (
  SELECT max(reference_date) AS data, max_by(anterior, reference_date) AS anterior
  FROM s WHERE anterior IS NOT NULL AND anterior <> taxa_percentual_aa
),
dolar AS (
  SELECT max(reference_date) AS data, max_by(cotacao_venda_brl, reference_date) AS valor
  FROM medallion_silver.bcb.dolar_ptax
)
SELECT
  cast(selic.data AS string) AS selic_data,
  selic.valor AS selic,
  (SELECT max_by(taxa_percentual_aa, reference_date) FROM medallion_silver.bcb.selic_meta
    WHERE reference_date <= add_months(selic.data, -12)) AS selic_12m_atras,
  cast(copom.data AS string) AS copom_data,
  copom.anterior AS copom_selic_anterior,
  cast(dolar.data AS string) AS dolar_data,
  dolar.valor AS dolar,
  (SELECT max_by(cotacao_venda_brl, reference_date) FROM medallion_silver.bcb.dolar_ptax
    WHERE reference_date <= date_sub(dolar.data, 30)) AS dolar_30d_atras,
  (SELECT cast(max(reference_date) AS string) FROM medallion_silver.bcb.dolar_ptax
    WHERE reference_date <= date_sub(dolar.data, 30)) AS dolar_30d_data
FROM selic, copom, dolar`;

export type Mensal = { mes: string; ipca_mensal: number; selic: number | null; dolar_medio: number | null; ipca_12m: number | null; juro_real: number | null };
export type DolarDia = { data: string; dolar: number };
export type Atual = {
  selic_data: string; selic: number; selic_12m_atras: number | null;
  copom_data: string | null; copom_selic_anterior: number | null;
  dolar_data: string; dolar: number; dolar_30d_atras: number | null; dolar_30d_data: string | null;
};
export type Indicadores = { atual: Atual; mensal: Mensal[]; dolarDiario: DolarDia[]; geradoEm: string };

const juroReal = (selic: number | null, ipca12m: number | null) =>
  selic === null || ipca12m === null ? null : Math.round(((1 + selic / 100) / (1 + ipca12m / 100) - 1) * 10000) / 100;

const num = (v: Row[string]) => (v === null ? null : Number(v));
const str = (v: Row[string]) => (v === null ? null : String(v));

function asAtual(r: Row): Atual {
  return {
    selic_data: String(r.selic_data),
    selic: Number(r.selic),
    selic_12m_atras: num(r.selic_12m_atras),
    copom_data: str(r.copom_data),
    copom_selic_anterior: num(r.copom_selic_anterior),
    dolar_data: String(r.dolar_data),
    dolar: Number(r.dolar),
    dolar_30d_atras: num(r.dolar_30d_atras),
    dolar_30d_data: str(r.dolar_30d_data),
  };
}

function asMensal(r: Row): Mensal {
  const selic = num(r.selic);
  const ipca12m = num(r.ipca_12m);
  return {
    mes: String(r.mes),
    ipca_mensal: Number(r.ipca_mensal),
    selic,
    dolar_medio: num(r.dolar_medio),
    ipca_12m: ipca12m,
    juro_real: juroReal(selic, ipca12m),
  };
}

// The data changes once a day (the medallion job runs at 06:00 BRT): a short in-memory cache keeps
// the warehouse from running the same three queries on every page view.
const TTL_MS = 10 * 60 * 1000;
let cache: { at: number; value: Promise<Indicadores> } | null = null;

export function carregarIndicadores(): Promise<Indicadores> {
  if (cache && Date.now() - cache.at < TTL_MS) return cache.value;
  const value = (async () => {
    const [mensal, dolar, atual] = await Promise.all([query(MENSAL), query(DOLAR_DIARIO), query(ATUAL)]);
    if (atual.length === 0) throw new Error("Sem dados de Selic/dólar");
    return {
      atual: asAtual(atual[0]),
      mensal: mensal.map(asMensal),
      dolarDiario: dolar.map((r) => ({ data: String(r.data), dolar: Number(r.dolar) })),
      geradoEm: new Date().toISOString(),
    };
  })();
  cache = { at: Date.now(), value };
  value.catch(() => { cache = null; });
  return value;
}
