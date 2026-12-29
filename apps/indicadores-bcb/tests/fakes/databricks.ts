import { vi } from "vitest";

// In-memory Databricks, standing where the network would be (global fetch): the Genie Conversation API
// and the SQL Statement Execution API over tables the test fills. Shapes follow
// https://docs.databricks.com/api/workspace/genie and .../statementexecution: only the fields the app reads.

const HOST = "https://workspace.teste";

type Conversa = { conversation_id: string; created_timestamp: number; mensagens: { id: string; content: string }[] };

export type Linha = Record<string, string | number | null>;

export class FakeDatabricks {
  readonly espacos = new Map<string, Conversa[]>();
  /** Rows by full table name. Every row of a table has the same columns. */
  readonly tabelas = new Map<string, Linha[]>();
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

  /** Runs `SELECT columns FROM table [WHERE column = 'text'] [ORDER BY ...]`; the order is left to the warehouse. */
  private executar(sql: string) {
    const falha = (message: string) => ({ statement_id: "s1", status: { state: "FAILED", error: { message } } });
    const partes = /^\s*SELECT\s+([\w\s,]+?)\s+FROM\s+([\w.]+)(?:\s+WHERE\s+(\w+)\s*=\s*'([^']*)')?(?:\s+ORDER BY\s+[\w\s,]+)?\s*$/i.exec(sql);
    if (!partes) return falha(`PARSE_SYNTAX_ERROR: ${sql}`);
    const [, lista, tabela, filtro, valor] = partes;
    const linhas = this.tabelas.get(tabela);
    if (!linhas) return falha(`TABLE_OR_VIEW_NOT_FOUND: ${tabela}`);
    const colunas = lista.split(",").map((c) => c.trim());
    const desconhecida = [...colunas, ...(filtro ? [filtro] : [])].find((c) => linhas.some((l) => !(c in l)));
    if (desconhecida) return falha(`UNRESOLVED_COLUMN: ${desconhecida}`);
    // JSON_ARRAY: every value comes as text, whatever the column type.
    return {
      statement_id: "s1",
      status: { state: "SUCCEEDED" },
      manifest: {
        schema: { columns: colunas.map((name) => ({ name, type_name: linhas.some((l) => typeof l[name] === "number") ? "INT" : "STRING" })) },
      },
      result: {
        data_array: linhas
          .filter((l) => !filtro || l[filtro] === valor)
          .map((l) => colunas.map((c) => (l[c] === null ? null : String(l[c])))),
      },
    };
  }

  private async responder(url: URL, init?: RequestInit): Promise<Response> {
    this.chamadas++;
    if (url.origin !== HOST) throw new Error(`Chamada fora do Databricks: ${url}`);
    if (url.pathname === "/api/2.0/sql/statements") {
      return Response.json(this.executar((JSON.parse(String(init?.body)) as { statement: string }).statement));
    }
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

const naoExiste = (oQue: string) =>
  Response.json({ error_code: "RESOURCE_DOES_NOT_EXIST", message: `${oQue} does not exist.` }, { status: 404 });
