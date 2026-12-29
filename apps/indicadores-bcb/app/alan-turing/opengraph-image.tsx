import { exigirDisponivel } from "@/lib/agentes";
import { turing } from "@/lib/cadastro";
import { DOURADO, TAMANHO, VERDE, imagemDaPagina } from "@/lib/imagem";

export const alt = `Chat with Data: ${turing.nome}. ${turing.descricao}.`;
export const size = TAMANHO;
export const contentType = "image/png";

const CELULA = 68;

export default function Imagem() {
  exigirDisponivel(turing);
  // The tape and head of a Turing machine. The image renderer draws no SVG text, so the digits are boxes of their own.
  return imagemDaPagina(
    turing,
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", width: 340 }}>
      <svg width="88" height="86" viewBox="0 0 88 86">
        <rect x="4" y="0" width="80" height="48" rx="10" fill={DOURADO} />
        <circle cx="30" cy="24" r="6" fill="#fff" />
        <circle cx="58" cy="24" r="6" fill="#fff" />
        <path d="M44 80 20 46h48z" fill={DOURADO} />
      </svg>
      <div style={{ display: "flex", marginTop: 6 }}>
        {["0", "1", "1", "1", "0"].map((n, i) => (
          <div
            key={i}
            style={{
              display: "flex", alignItems: "center", justifyContent: "center", width: CELULA, height: 80,
              fontSize: 36, fontWeight: 700, border: `4px solid ${VERDE}`, marginLeft: i ? -4 : 0,
              color: i === 2 ? "#fff" : VERDE, background: i === 2 ? VERDE : "transparent",
            }}
          >
            {n}
          </div>
        ))}
      </div>
    </div>,
  );
}
