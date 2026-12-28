import { vi } from "vitest";

// In-memory Genie Conversation API, standing where the network would be (global fetch). Shapes follow
// https://docs.databricks.com/api/workspace/genie: only the fields the app reads.

const HOST = "https://workspace.teste";

type Conversa = { conversation_id: string; created_timestamp: number; mensagens: { id: string; content: string }[] };

export class FakeDatabricks {
  readonly espacos = new Map<string, Conversa[]>();
  chamadas = 0;

  constructor(...espacos: string[]) {
    for (const e of espacos) this.espacos.set(e, []);
    vi.stubEnv("DATABRICKS_HOST", HOST);
    vi.stubEnv("DATABRICKS_TOKEN", "token-de-teste");
    vi.stubGlobal("fetch", (url: string, init?: RequestInit) => this.responder(new URL(url), init));
  }

  /** Every question the space received, in order. */
  perguntas(espaco: string): string[] {
    return (this.espacos.get(espaco) ?? []).flatMap((c) => c.mensagens.map((m) => m.content));
  }

  private async responder(url: URL, init?: RequestInit): Promise<Response> {
    this.chamadas++;
    if (url.origin !== HOST) throw new Error(`Chamada fora do Databricks: ${url}`);
    const [, espaco, resto] = /^\/api\/2\.0\/genie\/spaces\/([^/]+)\/(.*)$/.exec(url.pathname) ?? [];
    const conversas = this.espacos.get(espaco);
    if (!conversas) return naoExiste(`Space ${espaco}`);
    const metodo = init?.method ?? "GET";
    const conteudo = init?.body ? (JSON.parse(String(init.body)) as { content: string }).content : "";

    if (metodo === "POST" && resto === "start-conversation") {
      const id = `${espaco}-c${conversas.length + 1}`;
      const mensagem = { id: `${id}-m1`, content: conteudo };
      conversas.push({ conversation_id: id, created_timestamp: Date.now(), mensagens: [mensagem] });
      return Response.json({ conversation_id: id, message_id: mensagem.id });
    }
    if (metodo === "GET" && resto === "conversations") {
      return Response.json({
        conversations: [...conversas].reverse().map(({ conversation_id, created_timestamp }) => ({ conversation_id, created_timestamp })),
      });
    }
    const [, idConversa, idMensagem] = /^conversations\/([^/]+)\/messages(?:\/([^/]+))?$/.exec(resto) ?? [];
    const conversa = conversas.find((c) => c.conversation_id === idConversa);
    if (!conversa) return naoExiste(`Conversation ${idConversa}`);
    if (metodo === "POST") {
      const mensagem = { id: `${idConversa}-m${conversa.mensagens.length + 1}`, content: conteudo };
      conversa.mensagens.push(mensagem);
      return Response.json({ id: mensagem.id, conversation_id: idConversa, status: "SUBMITTED" });
    }
    if (!idMensagem) return Response.json({ messages: conversa.mensagens });
    const mensagem = conversa.mensagens.find((m) => m.id === idMensagem);
    if (!mensagem) return naoExiste(`Message ${idMensagem}`);
    return Response.json({
      id: mensagem.id, conversation_id: idConversa, status: "COMPLETED",
      attachments: [{ text: { content: `${espaco} respondeu: ${mensagem.content}` } }],
    });
  }
}

const naoExiste = (o_que: string) =>
  Response.json({ error_code: "RESOURCE_DOES_NOT_EXIST", message: `${o_que} does not exist.` }, { status: 404 });
