{{
    config(materialized='table')
}}

-- Types are the contract in gold_wikidata__linha_do_tempo.yml: cast explicitly.
select
    cast(evento_id as string)           as evento_id,
    cast(protagonista_id as string)     as protagonista_id,
    cast(protagonista_nome as string)   as protagonista_nome,
    cast(categoria as string)           as categoria,
    cast(titulo as string)              as titulo,
    cast(descricao as string)           as descricao,
    cast(idioma_descricao as string)    as idioma_descricao,
    cast(data_inicio as date)           as data_inicio,
    cast(data_fim as date)              as data_fim,
    cast(ano as int)                    as ano,
    cast(idade_protagonista as int)     as idade_protagonista,
    cast(resumo as string)              as resumo,
    cast(url_wikidata as string)        as url_wikidata,
    current_timestamp()                 as updated_at
from {{ ref('stg_gold_wikidata__linha_do_tempo') }}
order by protagonista_id, data_inicio nulls last
