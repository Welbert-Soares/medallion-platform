select
    to_date(data, 'dd/MM/yyyy')       as data,
    cast(valor as decimal(10,4))        as valor,
    _ingested_at,
    _run_id
from {{ source('bcb', 'dolar_ptax') }}
qualify row_number() over (partition by data order by _ingested_at desc) = 1
