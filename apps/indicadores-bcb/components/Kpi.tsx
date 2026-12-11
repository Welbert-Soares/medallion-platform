type Props = {
  titulo: string;
  valor: string;
  unidade?: string;
  comparacao?: string;
  periodo: string;
  fonte: string;
};

/** One headline number with its unit, period, comparison and source. */
export function Kpi({ titulo, valor, unidade, comparacao, periodo, fonte }: Props) {
  return (
    <div className="flex flex-col gap-1 rounded-xl border border-borda bg-surface-1 p-4">
      <span className="text-sm font-medium text-texto-2">{titulo}</span>
      <span className="text-3xl font-semibold tracking-tight">
        {valor}
        {unidade && <span className="ml-1 text-base font-normal text-texto-2">{unidade}</span>}
      </span>
      {comparacao && <span className="text-sm">{comparacao}</span>}
      <span className="mt-auto pt-2 text-xs text-texto-2">
        {periodo} · {fonte}
      </span>
    </div>
  );
}

export function KpiCarregando() {
  return (
    <div className="flex h-36 flex-col gap-3 rounded-xl border border-borda bg-surface-1 p-4" aria-busy="true">
      <div className="h-4 w-24 animate-pulse rounded bg-surface-0" />
      <div className="h-8 w-32 animate-pulse rounded bg-surface-0" />
      <div className="h-4 w-40 animate-pulse rounded bg-surface-0" />
    </div>
  );
}
