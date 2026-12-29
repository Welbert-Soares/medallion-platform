import { LinkExterno } from "./LinkExterno";

export type Fonte = { etiqueta: string; nome: string; descricao: string; camadas: "silver e gold" | "gold" };

/** Last part of an agent's page: where its data comes from, one card per source. The code's link closes `links`. */
export function Origem({ texto, fontes, links = [] }: { texto: string; fontes: Fonte[]; links?: { nome: string; href: string }[] }) {
  return (
    <section id="origem" aria-labelledby="titulo-origem" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <h2 id="titulo-origem" className="text-3xl font-bold md:text-4xl">
        De onde vêm os <span className="text-primary">dados</span>
      </h2>
      <p className="mt-2 max-w-2xl text-gray-600 dark:text-gray-300">{texto}</p>
      <ul className="mt-8 grid gap-6 md:grid-cols-3">
        {fontes.map((f) => (
          <li key={f.nome} className="rounded-lg border border-gray-200 p-6 dark:border-gray-800">
            <p className="text-sm text-primary-strong dark:text-primary">{f.etiqueta}</p>
            <h3 className="mt-2 text-lg font-semibold">{f.nome}</h3>
            <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">{f.descricao}</p>
            <p className="mt-3 flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
              <span aria-hidden="true" className={`h-2 w-2 rounded-full ${f.camadas === "gold" ? "bg-gold" : "bg-silver"}`} />
              {f.camadas === "gold" ? "Lida da camada gold" : "Lida das camadas silver e gold"}
            </p>
          </li>
        ))}
      </ul>
      <div className="mt-8 flex flex-wrap gap-x-6 gap-y-3">
        {[...links, { nome: "Ver o código", href: "https://github.com/Welbert-Soares/medallion-platform" }].map((l) => (
          <LinkExterno key={l.href} href={l.href} className="font-medium text-primary-strong hover:underline dark:text-primary">
            {l.nome} <span aria-hidden="true">›</span>
          </LinkExterno>
        ))}
      </div>
    </section>
  );
}
