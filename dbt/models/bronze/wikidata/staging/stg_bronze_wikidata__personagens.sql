with typed as (
    select
        {{ wikidata_id('protagonista') }}   as protagonista_id,
        {{ wikidata_id('pessoa') }}         as pessoa_id,
        relacao,
        nome,
        descricao,
        idioma_descricao,
        {{ wikidata_date('nascimento') }}   as data_nascimento,
        {{ wikidata_date('morte') }}        as data_morte,
        local_nascimento,
        local_morte,
        nullif(nacionalidades, '')          as nacionalidades,
        nullif(ocupacoes, '')               as ocupacoes,
        artigo_pt                           as artigo_wikipedia_pt,
        artigo_en                           as artigo_wikipedia_en,
        _ingested_at,
        _run_id
    from {{ source('wikidata', 'personagens') }}
)

select
    concat_ws('|', protagonista_id, pessoa_id, relacao) as personagem_relacao_id,
    *
from typed
qualify row_number() over (
    partition by protagonista_id, pessoa_id, relacao order by _ingested_at desc) = 1
