/**
 * Immutable UI baseline from the last complete (pre-Firebase) Cormyr views.
 * 2026-11-29 (Chancelaria, PR #755): players-workspace mantém abas, menus, filtros
 * e a UI integral; apenas passa a identidade já verificada do jogador ao
 * cálculo do contador 'Sua vez', sem alargar autorizações. Diff revisado.
 *
 * The requested migration must reproduce original screens, filters, controls
 * and their effects. None of these source files is allowed to be silently
 * redesigned or dropped to "simplify" the Firebase migration.
 *
 * 2026-11-21 (histórico de imagens, PR #672): o Canvas da Redação
 * recebe apenas um endereço interno por índice de bloco publicado quando a
 * imagem veio do acervo histórico. Mantém todos os controles de edição,
 * recorte, filtro, impressão e layout inalterados; a mudança afeta somente
 * a origem da imagem no Firebase, com aviso se o arquivo não existir.
 * Revisão explícita da paridade antes de recapturar SHA-1.
 * The SHA-1 values are Git blob hashes captured on 2026-11-18 from main.
 * 2026-11-19: PR #598 moved the original council JSX verbatim from
 * routes/_authenticated/jogadores.tsx to components/players/players-workspace.tsx
 * (the route now only renders it) and changed exactly one import line
 * (useServerFn) in admin-panel.tsx and ficha-tab.tsx. Hashes re-captured after
 * that reviewed relocation; layout, controls and filters are unchanged.
 * 2026-11-19 (Missivas v4, PR do proprietário): additive-only change to
 * missivas-tab.tsx (Firebase-only "Marcar como não lida", author "Editar" and
 * "Cancelar envio" while the delivery week is open, Lixeira restore of own
 * cancellation) and players-workspace.tsx (Editor-Chefe read-only Missivas
 * view beside the Jornal). Every original control, filter and RPC name below
 * is retained; hashes re-captured after that reviewed change.
 * 2026-11-19 (área interna, PR seguinte): missivas-tab.tsx hides only the
 * historical-reply and manual round controls inside the Firebase workspace
 * (historical weeks are immutable; the HUB opens weeks) and lets authors
 * manage their own drafts/scheduled letters; players-workspace.tsx shows a
 * safe technical code when the access check fails. Re-captured after review.
 * 2026-11-19 (HUB Temporal): players-workspace.tsx adds, only inside the
 * Firebase workspace, a notice above the Narrator calendar pointing to the
 * Firebase HUB that opens weeks. Re-captured after review.
 * 2026-11-19 (Chancelaria v4): players-workspace.tsx wraps, only inside the
 * Firebase workspace, the player Missivas tab and the Narrator Missivas section
 * in MissivasArea, which opens the Chancelaria (protótipo v4) and keeps the
 * original MissivasTab/NarratorMissivasHub one click away ("Visão clássica").
 * Outside Firebase the originals render unchanged. Re-captured after review.
 * 2026-11-19 (login único): players-workspace.tsx shows the same opening
 * screen (CouncilOpening) while access and the archive load, offers "Sair" on
 * an access error and retries only transient access-check failures (denials
 * still lock at once). Re-captured after review.
 * 2026-11-19 (item 1, telas Firebase ocultas): adição exclusivamente
 * condicional ao workspace Firebase de um acesso a diagnóstico de contas
 * no menu do Narrador e de uma aba de economia Firebase na Ficha.
 * Nenhuma guia, filtro ou ação preexistente foi removida ou modificada.
 * A mudança reaproveita componentes e rotas Firebase já existentes.
 * 2026-11-19 (item 2, calendário): no Conselho Firebase a seção
 * Calendário usa FirebaseNarratorWeekDraft. Fora do Firebase a tela
 * NarratorCalendar original permanece intacta; nenhuma RPC legada
 * é montada na área do Narrador autenticada pelo Firebase.
 * 2026-11-19 (visão do Narrador v5, PR #618): players-workspace.tsx renderiza
 * a área do Narrador dentro de NarratorWorkspace (cabeçalho de uma linha, rail
 * de módulos e barra inferior no celular). Todas as seções, o seletor
 * "Acessar como jogador", Alterar senha, Sair, a Visão clássica das Missivas
 * e o conteúdo original do Conselho continuam presentes e com as mesmas RPCs;
 * a área dos jogadores não muda. Re-captured after review.
 * 2026-11-20 (ajustes pedidos pelo proprietário, com capturas de tela):
 * players-workspace.tsx move a Administração da ficha para "Contas" no menu do
 * Narrador (mesmo AdminPanel) e leva as Missivas do Editor-Chefe para um item
 * do menu da Redação; NewspaperHub/NewspaperEditorialDesk ganham esse item
 * (acima de Configurações) e as leituras do site aberto em Leitura e Alcance;
 * newspaper-editorial.css só ajusta a grade de estatísticas. Nenhum controle,
 * filtro ou RPC preexistente foi removido. Re-captured after review.
 * 2026-11-20 (funções ligadas): players-workspace.tsx só acrescenta, em Contas,
 * o painel de aprovações do runtime Firebase acima da revisão de contas.
 * Re-captured after review.
 * 2026-11-20 (correção da entrada Firebase, PR #667): carregamento da caixa
 * de Missivas separado do carregamento central do Conselho. Se o serviço de
 * correspondência falhar, a tela histórica mantém as abas, filtros e ações,
 * mas mostra aviso e nova tentativa somente no módulo afetado. Acrescenta
 * diagnóstico seguro à falha do carregamento geral. Nenhuma opção de jogo,
 * controle histórico ou filtro original foi removido; hash recapturado
 * após revisão explícita do diff.
 * 2026-11-21 (links abríveis em nova guia, pedido do proprietário): as abas
 * do jogador, o menu do Narrador, os tipos de ficha e as seções da Redação
 * passam de <button> para links reais (<a href>) com o estado no endereço
 * (src/lib/navigation/url-state.ts): mesmos rótulos, mesma ordem, mesmas
 * ações e mesmos estilos; o botão direito passa a oferecer "Abrir em nova
 * guia". newspaper-editorial.css só repete as regras do menu para <a>.
 * Nenhum controle, filtro ou RPC foi removido. Re-captured after review.
 * 2026-11-21 (Hub Temporal V2.1, pedido do proprietário): players-workspace.tsx
 * só acrescenta, no workspace Firebase e para jogadores, a bolinha de festival
 * na aba Calendário (some ao abrir a aba) e o aviso "Festival nesta semana"
 * acima do calendário. Nenhuma aba, filtro, controle ou RPC preexistente foi
 * removido ou alterado. Re-captured after review.
 * 2026-11-21 (playlist das Casas): players-workspace.tsx ganhou só o
 * HousePlaylistButton de cada Casa, após solicitação expressa do proprietário.
 * Nenhuma aba, filtro, acesso editorial ou tela do Narrador foi alterada.
 * 2026-11-21 (foto da Redação, PR #687): NewspaperHub.tsx só direciona
 * o envio de foto para o Firebase Storage autenticado; a interface e os
 * demais comandos editoriais permanecem os mesmos. O formulário e a API
 * tratam prévia, erro, gravação, vínculo e leitura pública do retrato.
 * 2026-11-21 (edição histórica nº 002): NewspaperHub.tsx mantém o
 * layout e todos os controles; apenas atualiza o cache local após um
 * salvamento operacional bem-sucedido e não repete para sempre erros
 * permanentes da gravação. A cópia editável permanece no Firebase; o
 * acervo histórico e os filtros continuam inalterados.
 * 2026-11-21 (pente fino Editor-Chefe): NewspaperHub não cria rascunho
 * vazio antes de inserir notícias contratadas e informa limitações do
 * upload Firebase sem gravar registros incompletos. A tela, menus, filtros,
 * conteúdo importado e fluxos dos demais perfis permanecem preservados.
 * A 21/11 audit CSS review verified: long engraving names and campaign dates
 * must wrap instead of being clipped; old responsive spacing, menus,
 * typography choices and controls were preserved. No hidden interactive
 * element was made newly accessible or removed.
 * 2026-11-21 (Firebase editorial media): NewspaperHub retains all sections,
 * controls and filters; only upload, commissioned illustration and engraving
 * handlers now use an approved Firebase media bridge. Empty image slots are
 * reused rather than blocking publication. Explicitly reviewed source
 * contract before updating this UI integrity hash.
 * 2026-11-21 (resiliência de uploads da Folha): a redação pré-valida
 * a imagem contratada ou gravura no registro autenticado do Firebase antes
 * de criar qualquer edição. Se a mídia falhar após a criação, o rascunho
 * que contém a matéria fica aberto e no cache para recuperação, sem descartar
 * os dados nem modificar o acervo importado. O upload rápido também mantém
 * o rascunho recuperável após erro. Nenhuma aba, filtro, permissão ou ação
 * editorial foi removida. SHA-1 recapturado após diff e testes de segurança.
 * 2026-11-21 (notícias pagas com fotografia): retry de cópia de mídia
 * no rascunho previamente criado reaproveita a matéria existente sem
 * duplicar a encomenda ou perder seu texto. O validador Cloud aceita a única
 * fotografia vinculada à reportagem correspondente, rejeitando duas matérias,
 * duas fotos e fotos órfãs. Nenhum filtro, botão ou perfil foi removido.
 * 2026-11-21 (agendamento editorial): o autosave do rascunho
 * transmite publish_on do estado aberto; não apaga a data de publicação
 * agendada ao persistir alterações de texto. Os menus, botões, filtros
 * e estados históricos permanecem idênticos. A paridade foi revisada.
 * 2026-11-21 (tela roxa no celular, PR corretivo): somente o CSS da
 * Redação corrige a faixa 761–1020px, onde o menu horizontal herdava
 * indevidamente o min-height do rail de desktop, empurrando o conteúdo do
 * jornal para fora da primeira tela. As 10 abas existentes passam a se
 * distribuir em linhas visíveis em tablets e celulares, sem excluir ações.
 * A paridade do arquivo de estilo foi recapturada após revisão do diff.
 * 2026-11-22 (Calendário público anual, PR #708): o proprietário autorizou
 * expressamente adições: players-workspace preserva o calendário original e
 * acrescenta uma consulta pública somente leitura; NewspaperEditorialDesk
 * preserva as nove seções, a função Escrever sobre a data e todos os comandos,
 * e acrescenta consulta anual mais link de retorno ao Atlas no brasão/título;
 * newspaper-editorial.css adiciona apenas regras isoladas de layout desse link.
 * Conferidos também os contratos de menu, filtros, navegação e o teste de
 * segregação de dados públicos. Os três SHA-1 foram atualizados após revisão
 * da diferença, não como autorização para remover controles existentes.
 * 2026-11-22 (proteção do arquivo editorial, PR #709): somente rascunhos
 * mostram o comando de descarte, publicações não podem ser canceladas,
 * e o callback de arquivo recusa qualquer edição que não seja rascunho.
 * Os menus, a ordem, os filtros, a escrita, as imagens, as revisões e
 * todas as seções originais permanecem. Mudanças expressas pelo dono.
 * Public archive fast-path is read-only and sourced from the same published
 * allowlist; the layout only gains a loading-status hint and retry action.
 * 2026-11-22 (Editor autosave offline): no menu, route or navigation change.
 * The newsroom now offers local recovery of unpublished text and protects
 * drafts during network interruptions; publication permissions are unchanged.
 * 2026-11-22 (Gravuras Firebase): preservado o menu e layout do Editor-Chefe;
 * novo envio binário autenticado com chave de repetição e transação única
 * Storage + registro Firestore no acervo, sem alterar edições publicadas.
 * 2026-11-22 (calendário/editor, PR #717): a pedido expresso do
 * proprietário, a tela do Editor-Chefe mantém o calendário mensal de pautas,
 * seus eventos e a ação “Escrever sobre a data”, mas oculta a incorporação
 * redundante do calendário público anual. O CSS acrescenta regras específicas
 * para padronizar botões e responsividade. Nenhuma seção do menu, filtro
 * preexistente, ação de edição ou conteúdo público foi removido; o calendário
 * público permanece na navegação do Atlas. SHA-1 revisto após diff.
 * A change must be reviewed explicitly against screenshots and parity tests;
 * the frontend originals are reference artifacts, not Firebase backends.
 */
