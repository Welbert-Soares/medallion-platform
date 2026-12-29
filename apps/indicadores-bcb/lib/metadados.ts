import type { Metadata } from "next";
import type { Pagina } from "./cadastro";

/** Title, description and shared link of a page. The image is the page's own `opengraph-image.tsx`. */
export const metadadosDaPagina = ({ slug, nome, descricao }: Pagina): Metadata => ({
  title: nome,
  description: descricao,
  alternates: { canonical: `/${slug}` },
  openGraph: { title: nome, description: descricao, url: `/${slug}`, siteName: "Chat with Data", locale: "pt_BR", type: "website" },
  twitter: { card: "summary_large_image" },
});
