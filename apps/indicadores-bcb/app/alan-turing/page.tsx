import type { Metadata } from "next";
import { Barra } from "@/components/Barra";
import { Chat } from "@/components/Chat";
import { Historia } from "@/components/Historia";
import { Origem, type Fonte } from "@/components/Origem";
import { Rodape } from "@/components/Rodape";
import { Rolagem } from "@/components/Rolagem";
import { abas, exigirDisponivel } from "@/lib/agentes";
import { turing } from "@/lib/cadastro";
import { metadadosDoAgente } from "@/lib/metadados";

const { slug, sugestoes, exemplo, chat, origem } = turing;

export function generateMetadata(): Metadata {
  exigirDisponivel(turing);
  return metadadosDoAgente(turing);
}

const FONTES: Fonte[] = [
  { etiqueta: "Wikidata", nome: "Trajetória", descricao: "Formação, trabalho, prêmios, ideias e obras.", camadas: "gold" },
  { etiqueta: "Wikidata", nome: "Pessoas", descricao: "Família, mestres, alunos e influências.", camadas: "gold" },
  { etiqueta: "Wikidata", nome: "Legado", descricao: "Prêmios, lugares e conceitos com o nome dele.", camadas: "gold" },
];

export default function PaginaTuring() {
  exigirDisponivel(turing);
  return (
    <>
      <Rolagem />
      <Barra abas={abas()} atual={slug} />
      <main id="conteudo">
        <Historia />
        <Chat agente={{ slug, sugestoes, exemplo, chat }} />
        <Origem texto={origem} fontes={FONTES} links={[{ nome: "Ver no Wikidata", href: "https://www.wikidata.org/wiki/Q7251" }]} />
      </main>
      <Rodape />
    </>
  );
}
