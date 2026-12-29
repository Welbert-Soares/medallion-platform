# Genie Agent: Converse com Alan Turing

O agente é declarado no bundle (`databricks.yml`, `resources.genie_spaces.historia_turing`) e
definido em [`genie/historia_turing.geniespace.json`](../../genie/historia_turing.geniespace.json):
tabelas gold do Source System `wikidata` (`linha_do_tempo` e `perfil_personagens`), instruções da
persona, perguntas de exemplo com SQL e benchmarks. O deploy cria e atualiza o agente e sobrescreve
edições feitas na interface, então toda mudança vai no JSON.

O Genie não é treinado: ele aprende com as tabelas e seus comentários (publicados pelo dbt), as
instruções, os exemplos de SQL e o feedback. Para melhorar uma resposta ruim, corrija a SQL dela
nos dados reais e acrescente-a como exemplo no JSON (ids de 32 hex, listas ordenadas por id;
`tests/test_genie_spaces.py` confere).

As instruções proíbem completar com o que o modelo sabe de fora das tabelas, mesmo que seja verdade, e pedem
sobriedade sobre a condenação, a sexualidade e a causa da morte de Turing. Depois de mudar o JSON, refaça as
perguntas de teste da issue #74.

O Genie responde a partir de SQL, então a persona fica no tom das respostas. Para uma conversa
mais livre, o passo seguinte é um agente com prompt de persona que usa este Genie como ferramenta
de fatos, e textos biográficos (Wikipédia) para dar voz ao personagem.

O app `apps/indicadores-bcb` conversa com este agente e mostra as duas tabelas na página `/alan-turing`, por
enquanto só dentro do Databricks Apps: no site público o agente está fechado (`publico: false` em
`lib/cadastro.ts`). Os acessos das duas identidades estão no bundle e nos `grants` dos dois modelos gold.

O Wikidata devolve inglês quando falta português; `idioma_descricao` (`pt` ou `en`) diz em qual língua cada
descrição veio. Em nascimento e morte ela é nula, porque a descrição é o nome do lugar.

Para outro protagonista, acrescente o QID dele às consultas de `config/platform/ingestions/wikidata.yml`
e crie um agente próprio (as tabelas já trazem `protagonista_id`).
