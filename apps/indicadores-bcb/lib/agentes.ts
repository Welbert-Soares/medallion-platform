import { AGENTES, type Agente } from "./cadastro";
import { sitePublico } from "./limites";

const disponiveis = AGENTES.filter((a) => a.publico || !sitePublico);

/** The agent at this address, or undefined when there is none or it is closed to this site's visitors. */
export function agenteDisponivel(slug: string): Agente | undefined {
  return disponiveis.find((a) => a.slug === slug);
}

export type Aba = { slug: string; nome: string; resumo: string };

/** The bar's tabs: every agent with a page that this site's visitors can open. */
export const abas = (): Aba[] => disponiveis.flatMap(({ slug, aba }) => (aba ? [{ slug, ...aba }] : []));

export const agenteNaoEncontrado = () => Response.json({ erro: "Agente não encontrado." }, { status: 404 });

/** Id of the agent's Genie space. Server only. */
export function espacoGenie(agente: Agente): string {
  const id = process.env[agente.espacoEnv];
  if (!id) throw new Error(`${agente.espacoEnv} não configurado`);
  return id;
}
