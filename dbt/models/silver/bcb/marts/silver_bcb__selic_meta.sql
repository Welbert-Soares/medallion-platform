{%- set unique_key = 'reference_date' -%}

{{
    config(
        materialized='incremental',
        unique_key=unique_key,
        merge_exclude_columns=['etl_created_date'],
    )
}}

{{ incremental_join_where(ref('stg_silver_bcb__selic_meta'), unique_key) }}
