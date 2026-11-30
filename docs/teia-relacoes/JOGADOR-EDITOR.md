# Teia de Relações — Jogadores e Redação

## Perfis e permissões

| Perfil | Consulta | Pode alterar |
| --- | --- | --- |
| Narrador | Teia privada inteira e painel **Visão compartilhada** | Publicar/retirar comunicados e analisar propostas; mantém suas decisões diplomáticas privadas |
| Jogador | Catálogo de Casas ativas e **comunicados publicados explicitamente** pelo Narrador | Enviar propostas apenas em nome de Casas que a sua conta pode editar; consultar apenas suas próprias propostas e respostas |
| Editor-chefe | O mesmo catálogo e os comunicados públicos já divulgados | **Nada** na Teia; somente consulta para compor o Jornal |

Não existe acesso anônimo ao endpoint. Jogadores e Editor-chefe não acessam
as ações `overview`, `focusRecords`, `focusSignals`, `focusSpyArchive`,
`focusSuzerains`, `listEvidence`, `getAttitude`, Histórico ou consequências.
Jamais compartilham informações de Espionagem, favores, obrigações, disposições
secretas ou transcrições de Missivas.

## Como usar — Narrador

1. No Conselho, **Teia de Relações → Visão compartilhada**.
2. Selecione uma Casa de origem e, quando aplicável, uma Casa relacionada.
3. Escreva um título e um texto público próprio. O sistema **não copia**
   termos de tratados, razões, espionagem, missivas nem dados privados.
4. Confirme a publicação. Só então ela aparecerá na visão do jogador
   e na visão do Editor-chefe.
5. Se necessário, informe um motivo e **retire a publicação**. O documento
   permanece no histórico privado do Narrador; é removido da consulta compartilhada.
6. Leia as propostas recebidas dos jogadores na mesma aba. Marcar como
   analisada ou recusar exige resposta textual; **não ratifica** tratados.

Um tratado efetivamente válido para o jogo continua sendo criado/atualizado
pelos controles privados de Pactos e Favores. Publicações são apenas
comunicados narrativos, não consequências mecânicas.

## Como usar — Jogador

1. Entre pelo Atlas com sua conta Firebase e abra o atalho
   **Teia de Relações** na área interna.
2. Selecione uma Casa, consulte o mapa de vínculos divulgados e os comunicados.
   Quando não existe ligação publicada, a Teia informa apenas que não há
   informação divulgada; **não significa neutralidade**.
3. Para solicitar uma reunião, aliança ou acordo, use **Enviar proposta diplomática**.
   O seletor de Casa de origem mostra somente as Casas nas quais sua conta
   tem permissão de edição. Escolha a Casa de destino, tipo, título e mensagem.
4. O Narrador recebe a proposta na fila privada. A resposta será mostrada
   apenas ao jogador autor. Não existe envio automático de Missivas nem
   compartilhamento automático do texto original com a Casa de destino.
   O Narrador poderá redigir e encaminhar uma mensagem específica, sob
   controle de acesso, conforme a [V1.9](./V1.9.md) ainda em homologação.

## Como usar — Editor-chefe

No painel da Redação, abra **Teia de Relações**. O Editor-chefe pode pesquisar
Casas, explorar o mapa público e ler os comunicados aprovados, mas não
enviar propostas, retirar publicações ou consultar notas privadas do Narrador.

## Garantias técnicas

- `audienceOverview` e `audiencePage` verificam token Firebase revogado,
  conta ativa e perfil efetivo **antes e depois** da consulta.
- O catálogo retorna apenas nome, região e brasão das Casas oficiais ativas.
- A lista pública é produzida somente de
  `campaignCloudRuntime/<snapshot>/relationsBulletins` com estado
  `published`. Cada resposta usa projeção explícita de sete campos.
  Os registros anteriores em `relationsTies`, `relationsAttitudes`,
  `relationsObligations` e `relationsConsequences` permanecem **privados**.
- `submitPlayerProposal` confere `editHouseIds` de uma identidade válida
  e as duas Casas no cadastro oficial. O pedido é criado com transação,
  idempotência e sem qualquer alteração de pactos, avisos ou espionagem.
- `listNarratorRequests` e `listNarratorBulletins` requerem Narrador
  real, sem aceitar um campo `admin` enviado pelo cliente.
- As respostas do jogador só incluem propostas filtradas no Firestore pelo
  **UID autenticado**. Editor-chefe e outros jogadores não acessam a fila.
- Respostas privadas e publicações não são gravadas no Storage público.
  `firebase/firestore.rules` continua negando leitura/gravação direta.
- Consultas públicas do aplicativo continuam autenticadas e usam
  `Cache-Control: private, no-store`. Não são uma nova página aberta
  na internet.

**Paginação e perda de vínculos:** comunicados publicados são consultados em
páginas de 100; o painel privado de moderação do Narrador e o histórico
de propostas do jogador usam páginas de 50. O Narrador pode consultar
**Pendentes de análise** (filtro aplicado no Firestore, inclusive nas páginas
seguintes) ou **Todas as propostas** para acompanhar o histórico. Os botões
**Carregar mais** consultam novas páginas por cursor, sem extrair um arquivo
inteiro do Firestore a cada acesso. Uma proposta antiga de uma Casa à qual o jogador
não tem mais acesso fica preservada no acervo privado do Narrador, porém
deixa de ser entregue ao jogador. Esse bloqueio não impede a consulta
dos comunicados públicos da campanha. Se o vínculo com a Casa for
restabelecido para a mesma conta, as propostas dela tornam a aparecer.
A consulta por cursor sempre confirma o UID autenticado, e a Redação
não recebe o conteúdo das propostas de nenhuma Casa.

Uma página pode trazer zero propostas autorizadas e indicar que ainda
há páginas seguintes (por conter somente registros de uma Casa anterior).
Nesse caso, o botão **Carregar mais propostas** permite continuar sem
revelar os documentos ocultos.

## Roteiro de aceite de produção

1. Narrador publica um comunicado fictício para duas Casas do teste
   e confere o conteúdo na aba compartilhada; depois retira e verifica
   que não aparece mais nos outros perfis.
2. Jogador A consulta o comunicado, envia proposta usando Casa A
   e recebe resposta do Narrador. O jogador não consegue enviar como
   Casa B sem vínculo autorizado.
3. Jogador B não vê a mensagem nem a resposta privada do Jogador A.
4. Editor-chefe consegue consultar apenas o comunicado publicado, sem
   botões de enviar proposta ou moderar, e a API nega ações privadas.
5. Não criar, publicar ou resolver pactos, obrigações ou espiões durante
   o teste: verificar que as coleções privadas existentes continuam intactas.

**Sem publicação automática:** dados históricos continuam ocultos até o
Narrador decidir compartilhá-los explicitamente.

## Mediação controlada entre Casas (V1.9, não publicada)

O Narrador pode selecionar uma proposta pendente e encaminhar **um novo texto**
para a Casa de destino. O destinatário vê somente esse texto aprovado e pode
responder ao Narrador. A resposta não chega automaticamente ao autor: cabe ao
Narrador informar sua decisão pela proposta original. O Editor-chefe segue
restrito à consulta de comunicados expressamente publicados. As respostas e
o texto original do autor não são disponibilizados à Redação.
