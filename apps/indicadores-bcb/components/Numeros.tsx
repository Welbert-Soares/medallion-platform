import { connection } from "next/server";
import { COR_DA_CAMADA } from "@/lib/camadas";
import { LARGURA, TITULO_DA_SECAO } from "@/lib/estilos";
import { num } from "@/lib/formato";
import { numerosDaPlataforma } from "@/lib/numeros";
import { CenaNumeros } from "./CenaNumeros";

const CAMADAS = ["raw", "bronze", "silver", "gold"] as const;

const emBrasilia = (quando: Date, partes: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", ...partes }).format(quando);

/** The home's medallion numbers. Without a recent file the whole section is left out. */
export async function Numeros() {
  await connection(); // at request time: the file changes every day and its age counts from the visit
  const numeros = await numerosDaPlataforma();
  if (!numeros) return null;

  const { tabelas, atualizadoEm } = numeros;
  const camadas = CAMADAS.map((id) => ({ id, cor: COR_DA_CAMADA[id], tabelas: tabelas.filter((t) => t.layer === id) }));
  const maior = Math.max(...camadas.map((c) => c.tabelas.length));
  const registrosGold = tabelas.filter((t) => t.layer === "gold").reduce((soma, t) => soma + t.rows, 0);

  return (
    <section
      aria-labelledby="titulo-numeros"
      className="bg-gradient-to-br from-primary/5 to-primary/10 py-[clamp(4rem,8vw,6rem)] dark:from-primary/10 dark:to-primary/5"
    >
      <CenaNumeros className={LARGURA}>
        <h2 id="titulo-numeros" className={TITULO_DA_SECAO}>Os dados por trás</h2>
        <p className="mt-2.5 max-w-2xl text-gray-600 dark:text-gray-300">
          Os números são da plataforma inteira, não só do que os agentes usam.
        </p>

        <div className="mt-10 grid gap-x-16 gap-y-10 md:grid-cols-[3fr_2fr]">
          <div>
            <h3 className="text-lg font-semibold">Tabelas em cada camada</h3>
            <ul className="mt-3">
              {camadas.map((c) => (
                <li key={c.id} className="grid grid-cols-[4.2rem_1fr_2.4rem] items-center gap-4 py-2 font-medium">
                  <span className="capitalize">{c.id}</span>
                  <span aria-hidden="true">
                    <span data-barra className={`block h-5.5 origin-left rounded-md ${c.cor}`} style={{ width: `${(c.tabelas.length / maior) * 100}%` }} />
                  </span>
                  <span className="text-right text-2xl font-bold">
                    <Contagem valor={c.tabelas.length} unidade="tabelas" />
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <div className="grid content-center gap-7">
            <div>
              <p className={GRANDE}><Contagem valor={registrosGold} /></p>
              <p className="text-gray-600 dark:text-gray-300">registros na gold, a camada que chega mais pronta para as perguntas.</p>
            </div>
            <div>
              <p className={GRANDE}>{emBrasilia(atualizadoEm, { day: "2-digit", month: "2-digit", year: "numeric" })}</p>
              <p className="text-gray-600 dark:text-gray-300">
                {`Última atualização, às ${emBrasilia(atualizadoEm, { hour: "2-digit", minute: "2-digit" })}, no horário de Brasília.`}
              </p>
            </div>
          </div>
        </div>

        <details className="group mt-10 border-t border-gray-200 pt-2.5 dark:border-gray-800">
          <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 font-medium [&::-webkit-details-marker]:hidden">
            <span aria-hidden="true" className="text-xl text-primary-strong before:content-['+'] group-open:before:content-['−'] dark:text-primary" />
            Ver as tabelas de cada camada
          </summary>
          <div className="grid gap-x-8 gap-y-6 pt-3 sm:grid-cols-2 lg:grid-cols-4">
            {camadas.map((c) => (
              <div key={c.id}>
                <h3 className="font-semibold capitalize">{c.id}</h3>
                <ul className="mt-1 font-mono text-[.82rem] leading-[1.9] text-gray-600 dark:text-gray-300">
                  {c.tabelas.map((t) => (
                    <li key={`${t.schema}.${t.table}`} className="flex justify-between gap-4">
                      <span className="wrap-anywhere">{`${t.schema}.${t.table}`}</span>
                      <span>
                        {num(t.rows, 0)}
                        <span className="sr-only"> registros</span>
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </details>
      </CenaNumeros>
    </section>
  );
}

const GRANDE = "text-[clamp(3rem,6vw,4.6rem)] font-bold leading-[1.05] tracking-[-.04em] text-primary-strong dark:text-primary";

/** A number that counts up on screen (components/CenaNumeros.tsx) and is read, whole, by screen readers. */
function Contagem({ valor, unidade }: { valor: number; unidade?: string }) {
  return (
    <>
      <span className="sr-only">{`${num(valor, 0)}${unidade ? ` ${unidade}` : ""}`}</span>
      <span aria-hidden="true" data-contagem={valor}>{num(valor, 0)}</span>
    </>
  );
}
