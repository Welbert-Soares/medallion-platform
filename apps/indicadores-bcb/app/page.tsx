import type { Metadata } from "next";
import { Suspense } from "react";
import { Abertura } from "@/components/Abertura";
import { Barra } from "@/components/Barra";
import { CartaoAgente } from "@/components/CartaoAgente";
import { Frase } from "@/components/Frase";
import { LinkExterno } from "@/components/LinkExterno";
import { ListaAgentes } from "@/components/ListaAgentes";
import { ListaLinks } from "@/components/ListaLinks";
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

const TITULO = "text-[clamp(1.9rem,4vw,2.6rem)] font-bold leading-[1.1] tracking-[-.02em]";

const LINKS = [
  {
    titulo: "Meu pipeline ficou 26 dias parado e nenhum teste percebeu",
    texto: "O que aconteceu, por que os alertas falharam e o que mudou depois.",
    link: "Ler o artigo",
    href: "https://welbert-soares-data-engineer.vercel.app/blogs/meu-pipeline-parou-e-nenhum-teste-percebeu",
  },
  {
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

        {/* Clips the cards while they are still tilted, before they open. */}
        <section id="agentes" aria-labelledby="titulo-agentes" className="scroll-mt-6 overflow-clip py-[clamp(4rem,9vw,7rem)]">
          <div className={LARGURA}>
            <h2 id="titulo-agentes" className={TITULO}>Agora, pergunte você</h2>
            <p className="mt-2.5 max-w-2xl text-gray-600 dark:text-gray-300">
              {varios ? "Cada agente responde sobre um assunto, só com os dados que conhece." : "Ele responde só com os dados que conhece."}
            </p>
            <ListaAgentes className={`mt-9 grid gap-6 ${varios ? "md:grid-cols-2" : ""}`}>
              {agentes.map((a) => <CartaoAgente key={a.slug} agente={a} largo={!varios} />)}
            </ListaAgentes>
          </div>
        </section>

        <Suspense fallback={null}>
          <Numeros largura={LARGURA} titulo={TITULO} />
        </Suspense>

        <section aria-labelledby="titulo-projeto" className={`py-[clamp(4rem,8vw,6rem)] ${LARGURA}`}>
          <h2 id="titulo-projeto" className={TITULO}>Por dentro do projeto</h2>
          <ListaLinks className="mt-7 border-t border-gray-200 dark:border-gray-800">
            {LINKS.map((l) => (
              <li key={l.href}>
                <LinkExterno
                  href={l.href}
                  className="group grid gap-x-8 gap-y-1.5 border-b border-gray-200 py-6.5 md:grid-cols-[3fr_2fr_9rem] md:items-center dark:border-gray-800"
                >
                  <span className="text-[clamp(1.2rem,2.4vw,1.7rem)] font-bold leading-tight tracking-[-.02em] transition-colors group-hover:text-primary-strong dark:group-hover:text-primary">
                    {l.titulo}
                  </span>
                  <span className="text-gray-600 dark:text-gray-300">{l.texto}</span>
                  <span className="font-medium text-primary-strong md:text-right dark:text-primary">
                    {l.link} <span aria-hidden="true">›</span>
                  </span>
                </LinkExterno>
              </li>
            ))}
          </ListaLinks>
        </section>
      </main>
      <Rodape />
    </>
  );
}
