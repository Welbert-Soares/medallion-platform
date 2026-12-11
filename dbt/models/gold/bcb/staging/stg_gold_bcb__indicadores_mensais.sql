-- One row per month with an IPCA release: the month's inflation, the Selic target on the
-- month's last day and the month's average PTAX.
with selic as (
    select
        trunc(reference_date, 'MM') as reference_month,
        max_by(taxa_percentual_aa, reference_date) as selic_meta_fim_mes
    from {{ ref('silver_bcb__selic_meta') }}
    group by 1
),

dolar as (
    select
        trunc(reference_date, 'MM') as reference_month,
        avg(cotacao_venda_brl)      as dolar_ptax_medio,
        count(*)                    as dias_uteis_com_cotacao
    from {{ ref('silver_bcb__dolar_ptax') }}
    group by 1
)

select
    ipca.reference_date as reference_month,
    ipca.variacao_percentual as ipca_mensal,
    selic.selic_meta_fim_mes,
    dolar.dolar_ptax_medio,
    dolar.dias_uteis_com_cotacao
from {{ ref('silver_bcb__ipca') }} ipca
left join selic on selic.reference_month = ipca.reference_date
left join dolar on dolar.reference_month = ipca.reference_date