/**
 * 2026-11-24 (proteção da redação, PR #719): revisão explícita das
 * alterações aditivas em NewspaperHub/NewspaperEditorialDesk: botões de
 * exportação e restauração de cópias por versão, mensagens precisas
 * de sincronização, histórico local IndexedDB e confirmação de conflito.
 * As nove seções e todos os controles, filtros, permissões e publicações
 * anteriores permanecem preservados. Hashes recapturados após diff e testes.
 */
/**
 * 2026-11-24 (recuperação do Editor-Chefe, PR #718): somente adição
 * de cópias locais recuperáveis à seção Arquivo, sem depender de Firestore.
 * Mantém navegação, botões, filtros, publicação e salvamentos anteriores.
 * Exportação TXT ocorre no navegador do Editor, sem mutação no banco.
 * Paridade revista com testes de isolamento entre contas e arquivo pendente.
 */
/**
 * 2026-11-24 (uma única edição em andamento, PR #720): revisão explícita.
 * NewspaperHub reabre a edição editada por último em vez de um rascunho
 * qualquer, não cria cópias quando já há rascunho, nunca pausa a cópia local
 * e consolida versões recuperadas em um único rascunho (CAS). O Arquivo ganha
 * a lista de versões (NewspaperRecovery) e o CSS só acrescenta regras isoladas.
 * As nove seções, controles, filtros, permissões e publicações permanecem.
 */

