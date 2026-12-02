# Casamentos documentais — auditoria de 2/12/2026
Campanha: 1522 CV. Escopo inicial: 173 Casas (171 existentes; Marliir e Obarskyr extintas).
## Fontes
- Catálogo público canônico: `public/cormyr/data.js`.
- Histórias individuais: `public/cormyr/histories/<id>.json`, incluindo cruzamentos entre duas Casas quando disponíveis.
- Planilha de referência de 22/10/2026: [Lords](https://docs.google.com/spreadsheets/d/1EerKIbz9u9LWqe4-mkubBEBd79DquHnp/edit). É uma fonte anterior a alterações recentes, não substitui o texto atual.
- Planilha derivada de expansão familiar: [Família](https://docs.google.com/spreadsheets/d/1h62jcrRDorg08OG5oFtS3iMfGRDDFMQM/edit). Não constitui confirmação independente da planilha Lords.
## Resultado parcial
O CSV `VALIDACAO-CASAMENTOS-173.csv` contém uma linha por Casa do catálogo, incluindo as que não aparecem na planilha, sem transformar sobrenomes em fatos. São 168 governantes na planilha de referência; o restante exige consulta direta. Há 18 uniões documentadas vigentes (17 governantes e uma herdeira), quatro históricas (incluindo um ramo familiar) e duas versões conflitantes sobre Helena Buckfast. As demais linhas são triagem, não confirmação. A Casa Monthor sustenta uma versão anterior em contradição com Buckfast, Ebonhawk e a planilha; nenhuma das versões de Helena entra no mapa vigente até conciliação. A união distinta de Lena (Helena) Buckfast com Querido Paertrover é documentada. Não confundir as irmãs.
## Integração
- Catálogo separado em `src/lib/relations/documentary-marriages.ts`, com pessoas, status e evidência resumida.
- Mapa político: vínculo documental rosa, sem direção, com símbolo matrimonial. Mantém vassalagens e pactos formais como conceitos distintos. Se houver casamento político ativo registrado para o mesmo par, evita sobrepor arestas; o registro documental continua no painel.
- Painel focal: atuais, históricos, divergências; consulta bilateral. Histórico e divergência não geram aresta vigente. Casas arquivadas não geram arestas.
- Sem escrita no Firestore, sem tratados artificiais, sem modificações de disposição, economia ou vassalagem, sem publicação automática para jogadores.
- Próximos passos: ler cada fonte individual que ainda está em triagem, conferir noivados, falecimentos e governantes substituídos, confirmar origem dos cônjuges sem sobrenome canônico e conciliar as versões divergentes. Não declarar auditoria concluída com base no CSV.
