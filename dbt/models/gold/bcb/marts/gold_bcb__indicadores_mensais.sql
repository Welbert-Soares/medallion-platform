{{
    config(materialized='table')
}}

-- Types are the contract in gold_bcb__indicadores_mensais.yml: cast explicitly.
select
    cast(reference_month as date)            as reference_month,
    cast(ipca_mensal as decimal(6,2))        as ipca_mensal,
    cast(selic_meta_fim_mes as decimal(6,2)) as selic_meta_fim_mes,
    cast(dolar_ptax_medio as decimal(10,4))  as dolar_ptax_medio,
    cast(dias_uteis_com_cotacao as int)      as dias_uteis_com_cotacao,
    current_timestamp()                      as updated_at
from {{ ref('stg_gold_bcb__indicadores_mensais') }}
order by reference_month desc
