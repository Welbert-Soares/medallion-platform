import { perguntar, spaceId } from "@/lib/genie";
import { LimiteExcedido, verificarLimites, visitante } from "@/lib/limites";
import { humano } from "@/lib/turnstile";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as { pergunta?: unknown; conversationId?: unknown; turnstile?: unknown };
  const pergunta = typeof body.pergunta === "string" ? body.pergunta.trim() : "";
  if (!pergunta) return Response.json({ erro: "Escreva uma pergunta." }, { status: 400 });
  if (pergunta.length > 1000) return Response.json({ erro: "Pergunta longa demais (máx. 1000 caracteres)." }, { status: 400 });
  const conversationId = typeof body.conversationId === "string" ? body.conversationId : undefined;
  try {
    if (!(await humano(body.turnstile, visitante(request)))) {
      return Response.json({ erro: "Não conseguimos confirmar que você não é um robô. Recarregue a página e tente de novo." }, { status: 403 });
    }
    await verificarLimites(request, spaceId(), conversationId);
    return Response.json(await perguntar(pergunta, conversationId));
  } catch (e) {
    if (e instanceof LimiteExcedido) return Response.json({ erro: e.message }, { status: 429 });
    console.error("chat:", e);
    return Response.json({ erro: e instanceof Error ? e.message : String(e) }, { status: 502 });
  }
}
