select
    {{ wikidata_id('declaracao') }}     as declaracao_id,
    {{ wikidata_id('protagonista') }}   as protagonista_id,
    {{ wikidata_id('propriedade') }}    as propriedade_id,
    propriedade_nome,
    {{ wikidata_id('valor') }}          as valor_id,
    valor_nome,
    valor_descricao,
    idioma_valor_descricao,
    {{ wikidata_date('inicio') }}       as data_inicio,
    {{ wikidata_date('fim') }}          as data_fim,
    {{ wikidata_date('data') }}         as data_pontual,
    {{ wikidata_date('data_obra') }}    as data_obra,
    _ingested_at,
    _run_id
from {{ source('wikidata', 'trajetoria') }}
qualify row_number() over (partition by declaracao order by _ingested_at desc) = 1
