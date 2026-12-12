import { connection } from "next/server";
import { carregarIndicadores } from "@/lib/indicadores";

export async function GET() {
  await connection(); // always at request time: the data lives in the workspace, not in the build
  try {
    // On the public site (Vercel) the CDN serves one copy to every visitor, so page views don't wake
    // the warehouse; the data only changes once a day. Databricks Apps has no CDN and ignores it.
    return Response.json(await carregarIndicadores(), {
      headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=21600" },
    });
  } catch (e) {
    console.error("indicadores:", e);
    return Response.json({ erro: e instanceof Error ? e.message : String(e) }, { status: 502 });
  }
}
