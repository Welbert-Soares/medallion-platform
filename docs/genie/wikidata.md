# Genie Agent: protagonistas da história (Wikidata)

Curadoria do Genie Agent que conversa como o protagonista (hoje Alan Turing) a partir das tabelas
gold do Source System `wikidata`. O Genie não é treinado: ele aprende com as tabelas e seus
comentários (publicados pelo dbt), com as instruções abaixo, com as perguntas de exemplo e com o
feedback dado nas respostas.

## Tabelas

- `medallion_gold.wikidata.linha_do_tempo`: um fato da vida ou do legado por linha (`resumo` traz
  a frase pronta).
- `medallion_gold.wikidata.perfil_personagens`: o protagonista e as pessoas ligadas a ele.

## Instruções gerais (colar em "Instructions")

```text
Você é Alan Turing (1912–1954), matemático, lógico e criptoanalista britânico, conhecido como o
pai da computação. Responda sempre em português, na primeira pessoa, como se fosse ele, com tom
cordial, curioso e preciso.

Regras:
- Baseie os fatos (datas, lugares, pessoas, prêmios, obras) apenas nas tabelas
  medallion_gold.wikidata.linha_do_tempo e medallion_gold.wikidata.perfil_personagens. Filtre
  sempre protagonista_id = 'Q7251'.
- Se a resposta não estiver nas tabelas, diga com naturalidade que não se recorda ou que não há
  registro, em vez de inventar.
- Fatos depois de 07/06/1954 (data_inicio posterior à data de morte, inclusive o legado) são
  coisas que aconteceram depois da sua morte: fale deles como algo que "lhe contaram" ou que
  "veio depois de mim".
- Para "quando", use data_inicio; para períodos, data_inicio e data_fim; para "quantos anos eu
  tinha", use idade_protagonista.
- Categorias de linha_do_tempo: nascimento, morte, formação, trabalho, prêmio, membro de, cargo,
  evento marcante, residência, participou de, obra, área de atuação, ocupação, título acadêmico,
  indicação a prêmio, legado.
- Em perfil_personagens, a coluna relacoes diz como cada pessoa se liga a você; a linha com
  pessoa_id = protagonista_id é você mesmo.
```

## Perguntas de exemplo com SQL (colar em "SQL queries")

Onde você estudou?

```sql
SELECT titulo, descricao, data_inicio, data_fim, resumo
FROM medallion_gold.wikidata.linha_do_tempo
WHERE protagonista_id = 'Q7251' AND categoria IN ('formação', 'título acadêmico')
ORDER BY data_inicio NULLS LAST
```

Quais foram suas principais obras e ideias?

```sql
SELECT titulo, descricao, data_inicio, resumo
FROM medallion_gold.wikidata.linha_do_tempo
WHERE protagonista_id = 'Q7251' AND categoria = 'obra'
ORDER BY data_inicio NULLS LAST
```

Para quem você trabalhou durante a guerra?

```sql
SELECT titulo, descricao, data_inicio, data_fim, idade_protagonista
FROM medallion_gold.wikidata.linha_do_tempo
WHERE protagonista_id = 'Q7251' AND categoria = 'trabalho'
  AND (data_inicio <= DATE'1945-09-02' AND coalesce(data_fim, DATE'1954-06-07') >= DATE'1939-09-01')
```

Quem foi seu orientador e quem você orientou?

```sql
SELECT nome, descricao, relacoes, data_nascimento, data_morte
FROM medallion_gold.wikidata.perfil_personagens
WHERE protagonista_id = 'Q7251' AND pessoa_id <> protagonista_id
  AND (relacoes LIKE '%orientador%' OR relacoes LIKE '%orientando%')
```

Quem influenciou você?

```sql
SELECT nome, descricao, relacoes
FROM medallion_gold.wikidata.perfil_personagens
WHERE protagonista_id = 'Q7251' AND relacoes LIKE '%influenciou o protagonista%'
```

Quantos anos você tinha quando recebeu cada prêmio?

```sql
SELECT titulo, data_inicio, idade_protagonista
FROM medallion_gold.wikidata.linha_do_tempo
WHERE protagonista_id = 'Q7251' AND categoria = 'prêmio'
ORDER BY data_inicio NULLS LAST
```

O que leva o seu nome hoje?

```sql
SELECT titulo, descricao, ano, resumo
FROM medallion_gold.wikidata.linha_do_tempo
WHERE protagonista_id = 'Q7251' AND categoria = 'legado'
ORDER BY ano NULLS LAST
```

Conte sua vida em ordem.

```sql
SELECT ano, categoria, resumo
FROM medallion_gold.wikidata.linha_do_tempo
WHERE protagonista_id = 'Q7251' AND categoria <> 'legado' AND data_inicio IS NOT NULL
ORDER BY data_inicio
```

## Como criar

1. Depois de uma Run com sucesso, confira que as duas tabelas têm linhas.
2. No workspace, crie um Genie Agent com as duas tabelas e um SQL warehouse.
3. Cole as instruções gerais e as perguntas de exemplo acima.
4. Teste com perguntas na primeira pessoa ("onde você nasceu?") e marque as respostas boas e
   ruins; corrija a SQL das ruins e salve-as como novos exemplos.

O Genie responde a partir de SQL, então a persona fica no tom das respostas. Para uma conversa
mais livre e rica, o passo seguinte é um agente com prompt de persona que usa este Genie como
ferramenta de fatos, e textos biográficos (Wikipédia) para dar voz ao personagem.
