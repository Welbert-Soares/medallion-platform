{%- set unique_key = 'legado_id' -%}

{{
    config(
        materialized='incremental',
        unique_key=unique_key,
        merge_exclude_columns=['etl_created_date'],
    )
}}

{{ incremental_join_where(ref('stg_bronze_wikidata__legado'), unique_key) }}
