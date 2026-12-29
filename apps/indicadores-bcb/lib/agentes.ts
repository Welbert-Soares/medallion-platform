import { AGENTES, type Agente } from "./cadastro";
import { sitePublico } from "./limites";

// Anything on Vercel is open to visitors, previews included. Vercel sets VERCEL=1 by itself, so a closed
// agent stays closed even in an environment where NEXT_PUBLIC_SITE_PUBLICO was forgotten.
const aberto = sitePublico || process.env.VERCEL === "1";

/** The agent at this address, or undefined when there is none or it is closed to this site's visitors. */
export function agenteDisponivel(slug: string): Agente | undefined {
  return AGENTES.find((a) => a.slug === slug && (a.publico || !aberto));
}

export const agenteNaoEncontrado = () => Response.json({ erro: "Agente não encontrado." }, { status: 404 });

/** Id of the agent's Genie space. Server only. */
export function espacoGenie(agente: Agente): string {
  const id = process.env[agente.espacoEnv];
  if (!id) throw new Error(`${agente.espacoEnv} não configurado`);
  return id;
}
