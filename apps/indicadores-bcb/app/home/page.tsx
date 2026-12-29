import type { Metadata } from "next";
import { Suspense } from "react";
import { Barra } from "@/components/Barra";
import { CartaoAgente } from "@/components/CartaoAgente";
import { Lottie } from "@/components/Lottie";
import { Numeros } from "@/components/Numeros";
import { Rodape } from "@/components/Rodape";
import { Rolagem } from "@/components/Rolagem";
import { Tour } from "@/components/Tour";
import { abas, agentesComPagina } from "@/lib/agentes";

// The Chat with Data home. Until it opens at the root (#75), it lives here with no link to it and out of the
// search engines.

export const metadata: Metadata = {
  title: "Chat with Data",
  description: "Converse com dados públicos em português e veja a consulta que gerou cada resposta",
  robots: { index: false, follow: false },
};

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
  const [primeiro, segundo] = agentes;
  const varios = agentes.length > 1;
  // Three questions to show what can be asked; the one in the middle is the second agent's, when there is one.
  const perguntas = [
    primeiro.cartao.pergunta,
    segundo ? (segundo.cartao.balao ?? segundo.cartao.pergunta) : primeiro.sugestoes[2],
    primeiro.sugestoes[3],
  ];

  return (
    <>
      <Rolagem />
      <Barra abas={abas()} />
      <main id="conteudo">
        <section className="relative overflow-hidden bg-gradient-to-br from-primary/5 to-primary/10 py-12 md:py-20 dark:from-primary/10 dark:to-primary/5">
          <div aria-hidden="true" className="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-primary/20 blur-3xl" />
          <div aria-hidden="true" className="pointer-events-none absolute -right-16 top-40 h-72 w-72 rounded-full bg-gold/20 blur-3xl" />
          <div className={`relative grid items-center gap-10 md:grid-cols-[3fr_2fr] ${LARGURA}`}>
            <div>
              <p className="mb-3 text-sm font-semibold uppercase tracking-widest text-primary">Dados públicos, respostas em português</p>
              <h1 className="text-4xl font-bold tracking-tight md:text-6xl">
                Converse com os <span className="text-primary">dados</span>
              </h1>
              <p className="mt-4 max-w-xl text-lg text-gray-600 dark:text-gray-300">
                {varios ? "Escolha um agente, pergunte" : "Pergunte"} com as suas palavras e receba a resposta com a consulta que a gerou.
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-4">
                <a
                  href="#agentes"
                  className="inline-flex items-center gap-2 rounded-md bg-primary-strong px-5 py-2.5 text-sm font-medium text-white transition-colors duration-200 hover:bg-primary-stronger"
                >
                  {varios ? "Escolher um agente" : "Conhecer o agente"} <span aria-hidden="true">↓</span>
                </a>
                <a href="#tour" className="text-sm font-medium text-primary-strong hover:underline dark:text-primary">
                  Ver o caminho dos dados <span aria-hidden="true">›</span>
                </a>
              </div>
            </div>
            <div aria-hidden="true" className="flex items-end gap-3">
              <Lottie src="/animations/robo.json" className="h-24 w-24 shrink-0 md:h-32 md:w-32" />
              <div className="flex flex-1 flex-col items-end gap-3">
                {perguntas.map((p, i) => (
                  <span
                    key={p}
                    className={`rounded-2xl rounded-br-sm px-4 py-2.5 text-sm shadow-sm ${i === 1 ? "bg-primary-strong text-white" : "bg-white dark:bg-gray-900"}`}
                  >
                    {p}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section id="agentes" aria-labelledby="titulo-agentes" className={`py-16 ${LARGURA}`}>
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

        <Tour />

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
                <a
                  href={l.href}
                  className="flex h-full flex-col rounded-lg border border-gray-200 p-6 transition-colors hover:border-primary dark:border-gray-800 dark:hover:border-primary"
                >
                  <span className="text-sm text-primary-strong dark:text-primary">{l.tipo}</span>
                  <span className="mt-2 text-lg font-semibold">{l.titulo}</span>
                  <span className="mb-5 mt-2 text-sm text-gray-600 dark:text-gray-300">{l.texto}</span>
                  <span className="mt-auto font-medium text-primary-strong dark:text-primary">
                    {l.link} <span aria-hidden="true">›</span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      </main>
      <Rodape />
    </>
  );
}
