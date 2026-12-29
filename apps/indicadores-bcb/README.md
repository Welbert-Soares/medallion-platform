# Chat with Data (Databricks App `indicadores-bcb`)

Next.js + Tailwind app: the Chat with Data site, with a home and one page per Genie Agent. The folder and the app
keep their first name because Vercel points at the folder and renaming the app would recreate it.

`/` is the home: an opening that takes a number out of an agent's answer, the tour of that number from the source to
the answer, a card per agent, the platform's numbers.
`/indicadores` has KPIs and charts of the Banco Central indicators (meta Selic, IPCA, dólar PTAX)
followed by a chat with the Genie Agent "Indicadores do Banco Central" (`genie/indicadores_bcb.geniespace.json`).
`/alan-turing` tells Alan Turing's life, ideas, people and legacy from Wikidata, followed by a chat with "Converse
com Alan Turing" (`genie/historia_turing.geniespace.json`). `/home`, the home's address before it opened,
redirects to `/` (`next.config.ts`).

- Declared in `../../databricks.yml` (`resources.apps.app_indicadores_bcb`); the deploy workflow creates and
  starts it (`lifecycle.started`). Runtime command and env: `app.yaml`.
- Runs as the app's own service principal. Its resources grant it the SQL warehouse (`CAN_USE`), the
  two Genie Agents (`CAN_RUN`) and `SELECT` on the four BCB tables and the two Wikidata ones.
- KPIs use the same definitions as the agent's curation: IPCA 12 meses compounds the monthly IPCAs;
  juro real ex-post = (1 + Selic) / (1 + IPCA 12m) − 1.
- Server routes: `GET /api/indicadores` (three warehouse queries, cached 10 min), `GET /api/alan-turing`
  (Turing's facts and people from the two gold tables, already arranged as his page shows them: `lib/turing.ts` holds
  the rules for dates, language and repeated items; same cache, closed like his agent), `POST /api/chat/<agente>`
  (starts or continues a Genie conversation) and `GET /api/chat/<agente>/<conversa>/<mensagem>` (polled
  by the browser until the answer is ready, since Genie can take up to a minute).
- Agents live in one register, `lib/cadastro.ts`: address, texts, suggested questions, data origin, the
  environment variable with the Genie space id and `publico`. The server turns the agent into its space,
  so the id never comes from the browser. An unknown agent gets 404, and so does one with
  `publico: false` anywhere on Vercel (public site and previews, `lib/agentes.ts`); inside Databricks Apps
  the closed one still answers. The page of a closed agent and its shared image are refused the same way
  (`exigirDisponivel`). To close an open one, set `publico: false` and merge.
- The bar (`components/Barra.tsx`) shows one tab per agent that has `aba` in the register and is open to that
  site's visitors; an agent gets its `aba` together with its page. Each page, the home included, has its own title,
  description and shared image (`opengraph-image.tsx` beside the page, drawn at build time).
- The home (`app/page.tsx`) shows one card per agent that has a tab in the bar (texts in `cartao` of the
  register, drawing in `components/CartaoAgente.tsx`). Its numbers (`lib/numeros.ts`) come from the `metrics.json` the
  platform publishes on GitHub Pages, never from the warehouse, and the section is left out when the file is
  missing or more than 48 hours old. That section arrives after the page (`Suspense`) and its list of tables opens, so
  `components/CenaNumeros.tsx` has ScrollTrigger measure the page again each time.
- The home opens with a question to the agent and its answer (`components/Abertura.tsx`), then a sentence that leads to
  the tour (`components/Frase.tsx`). The question and the answer are a real pair, copied once into `lib/conversa.ts`,
  which the tour's last step also shows.
- The home's tour (`components/Tour.tsx`) follows the meta Selic of November 2026 from the source to the agent's
  answer. Its values, the chart's 83 months included, are a fixed copy of the real rows and of a real answer, with the
  date of the copy on the page: it never queries the warehouse or the agent. To renew it, pick a month whose IPCA is
  out and change every step, the chart (series, label and caption) and `lib/conversa.ts` (question, answer and date)
  together. The bronze and silver snippets repeat `stg_bronze_bcb__selic_meta` and `stg_silver_bcb__selic_meta`:
  change them when those models change.

