# Teia de Relações — Plano de implementação (Narrador V1)
> **Vassalagem:** desde 2/12/2026 tem fonte única no acervo (`public/cormyr/data.js`).
> As seções V1.6–V1.8 abaixo descrevem a leitura das fichas, que agora é apenas
> conferência. Ver [VASSALAGEM-FONTE-UNICA](./VASSALAGEM-FONTE-UNICA.md). Todas as fontes únicas: [FONTES-UNICAS](../FONTES-UNICAS.md).

**Status atualizado em 30/11/2026:** o núcleo da Teia privada e sua camada
compartilhada já têm implementação na `main`, mas a homologação com
sessões Firebase reais continua necessária. Esta página conserva o histórico
das fases iniciais; a iteração de mediação e mapa aprimorado está detalhada
em [V1.9](./V1.9.md), ainda sob revisão na PR #763, sem publicação.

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
- Serviço de domínio proposto: `src/server/firebase/cloud-relations-service.mjs`.
- Regras puras e testes em `src/server/firebase/cloud-relations-core.mjs`.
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

## Implementado nesta branch (ainda sem publicação)
- `src/components/relations/FirebaseNarratorRelations.tsx`: mapa inicial, filtros,
  relações direcionais, pactos, obrigações, entidades e histórico.
- `src/components/relations/FirebaseNarratorConsequences.tsx`: fila de propostas
  e aprovação/rejeição manual, com seleção das fontes definitivas Firebase.
- `src/server/firebase/cloud-relations-service.mjs`: leitura e escrita autenticada,
  versionamento otimista, idempotência, evidência obrigatoriamente final, auditoria.
- `src/server/firebase/cloud-relations-core.mjs`: validação do domínio e dos efeitos.
- `src/routes/api/firebase-cloud-relations.ts`: somente POST autenticado,
  indisponível sem `CORMYR_FIREBASE_CLOUD_RELATIONS_ENABLED=true`.
- Entrada exclusiva no menu do Narrador em `FirebaseOfficialFrame` e
  integração em `src/routes/firebase-access.tsx`. Os layouts legados foram
  deliberadamente preservados para respeitar seus hashes de regressão.

### Contrato da API privada V1
Ações de leitura: `overview` e `listEvidence`.
Mutação de entidades: `createEntity`, `updateEntity`, `archiveEntity`.
Relações e compromissos: `setAttitude`, `createTie`, `transitionTie`,
`createObligation`, `transitionObligation`.
Consequências: `proposeConsequence`, `applyConsequence`,
`rejectConsequence`.
Toda mutação exige `requestKey` e `expectedVersion` (validados no servidor).
Uma relação inicial precisa existir para aplicar um efeito; proposta não
altera a disposição; o vínculo fonte é revalidado na mesma transação da
aprovação. A aprovação altera **somente** `relationsAttitudes`.

### Evidências
Fontes verificáveis na versão atual:
- `manual`: justificativa própria do Narrador;
- `cloud_mail`: missiva Cloud entregue, não excluída, no mesmo snapshot;
- `cloud_newspaper`: edição Cloud publicada, não cancelada, no mesmo snapshot.

O seletor oferece somente metadados das fontes definitivas — título, ID,
data da campanha — não o conteúdo das cartas.
A conexão com cartas historicamente importadas, dossiês de Espionagem,
cronogramas automáticos e publicação por jogador **não** foi implementada.
Nenhuma inteligência artificial cria relações automaticamente.

### Critérios de homologação e publicação
1. No pull request em rascunho, executar build, testes de domínio, testes
   de regressão e revisão de segurança.
2. Usar uma conta real de Narrador no Firebase para testar `overview`,
   gravações, recarregamento e bloqueio de duplicatas.
3. Testar identidade real de Jogador, Editor e sessão revogada:
   `overview`, `listEvidence` e **todas** as mutações devem negar acesso.
4. Conferir que `Sua vez`, `Mediação`, `Sem ação`, Jornal e HUB Temporal
   continuam sem regressão, e nenhum dado da Teia aparece em requisições públicas.
