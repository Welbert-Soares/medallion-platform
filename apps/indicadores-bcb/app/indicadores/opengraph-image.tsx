import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { Marca } from "@/components/Marca";
import { indicadores } from "@/lib/cadastro";

// Image of the shared link: the page's opening, with no numbers, since it is drawn once at build time.

export const alt = `Chat with Data: ${indicadores.nome}. ${indicadores.descricao}.`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const VERDE = "#009966";
const fonte = (peso: string) => readFile(join(process.cwd(), `node_modules/geist/dist/fonts/geist-sans/Geist-${peso}.ttf`));
// Read while the module loads, outside the render, so Next still draws the image at build time.
const [regular, bold] = await Promise.all([fonte("Regular"), fonte("Bold")]);

export default function Imagem() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between",
          padding: 72, fontFamily: "Geist", color: "#111827", background: "linear-gradient(135deg, #f2faf7, #dff2eb)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", fontSize: 36, fontWeight: 700 }}>
          <Marca width={64} height={64} />
          <span style={{ marginLeft: 20 }}>Chat with</span>
          <span style={{ marginLeft: 10, color: VERDE }}>Data</span>
        </div>
        <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between" }}>
          <div style={{ display: "flex", flexDirection: "column", width: 660 }}>
            <div style={{ fontSize: 80, fontWeight: 700, lineHeight: 1.05, letterSpacing: -2 }}>{indicadores.nome}</div>
            <div style={{ marginTop: 28, fontSize: 32, lineHeight: 1.4, color: "#4b5563" }}>{indicadores.descricao}</div>
          </div>
          <svg width="340" height="290" viewBox="0 0 340 290">
            {[90, 140, 180, 200, 158].map((h, i) => (
              <rect key={i} x={10 + i * 68} y={290 - h} width="40" height={h} rx="8" fill={VERDE} />
            ))}
            <path d="M30 150 98 95 166 58 234 22" fill="none" stroke="#e3b54f" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
            {[[30, 150], [98, 95], [166, 58], [234, 22]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="9" fill="#e3b54f" />)}
          </svg>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Geist", data: regular, weight: 400 },
        { name: "Geist", data: bold, weight: 700 },
      ],
    },
  );
}
