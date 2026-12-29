select
    legado_id,
    protagonista_id,
    item_id,
    nome,
    descricao,
    idioma_descricao,
    tipos,
    data_referencia,
    artigo_wikipedia_pt,
    concat('https://www.wikidata.org/wiki/', item_id) as url_wikidata
from {{ ref('bronze_wikidata__legado') }}
