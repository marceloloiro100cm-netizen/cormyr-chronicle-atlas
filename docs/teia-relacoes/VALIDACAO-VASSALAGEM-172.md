# Validação de suserania — 172 Casas de Cormyr

**Fonte de verdade:** `public/cormyr/data.js` (`regions[].houses[].hierarchy`), sem inferências de textos literários ou de vínculo de jogador.

## Resultado da auditoria

- **172 Casas**, 11 regiões, 172 identificadores únicos;
- **165 vínculos com suserano resolvido** para IDs existentes no mesmo catálogo;
- **141 documentados**, **10 regionais**, **14 históricos com suserano**;
- **6 Casas sem suserano indicado**: Von der Harten, Erdusking, Marliir, Obarskyr, Montgomery e Drauthglas;
- **1 Casa da Coroa:** Phelles, sem suserano dentro das Casas;
- Nenhuma referência inválida, ciclo, relação consigo mesma ou duplicidade de ID.

### Natureza dos dados

| Classificação | Casas | Interpretação |
|---|---:|---|
| Documented | 141 | Hierarquia registrada no cadastro |
| Regional | 10 | Organização regional do Atlas; não prova tratado ratificado |
| Historical | 16 | Referências históricas; duas sem suserano definido |
| Unknown | 4 | Suserano não identificado |
| Crown | 1 | Casa da Coroa |

O arquivo `VALIDACAO-VASSALAGEM-172.csv` contém **todas as 172 linhas**, incluindo IDs de Casa e de suserano, região, classificação e nota original do cadastro.

## Importação no módulo

O serviço privado `cloud-relations-service.mjs` passa a usar também a projeção canônica `cloud-relations-catalog.mjs` para oferecer todas as Casas no banco da Teia, mesmo quando apenas um subconjunto possui ficha operacional Firebase ativa.

**Esta importação é de catálogo de referências**, não uma alteração de `migrationDomainStage`, `houseEconomies` ou `migrationNobleHouseStage`. Um vínculo `parent` é mostrado como hierarquia documental, não criado em `relationsTies`. As disposições `relationsAttitudes` continuam inexistentes até decisões explícitas do Narrador.

Seis entidades adicionais foram incluídas no cadastro: **Zhentarim, Harpistas, Ordem da Manopla, Enclave Esmeralda, Aliança dos Lordes** (facções), e **Companhia de Comércio** (mercantil). Nenhuma organização recebeu relações presumidas.

## Limitação importante

A conferência integral acima prova **consistência dos vínculos do cadastro público**. Ela **não comprova que as 165 relações continuam ativas no jogo**: algumas são históricas ou regionais. O confronto com fichas operacionais exige leitura autorizada de `houseEconomies`, conciliação de hash e revisão pelo Narrador para cada Casa com ficha ativa. Casas sem ficha reconciliada não podem ser declaradas sem vassalos nem sem suserano operacional.

A Teia contém uma aba `Vassalagens` com a proveniência e os filtros para revisar as Casas individualmente, sem alterar relações políticas nem economia.

## Atualizações e controle de divergência

A suíte `cloud-relations-catalog.test.mjs` compara a projeção com o cadastro público por ID, nome, região e suserano; mudanças futuras em `data.js` devem atualizar juntos o catálogo importado e este relatório, mediante revisão. O Narrador deve aprovar divergências históricas antes de transformá-las em tratados operacionais.
