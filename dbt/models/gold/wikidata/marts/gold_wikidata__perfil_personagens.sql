{{
    config(materialized='table')
}}

-- Types are the contract in gold_wikidata__perfil_personagens.yml: cast explicitly.
select
    cast(perfil_id as string)            as perfil_id,
    cast(protagonista_id as string)      as protagonista_id,
    cast(protagonista_nome as string)    as protagonista_nome,
    cast(pessoa_id as string)            as pessoa_id,
    cast(nome as string)                 as nome,
    cast(descricao as string)            as descricao,
    cast(idioma_descricao as string)     as idioma_descricao,
    cast(relacoes as string)             as relacoes,
    cast(data_nascimento as date)        as data_nascimento,
    cast(data_morte as date)             as data_morte,
    cast(idade_ao_morrer as int)         as idade_ao_morrer,
    cast(local_nascimento as string)     as local_nascimento,
    cast(local_morte as string)          as local_morte,
    cast(nacionalidades as string)       as nacionalidades,
    cast(ocupacoes as string)            as ocupacoes,
    cast(artigo_wikipedia_pt as string)  as artigo_wikipedia_pt,
    cast(url_wikidata as string)         as url_wikidata,
    current_timestamp()                  as updated_at
from {{ ref('stg_gold_wikidata__perfil_personagens') }}
