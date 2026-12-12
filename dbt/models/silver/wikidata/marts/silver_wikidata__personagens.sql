{%- set unique_key = 'pessoa_id' -%}

{{
    config(
        materialized='incremental',
        unique_key=unique_key,
        merge_exclude_columns=['etl_created_date'],
    )
}}

{{ incremental_join_where(ref('stg_silver_wikidata__personagens'), unique_key) }}
