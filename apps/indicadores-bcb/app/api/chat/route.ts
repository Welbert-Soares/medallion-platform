import { perguntar } from "@/lib/genie";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as { pergunta?: unknown; conversationId?: unknown };
  const pergunta = typeof body.pergunta === "string" ? body.pergunta.trim() : "";
  if (!pergunta) return Response.json({ erro: "Escreva uma pergunta." }, { status: 400 });
  if (pergunta.length > 1000) return Response.json({ erro: "Pergunta longa demais (máx. 1000 caracteres)." }, { status: 400 });
  const conversationId = typeof body.conversationId === "string" ? body.conversationId : undefined;
  try {
    return Response.json(await perguntar(pergunta, conversationId));
  } catch (e) {
    console.error("chat:", e);
    return Response.json({ erro: e instanceof Error ? e.message : String(e) }, { status: 502 });
  }
}
