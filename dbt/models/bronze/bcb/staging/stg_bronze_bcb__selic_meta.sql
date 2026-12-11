select
    to_date(data, 'dd/MM/yyyy')       as data,
    cast(valor as decimal(6,2))        as valor,
    _ingested_at,
    _run_id
from {{ source('bcb', 'selic_meta') }}
qualify row_number() over (partition by data order by _ingested_at desc) = 1
