import { connection } from "next/server";
import type { IconType } from "react-icons";
import { FaClock, FaDatabase, FaLayerGroup } from "react-icons/fa";
import { COR_DA_CAMADA } from "@/lib/camadas";
import { num } from "@/lib/formato";
import { numerosDaPlataforma } from "@/lib/numeros";

const CAMADAS = [
  { id: "raw", cor: COR_DA_CAMADA.raw, texto: "como chegou da fonte" },
  { id: "bronze", cor: COR_DA_CAMADA.bronze, texto: "tipos certos, sem repetição" },
  { id: "silver", cor: COR_DA_CAMADA.silver, texto: "nomes de negócio" },
  { id: "gold", cor: COR_DA_CAMADA.gold, texto: "pronta para perguntas" },
];

const CARTAO = "rounded-lg bg-white p-6 shadow-md dark:bg-dark/50";
const emBrasilia = (quando: Date, partes: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", ...partes }).format(quando);

/** The home's medallion numbers. Without a recent file the whole section is left out. */
export async function Numeros() {
  await connection(); // at request time: the file changes every day and its age counts from the visit
  const numeros = await numerosDaPlataforma();
  if (!numeros) return null;

  const { tabelas, atualizadoEm } = numeros;
  const camadas = CAMADAS.map((c) => ({ ...c, tabelas: tabelas.filter((t) => t.layer === c.id) }));
  const maior = Math.max(...camadas.map((c) => c.tabelas.length));
  const registrosGold = tabelas.filter((t) => t.layer === "gold").reduce((soma, t) => soma + t.rows, 0);

  return (
    <section aria-labelledby="titulo-numeros" className="border-b border-gray-200 dark:border-gray-800">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <h2 id="titulo-numeros" className="text-3xl font-bold md:text-4xl">
          Os dados por <span className="text-primary">trás</span>
        </h2>
        <p className="mt-2 max-w-2xl text-gray-600 dark:text-gray-300">
          Os números são da plataforma inteira, não só do que os agentes usam.
        </p>

        <div className="mt-8 grid gap-6 lg:grid-cols-[2fr_1fr_1fr]">
          <div className={CARTAO}>
            <Titulo icone={FaLayerGroup} texto="Tabelas em cada camada" />
            <ul className="mt-3 flex flex-col gap-2.5">
              {camadas.map((c) => (
                <li key={c.id} className="grid grid-cols-[3.75rem_1fr_1.5rem] items-center gap-3 text-sm sm:grid-cols-[3.75rem_1fr_1.5rem_12rem]">
                  <span className="font-medium capitalize">{c.id}</span>
                  <span aria-hidden="true" className="h-2.5 rounded-full bg-gray-100 dark:bg-gray-800">
                    <span className={`block h-full rounded-full ${c.cor}`} style={{ width: `${(c.tabelas.length / maior) * 100}%` }} />
                  </span>
                  <span className="text-right font-bold">{c.tabelas.length}</span>
                  <span className="hidden text-xs text-gray-500 sm:block dark:text-gray-400">{c.texto}</span>
                </li>
              ))}
            </ul>
          </div>
          <Numero
            icone={FaDatabase}
            titulo="Registros na gold"
            valor={num(registrosGold, 0)}
            texto="A camada que chega mais pronta para as perguntas."
          />
          <Numero
            icone={FaClock}
            titulo="Última atualização"
            valor={emBrasilia(atualizadoEm, { day: "2-digit", month: "2-digit", year: "numeric" })}
            texto={`Às ${emBrasilia(atualizadoEm, { hour: "2-digit", minute: "2-digit" })}, no horário de Brasília.`}
          />
        </div>

        <details className="mt-6 rounded-lg border border-gray-200 px-5 py-4 text-sm dark:border-gray-800">
          <summary className="cursor-pointer font-medium">Ver as tabelas de cada camada</summary>
          <div className="mt-5 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {camadas.map((c) => (
              <div key={c.id}>
                <h3 className="flex items-center gap-2 font-semibold capitalize">
                  <span aria-hidden="true" className={`h-2 w-2 rounded-full ${c.cor}`} />
                  {c.id}
                </h3>
                <ul className="mt-2 flex flex-col gap-1.5 font-mono text-xs text-gray-600 dark:text-gray-300">
                  {c.tabelas.map((t) => (
                    <li key={`${t.schema}.${t.table}`} className="flex justify-between gap-3">
                      <span className="break-all">{t.schema}.{t.table}</span>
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
      </div>
    </section>
  );
}

function Titulo({ icone: Icone, texto }: { icone: IconType; texto: string }) {
  return (
    <>
      <div className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-lg bg-primary/10">
        <Icone aria-hidden="true" className="h-5 w-5 text-primary" />
      </div>
      <h3 className="text-sm font-medium text-gray-600 dark:text-gray-300">{texto}</h3>
    </>
  );
}

function Numero({ icone, titulo, valor, texto }: { icone: IconType; titulo: string; valor: string; texto: string }) {
  return (
    <div className={CARTAO}>
      <Titulo icone={icone} texto={titulo} />
      <p className="mt-1 text-4xl font-bold tracking-tight text-primary">{valor}</p>
      <p className="mt-3 text-sm text-gray-500 dark:text-gray-400">{texto}</p>
    </div>
  );
}
