// Databricks REST access as the app's own identity.
// In Databricks Apps the platform injects DATABRICKS_HOST, DATABRICKS_CLIENT_ID and
// DATABRICKS_CLIENT_SECRET (the app's service principal): we exchange them for an OAuth token.
// Locally, DATABRICKS_HOST + DATABRICKS_TOKEN (a PAT) work instead.

type CachedToken = { value: string; expiresAt: number };
let cached: CachedToken | null = null;

export function workspaceHost(): string {
  const raw = process.env.DATABRICKS_HOST;
  if (!raw) throw new Error("DATABRICKS_HOST não configurado");
  const host = raw.startsWith("http") ? raw : `https://${raw}`;
  return host.replace(/\/+$/, "");
}

async function accessToken(): Promise<string> {
  if (process.env.DATABRICKS_TOKEN) return process.env.DATABRICKS_TOKEN;
  if (cached && cached.expiresAt > Date.now() + 60_000) return cached.value;

  const clientId = process.env.DATABRICKS_CLIENT_ID;
  const clientSecret = process.env.DATABRICKS_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    throw new Error("Sem credenciais: defina DATABRICKS_TOKEN ou DATABRICKS_CLIENT_ID/SECRET");
  }
  const res = await fetch(`${workspaceHost()}/oidc/v1/token`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString("base64")}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({ grant_type: "client_credentials", scope: "all-apis" }),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Falha ao obter token OAuth (${res.status})`);
  const body = (await res.json()) as { access_token: string; expires_in: number };
  cached = { value: body.access_token, expiresAt: Date.now() + body.expires_in * 1000 };
  return cached.value;
}

export class DatabricksError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

export async function databricks<T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  const res = await fetch(`${workspaceHost()}${path}`, {
    method: init.method ?? "GET",
    headers: {
      Authorization: `Bearer ${await accessToken()}`,
      "Content-Type": "application/json",
    },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
    cache: "no-store",
  });
  const text = await res.text();
  if (!res.ok) {
    let message = text;
    try {
      message = (JSON.parse(text) as { message?: string }).message ?? text;
    } catch {}
    throw new DatabricksError(`Databricks ${res.status}: ${message.slice(0, 300)}`, res.status);
  }
  return JSON.parse(text) as T;
}
