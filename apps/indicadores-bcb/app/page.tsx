import type { Metadata } from "next";
import { indicadores } from "@/lib/cadastro";

// Until the Chat with Data home opens (#75), the root shows the same page as /indicadores.
export { default } from "./indicadores/page";

export const metadata: Metadata = { title: indicadores.nome, description: indicadores.descricao };