/**
 * 2026-11-26 (Fase 1 performance, PR #721): code-splitting por aba via
 * React.lazy + Suspense e refetchIntervalInBackground:false em
 * players-workspace.tsx. Todos os menus, abas, filtros, controles e
 * verificações de escopo/revogação permanecem idênticos.
 * 2026-11-26 (Unificação Hub Temporal + limpeza de ações técnicas, pedido do
 * proprietário): players-workspace.tsx remove o iframe duplicado do Calendário
 * do Reino (unificado em HubTemporal e CampaignCalendar) e remove os painéis
 * técnicos de migração em Contas (FirebaseRuntimeApprovals e
 * FirebaseCouncilAccessReview), mantendo FirebaseAccountManager + AdminPanel;
 * ficha-tab.tsx oculta a aba redundante Economia Firebase; admin-panel.tsx
 * remove o exportador legado do Supabase (StorageExport). Todas as abas de
 * jogo, filtros e permissões permanecem intactos.
 * 2026-11-26 (Melhorias UX — Ondas 1–3, PR #730): players-workspace.tsx
 * adiciona o painel acionável "Minha Semana" (PlayerWeekDashboard) no topo da
 * aba Casa do jogador e remove dois avisos técnicos residuais ("Diagnóstico
 * Firebase" e "pasta pendente: Falha no Drive"). Todas as abas, filtros,
 * permissões e controles originais permanecem intactos.
 */
