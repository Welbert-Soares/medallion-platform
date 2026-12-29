-- Tudo o que se sabe da vida de cada protagonista num formato só: nascimento e morte, os fatos
-- da trajetória e o legado. resumo é uma frase pronta para o agente citar.
with protagonistas as (
    select pessoa_id as protagonista_id, nome as protagonista_nome, data_nascimento,
           data_morte, local_nascimento, local_morte, url_wikidata
    from {{ ref('silver_wikidata__personagens') }}
    where eh_protagonista
),

eventos as (
    select concat('nascimento|', protagonista_id) as evento_id, protagonista_id,
           'nascimento' as categoria, 'Nascimento' as titulo, local_nascimento as descricao,
           -- O local é nome próprio: sem idioma.
           cast(null as string) as idioma_descricao,
           data_nascimento as data_inicio, cast(null as date) as data_fim, url_wikidata
    from protagonistas
    where data_nascimento is not null

    union all

    select concat('morte|', protagonista_id), protagonista_id, 'morte', 'Morte', local_morte,
           cast(null as string), data_morte, cast(null as date), url_wikidata
    from protagonistas
    where data_morte is not null

    union all

    select declaracao_id, protagonista_id, categoria, valor_nome, valor_descricao,
           idioma_valor_descricao, data_referencia, data_fim, concat('https://www.wikidata.org/wiki/', valor_id)
    from {{ ref('silver_wikidata__trajetoria') }}

    union all

    select concat('legado|', legado_id), protagonista_id, 'legado', nome, descricao,
           idioma_descricao, data_referencia, cast(null as date), url_wikidata
    from {{ ref('silver_wikidata__legado') }}
)

select
    e.evento_id,
    e.protagonista_id,
    p.protagonista_nome,
    e.categoria,
    e.titulo,
    e.descricao,
    e.idioma_descricao,
    e.data_inicio,
    e.data_fim,
    year(e.data_inicio) as ano,
    case when e.data_inicio >= p.data_nascimento
              and (p.data_morte is null or e.data_inicio <= p.data_morte)
         then cast(floor(months_between(e.data_inicio, p.data_nascimento) / 12) as int)
    end as idade_protagonista,
    concat(
        p.protagonista_nome, ' — ', e.categoria, ': ', coalesce(e.titulo, '?'),
        coalesce(concat(' (', e.descricao, ')'), ''),
        case
            when e.data_inicio is not null and e.data_fim is not null
                then concat(', de ', year(e.data_inicio), ' a ', year(e.data_fim))
            -- O Wikidata guarda datas só com o ano como 1º de janeiro: mostre só o ano.
            when e.data_inicio is not null and date_format(e.data_inicio, 'MM-dd') = '01-01'
                then concat(', em ', year(e.data_inicio))
            when e.data_inicio is not null
                then concat(', em ', date_format(e.data_inicio, 'dd/MM/yyyy'))
            else ', sem data registrada'
        end,
        '.'
    ) as resumo,
    e.url_wikidata
from eventos e
join protagonistas p on p.protagonista_id = e.protagonista_id
-- Itens sem rótulo em português nem inglês chegam com o próprio QID como título: sem uso aqui.
where not coalesce(e.titulo rlike '^Q[0-9]+$', false)
