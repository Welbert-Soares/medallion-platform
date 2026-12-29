import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { Marca } from "@/components/Marca";
import type { Pagina } from "./cadastro";

// Image of a page's shared link: what the page is about, with no numbers from the platform, since it is drawn once at build time.

export const TAMANHO = { width: 1200, height: 630 };
export const VERDE = "#009966";
export const DOURADO = "#e3b54f";

const fonte = (peso: string) => readFile(join(process.cwd(), `node_modules/geist/dist/fonts/geist-sans/Geist-${peso}.ttf`));
// Read while the module loads, outside the render, so Next still draws the image at build time.
const [regular, bold] = await Promise.all([fonte("Regular"), fonte("Bold")]);

/** `desenho` is the page's own drawing, up to 340 px wide. */
export function imagemDaPagina({ nome, descricao }: Omit<Pagina, "slug">, desenho: React.ReactElement) {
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
            <div style={{ fontSize: 80, fontWeight: 700, lineHeight: 1.05, letterSpacing: -2 }}>{nome}</div>
            <div style={{ marginTop: 28, fontSize: 32, lineHeight: 1.4, color: "#4b5563" }}>{descricao}</div>
          </div>
          {desenho}
        </div>
      </div>
    ),
    {
      ...TAMANHO,
      fonts: [
        { name: "Geist", data: regular, weight: 400 },
        { name: "Geist", data: bold, weight: 700 },
      ],
    },
  );
}
