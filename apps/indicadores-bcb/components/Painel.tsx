"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { m } from "framer-motion";
import { FaBalanceScale, FaChartLine, FaDollarSign, FaLandmark } from "react-icons/fa";
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import type { Indicadores } from "@/lib/indicadores";
import { cardHover } from "@/lib/animacoes";
import { data, mesAno, mesCurto, num, pct, pp, reais, variacao } from "@/lib/formato";
import { MOTION, gsap, reveal, useGSAP } from "@/lib/gsap";
import { Kpi, KpiCarregando } from "./Kpi";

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
  const [dados, setDados] = useState<Indicadores | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [periodo, setPeriodo] = useState<Periodo>("36m");
  const [tentativa, setTentativa] = useState(0);
  const raiz = useRef<HTMLElement>(null);

  useEffect(() => {
    let ativo = true;
    fetch("/api/indicadores")
      .then(async (r) => {
        const body = await r.json();
        if (!r.ok) throw new Error(body.erro ?? `Erro ${r.status}`);
        return body as Indicadores;
      })
      .then((d) => ativo && setDados(d))
      .catch((e: Error) => ativo && setErro(e.message));
    return () => {
      ativo = false;
    };
  }, [tentativa]);

  // Hero text rises in on load.
  useGSAP(
    () => {
      gsap.matchMedia().add(MOTION, () => {
        gsap.fromTo(
          raiz.current!.querySelectorAll("[data-hero]"),
          { opacity: 0, y: 24 },
          { opacity: 1, y: 0, duration: 0.9, ease: "power3.out", stagger: 0.12 },
        );
      });
    },
    { scope: raiz },
  );

  // KPI cards and chart cards rise in as they enter the screen, once the data is there.
  const carregado = dados !== null;
  useGSAP(
    () => {
      if (!carregado) return;
      gsap.matchMedia().add(MOTION, () => {
        raiz.current!.querySelectorAll<HTMLElement>("[data-grupo]").forEach((grupo) => {
          reveal(grupo.querySelectorAll("[data-reveal]"), grupo);
        });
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
    <section ref={raiz} id="painel" aria-label="Indicadores">
      <div className="bg-gradient-to-br from-primary/5 to-primary/10 pb-16 pt-10 dark:from-primary/10 dark:to-primary/5">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-10 max-w-3xl">
            <p data-hero className="mb-3 text-sm font-semibold uppercase tracking-widest text-primary">
              Plataforma Medallion · camada gold
            </p>
            <h1 data-hero className="text-4xl font-bold tracking-tight md:text-6xl">
              Indicadores do <span className="text-primary">Banco Central</span>
            </h1>
            <p data-hero className="mt-4 text-lg text-gray-600 dark:text-gray-300">
              Meta Selic, IPCA e dólar PTAX desde 2020, com um agente que responde perguntas sobre os mesmos dados.
            </p>
            <div data-hero className="mt-5 flex flex-wrap gap-2 text-xs">
              <Selo cor="bg-gold" texto={`IPCA até ${ultimoIpca ? mesAno(ultimoIpca.mes) : "…"}`} />
              <Selo cor="bg-silver" texto={`Selic e dólar até ${dados ? data(dados.atual.selic_data) : "…"}`} />
              <Selo cor="bg-primary" texto="Atualizado todo dia às 6h" />
            </div>
          </div>

          {erro ? (
            <Erro mensagem={erro} onTentar={() => { setErro(null); setTentativa((t) => t + 1); }} />
          ) : !dados ? (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {[0, 1, 2, 3].map((i) => <KpiCarregando key={i} />)}
            </div>
          ) : (
            <Kpis dados={dados} />
          )}
        </div>
      </div>

      {recorte && (
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-3xl font-bold md:text-4xl">
                A <span className="text-primary">série</span> completa
              </h2>
              <p className="mt-2 text-gray-600 dark:text-gray-300">Passe o mouse nos gráficos para ver cada valor.</p>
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

          <div data-grupo className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Cartao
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

            <Cartao titulo="Dólar PTAX" subtitulo="Cotação de venda diária, em R$ por US$.">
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

function Erro({ mensagem, onTentar }: { mensagem: string; onTentar: () => void }) {
  return (
    <div className="rounded-lg border border-red-200 bg-red-50 p-6 text-sm dark:border-red-900 dark:bg-red-950/40" role="alert">
      <p className="font-semibold">Não foi possível carregar os indicadores.</p>
      <p className="mt-1 text-gray-600 dark:text-gray-300">{mensagem}</p>
      <button onClick={onTentar} className="mt-4 rounded-md bg-primary-strong px-4 py-2 font-medium text-white transition-colors hover:bg-primary-stronger">
        Tentar de novo
      </button>
    </div>
  );
}

function Cartao({
  titulo, subtitulo, className = "", children,
}: { titulo: string; subtitulo: string; className?: string; children: React.ReactNode }) {
  return (
    <div data-reveal className={className}>
    <m.figure
      {...cardHover}
      className="h-full rounded-lg bg-white p-6 shadow-md transition-shadow hover:shadow-xl dark:bg-dark/50"
    >
      <figcaption className="mb-4">
        <h3 className="text-lg font-semibold">{titulo}</h3>
        <p className="text-sm text-gray-600 dark:text-gray-300">{subtitulo}</p>
      </figcaption>
      {children}
    </m.figure>
    </div>
  );
}
