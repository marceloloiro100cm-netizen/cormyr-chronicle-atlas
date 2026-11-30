# Teia de Relações — Plano de implementação (Narrador V1)
**Status:** fundação de projeto; não habilitado em produção.

## Escopo de produto
- Módulo de relações políticas, pactos, favores, obrigações, NPCs e facções.
- **Somente Narrador** em toda a V1: jogador/editor não consultam nem contam registros, inclusive por API.
- Cadastro de 172 Casas do Atlas é fonte canônica de IDs, nomes, brasões e regiões.
- O mapa não substitui Missivas, Espionagem, HUB, Jornal ou economia.
- **Sem dados de demonstração** importados do protótipo HTML. Relação ausente ≠ neutralidade.
- Escala política direcional -3..+3; vínculos formais e favores têm dados e estados separados.

## Front-end
- Adicionar o item `Teia de Relações` **apenas ao perfil Narrador** nas navegações em uso:
  - `src/components/firebase/FirebaseOfficialFrame.tsx`
  - `src/components/players/narrator-missives-hub.tsx` / `players-workspace.tsx`
- Nova área React/TypeScript `src/components/relations/`, sem scripts globais ou HTML não sanitizado.
- Abas: Mapa, Relações, Pactos e Favores, Entidades, Consequências e Histórico.
- Mapa radial/polarizado, lista acessível, filtro por região/Casa, foco e carregamento incremental.
- Não expor telas, botões, URLs públicas nem informações da Teia para jogador/editor.

## Backend
- Endpoint privado proposto: `src/routes/api/firebase-cloud-relations.ts`.
- Serviço de domínio proposto: `scripts/firebase/cloud-relations-service.mjs`.
- Regras puras e testes em `scripts/firebase/cloud-relations-core.mjs`.
- Persistência em coleções novas, sob runtime Firebase de campanha autorizado; **não alterar migrações históricas**.
- Autenticação Firebase revogada verificada, conta ativa, perfil `narrador`, autorização operacional atual e `admin === true` **em toda operação**.
- Firestore direto pelo navegador continua negado; sem endpoints públicos.
- Mutação transacional com `expectedVersion`, `requestKey`, trilha imutável, data do HUB e timestamp real.
- Retorno 403 para editor e jogador sem leitura parcial. Nunca confiar em `profile` enviado pelo cliente.

## Núcleo de dados
- Entidades extras (mercantil, NPC, facção), referenciando Casas canônicas.
- Disposição A→B separada de B→A.
- Pactos, alianças, tratados, vassalagem, embargos e suas vigências.
- Favores, dívidas, promessas, estados e vencimentos.
- Propostas de consequências, aprovação manual e fontes de módulos com IDs reais.
- Eventos imutáveis de auditoria; reversões com evento compensatório.

## Sequência de entrega
1. Modelo, segurança, testes negativos e convenções do runtime.
2. Serviço transacional Firebase/API + CRUD de entidades, relações e eventos.
3. Interface Narrador: lista, mapa, filtros e relatório.
4. Pactos, favores e obrigações.
5. Integração manual de Missivas e calendário oficial, sem alterações nos motores existentes.
6. Fila de consequências idempotente e controlada pelo Narrador.
7. Adaptadores de Espionagem, Jornal publicado e vassalagem; sem efeitos econômicos automáticos.
8. Homologação, CI, Firebase Emulator e publicação por GitHub → Firebase App Hosting.

## Bloqueios antes da publicação
- [ ] Jogador/editor/sem sessão negados no front-end, endpoint e Firestore.
- [ ] Sem dados privados em API pública, cache, log ou bundles estáticos.
- [ ] Recarregamento preserva dados; operações repetidas não duplicam consequências.
- [ ] Avanço do HUB não inventa alterações; rollback preserva histórico.
- [ ] Sem regressão nas filas `Sua vez`, `Mediação`, `Sem ação` e envio de Missivas.
- [ ] Testes da branch e homologação aprovados.
- [ ] Ativação controlada por feature flag, desabilitada por padrão.

**Regra permanente:** alterações somente via GitHub; publicar exclusivamente pelo Firebase App Hosting. Não usar Lovable/Vercel.
