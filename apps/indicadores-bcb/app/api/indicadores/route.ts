import { connection } from "next/server";
import { CACHE_CDN } from "@/lib/cache";
import { carregarIndicadores } from "@/lib/indicadores";

export async function GET() {
  await connection(); // always at request time: the data lives in the workspace, not in the build
  try {
    return Response.json(await carregarIndicadores(), { headers: CACHE_CDN });
  } catch (e) {
    console.error("indicadores:", e);
    return Response.json({ erro: e instanceof Error ? e.message : String(e) }, { status: 502 });
  }
}
