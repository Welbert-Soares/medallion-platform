import { connection } from "next/server";
import { carregarIndicadores } from "@/lib/indicadores";

export async function GET() {
  await connection(); // always at request time: the data lives in the workspace, not in the build
  try {
    return Response.json(await carregarIndicadores());
  } catch (e) {
    console.error("indicadores:", e);
    return Response.json({ erro: e instanceof Error ? e.message : String(e) }, { status: 502 });
  }
}