/**
 * 2026-11-27 (identidade oficial Cormyr, PR #735): somente o src da imagem
 * de retorno ao Atlas no cabeçalho do Editor-Chefe foi substituído pelo
 * monograma do novo kit. Menus, nove seções, ações, filtros, autosave,
 * permissões e os demais arquivos do baseline permanecem inalterados.
 * Diff revisado e SHA-1 recapturado estritamente para essa mudança de marca.
 * 2026-11-27 (unificação total do brasão sem moldura): somente os dois src de
 * brasão do cabeçalho em NewspaperCanvas.tsx foram atualizados de
 * /newspaper/brasao_reino.webp para /cormyr/brand/cormyr-brasao.svg.
 * Layout, edição inline, blocos, regras e permissões permanecem inalterados.
 * 2026-11-27 (fundo creme e brasão ampliado na Redação): somente o selo de
 * retorno ao Atlas em NewspaperEditorialDesk.tsx e .folha-site-home>img em
 * newspaper-editorial.css foram ajustados (74x82px sobre fundo creme do front).
 * 2026-11-27 (brasão do jornal com degradê na folha): a pedido do proprietário,
 * NewspaperCanvas.tsx volta a usar o brasão próprio do jornal
 * (/newspaper/brasao_folha.webp) com tratamento editorial em newspaper.css.
 * 2026-11-27 (redesign do cabeçalho editorial do Editor-Chefe): a pedido do
 * proprietário, somente a faixa superior (.folha-topbar) de
 * NewspaperEditorialDesk.tsx e newspaper-editorial.css foi redesenhada em
 * pergaminho creme editorial com brasão central ampliado, divisor vertical
 * dourado com losango (◆) como no front e controles de conta em alto contraste.
 * Todas as 9 seções, barra lateral, masthead interno, filtros e ações permanecem.
 * 2026-11-28 (contador Sua vez na aba/menu de Missivas): a pedido expresso do
 * proprietário, players-workspace.tsx passa a contar no distintivo de Missivas
 * (tanto do Narrador quanto dos jogadores) exclusivamente as conversas na fila
 * "Sua vez" (aguardando resposta e não marcadas como "Sem ação"), mantendo
 * todas as abas, menus, filtros, controles e fluxos originais intactos.
 * 2026-11-29 (assinaturas em todos os blocos, pedido do proprietário):
 * NewspaperEditorialDesk/NewspaperHub oferecem autoria nos seis tipos;
 * NewspaperCanvas conserva a assinatura das matérias e acrescenta autoria
 * opcional aos demais, com "Desenho por" abaixo da legenda da imagem.
 * Diff revisado: CSS, estrutura dos blocos sem autoria, controles, filtros,
 * salvamento e dados publicados permanecem intactos. HTML histórico
 * comparado antes/depois, incluindo matéria já assinada, sem diferenças.
 * Somente os três hashes desses componentes foram recapturados.
 *
 * 2026-12-01 (revisão de design Impeccable, aprovada pelo proprietário):
 * players-workspace.tsx agrupa as abas do jogador em Casa · Missivas ·
 * Calendário · Jornal (+ Batalha); Ficha, Galeria e Documentos viram seções
 * da Casa com os mesmos ids, rótulos e endereços (?aba=ficha etc.). A aba
 * inicial passa a ser a Casa (Mesa do Conselho) para jogador e Narrador.
 * "Acessar como jogador" mantém o seletor e a mesma RPC, mas só inicia a
 * representação pelo botão Entrar. Erros de acesso ganham moldura, texto
 * humano, Tentar novamente e Sair; o detalhe técnico fica recolhido.
 * missivas-tab.tsx, NewspaperHub.tsx, NewspaperEditorialDesk.tsx e
 * NewspaperCanvas.tsx só trocam "Firebase" por "Atlas"/"acervo de imagens"
 * em textos visíveis. Nenhum controle, filtro ou RPC foi removido; os cinco
 * hashes foram recapturados com git hash-object após revisão do diff.
 * 2026-12-02: players-workspace.tsx perde só a sincronização de pasta do
 * Supabase (syncPlayerFolder, sem versão Firebase); salvar continua
 * mostrando "Salvo no site.". Nenhum controle ou filtro removido; hash
 * recapturado com git ls-files -s após revisão do diff.
 * 2026-12-02 (2): o módulo de batalha foi apagado a pedido do dono do
 * projeto. players-workspace.tsx perde a aba Batalha do jogador, a seção do
 * Narrador e o controle hideBattle; narrator-missives-hub.tsx perde o item
 * "Módulo de batalha" do menu. Os demais itens e filtros ficam; os dois
 * hashes foram recapturados com git ls-files -s.
 * 2026-12-03 (Redação: Cartas, Teia, Arquivo e Gravuras): NewspaperEditorialDesk
 * ganha os itens opcionais "Cartas à Redação" e "Teia de Relações" (somente
 * leitura) no menu, barra de seis botões numa linha, selos do Aviso numa linha
 * e rótulos curtos no seletor de edição; o Arquivo passa a NewspaperArchive
 * com os mesmos caminhos de recuperação recolhidos em "ver mais".
 * NewspaperHub encaminha Teia, Cartas e o reenvio de gravuras; players-workspace
 * entrega a Teia em modo consulta ao Editor-Chefe. newspaper-editorial.css
 * recebe os estilos dessas áreas. Nenhum controle, filtro ou RPC foi removido;
 * os quatro hashes foram recapturados com git hash-object após revisão do diff.
 * 2026-12-03 (Redação: melhorias pendentes): o seletor de gravuras de
 * NewspaperEditorialDesk desabilita gravuras sem imagem utilizável ("Reenviar")
 * e Cartas passa a ocupar a largura toda, como a Teia; NewspaperHub lê as cartas
 * em páginas (carregar mais) e atualiza o contador na hora após cada decisão;
 * newspaper-editorial.css ajusta seletor, Cartas no celular e a área larga em
 * qualquer largura. Nenhum controle, filtro ou RPC foi removido; os três hashes
 * foram recapturados com git hash-object após revisão do diff.
 * 2026-12-03 (Cartas no jornal, pedido do usuário): NewspaperHub ganha
 * "Publicar no jornal" para Cartas à Redação (a carta entra na edição em
 * andamento como matéria editável, assinada por quem escreveu); a assinatura
 * do bloco em NewspaperEditorialDesk passa de lista fechada a texto livre com
 * os funcionários como sugestão; newspaper-editorial.css estiliza o formulário
 * da carta. Nenhum controle, filtro ou RPC foi removido; os três hashes foram
 * recapturados com git hash-object após revisão do diff.
 * 2026-12-05 (revisão da gestão interna do Narrador): players-workspace.tsx
 * só atualiza sozinha a visão do Narrador a cada minuto no Firebase (o aviso
 * em tempo real é inerte lá) e remove um comentário órfão do módulo de batalha;
 * inclui também a troca "Contas" por "Configurações" do PR #791. admin-panel.tsx
 * troca, só no Firebase, o campo de importar traduções (que sempre falhava)
 * por um aviso; fora do Firebase o campo continua igual e passa a aceitar o
 * mesmo arquivo de novo. Nenhuma aba, filtro ou RPC foi removida. Os dois
 * hashes foram recapturados com git hash-object após revisão do diff.
 */
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {resolve,dirname} from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'../..');
const originals={
  'src/components/players/players-workspace.tsx':'e28eb6e44811901561cbca9e3c379175fd745138',
  'src/components/players/narrator-missives-hub.tsx':'2a648fbb4e5afa898e9222cb061188f620d3d1a6',
  'src/components/players/missivas-tab.tsx':'a8b0b15b00eb5dd4b6457e364df5fe662514afe2',
  'src/components/newspaper/NewspaperEditorialDesk.tsx':'a478a8dd2c4d1279c9d99e8833d5c9b42f6fe391',
  'src/components/newspaper/NewspaperHub.tsx':'6fa10d7a00ab7076ec784e84bc91ba1cecf94a44',
  'src/components/newspaper/newspaper-editorial.css':'223969e2352b362f2278463dd0307c11304b0f2a',
  'src/components/newspaper/NewspaperCanvas.tsx':'80592e9d9fdc7a3ac154a3ef1ecb9b0376b96a86',
  'src/components/players/admin-panel.tsx':'0acf47db2809447fbb281ee65c5fc4f1aac0110e',
  'src/components/players/ficha-tab.tsx':'709de1b9b54ea1768b314ca9bbed4674dcdc01a0',
  'src/components/calendar/narrator-calendar.tsx':'d4d8a268f8af0f002dcffee0a610b9d712466c7b',
};
for(const [path,expected] of Object.entries(originals)){
  test('original view/filter must not change: '+path,()=>{
    const bytes=readFileSync(resolve(root,path));
    const actual=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
    assert.equal(actual,expected,'Original UI was altered; preserve all controls and filters.');
  });
}

