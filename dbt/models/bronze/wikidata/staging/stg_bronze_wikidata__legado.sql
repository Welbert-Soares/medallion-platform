with typed as (
    select
        {{ wikidata_id('protagonista') }}   as protagonista_id,
        {{ wikidata_id('item') }}           as item_id,
        nome,
        descricao,
        idioma_descricao,
        nullif(tipos, '')                   as tipos,
        {{ wikidata_date('data') }}         as data_referencia,
        artigo_pt                           as artigo_wikipedia_pt,
        _ingested_at,
        _run_id
    from {{ source('wikidata', 'legado') }}
)

select
    concat_ws('|', protagonista_id, item_id) as legado_id,
    *
from typed
qualify row_number() over (partition by protagonista_id, item_id order by _ingested_at desc) = 1
