// The register of agents: the one place that describes each Genie Agent the app offers. A new agent
// starts here: the chat routes find it by address and the pages take their texts from it.

export type Agente = {
  /** Address of the agent: its page is `/<slug>` and its chat routes are `/api/chat/<slug>`. */
  slug: string;
  nome: string;
  /** Its tab in the bar: a short name and, in the phone's list, one line about it. Leave it out while the agent has no page. */
  aba?: { nome: string; resumo: string };
  /** Short description, for people outside the field; also the text of the shared link. */
  descricao: string;
  /** Questions offered as buttons before the first message. */
  sugestoes: string[];
  /** Example question shown inside the empty text field. */
  exemplo: string;
  /** Where the data comes from, as one sentence: opens the page's "De onde vêm os dados". */
  origem: string;
  /** Environment variable holding the id of the agent's Genie space. The id never reaches the browser. */
  espacoEnv: string;
  /** false: answers only inside Databricks Apps, and Vercel (site and previews) behaves as if it did not exist. */
  publico: boolean;
};

export const indicadores: Agente = {
  slug: "indicadores",
  nome: "Indicadores do Banco Central",
  aba: { nome: "Indicadores", resumo: "Selic, IPCA e dólar desde 2020" },
  descricao: "Selic, IPCA e dólar PTAX com um agente para perguntas em português",
  sugestoes: [
    "Qual foi a inflação acumulada em cada ano?",
    "Quando o Copom mudou a Selic pela última vez?",
    "Qual é o juro real nos últimos 12 meses?",
    "Em quais meses o dólar mais subiu?",
  ],
  exemplo: "qual foi a Selic média em 2023?",
  origem: "Todo dia, às 6h, a plataforma Medallion busca estas séries na API do Banco Central e as trata no Databricks.",
  espacoEnv: "GENIE_SPACE_ID",
  publico: true,
};

export const turing: Agente = {
  slug: "alan-turing",
  nome: "Alan Turing",
  descricao: "O pai da computação conta a própria vida, em um agente que responde a partir do Wikidata",
  sugestoes: [
    "Onde você estudou?",
    "Quem foi seu orientador?",
    "Quais foram suas principais ideias?",
    "O que leva o seu nome hoje?",
  ],
  exemplo: "o que você fez durante a guerra?",
  origem: "Fatos do Wikidata, consultados todo dia pela plataforma Medallion na Databricks.",
  espacoEnv: "GENIE_SPACE_ID_TURING",
  publico: false,
};

export const AGENTES: Agente[] = [indicadores, turing];