5. Somente após homologação, disponibilizar a flag privada de runtime e
   publicar pelo Firebase App Hosting. A flag permanece **ausente/desligada**.
6. Reversão operacional: desligar a flag; o acervo privado permanece intacto,
   sem exclusões nem migrações destrutivas.

### Testes direcionados
```sh
node --test src/server/firebase/cloud-relations-service.test.mjs
bun run test -- src/lib/relations/domain.test.ts
bun run build
bunx tsc --noEmit
```

**Observação de infraestrutura:** os sete erros TypeScript conhecidos em
`operational-spy-narrator.ts` e seu arquivo de teste já estão presentes
na `main` e devem ser tratados separadamente. Este módulo não altera
o serviço operacional de Espionagem.

## Mapa relacional — ampliação de homologação (V1.1, nesta branch)
- O mapa apresenta **disposições políticas direcionais** A→B e B→A com
  cores de aliança, neutralidade ou hostilidade. A ausência de disposição
  permanece diferente de uma disposição neutra (0).
- A opção **Mostrar pactos e favores** acrescenta traços azuis para tratados
  ativos e linhas ocres pontilhadas para obrigações em aberto. Propostas,
  vínculos rompidos e obrigações quitadas não são apresentados como vigentes.
- O Narrador pode alternar essa sobreposição e a visão radial/polarizada.
- A visualização focal apresenta **12 entidades por página**, com navegação
  para conexões seguintes e anteriores, contagem real de vínculos e ordenação
  estável pelo nome. O limite limita **somente o desenho**, não exclui dados
  históricos das abas de relações, pactos ou histórico.
- Brasões são obtidos exclusivamente dos caminhos locais reconhecidos do
  cadastro de Casas. Recursos remotos são substituídos pelo símbolo padrão.
- Entidades arquivadas ficam fora da malha ativa, preservando o histórico
  e os registros prévios para o Narrador.

### Limitações ainda abertas
- A chamada privada `overview` é paginada nas coleções de opiniões,
  tratados, obrigações, consequências e acontecimentos, mas mantém limites
  explícitos para o catálogo de Casas e entidades extras e 850 KB por
  resposta. Contagens globais independentes ainda não foram implementadas;
  a interface identifica os indicadores como registros **carregados**.
- O mapa registra estados **informativos**. Pacto, favor ou consequência não
  afetam automaticamente tesouro, exércitos, espionagem ou jogadores.
- Nenhum teste em emulador ou com identidade real do Firebase substitui o
  aceite específico de homologação. O projeto ainda depende desse gate.

### Paginação e consultas focais (V1.2 — sem deploy)
- `overview` retorna até 100 registros **por coleção operacional**
  (`attitudes`, `ties`, `obligations`, `consequences`, `events`) com
  `pagination[colecao].hasMore` e `nextCursor`. Não falha simplesmente
  por haver mais de 1.000 disposições na campanha.
- `listPage` aceita exclusivamente a coleção permitida e um cursor de
  documento originado de página anterior. Ordem determinística pelo ID
  Firestore (`__name__`) para as coleções de domínio e pela data real do evento
  (`at` decrescente, desempatada pelo ID) no histórico. Páginas de até
  100 itens. Nenhuma paginação é pública ou liberada sem Narrador autenticado.
- `focusRecords` recebe uma referência tipada da Casa/entidade selecionada,
  consulta as seis direções relevantes (disposição, pacto, obrigação), e
  filtra `kind` e `id` completos antes de devolver os vínculos.
  A consulta focal independe da página aberta em “Relações”.
- `getAttitude` consulta, por referência exata e autenticação atual, a
  disposição necessária para aprovação de consequência. A interface não
  assume que um registro está ausente por não estar na primeira página.
- A tela mostra contagens **carregadas** e carrega páginas adicionais
  somente mediante ação explícita, preservando a responsividade.
  Consulta focal não é repetida a cada avanço da lista geral.
