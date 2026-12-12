// Optional Cloudflare Turnstile check for the public site: it runs only when both
// NEXT_PUBLIC_TURNSTILE_SITE_KEY (browser) and TURNSTILE_SECRET_KEY (server) are set.

export const turnstileAtivo = Boolean(process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY && process.env.TURNSTILE_SECRET_KEY);

export async function humano(token: unknown, ip: string): Promise<boolean> {
  if (!turnstileAtivo) return true;
  if (typeof token !== "string" || !token) return false;
  const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    body: new URLSearchParams({ secret: process.env.TURNSTILE_SECRET_KEY ?? "", response: token, remoteip: ip }),
    cache: "no-store",
  });
  if (!res.ok) return false;
  return ((await res.json()) as { success?: boolean }).success === true;
}
