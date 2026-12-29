import type { Metadata } from "next";
import { Barra } from "@/components/Barra";
import { Chat } from "@/components/Chat";
import { Origem, type Fonte } from "@/components/Origem";
import { Painel } from "@/components/Painel";
import { Rolagem } from "@/components/Rolagem";
import { abas } from "@/lib/agentes";
import { indicadores } from "@/lib/cadastro";

const { slug, nome, descricao, sugestoes, exemplo, origem } = indicadores;

export const metadata: Metadata = {
  title: nome,
  description: descricao,
  alternates: { canonical: `/${slug}` },
  openGraph: { title: nome, description: descricao, url: `/${slug}`, siteName: "Chat with Data", locale: "pt_BR", type: "website" },
  twitter: { card: "summary_large_image" },
};

const FONTES: Fonte[] = [
  { etiqueta: "SGS 432", nome: "Meta Selic", descricao: "Meta da taxa definida pelo Copom, em % ao ano. Um valor por dia.", camadas: "silver e gold" },
  { etiqueta: "SGS 433", nome: "IPCA", descricao: "Inflação de cada mês, em %. Sai por volta do dia 10 do mês seguinte.", camadas: "gold" },
  { etiqueta: "SGS 1", nome: "Dólar PTAX", descricao: "Cotação de venda, em reais por dólar, nos dias úteis.", camadas: "silver e gold" },
];

export default function PaginaIndicadores() {
  return (
    <>
      <Rolagem />
      <Barra abas={abas()} atual={slug} />
      <main id="conteudo">
        <Painel />
        <Chat agente={{ slug, nome, sugestoes, exemplo }} />
        <Origem texto={origem} fontes={FONTES} />
      </main>
      <footer className="border-t border-gray-200 py-8 text-center text-xs text-gray-500 dark:border-gray-800 dark:text-gray-400">
        Chat with Data · Plataforma Medallion na Databricks
      </footer>
    </>
  );
}
