# Conexões feudais — Teia de Relações (1522 CV)

Fonte: `public/cormyr/data.js`, espelhada no catálogo `scripts/firebase/cloud-relations-catalog.mjs`.

## Estado registrado pelo Narrador

- **173 Casas no acervo**, das quais **171 existentes** e **2 extintas**, Marliir e Obarskyr.
- **170 conexões hierárquicas mapeadas** entre Casas existentes; **166 atuais ou regionais** e **4 apenas históricas, com situação atual a confirmar**.
- **171/171 Casas existentes possuem alguma conexão no catálogo**; **168/171 possuem uma conexão atual/regional identificada**.
- **Montgomery → Iverson**, vassalagem documentada por determinação do Narrador.
- **Evenhand**, Casa Maior de Helmlands, é a suserana atual das dez antigas vassalas de **Marliir**.

As dez Casas transferidas são **Aunkspear, Axehand, Darendaal, Darstan, Dracohorn, Emmarask, Huntingdown, Longbrooke, Redbow e Skatterhawk**. Para cada uma, `hierarchy.parent = Evenhand` e `hierarchy.formerParent = Marliir`. Marliir não recebe uma aresta vigente e é marcada como extinta.

As **quatro ligações somente históricas** são de Arcantlet, Haldoneir, Melliholli e Tathcrown a **Drauthglas**. O acervo registra essa vinculação anterior, mas não comprova a suserania atual em 1522; por isso, esses vínculos permanecem **pontilhados e pendentes de confirmação**, não são classificados como lealdade vigente.

## Regras do módulo

1. Marliir e Obarskyr são arquivadas na projeção atual, preservadas no histórico das 173 Casas.
2. Novas propostas, disposições políticas, pactos e favores dirigidos a Casas extintas são bloqueados no backend.
3. O mapa exibe setas roxas **vassala → suserana**, com traço pontilhado em vínculos históricos e tracejado nos regionais.
4. Os vínculos históricos de Marliir são guardados no dossiê das dez Casas transferidas, sem duas suseranias vigentes.
5. Nem as relações históricas nem as documentais gravam automaticamente `relationsTies`, `relationsAttitudes` ou mudanças econômicas.
6. A rede mantém paginação de 12 vizinhos por foco, sem suprimir as conexões fora da primeira página.

## Consulta e publicação

A auditoria linha a linha consta em `VALIDACAO-VASSALAGEM-172.csv`, com Casa, status, suserano atual e histórico, região, natureza e proveniência. A publicação exige CI verde e integração à `main`.

## Atualização do catálogo em 1º/12/2026

Susfridun integra Dragon Coast como 173ª Casa e 171ª Casa existente. Por decisão do Narrador, Drauthglas responde a Vaylan, Erdusking a Evenhand, Susfridun a Grandragon e Von der Harten a Phelles. As quatro vassalagens são vigentes em 1522 CV; as ligações históricas anteriores permanecem. Consulte a planilha atualizada `VALIDACAO-VASSALAGEM-173.csv`. O arquivo com 172 Casas é o acervo histórico anterior a Susfridun.
