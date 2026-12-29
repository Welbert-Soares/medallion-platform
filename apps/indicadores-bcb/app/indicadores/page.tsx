import type { Metadata } from "next";
import { Barra } from "@/components/Barra";
import { Chat } from "@/components/Chat";
import { Origem, type Fonte } from "@/components/Origem";
import { Painel } from "@/components/Painel";
import { Rodape } from "@/components/Rodape";
import { Rolagem } from "@/components/Rolagem";
import { abas } from "@/lib/agentes";
import { indicadores } from "@/lib/cadastro";
import { metadadosDaPagina } from "@/lib/metadados";

const { slug, sugestoes, exemplo, chat, origem } = indicadores;

export const metadata: Metadata = metadadosDaPagina(indicadores);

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
        <Chat agente={{ slug, sugestoes, exemplo, chat }} />
        <Origem texto={origem} fontes={FONTES} />
      </main>
      <Rodape />
    </>
  );
}
