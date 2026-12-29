-- Uma linha por pessoa: os dados biográficos se repetem em cada relação do bronze.
select
    pessoa_id,
    nome,
    descricao,
    idioma_descricao,
    data_nascimento,
    data_morte,
    cast(floor(months_between(data_morte, data_nascimento) / 12) as int) as idade_ao_morrer,
    local_nascimento,
    local_morte,
    nacionalidades,
    ocupacoes,
    artigo_wikipedia_pt,
    artigo_wikipedia_en,
    concat('https://www.wikidata.org/wiki/', pessoa_id) as url_wikidata,
    max(relacao = 'protagonista') over (partition by pessoa_id) as eh_protagonista
from {{ ref('bronze_wikidata__personagens') }}
qualify row_number() over (partition by pessoa_id order by _ingested_at desc, relacao) = 1