## Adding an agent

Two pull requests, so the agent is tested before visitors reach it. The first one brings the agent, closed:

1. **Agent.** `genie/<name>.geniespace.json` with tables, instructions, example SQL and benchmarks, and its entry
   under `genie_spaces` in `databricks.yml`, with `CAN_RUN` for the two service principals the other agents list
   (the app and the public site). Only silver and gold tables.
2. **Access to the data.** Both service principals in the dbt `grants` of every table the agent reads, and each table
   (`SELECT`) and the space (`CAN_RUN`) in `resources.apps.app_indicadores_bcb.resources`. dbt applies its grants on
   the next Run, not on deploy.
3. **Space id.** An environment variable of its own in `app.yaml`, filled from the app resource of step 2.
4. **Register.** An entry in `lib/cadastro.ts`, added to `AGENTES`, with that variable in `espacoEnv`, `aba` and
   `publico: false`. The bar, the home's card, the chat, its limits and the shared link's text come from it.
5. **Page.** `app/<slug>/page.tsx` with the four parts every agent has: presentation, a visual of the data (the only
   one made to measure, with its own data route), `Chat` and `Origem`. Start from `app/alan-turing/`, and keep
   `exigirDisponivel` in the page, its metadata and its `opengraph-image.tsx`, and `agenteDisponivel` in the data route.
6. **Drawing of the card**, by address, in `components/CartaoAgente.tsx`. Without one, the card gets a plain band.

`tests/test_genie_spaces.py` (in the repository's root) fails when the agent lacks an access,
its app resource, its variable or its entry in the register (steps 1 to 4). After the deploy and
a Run, the agent answers inside Databricks Apps: ask it the benchmarks, the page's suggested questions and some
questions outside its data.

The second one opens it. First add the variable of step 3 to the Vercel project, with the space id; without it the
page opens but its chat answers with an error. Then set `publico: true` and merge.

## Look and motion

Same visual language as the portfolio (Welbert-Soares/welbert-soares-data-engineer): emerald `primary`
tokens, Geist (bundled by the `geist` package, so the build fetches no fonts), class-based dark mode with an
anti-flash script, GSAP for load and scroll reveals and the KPI count-up, Framer Motion (`LazyMotion` + `m.*`)
for the hover of the agent pages' cards (`y: -4`) and chat messages. Scroll: Lenis smooth scroll on desktop, a reading progress bar, hero parallax, a two-row facts
strip that slides with the scroll, chart cards entering from their side and charts that mount (and
draw) only when scrolled to (`components/AoVer.tsx`). The home tells its story in three scenes: the opening
(`components/Abertura.tsx`), the sentence (`components/Frase.tsx`) and the tour (`components/CenaTour.tsx`). In each the
screen holds still with `position: sticky`, never ScrollTrigger's pin (it jumps on phones when the browser's bar hides),
while the scroll runs it. Their layout uses the `cena:` variant (`app/globals.css`), whose condition must match
`CENA` in `lib/gsap.ts`; under "reduce motion", on screens shorter than 520 px or without JavaScript they are plain
sections, all complete. The number that grows is SVG text scaled by its `transform` attribute (CSS scaling blurs it), and
one green (`lib/cores.ts`) goes from it to the start of the tour, so the edges between the scenes don't show.
After the tour, the agents' cards arrive together and open with the scroll (`components/ListaAgentes.tsx`; on phones, or
with a single agent, each one rises), the bars and counts of the numbers grow (`components/CenaNumeros.tsx`, with the final
value always there for screen readers) and the two links rise (`components/ListaLinks.tsx`). GSAP moves the cards, so their
hover is CSS, on the element inside: the two never animate the same one. Lottie illustrations from LottieFiles live in
`public/animations/` (recolored, credits and license in its LICENSE.md) and play through
`components/Lottie.tsx` (light player, lazy, only on screen, or frame-by-frame with the scroll).
Everything stays static under "reduce motion". Chart colors live
in `app/globals.css` (`--chart-*`), checked for color blindness in both themes; the tour has colors of its own, by Layer
and the same in both themes, in `components/Tour.tsx`, and shares with the scenes before it the greens in `lib/cores.ts`.