- Todas as respostas passam pela autorização privada antes e depois
  da leitura e conservam limite de bytes. Testes abrangem 1.201
  disposições, navegação completa por cursor e negação para Jogador,
  Editor e usuário não autenticado.

**Limites remanescentes, sem ocultação silenciosa:** catálogo de
entidades adicionais com mais de 300, mais de 250 Casas canônicas,
qualquer uma das seis consultas focais com mais de 500 registros e
respostas acima de 850 KB falham de forma explícita e sem revelar conteúdo,
até existir uma paginação de foco ainda maior. Os indicadores da tela
não se apresentam como totais oficiais quando o conjunto consultado
ainda está paginado.

**A integração ainda depende de homologação com contas reais do Firebase,
testes negativos de segurança e aceite antes de qualquer flag/deploy.**

### Gestão completa de compromissos e histórico (V1.3)
- O Narrador pode ratificar ou rejeitar uma proposta de pacto; suspender,
  retomar, registrar cumprimento, rompimento ou expiração quando o estado
  atual permitir. Tratados encerrados não podem ser reativados.
- Uma obrigação em aberto pode ser quitada, perdoada, registrada como
  descumprida ou cancelada. Estados finais não são reabertos.
- Todas as transições exigem uma justificativa, controle de versão otimista,
  token autenticado e auditoria transacional. As decisões definitivas pedem
  confirmação adicional na interface. **Nenhum prazo aplica transições
  automaticamente.** O HUB Temporal segue intacto.
- O histórico conserva a ordem temporal e oferece **Carregar mais 100
  acontecimentos**, sem ocultar ações antigas depois dos primeiros 100.
  O teste de regressão cobre mais de 200 eventos e horários repetidos.
- Os testes do serviço cobrem transições válidas e inválidas, reversões
  indevidas e ausência de mudança automática na disposição política.

A aprovação dos testes locais e de CI não substitui a homologação Firebase
autenticada com perfis reais de Narrador, Jogador, Editor e sessões revogadas.

### Relatório focal e filtro regional (V1.4 — branch de homologação)
- A aba **Mapa** oferece **Exportar relatório** somente quando a consulta
  focal de uma Casa/entidade foi concluída com sucesso. O arquivo TXT em UTF-8
  é gerado localmente no navegador autenticado do Narrador; não é salvo no
  Firebase nem enviado a jogadores, Editor-chefe ou APIs públicas.
- O relatório reúne as disposições **direcionais**, os pactos em todos os
  estados, favores e obrigações da entidade selecionada, com nomes de
  contrapartes, justificativas, termos e datas de Harptos quando registrados.
  Relações inexistentes não viram neutralidade, e compromissos encerrados não
  são mostrados como vigentes.
- A aba **Entidades** permite filtrar por região, em combinação com a busca
  textual. O filtro não altera cadastro, acesso nem dados persistidos.
- IDs especiais do Firestore (`.` e `..`) são rejeitados nas referências do
  servidor e nas regras puras do cliente, com testes negativos.
- A exportação exige sucesso de `focusRecords`; limites de consulta não são
  disfarçados com relatórios parciais. O relatório não substitui o histórico
  imutável nem executa mudanças na economia, Missivas, Espionagem ou HUB.

**Validações pendentes antes da produção:** build e suíte da PR após estes
commits; teste de download em navegador autenticado, revisão de acessibilidade
e homologação Firebase com Narrador, Jogador, Editor e sessão revogada.

### Agenda de prazos no calendário de Harptos (V1.5 — branch de homologação)
- A aba **Prazos** consulta a entidade focal inteira usando `focusRecords`,
  com aviso explícito se o limite privado impedir uma resposta integral.
  Não deriva conclusões dos primeiros 100 registros da visão geral.
- A data de referência vem **exclusivamente** do HUB oficial validado na API
  do Narrador (`overview.campaignDate` e `calendarVersion`). O cliente não
  utiliza `Date`, relógio local nem calendário gregoriano para calcular prazos.
- O cálculo considera os doze meses de 30 dias, Midwinter, Greengrass,
  Midsummer, Highharvestide, Feast of the Moon e o Shieldmeet nos anos
  divisíveis por quatro, preservando a sequência real dos dias de Harptos.
