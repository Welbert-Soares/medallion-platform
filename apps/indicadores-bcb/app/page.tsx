import type { Metadata } from "next";
import { Cabecalho } from "@/components/Cabecalho";
import { Chat } from "@/components/Chat";
import { Painel } from "@/components/Painel";
import { Rolagem } from "@/components/Rolagem";
import { indicadores } from "@/lib/cadastro";

export const metadata: Metadata = { title: indicadores.nome, description: indicadores.descricao };

const { slug, nome, sugestoes, exemplo } = indicadores;

export default function Home() {
  return (
    <>
      <Rolagem />
      <Cabecalho />
      <main id="conteudo">
        <Painel />
        <Chat agente={{ slug, nome, sugestoes, exemplo }} />
      </main>
      <footer className="border-t border-gray-200 py-8 text-center text-xs text-gray-500 dark:border-gray-800 dark:text-gray-400">
        {indicadores.origem}
      </footer>
    </>
  );
}
