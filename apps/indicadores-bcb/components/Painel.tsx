"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import type { Indicadores } from "@/lib/indicadores";
import { data, mesAno, mesCurto, pct, pp, reais, variacao } from "@/lib/formato";
import { Kpi, KpiCarregando } from "./Kpi";

type Periodo = "12m" | "36m" | "tudo";
const PERIODOS: { id: Periodo; rotulo: string; meses: number | null }[] = [
  { id: "12m", rotulo: "1 ano", meses: 12 },
  { id: "36m", rotulo: "3 anos", meses: 36 },
  { id: "tudo", rotulo: "Desde 2020", meses: null },
];

const EIXO = { fontSize: 12, fill: "var(--text-secondary)" };
const FONTE = "Fonte: Banco Central (SGS)";

export function Painel() {
  const [dados, setDados] = useState<Indicadores | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [periodo, setPeriodo] = useState<Periodo>("36m");
  const [tentativa, setTentativa] = useState(0);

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

  const recorte = useMemo(() => {
    if (!dados) return null;
    const meses = PERIODOS.find((p) => p.id === periodo)?.meses ?? null;
    const mensal = meses ? dados.mensal.slice(-meses) : dados.mensal;
    const inicio = mensal[0]?.mes ?? "";
    const dolar = dados.dolarDiario.filter((d) => d.data >= inicio);
    return { mensal, dolar };
  }, [dados, periodo]);

  if (erro) {
    return (
      <section className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm" role="alert">
        <p className="font-medium">Não foi possível carregar os indicadores.</p>
        <p className="mt-1 text-texto-2">{erro}</p>
        <button
          className="mt-3 rounded-md border border-borda bg-surface-1 px-3 py-1.5 font-medium hover:bg-surface-0"
          onClick={() => {
            setErro(null);
            setTentativa((t) => t + 1);
          }}
        >
          Tentar de novo
        </button>
      </section>
    );
  }

  if (!dados || !recorte) {
    return (
      <section className="flex flex-col gap-6">
        <p className="text-sm text-texto-2">Consultando o SQL warehouse, pode levar alguns segundos…</p>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => <KpiCarregando key={i} />)}
        </div>
        <div className="h-72 animate-pulse rounded-xl border border-borda bg-surface-1" />
      </section>
    );
  }

  const { atual, mensal } = dados;
  const ultimoIpca = [...mensal].reverse().find((m) => m.ipca_12m !== null);
  const juroReal = ultimoIpca
    ? Math.round(((1 + atual.selic / 100) / (1 + (ultimoIpca.ipca_12m ?? 0) / 100) - 1) * 10000) / 100
    : null;
  const dolarVar = atual.dolar_30d_atras ? (atual.dolar / atual.dolar_30d_atras - 1) * 100 : null;

  return (
    <section className="flex flex-col gap-6" aria-label="Indicadores">
      <p className="text-xs text-texto-2">
        Dados até {ultimoIpca ? mesAno(ultimoIpca.mes) : "–"} (IPCA) e {data(atual.selic_data)} (Selic e dólar).
        O IPCA sai com cerca de um mês de atraso.
      </p>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Kpi
          titulo="Meta Selic"
          valor={pct(atual.selic)}
          unidade="a.a."
          comparacao={
            atual.selic_12m_atras !== null ? `${pp(atual.selic - atual.selic_12m_atras)} em 12 meses` : undefined
          }
          periodo={
            atual.copom_data && atual.copom_selic_anterior !== null
              ? `Copom mudou de ${pct(atual.copom_selic_anterior)} em ${data(atual.copom_data)}`
              : `Em ${data(atual.selic_data)}`
          }
          fonte={FONTE}
        />
        <Kpi
          titulo="IPCA 12 meses"
          valor={pct(ultimoIpca?.ipca_12m)}
          comparacao={ultimoIpca ? `${pct(ultimoIpca.ipca_mensal)} no mês` : undefined}
          periodo={ultimoIpca ? `Acumulado até ${mesAno(ultimoIpca.mes)}` : "Sem 12 meses de IPCA"}
          fonte={FONTE}
        />
        <Kpi
          titulo="Dólar PTAX (venda)"
          valor={reais(atual.dolar)}
          comparacao={
            dolarVar !== null && atual.dolar_30d_data
              ? `${variacao(dolarVar)} desde ${data(atual.dolar_30d_data)}`
              : undefined
          }
          periodo={`Em ${data(atual.dolar_data)}`}
          fonte={FONTE}
        />
        <Kpi
          titulo="Juro real ex-post"
          valor={pct(juroReal)}
          unidade="a.a."
          comparacao="Selic atual descontado o IPCA 12 meses"
          periodo="(1 + Selic) / (1 + IPCA 12m) − 1"
          fonte={FONTE}
        />
      </div>

      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Período dos gráficos">
        <span className="text-sm text-texto-2">Período:</span>
        {PERIODOS.map((p) => (
          <button
            key={p.id}
            onClick={() => setPeriodo(p.id)}
            aria-pressed={periodo === p.id}
            className={`rounded-full border px-3 py-1 text-sm ${
              periodo === p.id ? "border-texto bg-texto text-surface-1" : "border-borda bg-surface-1 hover:bg-surface-0"
            }`}
          >
            {p.rotulo}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Cartao
          titulo="Selic acima da inflação"
          subtitulo="Meta Selic no fim do mês e IPCA acumulado em 12 meses, em %. A distância entre as linhas é o juro real."
        >
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={recorte.mensal} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
              <CartesianGrid stroke="var(--grid)" vertical={false} />
              <XAxis dataKey="mes" tickFormatter={mesCurto} tick={EIXO} minTickGap={24} tickLine={false} axisLine={false} />
              <YAxis tick={EIXO} tickFormatter={(v: number) => pct(v, v % 1 === 0 ? 0 : 2)} tickLine={false} axisLine={false} width={56} />
              <Tooltip
                labelFormatter={(l) => mesAno(String(l))}
                formatter={(v, nome) => [pct(Number(v)), nome]}
              />
              <Legend iconType="plainline" wrapperStyle={{ fontSize: 12 }} />
              <Line type="monotone" dataKey="selic" name="Meta Selic" stroke="var(--series-1)" strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="ipca_12m" name="IPCA 12 meses" stroke="var(--series-2)" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </Cartao>

        <Cartao titulo="Dólar PTAX" subtitulo="Cotação de venda diária, em R$ por US$.">
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={recorte.dolar} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
              <CartesianGrid stroke="var(--grid)" vertical={false} />
              <XAxis dataKey="data" tickFormatter={mesCurto} tick={EIXO} minTickGap={32} tickLine={false} axisLine={false} />
              <YAxis
                tick={EIXO}
                domain={["auto", "auto"]}
                tickFormatter={(v: number) => v.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                tickLine={false}
                axisLine={false}
                width={48}
              />
              <Tooltip labelFormatter={(l) => data(String(l))} formatter={(v) => [reais(Number(v)), "Dólar PTAX"]} />
              <Line type="monotone" dataKey="dolar" name="Dólar PTAX" stroke="var(--series-1)" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </Cartao>

        <Cartao
          titulo="IPCA mês a mês"
          subtitulo="Variação mensal, em %. Barras abaixo de zero são meses de deflação."
          className="lg:col-span-2"
        >
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={recorte.mensal} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
              <CartesianGrid stroke="var(--grid)" vertical={false} />
              <XAxis dataKey="mes" tickFormatter={mesCurto} tick={EIXO} minTickGap={24} tickLine={false} axisLine={false} />
              <YAxis tick={EIXO} tickFormatter={(v: number) => pct(v, v % 1 === 0 ? 0 : 2)} tickLine={false} axisLine={false} width={56} />
              <ReferenceLine y={0} stroke="var(--text-secondary)" />
              <Tooltip
                cursor={{ fill: "var(--grid)" }}
                labelFormatter={(l) => mesAno(String(l))}
                formatter={(v) => [pct(Number(v)), "IPCA no mês"]}
              />
              <Bar dataKey="ipca_mensal" name="IPCA no mês" radius={[4, 4, 0, 0]}>
                {recorte.mensal.map((m) => (
                  <Cell key={m.mes} fill={m.ipca_mensal < 0 ? "var(--series-1)" : "var(--series-2)"} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Cartao>
      </div>
    </section>
  );
}

function Cartao({
  titulo, subtitulo, className = "", children,
}: { titulo: string; subtitulo: string; className?: string; children: React.ReactNode }) {
  return (
    <figure className={`rounded-xl border border-borda bg-surface-1 p-4 ${className}`}>
      <figcaption className="mb-3">
        <h2 className="text-base font-semibold">{titulo}</h2>
        <p className="text-xs text-texto-2">{subtitulo}</p>
      </figcaption>
      {children}
    </figure>
  );
}
