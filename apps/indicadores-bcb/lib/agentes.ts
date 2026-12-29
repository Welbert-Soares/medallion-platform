import { notFound } from "next/navigation";
import { AGENTES, type Agente } from "./cadastro";
import { sitePublico } from "./limites";

const disponiveis = AGENTES.filter((a) => a.publico || !sitePublico);

/** The agent at this address, or undefined when there is none or it is closed to this site's visitors. */
export function agenteDisponivel(slug: string): Agente | undefined {
  return disponiveis.find((a) => a.slug === slug);
}

/** Refuses the page (404) of an agent closed to this site's visitors. */
export function exigirDisponivel(agente: Agente) {
  if (!agenteDisponivel(agente.slug)) notFound();
}

export type Aba = { slug: string; nome: string; resumo: string };

/** Every agent with a page that this site's visitors can open: the home's cards. */
export const agentesComPagina = (): Agente[] => disponiveis.filter((a) => a.aba);

/** The bar's tabs: the same agents. */
export const abas = (): Aba[] => agentesComPagina().flatMap(({ slug, aba }) => (aba ? [{ slug, ...aba }] : []));

export const agenteNaoEncontrado = () => Response.json({ erro: "Agente não encontrado." }, { status: 404 });

/** Id of the agent's Genie space. Server only. */
export function espacoGenie(agente: Agente): string {
  const id = process.env[agente.espacoEnv];
  if (!id) throw new Error(`${agente.espacoEnv} não configurado`);
  return id;
}