- São exibidos pactos **ativos** com `endDate` e obrigações **em aberto**
  com `dueDate`: prazo ultrapassado, vence hoje, até 10 dias ou futuro.
  Registros sem prazo e compromissos já encerrados não produzem alertas.
- Alertas **não alteram estados**, não geram missivas, cobranças, penalidades
  ou efeitos em outros módulos. O Narrador registra qualquer transição de
  estado manualmente, com justificativa e auditoria, em **Pactos e Favores**.
- O servidor confirma autorização e versão da data oficial antes e depois
  da leitura privada. Se o HUB avançar durante uma consulta, a resposta é
  rejeitada para evitar classificar prazos com data inconsistente.
- Novos testes validam festividades, ano bissexto, transição de ano, filtros
  de estados, prazo inválido e a permanência de pactos e obrigações após o
  avanço do calendário.

**Aceite pendente:** testes de CI na versão atual, teste com identidades
Firebase reais e validação da agenda no navegador do Narrador. A flag
permanece desligada em produção.

### Fontes oficiais: vassalagem e Espionagem (V1.6 — somente Narrador)
- Nova aba **Fontes oficiais** consulta uma Casa oficial de cada vez, sem exibir
  dados em jogador, editor ou telas públicas. Toda resposta passa pela mesma
  autorização Firebase Auth revogada, perfil Narrador/admin, runtime privado,
  calendário consistente, nova validação antes de retornar e limite de bytes.
- **Vassalagens:** exclusivamente `houseEconomies` de uma Casa ativa,
  reconciliada com `migrationNobleHouseStage/sheets`, com IDs, versão e
  hashes canônicos de ambos os estados conferidos. O estado pode ser
  *proposto*, *aprovado* ou *encerrado*; somente referências existentes no
  cadastro oficial de Casas recebem vínculo de Casa. Se a fonte não está
  reconciliada, a tela diz **indisponível** e nunca interpreta a ausência como
  inexistência de vassalagens.
- **Espionagem:** consulta de leitura exclusivamente aos registros da camada
  operacional `spyOperations`, quando a flag original da Espionagem e
  `spyReadApproved` estão habilitados. O retorno é reduzido ao ID, Casa de
  origem, Casa-alvo, tipo, situação e papel da Casa focal. Não expõe nomes ou
  IDs de agentes, astúcia, objetivos, descobertas, dossiês, conteúdo das
  investigações, modificadores nem rolagens. O acesso é negado se a aprovação
  for revogada durante a consulta.
- A listagem operacional **não equivale ao acervo histórico importado**;
  esse permanece no módulo Espionagem. Ausência de operações adicionais na
  camada operacional não é apresentada como ausência de espionagem na campanha.
- Vassalagens e operações não geram disposição política, pacto, dívida,
  consequência, alerta, mudança de estado, decisão de Espionagem nem
  transmissão a jogador/editor. A leitura é completamente isolada dos motores.
- Testes negativos cobrem Jogador, Editor, identidade inativa, IDs de
  entidades não oficiais, fontes de vassalagem não conciliadas, operação
  malformada, identificadores duplicados e ausência de vazamento de agentes.
- **Gates de publicação:** CI da PR, homologação Firebase Auth com perfis reais,
  teste negativo de acesso ao endpoint e ausência de exposição em caches
  públicos; flag da Teia continua desligada.

**Escopo da próxima iteração:** leitura agregada do acervo histórico de
Espionagem, caso a homologação de segurança e desempenho autorize, mantendo
origem e camada operacional explicitamente separadas.

### V1.7 — arquivo histórico da espionagem e suserania inversa

- A aba **Fontes oficiais** oferece duas consultas privadas e **sob demanda**,
  separadas da primeira carga de `overview` e do mapa: **Consultar arquivo
  histórico** e **Pesquisar suseranos registrados**.
