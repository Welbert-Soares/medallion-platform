// The register of agents: the one place that describes each Genie Agent the app offers. A new agent
// starts here: the chat routes find it by address and the pages take their texts from it.

/** What identifies a page: its address (`/<slug>`), its title and its description, also shown by the shared link. */
export type Pagina = Pick<Agente, "slug" | "nome" | "descricao">;

export type Agente = {
  /** Address of the agent: its page is `/<slug>` and its chat routes are `/api/chat/<slug>`. */
  slug: string;
  nome: string;
  /** Its tab in the bar: a short name and, in the phone's list, one line about it. Leave it out while the agent has no page. */
  aba?: { nome: string; resumo: string };
  /**
   * Its card on the home: what it answers, a question to try and the link's text. `balao` is the same question
   * for the home's shared image, where it has to name the agent.
   */
  cartao: { texto: string; pergunta: string; balao?: string; link: string };
  /** Short description, for people outside the field; also the text of the shared link. */
  descricao: string;
  /** Questions offered as buttons before the first message. */
  sugestoes: string[];
  /** Example question shown inside the empty text field. */
  exemplo: string;
  /** How the page's chat introduces itself. */
  chat: {
    /** Title: `destaque` is the part in green. */
    titulo: { antes: string; destaque: string };
    texto: string;
    /** Under every answer. */
    aviso: string;
    /** Added to the notice of a question refused by a limit: what still works. */
    continua: string;
  };
  /** Where the data comes from, as one sentence: opens the page's "De onde vêm os dados". */
  origem: string;
  /** Environment variable holding the id of the agent's Genie space. The id never reaches the browser. */
  espacoEnv: string;
  /** false: answers only inside Databricks Apps, and Vercel (site and previews) behaves as if it did not exist. */
  publico: boolean;
};

/** The site's root. It is not an agent, so it stays out of AGENTES. */
export const home: Pagina = {
  slug: "",
  nome: "Chat with Data",
  descricao: "Converse com dados públicos em português e veja a consulta que gerou cada resposta",
};

export const indicadores: Agente = {
  slug: "indicadores",
  nome: "Indicadores do Banco Central",
  aba: { nome: "Indicadores", resumo: "Selic, IPCA e dólar desde 2020" },
  cartao: {
    texto: "Responde sobre a taxa Selic, a inflação e o dólar desde 2020. A página também traz gráficos para explorar.",
    pergunta: "Quando o Copom mudou a Selic pela última vez?",
    link: "Abrir os indicadores",
  },
  descricao: "Selic, IPCA e dólar PTAX com um agente para perguntas em português",
  sugestoes: [
    "Qual foi a inflação acumulada em cada ano?",
    "Quando o Copom mudou a Selic pela última vez?",
    "Qual é o juro real nos últimos 12 meses?",
    "Em quais meses o dólar mais subiu?",
  ],
  exemplo: "qual foi a Selic média em 2023?",
  chat: {
    titulo: { antes: "Pergunte ao", destaque: "agente" },
    texto: "O agente “Indicadores do Banco Central” responde em português consultando as mesmas tabelas do painel.",
    aviso: "Resposta gerada por IA a partir dos dados do painel. Confira os números antes de usar.",
    continua: "O painel continua disponível.",
  },
  origem: "Todo dia, às 6h, a plataforma Medallion busca estas séries na API do Banco Central e as trata no Databricks.",
  espacoEnv: "GENIE_SPACE_ID",
  publico: true,
};

export const turing: Agente = {
  slug: "alan-turing",
  nome: "Alan Turing",
  aba: { nome: "Alan Turing", resumo: "A vida e as ideias dele, com dados do Wikidata" },
  cartao: {
    texto: "Conta a vida, as ideias e as pessoas ligadas ao pai da computação. É um agente que fala como ele, com dados do Wikidata: não são falas reais.",
    pergunta: "Quais foram suas principais ideias?",
    balao: "Turing, quais foram suas principais ideias?",
    link: "Conversar com Turing",
  },
  descricao: "O pai da computação conta a própria vida, em um agente que responde a partir do Wikidata",
  sugestoes: [
    "Onde você estudou?",
    "Quem foi seu orientador?",
    "Quais foram suas principais ideias?",
    "O que leva o seu nome hoje?",
  ],
  exemplo: "o que você fez durante a guerra?",
  chat: {
    titulo: { antes: "Converse com", destaque: "Turing" },
    texto: "O agente responde em português, na voz de Turing, com os mesmos fatos desta página. Não são falas reais dele.",
    aviso: "Resposta gerada por IA a partir do Wikidata. Não é uma fala real de Turing.",
    continua: "A página continua disponível.",
  },
  origem:
    "Todo dia, às 6h, a plataforma Medallion consulta o Wikidata e trata os dados no Databricks. O Wikidata é aberto e escrito por voluntários, então pode ter lacunas e erros. Quando a descrição não existe em português, mostramos só o nome.",
  espacoEnv: "GENIE_SPACE_ID_TURING",
  publico: true,
};

export const AGENTES: Agente[] = [indicadores, turing];