test('Narrator historic navigation includes every original section',()=>{
  const code=readFileSync(resolve(root,'src/components/players/narrator-missives-hub.tsx'),'utf8');
  for(const key of [
    "['painel','Conselho das casas']",
    "['missivas','Missivas']",
    "['jornal','Jornal']",
    "['calendario','Hub Temporal']",
    "['dossies','Dossiês de Espionagem']",
    "['eventos','Eventos']",
    "['aventuras','Aventuras']",
  ])assert.ok(code.includes(key),'Original Narrator menu is missing '+key);
});
test('legacy newspaper desk still has all nine original editorial sections',()=>{
  const code=readFileSync(resolve(root,'src/components/newspaper/NewspaperEditorialDesk.tsx'),'utf8');
  for(const key of ["id:'painel'","id:'capa'","id:'materias'","id:'calendario'",
    "id:'redacao'","id:'anuncios'","id:'arquivo'","id:'alcance'","id:'configuracoes'"])
    assert.ok(code.includes(key),'Original editorial navigation is missing '+key);
  for(const feature of ['onUploadEngraving','onSaveStaff','onSaveStoryModel',
    'onDeleteEdition','onUpload','onRestoreRevision','onResizeBlock',
    'onInsertCommission','onSaveSettings']){
    // Commission callbacks are named onInsertCommission; every capability
    // must remain in the source even if the Cloud adapter needs migration.
    assert.ok(code.includes(feature),'Original editorial control missing: '+feature);
  }
});
test('legacy player and Mail filters remain reference contracts',()=>{
  const player=readFileSync(resolve(root,'src/components/players/players-workspace.tsx'),'utf8');
  for(const id of ["['casa','Casa']","['ficha','Ficha']","['galeria','Galeria']",
    "['calendario','Calendário']","['documentos','Documentos']",
    "['missivas','Missivas']","['jornal','Jornal']"])
    assert.ok(player.includes(id),'Original player tab missing: '+id);
  const mail=readFileSync(resolve(root,'src/components/players/missivas-tab.tsx'),'utf8');
  for(const feature of ['mail_page','mail_trash_page','reply_delivery_week',
    'mail-overview','filtersVisible','group_house_ids','schedule_letter_draft',
    'mark_letter_read','restore_campaign_letter','set_letter_round'])
    assert.ok(mail.includes(feature),'Original mailbox filter/action missing: '+feature);
});

