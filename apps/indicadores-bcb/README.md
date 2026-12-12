# indicadores-bcb (Databricks App)

Next.js + Tailwind app: KPIs and charts of the Banco Central indicators (meta Selic, IPCA, dólar PTAX)
followed by a chat with the Genie Agent "Indicadores do Banco Central" (`genie/indicadores_bcb.geniespace.json`).

- Declared in `../../databricks.yml` (`resources.apps.app_indicadores_bcb`); the deploy workflow creates and
  starts it (`lifecycle.started`). Runtime command and env: `app.yaml`.
- Runs as the app's own service principal. Its resources grant it the SQL warehouse (`CAN_USE`), the
  Genie Agent (`CAN_RUN`) and `SELECT` on the four BCB tables.
- KPIs use the same definitions as the agent's curation: IPCA 12 meses compounds the monthly IPCAs;
  juro real ex-post = (1 + Selic) / (1 + IPCA 12m) − 1.
- Server routes: `GET /api/indicadores` (three warehouse queries, cached 10 min), `POST /api/chat`
  (starts or continues a Genie conversation) and `GET /api/chat/<conversa>/<mensagem>` (polled by the
  browser until the answer is ready, since Genie can take up to a minute).

## Look and motion

Same visual language as the portfolio (Welbert-Soares/welbert-soares-data-engineer): emerald `primary`
tokens, Geist (bundled by the `geist` package, so the build fetches no fonts), class-based dark mode with an
anti-flash script, GSAP for load and scroll reveals and the KPI count-up, Framer Motion (`LazyMotion` + `m.*`)
for card hover (`y: -4`) and chat messages. Scroll: Lenis smooth scroll on desktop, a reading progress bar, hero parallax, a two-row facts
strip that slides with the scroll, chart cards entering from their side and charts that mount (and
draw) only when scrolled to (`components/AoVer.tsx`). Lottie illustrations from LottieFiles live in
`public/animations/` (recolored, credits and license in its LICENSE.md) and play through
`components/Lottie.tsx` (light player, lazy, only on screen, or frame-by-frame with the scroll).
Everything stays static under "reduce motion". Chart colors live
in `app/globals.css` (`--chart-*`), checked for color blindness in both themes.

## Local run

```bash
npm install
export DATABRICKS_HOST=https://<workspace> DATABRICKS_TOKEN=<PAT with sql + genie scopes>
export DATABRICKS_WAREHOUSE_ID=<warehouse id> GENIE_SPACE_ID=<space id>
npm run dev
```
