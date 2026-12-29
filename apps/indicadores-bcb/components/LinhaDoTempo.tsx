import type { Marco } from "@/lib/turing";
import { LinkWikidata } from "./LinkWikidata";

export const NASCEU = 1912;
export const MORREU = 1954;

const COR: Record<string, string> = {
  nascimento: "bg-gray-900 dark:bg-white",
  morte: "bg-gray-900 dark:bg-white",
  formação: "bg-silver",
  residência: "bg-bronze",
  prêmio: "bg-gold",
  "membro de": "bg-gold",
};
const cor = (categoria: string) => COR[categoria] ?? "bg-primary";
const rotulo = (categoria: string) => (categoria === "membro de" ? "Membro" : categoria.charAt(0).toUpperCase() + categoria.slice(1));

const COLUNAS = "grid grid-cols-[4.75rem_1fr] gap-x-4 md:grid-cols-[7.5rem_1fr_minmax(0,22rem)] md:gap-x-6";

/** His dated facts, each with a track showing which stretch of his life it covers. */
export function LinhaDoTempo({ marcos }: { marcos: Marco[] }) {
  return (
    <>
      <div aria-hidden="true" className={`mt-6 hidden md:grid ${COLUNAS}`}>
        <p className="col-start-3 flex justify-between text-xs text-gray-500 dark:text-gray-400">
          <span>{NASCEU}</span>
          <span>Quando, na vida dele</span>
          <span>{MORREU}</span>
        </p>
      </div>
      <ol className="mt-6 md:mt-0">
        {marcos.map((m, i) => <Linha key={m.id} marco={m} ultima={i === marcos.length - 1} />)}
      </ol>
    </>
  );
}

function Linha({ marco, ultima }: { marco: Marco; ultima: boolean }) {
  const { categoria, titulo, quando, detalhe, url } = marco;
  return (
    <li data-marco className={COLUNAS}>
      <p className="whitespace-nowrap pt-[1.05rem] text-right text-sm font-semibold tracking-tight md:pt-4 md:text-lg md:tracking-normal">{quando}</p>
      <div className={`relative border-l-2 pb-1 pl-6 pt-4 md:pl-8 ${ultima ? "border-transparent" : "border-gray-200 dark:border-gray-800"}`}>
        {ultima && <span aria-hidden="true" className="absolute -left-0.5 top-0 h-6 w-0.5 bg-gray-200 dark:bg-gray-800" />}
        <span aria-hidden="true" className={`absolute -left-[9px] top-[1.3rem] h-4 w-4 rounded-full border-[3px] border-white dark:border-gray-950 ${cor(categoria)}`} />
        <p>
          {categoria === "nascimento" || categoria === "morte" ? (
            <span className="font-semibold">{titulo}</span>
          ) : (
            <>
              <LinkWikidata url={url} titulo={titulo} />{" "}
              <span className="whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">{rotulo(categoria)}</span>
            </>
          )}
        </p>
        {detalhe && <p className="mt-0.5 text-sm text-gray-600 dark:text-gray-300">{detalhe}</p>}
        <Trilho marco={marco} className="mb-2 mt-3 md:hidden" />
      </div>
      <Trilho marco={marco} className="mt-[1.55rem] hidden md:block" />
    </li>
  );
}

const posicao = (ano: number) => (Math.min(Math.max(ano, NASCEU), MORREU) - NASCEU) / (MORREU - NASCEU) * 100;

/** Empty when the fact came after his death. */
function Trilho({ marco: { categoria, inicio, fim }, className }: { marco: Marco; className: string }) {
  const de = posicao(inicio);
  return (
    <div aria-hidden="true" className={`relative h-2 rounded-full bg-gray-100 dark:bg-gray-800 ${className}`}>
      {inicio <= MORREU && (
        <span
          className={`absolute inset-y-0 min-w-2 rounded-full ${cor(categoria)}`}
          style={fim === null ? { left: `clamp(0px, calc(${de}% - 4px), calc(100% - 8px))` } : { left: `${de}%`, width: `${posicao(fim) - de}%` }}
        />
      )}
    </div>
  );
}
