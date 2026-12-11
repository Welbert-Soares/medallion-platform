select
    data  as reference_date,
    valor as cotacao_venda_brl
from {{ ref('bronze_bcb__dolar_ptax') }}
