import { resposta } from "@/lib/genie";

export async function GET(_request: Request, ctx: RouteContext<"/api/chat/[conversationId]/[messageId]">) {
  const { conversationId, messageId } = await ctx.params;
  try {
    return Response.json(await resposta(conversationId, messageId));
  } catch (e) {
    console.error("chat poll:", e);
    return Response.json({ erro: e instanceof Error ? e.message : String(e) }, { status: 502 });
  }
}
