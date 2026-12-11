select
    data  as reference_date,
    valor as taxa_percentual_aa
from {{ ref('bronze_bcb__selic_meta') }}
