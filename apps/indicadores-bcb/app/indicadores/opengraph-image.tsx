import { indicadores } from "@/lib/cadastro";
import { DOURADO, TAMANHO, VERDE, imagemDoAgente } from "@/lib/imagem";

export const alt = `Chat with Data: ${indicadores.nome}. ${indicadores.descricao}.`;
export const size = TAMANHO;
export const contentType = "image/png";

export default function Imagem() {
  return imagemDoAgente(
    indicadores,
    <svg width="340" height="290" viewBox="0 0 340 290">
      {[90, 140, 180, 200, 158].map((h, i) => (
        <rect key={i} x={10 + i * 68} y={290 - h} width="40" height={h} rx="8" fill={VERDE} />
      ))}
      <path d="M30 150 98 95 166 58 234 22" fill="none" stroke={DOURADO} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      {[[30, 150], [98, 95], [166, 58], [234, 22]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="9" fill={DOURADO} />)}
    </svg>,
  );
}
