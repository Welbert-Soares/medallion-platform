import { agentesComPagina } from "@/lib/agentes";
import { home } from "@/lib/cadastro";
import { TAMANHO, VERDE, imagemDaPagina } from "@/lib/imagem";

const TITULO = "Converse com os dados";

export const alt = `${home.nome}: ${TITULO}. ${home.descricao}.`;
export const size = TAMANHO;
export const contentType = "image/png";

export default function Imagem() {
  // A question for each of the first two agents: more balloons would not fit the image.
  const perguntas = agentesComPagina().slice(0, 2).map(({ cartao }) => cartao.balao ?? cartao.pergunta);
  return imagemDaPagina(
    { nome: TITULO, descricao: home.descricao },
    <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", width: 340 }}>
      {perguntas.map((p, i) => (
        <div
          key={p}
          style={{
            display: "flex", marginTop: i ? 20 : 0, padding: "20px 26px", fontSize: 26, lineHeight: 1.35,
            borderRadius: "28px 28px 6px 28px", color: i % 2 ? "#fff" : "#111827", background: i % 2 ? VERDE : "#fff",
          }}
        >
          {p}
        </div>
      ))}
    </div>,
  );
}
