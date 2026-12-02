# Casamentos documentais — auditoria de 2/12/2026
Campanha: 1522 CV. Escopo: 173 Casas (171 existentes; Marliir e Obarskyr extintas).

## Fontes e cobertura
- Catálogo canônico: `public/cormyr/data.js`.
- Histórias individuais: revisão dirigida a estado civil, identificação de cônjuge e Casa natal em todos os 171 registros narrativos disponíveis. Battlestar e Obarskyr não possuem `historyPath`.
- [Planilha Lords de 22/10/2026](https://docs.google.com/spreadsheets/d/1EerKIbz9u9LWqe4-mkubBEBd79DquHnp/edit): 168 governantes, incluindo registros anteriores às mudanças mais recentes. Casamento na planilha não substitui evidência narrativa contraditória.
- [Expansão familiar](https://docs.google.com/spreadsheets/d/1h62jcrRDorg08OG5oFtS3iMfGRDDFMQM/edit): fonte derivada da planilha Lords, não confirmação independente.
- O CSV `VALIDACAO-CASAMENTOS-173.csv` registra uma linha por Casa, fonte individual, resultado sobre seu governante, origem do cônjuge e quantidade de registros associados. Ausência de menção não é prova de solteirice.

## Resultados
- 119 registros de pares de pessoas no catálogo: 82 uniões atuais (81 entre Casas existentes), 28 registros históricos e 9 versões/candidatos não conciliados.
- 79 pares de Casas existentes conectáveis, abrangendo 102 Casas, antes da deduplicação com pactos políticos operacionais. Vários casamentos entre o mesmo par não duplicam a aresta.
- 63 governantes com casamento atual e Casa do cônjuge identificada e conferida; 19 com registro histórico conferido, além de Battlestar, histórico baseado apenas na planilha. A diferença em relação ao total de uniões inclui ramos familiares e mais de um casal por par de Casas.
- 15 registros de ausência de casamento atual com apoio documental; 23 solteiros na planilha sem contradição narrativa localizada. Não confundir estas duas categorias.
- Cônjuges de origem plebeia, externa, desconhecida ou da mesma Casa constam na auditoria, sem autorrelações nem criação de Casas fictícias.
- O casamento de Nestor Spurbright e Elizabeth Marliir permanece documentado, mas a extinção de Marliir impede aresta vigente; preserva-se o vínculo histórico institucional de Tressa Marliir e Amaury Calantar.
- Hornbird, Stonebeard, Stormhorn, Ndele e outras origens não catalogadas não criam novos nós automaticamente.

## Casos pendentes (sem aresta vigente)
1. Helena Buckfast: Henrik Ebonhawk (Buckfast, Ebonhawk e Lords) versus Olivier Monthor (Monthor); Buckfast identifica Olivier como mãe falecida.
2. Halric Farrowbrace: Nyra Ravenhill (Lords e seção de família) versus Selene Calantar (seção de relações do próprio documento).
3. Everend Paerevel Wyvernspur e Cassandra Von der Harten: história registra casamento, catálogo atual identifica Boris como governante; continuidade não confirmada.
4. Bron Immerdusk e Elena Wyvernspur: planilha registra casamento; catálogo identifica Thomas como governante, sem confirmação narrativa da união atual.
5. Harvin Crownrood e Leonora Mareforte: planilha registra casamento, histórias consultadas não confirmam a união.
6. Dimas Aunkspear e Anne Tochmore; Deccos Aunkspear e Mariza Wyvar: esposas documentadas, mas identidade de suas Casas com Torchmore/Wyrvar não confirmada.
São nove candidatos/versões no catálogo, não nove casamentos comprovados. Não se presume morte, divórcio ou nova aliança.

## Integração e segurança
- Catálogo separado em `src/lib/relations/documentary-marriages.ts`, com pessoas, status e referência documental.
- Mapa político: vínculo documental rosa, sem direção, com símbolo matrimonial. Pactos formais existentes têm precedência visual para o mesmo par.
- Painel focal: atuais, históricos e divergências. Histórico, divergência e Casas arquivadas não formam arestas vigentes.
- Sem escrita no Firestore, sem tratados artificiais, sem modificações de disposição, economia ou vassalagem, sem publicação automática para jogadores.
- A auditoria prioriza os governantes e inclui os ramos familiares explicitamente identificados durante a conferência; não constitui uma reconstrução exaustiva de todos os casamentos de ancestrais da história do reino.
- Testes automatizados de simetria, deduplicação, exclusão de históricos e arquivados e correspondência dos identificadores ao catálogo.
