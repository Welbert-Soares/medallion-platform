select
    declaracao_id,
    protagonista_id,
    propriedade_id,
    case propriedade_id
        when 'P69'   then 'formação'
        when 'P108'  then 'trabalho'
        when 'P166'  then 'prêmio'
        when 'P463'  then 'membro de'
        when 'P39'   then 'cargo'
        when 'P793'  then 'evento marcante'
        when 'P551'  then 'residência'
        when 'P1344' then 'participou de'
        when 'P800'  then 'obra'
        when 'P101'  then 'área de atuação'
        when 'P106'  then 'ocupação'
        when 'P512'  then 'título acadêmico'
        when 'P1411' then 'indicação a prêmio'
    end as categoria,
    propriedade_nome,
    valor_id,
    valor_nome,
    valor_descricao,
    idioma_valor_descricao,
    data_inicio,
    data_fim,
    coalesce(data_pontual, data_inicio, data_obra) as data_referencia
from {{ ref('bronze_wikidata__trajetoria') }}
