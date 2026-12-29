"use client";

import { useMemo, useRef, useState } from "react";
import { m } from "framer-motion";
import { FaBalanceScale, FaChartLine, FaDollarSign, FaLandmark } from "react-icons/fa";
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import type { Indicadores } from "@/lib/indicadores";
import { cardHover } from "@/lib/animacoes";
import { data, mesAno, mesCurto, num, pct, pp, reais, variacao } from "@/lib/formato";
import { MOTION, animarAbertura, animarTitulos, gsap, reveal, useGSAP } from "@/lib/gsap";
import { useDados } from "@/lib/useDados";
import { useFicarNoChat } from "@/lib/useFicarNoChat";
import { AoVer } from "./AoVer";
import { ErroDados } from "./ErroDados";
import { Faixa } from "./Faixa";
import { Kpi, KpiCarregando } from "./Kpi";
import { Lottie } from "./Lottie";
import { Titulo } from "./Titulo";

type Periodo = "12m" | "36m" | "tudo";
const PERIODOS: { id: Periodo; rotulo: string; meses: number | null }[] = [
  { id: "12m", rotulo: "1 ano", meses: 12 },
  { id: "36m", rotulo: "3 anos", meses: 36 },
  { id: "tudo", rotulo: "Desde 2020", meses: null },
];

const EIXO = { fontSize: 12, fill: "var(--chart-axis)" };
const TOOLTIP = {
  contentStyle: {
    background: "var(--chart-surface)",
    border: "1px solid var(--chart-grid)",
    borderRadius: 8,
    fontSize: 12,
  },
  labelStyle: { color: "var(--chart-axis)", marginBottom: 4 },
  itemStyle: { color: "inherit" },
};

/** Names a line at its last point (direct label), so identity is never color alone. */
function rotuloFinal(total: number, texto: string, cor: string) {
  function Rotulo(props: { index?: number; x?: number | string; y?: number | string }) {
    if (props.index !== total - 1) return null;
    return (
      <text x={Number(props.x) - 4} y={Number(props.y) - 10} textAnchor="end" fontSize={12} fontWeight={600} fill={cor}>
        {texto}
      </text>
    );
  }
  return Rotulo;
}

