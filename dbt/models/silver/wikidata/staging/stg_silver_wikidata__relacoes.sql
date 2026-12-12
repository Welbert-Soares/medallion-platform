-- A relação lida do ponto de vista do protagonista: 'orientador_doutorado' = a pessoa orientou o
-- doutorado do protagonista.
select
    personagem_relacao_id as relacao_id,
    protagonista_id,
    pessoa_id,
    relacao,
    case relacao
        when 'orientador_doutorado' then 'orientador de doutorado do protagonista'
        when 'orientando_doutorado' then 'orientando de doutorado do protagonista'
        when 'professor'            then 'professor do protagonista'
        when 'aluno'                then 'aluno do protagonista'
        when 'influenciado_por'     then 'influenciou o protagonista'
        when 'influenciou'          then 'foi influenciado pelo protagonista'
        when 'parceiro'             then 'parceiro do protagonista'
        when 'pessoa_significativa' then 'pessoa importante na vida do protagonista'
        when 'pai'                  then 'pai do protagonista'
        when 'mae'                  then 'mãe do protagonista'
        when 'irmao'                then 'irmão ou irmã do protagonista'
        when 'conjuge'              then 'cônjuge do protagonista'
    end as relacao_descricao
from {{ ref('bronze_wikidata__personagens') }}
where relacao <> 'protagonista'
