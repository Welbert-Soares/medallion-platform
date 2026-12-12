import { Cabecalho } from "@/components/Cabecalho";
import { Chat } from "@/components/Chat";
import { Painel } from "@/components/Painel";
import { Rolagem } from "@/components/Rolagem";

export default function Home() {
  return (
    <>
      <Rolagem />
      <Cabecalho />
      <main id="conteudo">
        <Painel />
        <Chat />
      </main>
      <footer className="border-t border-gray-200 py-8 text-center text-xs text-gray-500 dark:border-gray-800 dark:text-gray-400">
        Séries do SGS (Banco Central), atualizadas todo dia pela plataforma Medallion na Databricks.
      </footer>
    </>
  );
}
