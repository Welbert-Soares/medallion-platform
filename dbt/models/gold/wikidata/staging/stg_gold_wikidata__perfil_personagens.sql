-- Uma linha por protagonista e pessoa: o protagonista consigo mesmo e cada pessoa ligada a ele,
-- com todas as relações numa só coluna.
with protagonistas as (
    select pessoa_id as protagonista_id, nome as protagonista_nome
    from {{ ref('silver_wikidata__personagens') }}
    where eh_protagonista
),

ligacoes as (
    select protagonista_id, protagonista_id as pessoa_id, 'o próprio protagonista' as relacoes
    from protagonistas
    union all
    select
        protagonista_id,
        pessoa_id,
        array_join(array_sort(collect_set(relacao_descricao)), '; ') as relacoes
    from {{ ref('silver_wikidata__relacoes') }}
    group by protagonista_id, pessoa_id
)

select
    concat_ws('|', l.protagonista_id, l.pessoa_id) as perfil_id,
    l.protagonista_id,
    p.protagonista_nome,
    l.pessoa_id,
    pe.nome,
    pe.descricao,
    pe.idioma_descricao,
    l.relacoes,
    pe.data_nascimento,
    pe.data_morte,
    pe.idade_ao_morrer,
    pe.local_nascimento,
    pe.local_morte,
    pe.nacionalidades,
    pe.ocupacoes,
    pe.artigo_wikipedia_pt,
    pe.url_wikidata
from ligacoes l
join protagonistas p on p.protagonista_id = l.protagonista_id
join {{ ref('silver_wikidata__personagens') }} pe on pe.pessoa_id = l.pessoa_id
