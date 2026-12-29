import { renderToReadableStream } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

// /alan-turing as the server answers it, with the real register. The facts come later, from GET /api/alan-turing
// (tests/turing.test.ts); here is what stands without them, and who may open the page.

beforeEach(() => {
  vi.resetModules();
  vi.stubEnv("NEXT_PUBLIC_SITE_PUBLICO", "");
  vi.stubEnv("VERCEL", "");
});

async function abrir() {
  const { default: Pagina } = await import("@/app/alan-turing/page");
  const stream = await renderToReadableStream(Pagina());
  await stream.allReady;
  const html = await new Response(stream).text();
  return { html, texto: html.replace(/<script.*?<\/script>/g, "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ") };
}

describe.each([
  ["dentro do Databricks Apps", ""],
  ["no site público", "1"],
])("%s", (_onde, publico) => {
  beforeEach(() => vi.stubEnv("NEXT_PUBLIC_SITE_PUBLICO", publico));

  it("abre com o aviso, o chat na voz do Turing e a origem dos dados", async () => {
    const { html, texto } = await abrir();

    expect(texto).toContain("Não são falas reais de Turing.");
    expect(texto).toMatch(/Converse com Turing/);
    expect(texto).toContain("Quem foi seu orientador?");
    expect(texto).toContain("consulta o Wikidata");
    expect(html).toContain('href="https://www.wikidata.org/wiki/Q7251"');
  });

  it("abre os outros sites em nova aba e mantém a navegação interna na mesma", async () => {
    const links = (await abrir()).html.match(/<a [^>]*>/g) ?? [];
    const externos = links.filter((a) => a.includes('href="http'));

    expect(externos).toHaveLength(2);
    for (const a of links) expect(a.includes('target="_blank"')).toBe(externos.includes(a));
  });

  it("tem a própria aba, marcada como a página atual", async () => {
    expect((await abrir()).html).toMatch(/<a [^>]*aria-current="page"[^>]*href="\/alan-turing"|<a [^>]*href="\/alan-turing"[^>]*aria-current="page"/);
  });

  it("tem título, descrição e endereço próprios", async () => {
    const { generateMetadata } = await import("@/app/alan-turing/page");

    expect(generateMetadata()).toMatchObject({
      title: "Alan Turing",
      description: expect.stringContaining("pai da computação"),
      alternates: { canonical: "/alan-turing" },
      openGraph: { title: "Alan Turing", url: "/alan-turing" },
    });
  });
});

describe.each([
  ["no site público", "NEXT_PUBLIC_SITE_PUBLICO"],
  ["em qualquer ambiente da Vercel", "VERCEL"],
])("com o agente fechado, %s", (_onde, variavel) => {
  beforeEach(async () => {
    vi.stubEnv(variavel, "1");
    Object.assign((await import("@/lib/cadastro")).turing, { publico: false });
  });
  const recusa = expect.objectContaining({ digest: "NEXT_HTTP_ERROR_FALLBACK;404" });

  it("a página, os metadados e a imagem são recusados", async () => {
    const pagina = await import("@/app/alan-turing/page");
    const { default: Imagem } = await import("@/app/alan-turing/opengraph-image");

    expect(() => pagina.default()).toThrow(recusa);
    expect(() => pagina.generateMetadata()).toThrow(recusa);
    await expect((async () => Imagem())()).rejects.toEqual(recusa);
  });

  it("a página de indicadores não tem a aba dele", async () => {
    const { default: Pagina } = await import("@/app/indicadores/page");
    const stream = await renderToReadableStream(Pagina());
    await stream.allReady;

    expect(await new Response(stream).text()).not.toMatch(/turing/i);
  });
});
