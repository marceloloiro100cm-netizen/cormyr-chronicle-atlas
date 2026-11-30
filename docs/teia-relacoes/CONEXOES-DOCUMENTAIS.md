# Conexões de vassalagem — Teia de Relações

Fonte: `public/cormyr/data.js`, espelhada em `scripts/firebase/cloud-relations-catalog.mjs`. Este é um **grafo documental de hierarquia**, não uma carga de tratados ativos.

## Cobertura verificada

- Casas no catálogo: **172**
- Relações vassala → suserana documentadas, regionais ou históricas: **165**
- Casas com ao menos uma aresta, como vassala e/ou suserana: **170**
- Casas sem nenhuma aresta sustentada pelo cadastro: **Obarskyr e Montgomery**
- Casas sem suserano indicado mas com Casas subordinadas: Phelles, Von der Harten, Erdusking, Marliir e Drauthglas
- Outras Casas sem suserano indicado, **sem subordinados**: Obarskyr e Montgomery

## Regras de visualização

- A Teia do Narrador desenha essas ligações diretamente da hierarquia do catálogo, mesmo que as disposições políticas, pactos e favores estejam vazios.
- Setas roxas: a ponta inicial é a vassala; a seta indica a suserana.
- Documentadas: linha contínua; regionais: tracejado longo; históricas: pontilhado.
- Clique, toque ou teclado abrem o dossiê, que preserva a classificação e nota documental.
- O mapa exibe até 12 Casas vizinhas por página, percorrendo todas as conexões do foco sem truncar o total.
- Nenhum registro é criado automaticamente nas coleções `relationsTies`, `relationsAttitudes`, `houseEconomies`, `migrationNobleHouseStage` ou em correspondências.

## Pendências de decisão do Narrador

**Obarskyr e Montgomery:** o cadastro atual não comprova a qual Casa prestam vassalagem nem se são suseranas de outra Casa. Para atender literalmente a regra de uma conexão por Casa, é necessária uma atribuição oficial aprovada pelo Narrador e depois atualizada no catálogo fonte. A Teia não atribui ligação imaginária com Phelles, com a Coroa, nem com qualquer Casa da mesma região.

Validação por testes:
- Cobertura por Casa e ausência de vínculos inventados;
- Arestas filtradas por foco e paginadas até o fim;
- Dossiê e estilo de vínculo histórico separados dos pactos e opiniões;
- Ausência de impactos políticos ou econômicos automáticos.

## Escopo de autorização

A visualização das conexões documentais está no mapa reservado ao Narrador. Não altera visibilidade dos boletins públicos nem introduz acesso às correspondências, espiões ou registros privados de outras Casas.
