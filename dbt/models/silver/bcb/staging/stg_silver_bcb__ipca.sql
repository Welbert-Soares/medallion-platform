select
    data  as reference_date,
    valor as variacao_percentual
from {{ ref('bronze_bcb__ipca') }}
