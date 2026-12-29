import { comCache } from "./cache";

// The home's numbers: the metrics.json the platform publishes on GitHub Pages after every deploy and once a
// day (.github/workflows/site.yml). Reading a file instead of the tables keeps the SQL warehouse asleep.
const ENDERECO = "https://welbert-soares.github.io/medallion-platform/metrics.json";
/** Past this age the file no longer describes the platform: better no numbers than old ones. */
const VALIDADE_MS = 48 * 60 * 60 * 1000;

export type Tabela = { layer: string; schema: string; table: string; rows: number };
/** The part of the file the home reads (platform_metrics in src/medallion/controller/metrics.py). */
type Metricas = { generated_at: string; runs: { last_run_at: string | null }; tables: Tabela[] };

const carregar = comCache(async (): Promise<Metricas> => {
  const r = await fetch(ENDERECO, { signal: AbortSignal.timeout(3000) });
  if (!r.ok) throw new Error(`${ENDERECO} respondeu ${r.status}`);
  return r.json();
});

export type Numeros = { tabelas: Tabela[]; atualizadoEm: Date };

/** The whole platform's numbers, or null when the file is missing, unreadable or more than 48 hours old. */
export async function numerosDaPlataforma(): Promise<Numeros | null> {
  try {
    const { generated_at, runs, tables } = await carregar();
    const idade = Date.now() - Date.parse(generated_at);
    const atualizadoEm = new Date(runs.last_run_at ?? NaN);
    // Written so that an invalid date (NaN) also hides the numbers.
    if (!(idade <= VALIDADE_MS) || Number.isNaN(atualizadoEm.getTime()) || !tables.length) return null;
    return { tabelas: tables, atualizadoEm };
  } catch (e) {
    console.error("metrics.json:", e);
    return null;
  }
}
