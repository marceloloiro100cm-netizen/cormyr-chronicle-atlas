# Teia de Relações — etapas 2 e 3

**Status:** branch de homologação; não representa liberação ao público ou publicação do Firebase.

## Etapa 2 — navegação e Missivas

### Mapa do Narrador
- Zoom centrado no cursor, roda do mouse, pinça com dois ponteiros, pan no fundo, botões **− / escala / + / Enquadrar** e reset.
- A escala do SVG respeita os limites **45%–260%**; o enquadramento considera o foco e os 12 vizinhos da página.
- As conexões adicionais continuam paginadas; o mapa não corta vínculos silenciosamente.
- O controle de movimentação não modifica dados políticos.

### Atalho Impacto na Teia em Missivas
- Visível **somente no Conselho Firebase do Narrador, seção Missivas**, sem alterar o arquivo de Chancelaria preservado pela trava de integridade.
- Consulta `overview` e `listEvidence`, serviços privados do Narrador. A lista aceita exclusivamente correspondência com `source=firebase-cloud`, snapshot correto, estado entregue, `deliveredAt` verificável e sem exclusão.
- A projeção de metadados fornece título, data e IDs das Casas de origem/destino **somente ao Narrador**. Não fornece corpo, UID, jogador ou conteúdo de resposta.
- Ao abrir uma Missiva com `?carta=<id>` e estar dentro das fontes consultadas, o formulário pode preencher a fonte. Ao selecionar uma carta, pode sugerir as Casas de origem e destino. O Narrador confirma direção, intensidade e justificativa.
- A operação é `proposeConsequence`, com chave idempotente e origem `cloud_mail`. O servidor valida a evidência **dentro da transação**. Não aplica a disposição política, não ratifica pacto, não move recursos e não altera a Missiva.
- A revisão permanece na aba **Teia → Consequências**. Antes de aprovar, o servidor reconfirma a fonte e a versão da disposição.
- A lista é limitada às fontes recentes já cobertas por `listEvidence`; outras cartas exigem melhoria de paginação/catálogo. A ausência no seletor não indica inexistência.

## Etapa 3 — dossiê e exploração

- Linhas de disposições direcionais (A→B e B→A) são selecionáveis por mouse, toque e teclado. O dossiê mostra sentido, disposição, justificativa e atualização; vínculos formais mostram termos e vencimentos no calendário de Harptos.
- As ligações recíprocas continuam em trilhas opostas para não ficarem encobertas.
- **Organizar nós** ativa o arraste local de medalhões; **Restaurar posições** remove os deslocamentos. Nenhuma posição é enviada ao Firebase ou armazenada em navegador ou no perfil do jogador.
- O modo automático **Radial/Polarizado** continua sendo o padrão e pode ser retomado sem gravar.
- **Percepções privadas de jogador:** decisão arquitetural de não escrever sobre `attitudes` oficiais nem publicar anotações privadas nesta rodada. Para implementar posteriormente será necessário domínio separado por Casa, autorização de leitura/escrita atrelada a vínculo atual, revisão de revogação, projeção mínima e controles claros de consentimento. Não se deve criar a falsa ideia de que anotações pessoais equivalem a relações oficiais.

## Critérios de aceite
1. Testar zoom e controles em desktop, teclado e celular (pinça/PWA).
2. Testar 30+ vínculos e várias páginas com foco alternado; validar desempenho e ausência de dados perdidos.
3. Criar A→B positiva e B→A negativa; conferir separação das linhas e dossiês.
4. Com Narrador, criar proposta referenciando Missiva **entregue**; confirmar status `pending` e ausência de qualquer mudança até revisão deliberada.
5. Tentar referenciar Missiva rascunho, agendada, apagada ou snapshot divergente; o servidor deve recusar.
6. Testar que Editor, Jogador e conta revogada não conseguem executar `listEvidence` ou `proposeConsequence`.
7. Com duas Casas reais, validar que a visão compartilhada não recebeu nenhum dossiê privado, evidência, conteúdo de Missiva ou informação interna.
8. Executar build, TypeScript, testes de componentes e testes Firebase sem alterar os arquivos travados da Chancelaria.
