import { connection } from "next/server";
import { agenteDisponivel, agenteNaoEncontrado } from "@/lib/agentes";
import { CACHE_CDN } from "@/lib/cache";
import { turing } from "@/lib/cadastro";
import { carregarTuring } from "@/lib/turing";

export async function GET() {
  await connection(); // always at request time: the data lives in the workspace, not in the build
  if (!agenteDisponivel(turing.slug)) return agenteNaoEncontrado();
  try {
    return Response.json(await carregarTuring(), { headers: CACHE_CDN });
  } catch (e) {
    console.error("alan-turing:", e);
    return Response.json({ erro: e instanceof Error ? e.message : String(e) }, { status: 502 });
  }
}
