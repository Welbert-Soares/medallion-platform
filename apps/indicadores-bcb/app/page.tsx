import type { Metadata } from "next";
import { Suspense } from "react";
import { Abertura } from "@/components/Abertura";
import { Barra } from "@/components/Barra";
import { CartaoAgente } from "@/components/CartaoAgente";
import { Frase } from "@/components/Frase";
import { LinkExterno } from "@/components/LinkExterno";
import { Numeros } from "@/components/Numeros";
import { Rodape } from "@/components/Rodape";
import { Rolagem } from "@/components/Rolagem";
import { Tour } from "@/components/Tour";
import { abas, agentesComPagina } from "@/lib/agentes";
import { home, indicadores } from "@/lib/cadastro";
import { metadadosDaPagina } from "@/lib/metadados";

// The Chat with Data home.

export const metadata: Metadata = metadadosDaPagina(home);

const LARGURA = "mx-auto max-w-7xl px-4 sm:px-6 lg:px-8";

const LINKS = [
  {
    tipo: "Artigo",
    titulo: "Meu pipeline ficou 26 dias parado e nenhum teste percebeu",
    texto: "O que aconteceu, por que os alertas falharam e o que mudou depois.",
    link: "Ler o artigo",
    href: "https://welbert-soares-data-engineer.vercel.app/blogs/meu-pipeline-parou-e-nenhum-teste-percebeu",
  },
  {
    tipo: "Código",
    titulo: "medallion-platform no GitHub",
    texto: "Tudo que está por trás deste site: a coleta, o tratamento, os testes e os agentes.",
    link: "Ver o código",
    href: "https://github.com/Welbert-Soares/medallion-platform",
  },
];

export default function Home() {
  const agentes = agentesComPagina();
  const varios = agentes.length > 1;

  return (
    <>
      <Rolagem />
      <Barra abas={abas()} />
      <main id="conteudo">
        <Abertura agente={indicadores.nome} varios={varios} />
        <Frase />
        <Tour />

        <section id="agentes" aria-labelledby="titulo-agentes" className={`scroll-mt-6 py-16 ${LARGURA}`}>
          <h2 id="titulo-agentes" className="text-3xl font-bold md:text-4xl">
            {varios ? "Escolha um" : "Conheça o"} <span className="text-primary">agente</span>
          </h2>
          <p className="mt-2 text-gray-600 dark:text-gray-300">
            {varios ? "Cada um responde sobre um assunto, só com os dados que conhece." : "Ele responde só com os dados que conhece."}
          </p>
          <ul className={`mt-8 grid gap-6 ${varios ? "md:grid-cols-2" : ""}`}>
            {agentes.map((a) => <CartaoAgente key={a.slug} agente={a} largo={!varios} />)}
          </ul>
        </section>

        <Suspense fallback={null}>
          <Numeros />
        </Suspense>

        <section aria-labelledby="titulo-projeto" className={`py-16 ${LARGURA}`}>
          <h2 id="titulo-projeto" className="text-3xl font-bold md:text-4xl">
            Por dentro do <span className="text-primary">projeto</span>
          </h2>
          <ul className="mt-8 grid gap-6 md:grid-cols-2">
            {LINKS.map((l) => (
              <li key={l.href}>
                <LinkExterno
                  href={l.href}
                  className="flex h-full flex-col rounded-lg border border-gray-200 p-6 transition-colors hover:border-primary dark:border-gray-800 dark:hover:border-primary"
                >
                  <span className="text-sm text-primary-strong dark:text-primary">{l.tipo}</span>
                  <span className="mt-2 text-lg font-semibold">{l.titulo}</span>
                  <span className="mb-5 mt-2 text-sm text-gray-600 dark:text-gray-300">{l.texto}</span>
                  <span className="mt-auto font-medium text-primary-strong dark:text-primary">
                    {l.link} <span aria-hidden="true">›</span>
                  </span>
                </LinkExterno>
              </li>
            ))}
          </ul>
        </section>
      </main>
      <Rodape />
    </>
  );
}
