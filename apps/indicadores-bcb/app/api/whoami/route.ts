import { headers } from "next/headers";

// Databricks Apps forwards the signed-in user in these headers. Queries still run as the app.
export async function GET() {
  const h = await headers();
  return Response.json({
    email: h.get("x-forwarded-email") ?? h.get("x-forwarded-preferred-username"),
    usuario: h.get("x-forwarded-user"),
  });
}