## Local run

```bash
npm install
export DATABRICKS_HOST=https://<workspace> DATABRICKS_TOKEN=<PAT with sql + genie scopes>
export DATABRICKS_WAREHOUSE_ID=<warehouse id> GENIE_SPACE_ID=<space id> GENIE_SPACE_ID_TURING=<space id>
npm run dev
```

## Tests

`npm test` (Vitest, `tests/`) drives the server routes with an in-memory Databricks in place of the network
(`tests/fakes/databricks.ts`): right space per agent, unknown or closed agent refused, limits per agent, tabs of the bar,
Turing's data and page, the home's opening, cards, tour and numbers.
CI runs it with lint and build. `next build` leaves the
tests out, so building the app never needs Vitest; `npm run typecheck:tests` checks their types.

## Public site (Vercel)

Databricks Apps only serves signed-in workspace users, so the same code also runs as an open site
on Vercel. There it signs in as the service principal `site-indicadores-bcb`
(application id `16a27c15-82a8-4bdb-8ee8-42b8ac58f1f2`), which can only use the warehouse (through
the `users` group), run the Genie Agents (`genie_spaces.*.permissions` in `databricks.yml`) and read
their tables (dbt `grants` on the four BCB marts and the two Wikidata gold ones; USE CATALOG/SCHEMA in
`catalog_structure.yml`).

Setup, once:

1. Workspace → Settings → Identity and access → Service principals → `site-indicadores-bcb` →
   Secrets → Generate secret. Paste it straight into Vercel; never commit it or send it in chat.
2. Vercel → Add New → Project → this repository, **Root Directory** `apps/indicadores-bcb`
   (framework Next.js, default build). Environment variables:

   | Variable | Value |
   |---|---|
   | `DATABRICKS_HOST` | `https://dbc-b27007cb-ae01.cloud.databricks.com` |
   | `DATABRICKS_CLIENT_ID` | `16a27c15-82a8-4bdb-8ee8-42b8ac58f1f2` |
   | `DATABRICKS_CLIENT_SECRET` | the secret from step 1 (Sensitive) |
   | `DATABRICKS_WAREHOUSE_ID` | `12ca72db06431bb2` |
   | `GENIE_SPACE_ID` | `01f1f5b32dec14b08d53664be75320fc` |
   | `GENIE_SPACE_ID_TURING` | id of the "Converse com Alan Turing" agent (in its URL in the workspace) |
   | `NEXT_PUBLIC_SITE_PUBLICO` | `1` |

3. Optional, against bots: a Cloudflare Turnstile widget (mode *Invisible* or *Managed*, domain of
   the site) → `NEXT_PUBLIC_TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY`. Without them the chat
   relies on the limits below.

With `NEXT_PUBLIC_SITE_PUBLICO=1` (`lib/limites.ts`), each agent counted on its own:

- **Per visitor**: `LIMITE_POR_HORA` questions per IP per hour (default 5; in memory, so per instance).
- **Per day**: `LIMITE_CONVERSAS_DIA` new conversations (default 40), counted through the Genie API,
  so every instance shares the count without a database.
- **Per conversation**: `LIMITE_POR_CONVERSA` questions (default 5).
- The data routes send `s-maxage=3600`: Vercel's CDN serves one copy to everyone, so page views
  don't wake the warehouse. Only chat questions do (2X-Small serverless, auto-stop 10 min).

A question over a limit gets 429 with `limite` (title, what to do, when to come back), which the chat shows as
a notice instead of an error.

The Genie Conversation API also caps questions per minute per workspace; above it the chat shows the error.