export function Painel() {
  const { dados, falha, tentarDeNovo } = useDados<Indicadores>("/api/indicadores");
  const [periodo, setPeriodo] = useState<Periodo>("36m");
  const raiz = useRef<HTMLElement>(null);

  useFicarNoChat(dados ?? falha);
  useGSAP(() => animarAbertura(raiz.current!), { scope: raiz });

  // KPI cards and chart cards rise in as they enter the screen, once the data is there.
  const carregado = dados !== null;
  useGSAP(
    () => {
      if (!carregado) return;
      gsap.matchMedia().add(MOTION, () => {
        raiz.current!.querySelectorAll<HTMLElement>("[data-grupo]").forEach((grupo) => {
          reveal(grupo.querySelectorAll("[data-reveal]"), grupo);
        });
        // Chart cards come in from the side they sit on, each with its own trigger.
        raiz.current!.querySelectorAll<HTMLElement>("[data-lado]").forEach((el) => {
          const x = el.dataset.lado === "esquerda" ? -80 : el.dataset.lado === "direita" ? 80 : 0;
          gsap.fromTo(
            el,
            { opacity: 0, x, y: x === 0 ? 60 : 0 },
            { opacity: 1, x: 0, y: 0, duration: 1, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 85%", once: true } },
          );
        });
        animarTitulos(raiz.current!);
      });
    },
    { scope: raiz, dependencies: [carregado] },
  );

  const recorte = useMemo(() => {
    if (!dados) return null;
    const meses = PERIODOS.find((p) => p.id === periodo)?.meses ?? null;
    const mensal = meses ? dados.mensal.slice(-meses) : dados.mensal;
    const inicio = mensal[0]?.mes ?? "";
    const dolar = dados.dolarDiario.filter((d) => d.data >= inicio);
    return { mensal, dolar };
  }, [dados, periodo]);

  const ultimoIpca = dados ? [...dados.mensal].reverse().find((x) => x.ipca_12m !== null) : undefined;

  return (
    // Clip: on phones, the cards waiting to slide in from the right would give the page a horizontal scroll.
    <section ref={raiz} id="painel" aria-label="Indicadores" className="overflow-x-clip">
      <div data-hero-palco className="relative overflow-hidden bg-gradient-to-br from-primary/5 to-primary/10 pb-16 pt-10 dark:from-primary/10 dark:to-primary/5">
        <div data-brilho="a" aria-hidden="true" className="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-primary/20 blur-3xl" />
        <div data-brilho="b" aria-hidden="true" className="pointer-events-none absolute -right-16 top-40 h-72 w-72 rounded-full bg-gold/20 blur-3xl" />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-10 grid items-center gap-8 md:grid-cols-[3fr_2fr]">
            <div data-hero-texto>
              <p data-hero className="mb-3 text-sm font-semibold uppercase tracking-widest text-primary">
                Plataforma Medallion · camadas silver e gold
              </p>
              <h1 data-hero className="text-4xl font-bold tracking-tight md:text-6xl">
                Indicadores do <span className="text-primary">Banco Central</span>
              </h1>
              <p data-hero className="mt-4 max-w-2xl text-lg text-gray-600 dark:text-gray-300">
                Meta Selic, IPCA e dólar PTAX desde 2020, com um agente que responde perguntas sobre os mesmos dados.
              </p>
              <div data-hero className="mt-5 flex flex-wrap gap-2 text-xs">
                <Selo cor="bg-gold" texto={`IPCA até ${ultimoIpca ? mesAno(ultimoIpca.mes) : "…"}`} />
                <Selo cor="bg-silver" texto={`Selic e dólar até ${dados ? data(dados.atual.selic_data) : "…"}`} />
                <Selo cor="bg-primary" texto="Atualizado todo dia às 6h" />
              </div>
              <a
                data-hero
                href="#chat"
                className="mt-7 inline-flex items-center gap-2 rounded-md bg-primary-strong px-5 py-2.5 text-sm font-medium text-white transition-colors duration-200 hover:bg-primary-stronger"
              >
                Perguntar ao agente <span aria-hidden="true">→</span>
              </a>
            </div>
            <div data-hero-arte className="order-first md:order-none">
              <Lottie src="/animations/grafico-crescendo.json" className="-mb-4 aspect-square w-full max-w-[9rem] md:mx-auto md:mb-0 md:max-w-sm" />
            </div>
          </div>

          {falha ? (
            <ErroDados titulo="Não foi possível carregar os indicadores." mensagem={falha.mensagem} onTentar={tentarDeNovo} />
          ) : !dados ? (
            <div className="flex flex-col gap-6">
              <div className="flex items-center gap-3 text-sm text-gray-600 dark:text-gray-300" role="status">
                <Lottie src="/animations/carregando.json" className="h-12 w-12" />
                Consultando o SQL warehouse, pode levar alguns segundos…
              </div>
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
                {[0, 1, 2, 3].map((i) => <KpiCarregando key={i} />)}
              </div>
            </div>
          ) : (
            <Kpis dados={dados} />
          )}
        </div>
      </div>

      {dados && (
        <Faixa
          itens={[
            `Selic ${pct(dados.atual.selic)} a.a.`,
            `IPCA 12m ${pct(ultimoIpca?.ipca_12m)}`,
            `Dólar ${reais(dados.atual.dolar)}`,
            "Copom",
            "SGS · Banco Central",
          ]}
        />
      )}

      {recorte && (
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div className="flex items-center gap-4">
              <Lottie src="/animations/seta-crescimento.json" rolagem className="hidden h-20 w-20 shrink-0 sm:block" />
              <div>
                <Titulo antes="A" destaque="série" depois="completa" />
                <p className="mt-2 text-gray-600 dark:text-gray-300">Toque ou passe o mouse nos gráficos para ver cada valor.</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Período dos gráficos">
              {PERIODOS.map((p) => (
                <button
                  key={p.id}
                  onClick={() => setPeriodo(p.id)}
                  aria-pressed={periodo === p.id}
                  className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors duration-200 ${
                    periodo === p.id
                      ? "bg-primary-strong text-white hover:bg-primary-stronger"
                      : "bg-gray-100 text-gray-700 hover:bg-primary/10 hover:text-primary dark:bg-gray-800 dark:text-gray-200"
                  }`}
                >
                  {p.rotulo}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Cartao
              lado="esquerda"
              altura={280}
              titulo="Selic acima da inflação"
              subtitulo="Meta Selic no fim do mês e IPCA acumulado em 12 meses, em %. A distância entre as linhas é o juro real."
            >
              <ResponsiveContainer width="100%" height={280}>
                <LineChart data={recorte.mensal} margin={{ top: 24, right: 12, bottom: 0, left: 0 }}>
                  <CartesianGrid stroke="var(--chart-grid)" vertical={false} />
                  <XAxis dataKey="mes" tickFormatter={mesCurto} tick={EIXO} minTickGap={24} tickLine={false} axisLine={false} />
                  <YAxis tick={EIXO} tickFormatter={(v: number) => pct(v, 0)} tickLine={false} axisLine={false} width={48} />
                  <Tooltip {...TOOLTIP} labelFormatter={(l) => mesAno(String(l))} formatter={(v, nome) => [pct(Number(v)), nome]} />
                  <Legend iconType="plainline" wrapperStyle={{ fontSize: 12 }} />
                  <Line type="monotone" dataKey="selic" name="Meta Selic" stroke="var(--chart-selic)" strokeWidth={2} dot={false}
                    label={rotuloFinal(recorte.mensal.length, "Selic", "var(--chart-selic)")} animationDuration={1200} />
                  <Line type="monotone" dataKey="ipca_12m" name="IPCA 12 meses" stroke="var(--chart-ipca)" strokeWidth={2} strokeDasharray="6 4" dot={false}
                    label={rotuloFinal(recorte.mensal.length, "IPCA 12m", "var(--chart-ipca)")} animationDuration={1200} />
                </LineChart>
              </ResponsiveContainer>
            </Cartao>

            <Cartao lado="direita" altura={280} arte="/animations/moeda.json" titulo="Dólar PTAX" subtitulo="Cotação de venda diária, em R$ por US$.">
              <ResponsiveContainer width="100%" height={280}>
                <AreaChart data={recorte.dolar} margin={{ top: 24, right: 12, bottom: 0, left: 0 }}>
                  <defs>
                    <linearGradient id="gradiente-dolar" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--chart-selic)" stopOpacity={0.25} />
                      <stop offset="100%" stopColor="var(--chart-selic)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="var(--chart-grid)" vertical={false} />
                  <XAxis dataKey="data" tickFormatter={mesCurto} tick={EIXO} minTickGap={32} tickLine={false} axisLine={false} />
                  <YAxis tick={EIXO} domain={["auto", "auto"]} tickFormatter={(v: number) => num(v, 2)} tickLine={false} axisLine={false} width={48} />
                  <Tooltip {...TOOLTIP} labelFormatter={(l) => data(String(l))} formatter={(v) => [reais(Number(v)), "Dólar PTAX"]} />
                  <Area type="monotone" dataKey="dolar" name="Dólar PTAX" stroke="var(--chart-selic)" strokeWidth={2} fill="url(#gradiente-dolar)" animationDuration={1200} />
                </AreaChart>
              </ResponsiveContainer>
            </Cartao>

            <Cartao
              lado="baixo"
              altura={260}
              titulo="IPCA mês a mês"
              subtitulo="Variação mensal, em %. Barras abaixo de zero são meses de deflação."
              className="lg:col-span-2"
            >
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={recorte.mensal} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
                  <CartesianGrid stroke="var(--chart-grid)" vertical={false} />
                  <XAxis dataKey="mes" tickFormatter={mesCurto} tick={EIXO} minTickGap={24} tickLine={false} axisLine={false} />
                  <YAxis tick={EIXO} tickFormatter={(v: number) => pct(v, v % 1 === 0 ? 0 : 2)} tickLine={false} axisLine={false} width={56} />
                  <ReferenceLine y={0} stroke="var(--chart-axis)" />
                  <Tooltip {...TOOLTIP} cursor={{ fill: "var(--chart-grid)", opacity: 0.5 }} labelFormatter={(l) => mesAno(String(l))} formatter={(v) => [pct(Number(v)), "IPCA no mês"]} />
                  <Bar dataKey="ipca_mensal" name="IPCA no mês" radius={4} animationDuration={1000}>
                    {recorte.mensal.map((x) => (
                      <Cell key={x.mes} fill={x.ipca_mensal < 0 ? "var(--chart-selic)" : "var(--chart-ipca)"} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </Cartao>
          </div>
        </div>
      )}
    </section>
  );
}

function Kpis({ dados }: { dados: Indicadores }) {
  const { atual, mensal } = dados;
  const ultimoIpca = [...mensal].reverse().find((x) => x.ipca_12m !== null);
  const juroReal = ultimoIpca
    ? Math.round(((1 + atual.selic / 100) / (1 + (ultimoIpca.ipca_12m ?? 0) / 100) - 1) * 10000) / 100
    : null;
  const dolarVar = atual.dolar_30d_atras ? (atual.dolar / atual.dolar_30d_atras - 1) * 100 : null;

  return (
    <div data-grupo className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
      <Kpi
        icone={FaLandmark}
        titulo="Meta Selic"
        valor={atual.selic}
        formatar={(v) => pct(v)}
        unidade="a.a."
        comparacao={atual.selic_12m_atras !== null ? `${pp(atual.selic - atual.selic_12m_atras)} em 12 meses` : undefined}
        periodo={
          atual.copom_data && atual.copom_selic_anterior !== null
            ? `Copom mudou de ${pct(atual.copom_selic_anterior)} em ${data(atual.copom_data)}`
            : `Em ${data(atual.selic_data)}`
        }
      />
      <Kpi
        icone={FaChartLine}
        titulo="IPCA 12 meses"
        valor={ultimoIpca?.ipca_12m ?? null}
        formatar={(v) => pct(v)}
        comparacao={ultimoIpca ? `${pct(ultimoIpca.ipca_mensal)} no mês` : undefined}
        periodo={ultimoIpca ? `Acumulado até ${mesAno(ultimoIpca.mes)}` : "Sem 12 meses de IPCA"}
      />
      <Kpi
        icone={FaDollarSign}
        titulo="Dólar PTAX (venda)"
        valor={atual.dolar}
        formatar={(v) => reais(v)}
        comparacao={dolarVar !== null && atual.dolar_30d_data ? `${variacao(dolarVar)} desde ${data(atual.dolar_30d_data)}` : undefined}
        periodo={`Em ${data(atual.dolar_data)}`}
      />
      <Kpi
        icone={FaBalanceScale}
        titulo="Juro real ex-post"
        valor={juroReal}
        formatar={(v) => pct(v)}
        unidade="a.a."
        comparacao="Selic atual descontado o IPCA 12 meses"
        periodo="(1 + Selic) / (1 + IPCA 12m) − 1"
      />
    </div>
  );
}

function Selo({ cor, texto }: { cor: string; texto: string }) {
  return (
    <span className="inline-flex items-center gap-2 rounded-full bg-white/80 px-3 py-1 font-medium text-gray-700 shadow-sm dark:bg-gray-900/60 dark:text-gray-200">
      <span className={`h-2 w-2 rounded-full ${cor}`} aria-hidden="true" />
      {texto}
    </span>
  );
}

function Cartao({
  titulo, subtitulo, lado, arte, altura, className = "", children,
}: {
  titulo: string;
  subtitulo: string;
  lado: "esquerda" | "direita" | "baixo";
  arte?: string;
  altura: number;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div data-lado={lado} className={className}>
    <m.figure
      {...cardHover}
      className="h-full rounded-lg bg-white p-6 shadow-md transition-shadow hover:shadow-xl dark:bg-dark/50"
    >
      <figcaption className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-semibold">{titulo}</h3>
          <p className="text-sm text-gray-600 dark:text-gray-300">{subtitulo}</p>
        </div>
        {arte && <Lottie src={arte} className="h-12 w-12 shrink-0" />}
      </figcaption>
      <AoVer altura={altura}>{children}</AoVer>
    </m.figure>
    </div>
  );
}
