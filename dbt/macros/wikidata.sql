{#- Wikidata SPARQL values arrive in Raw as text. -#}

{#- Entity or statement URI → its id: http://www.wikidata.org/entity/Q7251 → Q7251. -#}
{%- macro wikidata_id(column) -%}
    nullif(regexp_extract({{ column }}, '([^/]+)$', 1), '')
{%- endmacro -%}

{#- xsd:dateTime (1912-06-23T00:00:00Z) → date. Dates before year 0 (a leading '-') and
    partial ones the service cannot normalise become null instead of failing the build. -#}
{%- macro wikidata_date(column) -%}
    case when {{ column }} rlike '^[0-9]{4}-[0-9]{2}-[0-9]{2}'
         then try_cast(left({{ column }}, 10) as date) end
{%- endmacro -%}
