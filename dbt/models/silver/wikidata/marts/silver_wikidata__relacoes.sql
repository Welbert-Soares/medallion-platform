{%- set unique_key = 'relacao_id' -%}

{{
    config(
        materialized='incremental',
        unique_key=unique_key,
        merge_exclude_columns=['etl_created_date'],
    )
}}

{{ incremental_join_where(ref('stg_silver_wikidata__relacoes'), unique_key) }}
