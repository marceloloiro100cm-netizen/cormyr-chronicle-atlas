# Teia de Relações — uso pelo Narrador

## Entrada no Conselho atual

1. Acesse **https://atlas.cormyr.com.br/auth** e entre com sua conta
   Firebase de Narrador já autorizada na campanha.
2. No Conselho, selecione **Teia de Relações** no menu lateral.
   No celular, utilize **Mais módulos → Teia de Relações**.
3. A página direta é **https://atlas.cormyr.com.br/firebase-access?secao=teia**,
   mas exige a mesma autenticação e permissão de Narrador.
4. Se a API ainda responder 503, não cadastre dados em outro lugar:
   confira o rollout efetivamente servido, o segredo existente
   `CORMYR_FIREBASE_SNAPSHOT_ID` e o estado de reconciliação do runtime.
   Nenhuma permissão pode ser contornada pela interface.

## O que o Narrador pode fazer

- Selecionar entre as Casas oficiais e consultar a malha de vínculos.
- Cadastrar mercadores, NPCs, facções ou instituições extras.
- Registrar **disposições direcionais** (-3 a +3) com justificativa.
  Não registrar relação equivale a **não informado**, e não a neutro.
- Registrar, ratificar e gerenciar pactos e tratados. Os compromissos
  têm estados e histórico, e **não** são ativados automaticamente.
- Registrar favores, dívidas e outras obrigações com prazos de Harptos.
- Propor consequências políticas com prova manual ou referência a
  Missivas/Jornal; só aplicar ou rejeitar após revisão explícita.
- Consultar a agenda de prazos com a data oficial do HUB, sem cobrança
  ou vencimento automático.
- Usar **Fontes oficiais** para consultar vassalagens, possíveis
  suseranos e Espionagem operacional/histórica. As fontes são consultivas:
  não criam vínculos, não divulgam dossiês e não alteram o módulo de Espionagem.
- Exportar um relatório textual local da Casa selecionada.

## Escopo e proteções

- Jogador e Editor-chefe recebem **uma Teia compartilhada separada**,
  com apenas comunicados publicados expressamente pelo Narrador.
  Todas as consultas e ações privadas do Narrador continuam bloqueadas
  no servidor para esses dois perfis. Consulte `JOGADOR-EDITOR.md`.
- Todas as operações usam Firebase Auth, verificação de revogação,
  permissões efetivas do Narrador, runtime privado e auditoria.
- Não existe cópia de credenciais no repositório, nem acesso anônimo
  a Firestore: `firebase/firestore.rules` bloqueia leitura/escrita diretas.
- O menu funciona no **Conselho atual** (`PlayersArea`) e não apenas
  na interface legada de `/firebase-access`.
- As gravações da Teia ficam nas suas próprias coleções
  `relations*`. Não gravam Missivas, Espionagem, Casas, Tesouro ou calendário.

## Conferência após a publicação

1. Confirmar que o **SHA do main está servindo em 100%** do domínio
   pelo workflow independente de convergência do App Hosting.
2. Confirmar o workflow **Teia de Relações — production anonymous boundary**:
   acessos sem token devem receber HTTP 401 JSON com `no-store`.
   Ele não usa nenhuma credencial real e não comprova perfil de Narrador.
3. Com a conta real de **Narrador**, abrir a Teia e confirmar que o
   catálogo de Casas e a data do HUB aparecem sem criar dados falsos.
   Fazer um registro de disposição apenas se houver uma decisão real de jogo.
4. Com contas reais separadas de **Jogador** e **Editor-chefe**, confirmar
   que aparece somente a **Teia compartilhada**, nunca os módulos internos.
   Jogador testa proposta limitada à Casa editável e Editor confirma que
   não possui comandos de publicação ou proposta. Testar diretamente a
   negativa HTTP 403 das ações privadas. Nunca publicar tokens em logs.
5. Testar o modo celular e a troca de Casas. Registros privados antigos
   não devem reaparecer após a troca de sessão.

## Retorno seguro (rollback)

Se houver vazamento, regressão ou falha persistente, trocar **apenas**
`CORMYR_FIREBASE_CLOUD_RELATIONS_ENABLED` para `"false"` em
`apphosting.yaml` e publicar um novo commit auditado. Isso desliga o
endpoint sem apagar históricos e não interfere nas demais funções do Atlas.
A navegação poderá permanecer visível ao Narrador durante a transição,
mas exibirá aviso de indisponibilidade.

**Aceite do Narrador é independente do aceite geral dos jogadores.**
A Teia não libera migrações, funcionalidades ou dados de outros módulos.