- **Espionagem histórica:** `focusSpyArchive` utiliza exclusivamente a
  tabela importada `spy_operations` via `readWorkspaceTable`, que verifica
  a integridade do workspace e seus apontamentos. Os registros são projetados
  com limite de 1.000 operações totais / 100 vínculos focais e devolvem
  somente operação, Casa de origem e Casa-alvo, papel, tipo e **estado na
  importação**. Não expõe identidade do espião, objetivos, achados, rolagens,
  dossiês nem dados de outros alvos. Histórico não é reclassificado como
  operação vigente nem modifica a camada operacional.
- **Suserania inversa:** `focusSuzerains` consulta **sob demanda** até
  250 fichas operacionais usando projeção Firestore somente dos campos de
  identidade e vassalagem. Apenas fichas que referenciam a Casa focal geram
  leituras completas (máximo 50), conferindo ID da Casa, autorização,
  origem `migrationNobleHouseStage/sheets`, versão e hashes canônicos do
  estado importado e do estado operacional. Os vínculos conservam as
  situações *proposta*, *aprovada* e *encerrada*. Mais de um vínculo
  confirmado não é resolvido nem corrigido automaticamente.
- **Cobertura parcial obrigatória:** Casas ainda não conciliadas ou sem ficha
  operacional podem não aparecer na busca inversa. Assim, retorno vazio
  significa somente “nenhum vínculo confirmado nas fontes verificadas”,
  não “esta Casa não tem suserano”. Nenhum vínculo vira automaticamente um
  tratado da Teia.
- Ambos os endpoints herdam autenticação revogada, aprovação de Narrador,
  verificação de acesso antes e depois da leitura, data oficial do HUB
  estável, limite de resposta e proibição de cache público. A interface
  invalida respostas antigas quando muda a Casa ou sessão.
- Os testes verificam escopos do Narrador, Jogador e Editor, adulteração
  de hashes, registros históricos malformados e ausência de exposição de
  nomes/IDs de agentes e achados de Espionagem.

**Não publicar:** as consultas seguem restritas à PR de homologação. A
aprovação de CI não substitui o teste de identidades reais, revisão de custos
de leitura e revisão visual no navegador. Não existem gravações da Teia nas
fontes de vassalagem, espionagem ou calendário.

### Conciliação de espionagem e consultas de suserania em lotes (V1.8 — homologação)

- A aba **Fontes oficiais** possui conciliação visual **somente quando as
  duas fontes estiverem integralmente disponíveis** e a leitura operacional
  tiver sido aprovada. Não consulta dados de agentes nem corrige automaticamente
  qualquer registro.
- A comparação cruza registros importados e operacionais **pelo ID exato da
  operação**; confere Casa de origem, Casa-alvo, tipo e papel da Casa focal.
  Divergência de identidade ou duplicidade é marcada como erro de integridade,
  nunca convertida em uma operação aparentemente válida.
- Mostra quantas missões mudaram de estado desde a importação, quantas
  permanecem com o mesmo estado, quantas aparecem só no acervo importado e
  quantas aparecem só na camada operacional. As duas últimas categorias
  **não permitem inferir** qual é o estado atual das operações sem sobreposição.
  Nenhuma informação de espiões, objetivos, rolagens ou dossiês é retornada.
- A consulta inversa de suserania continua limitada a 250 fichas operacionais
  examinadas, 50 candidatas e 100 vínculos. As candidatas agora são verificadas
  em lotes de até **oito Casas** (máximo 16 leituras pontuais por lote),
  reduzindo latência e evitando concorrência ilimitada.
- Cada candidata precisa superar identidade, reconciliação, versão e hashes
  dos estados de origem e operacional. **Qualquer falha bloqueia a resposta
  inteira**, sem retornar subconjuntos enganosos.
- Testes: comparação de estados e identidade, proteção contra duplicidade,
  fontes vazias, ausência de mutação e consulta inversa com 19 Casas
  atravessando mais de um lote.

**Publicação continua pendente:** CI da V1.8, revisão de custo e latência com
dados reais autorizados, homologação com identidades Firebase de Narrador,
Jogador e Editor, e validação de navegação no navegador.
