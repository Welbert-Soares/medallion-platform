import { agenteDisponivel, agenteNaoEncontrado, espacoGenie } from "@/lib/agentes";
import { resposta } from "@/lib/genie";

export async function GET(_request: Request, ctx: RouteContext<"/api/chat/[agente]/[conversationId]/[messageId]">) {
  const { agente: slug, conversationId, messageId } = await ctx.params;
  const agente = agenteDisponivel(slug);
  if (!agente) return agenteNaoEncontrado();
  try {
    return Response.json(await resposta(espacoGenie(agente), conversationId, messageId));
  } catch (e) {
    console.error("chat poll:", e);
    return Response.json({ erro: e instanceof Error ? e.message : String(e) }, { status: 502 });
  }
}
