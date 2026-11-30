# Conexões feudais — Teia de Relações (1522 CV)

**Fonte:** `public/cormyr/data.js`; catálogo espelhado em `scripts/firebase/cloud-relations-catalog.mjs`.

## Estado confirmado pelo Narrador

- **172 registros históricos de Casa**, dos quais **170 Casas existentes** e **2 extintas**: Marliir e Obarskyr.
- **166 conexões documentadas vigentes**, projetadas da Casa vassala para a Casa suserana.
- **170 de 170 Casas existentes conectadas** como vassala ou suserana, sem órfãos nem ciclos.
- **Montgomery → Iverson**: nova vassalagem confirmada.
- **Evenhand**: Casa Maior de Helmlands e nova suserana das **dez antigas vassalas de Marliir**.
- **Marliir → Phelles** não foi inferida e **Marliir não recebe conexões vigentes**: está extinta. O registro histórico dos dez antigos vínculos é mantido somente como proveniência documental.

As dez Casas transferidas são **Aunkspear, Axehand, Darendaal, Darstan, Dracohorn, Emmarask, Huntingdown, Longbrooke, Redbow e Skatterhawk**. As Casas continuam em Helmlands, mas agora cada uma tem `hierarchy.parent = Evenhand`, `hierarchy.kind = documented` e `hierarchy.formerParent = Marliir`.

## Regras do módulo

1. Casas extintas são mantidas na auditoria de 172, com `extinct: true`, `archived: true` na projeção para a Teia; **não integram o mapa de relações vigentes**.
2. O backend impede novas disposições, pactos e propostas enviadas a Marliir ou Obarskyr; dados históricos permanecem legíveis, sem serem considerados atuais.
3. A vassalagem é exibida com linha roxa e seta **vassala → suserana**; não altera `relationsAttitudes`, `relationsTies`, `houseEconomies` nem o estágio operacional da Casa.
4. O histórico de Marliir é visível no dossiê da conexão atual das Casas transferidas, como **suserana anterior**, nunca como um segundo pacto vigente.
5. O grafo mantém paginação focal de doze vizinhos por página e distingue vínculos documentais de relações políticas.

## Arquivos de auditoria

`docs/teia-relacoes/VALIDACAO-VASSALAGEM-172.csv`: uma linha por Casa, status de existência, suserano atual, antigo suserano e natureza documental.

## Publicação

Estas alterações precisam passar pela CI e integrar a `main` para surtirem efeito no site. Não são uma operação que grava relações manualmente em Firestore.