test('Editorial responsive rail does not bury the journal below a blank panel',()=>{
  const css=readFileSync(resolve(root,'src/components/newspaper/newspaper-editorial.css'),'utf8');
  const marker='/* Celular e tablet: corrigir o rail alto do desktop e revelar todas as abas.';
  const start=css.indexOf(marker);
  assert.ok(start>0,'Missing reviewed mobile override');
  // This rule must remain after the desktop 761px min-height declaration;
  // otherwise the tablet breakpoint brings back the empty plum panel.
  const lateDesktop=css.lastIndexOf('.folha-navigation{min-height:calc(100vh');
  assert.ok(start>lateDesktop,'Mobile override precedes the desktop rail min-height');
  const mobile=css.slice(start);
  assert.match(mobile,/@media\(max-width:1020px\)/);
  assert.match(mobile,/\.folha-editorial \.folha-navigation\{\s*min-height:0;height:auto;overflow:visible/);
  assert.match(mobile,/\.folha-editorial \.folha-navigation nav\{\s*display:grid;grid-template-columns:repeat\(auto-fit,minmax\(150px,1fr\)\)/);
  assert.match(mobile,/\.folha-editorial \.folha-navigation nav a\{[\s\S]*?white-space:normal/);
  assert.match(mobile,/@media\(max-width:600px\)/);
  assert.match(mobile,/grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
});
