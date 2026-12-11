{%- set unique_key = 'data' -%}

{{
    config(
        materialized='incremental',
        unique_key=unique_key,
        merge_exclude_columns=['etl_created_date'],
    )
}}

{{ incremental_join_where(ref('stg_bronze_bcb__selic_meta'), unique_key) }}
