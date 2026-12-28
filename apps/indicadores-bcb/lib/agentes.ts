import { AGENTES, type Agente } from "./cadastro";
import { sitePublico } from "./limites";

/** The agent at this address, or undefined when there is none or it is closed to this site's visitors. */
export function agenteDisponivel(slug: string): Agente | undefined {
  return AGENTES.find((a) => a.slug === slug && (a.publico || !sitePublico));
}

export const agenteNaoEncontrado = () => Response.json({ erro: "Agente não encontrado." }, { status: 404 });

/** Id of the agent's Genie space. Server only. */
export function espacoGenie(agente: Agente): string {
  const id = process.env[agente.espacoEnv];
  if (!id) throw new Error(`${agente.espacoEnv} não configurado`);
  return id;
}
