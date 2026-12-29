import {describe,expect,it} from 'vitest';
import {readFileSync} from 'node:fs';

const read=(file:string)=>readFileSync(file,'utf8');

describe('Notícias contratadas: interface',()=>{
 it('o portal Firebase mostra A Folha Sem Selo apenas após autorização do perfil',()=>{
  const login=read('src/routes/auth.tsx');
  const pilot=read('src/routes/firebase-access.tsx');
  expect(login).toContain('Entrar no Conselho');
  expect(login).not.toContain('workspaceDb.auth.signInWithPassword');
  expect(pilot).toContain('A Folha Sem Selo</h2>');
  expect(pilot).toContain("view.profile==='editor'");
 });
 it('o jogador contrata na aba Jornal e o Editor-Chefe recebe em Anúncios',()=>{
  expect(read('src/components/players/players-workspace.tsx')).toContain('houseId:current.id');
  const desk=read('src/components/newspaper/NewspaperEditorialDesk.tsx');
  expect(desk).toContain('CommissionInbox');
  expect(desk).toContain('Notícias contratadas pelas Casas');
  const hub=read('src/components/newspaper/NewspaperHub.tsx');
  expect(hub).toContain('<CommissionForm houseId={houseId}');
  expect(hub).toContain('copyCommissionImageToEdition');
 });
});

describe('Seis facilidades extras',()=>{
 it('cabeçalho, acervo, histórico e autosave estão ligados na interface',()=>{
  const canvas=read('src/components/newspaper/NewspaperCanvas.tsx');
  expect(canvas).toContain('Editar nome do jornal');
  expect(canvas).toContain('Editar lema do jornal');
  const hub=read('src/components/newspaper/NewspaperHub.tsx');
  expect(hub).toContain('salvo automaticamente');
  expect(hub).toContain('getNewspaperRevisions');
  expect(read('src/components/newspaper/NewspaperEditorialDesk.tsx')).toContain('Acervo de gravuras do Reino');
  expect(read('src/components/players/players-workspace.tsx')).toContain('useUnseenCommissionAnswers');
 });
});

describe('Brasões do jornal',()=>{
 it('o título e a Redação usam o brasão do jornal',()=>{
  const canvas=read('src/components/newspaper/NewspaperCanvas.tsx');
  expect(canvas).toContain('/newspaper/brasao_folha.webp');
  expect(canvas).not.toContain('leao_');
  expect(read('src/components/newspaper/NewspaperEditorialDesk.tsx')).toContain('/newspaper/brasao_folha.webp');
 });
});

describe('Redação, calendário e folio',()=>{
 it('o folio mostra só o número da edição e o calendário usa eventos públicos',()=>{
  expect(read('src/components/newspaper/NewspaperCanvas.tsx')).not.toContain('ANO II');
  const cal=read('src/components/newspaper/NewspaperCalendar.tsx');
  expect(cal).toContain('annualEvents');
  expect(cal).not.toContain('calendar_mail_events');
  const desk=read('src/components/newspaper/NewspaperEditorialDesk.tsx');
  expect(desk).toContain("label:'Escrever o Jornal'");
  expect(desk).toContain("label:'Redação'");
  expect(desk).toContain("label:'Calendário'");
 });
});

describe('Modelos, lixeira e número da edição',()=>{
 it('a interface usa lixeira, selo em botões e a nova legenda de Matérias',()=>{
  const desk=read('src/components/newspaper/NewspaperEditorialDesk.tsx');
  expect(desk).toContain('Escolha o modelo que você quer utilizar.');
  // A lixeira do Arquivo vive no componente do Arquivo, usado pela Redação.
  expect(desk).toContain('<NewspaperArchive');
  expect(read('src/components/newspaper/NewspaperArchive.tsx')).toContain('folha-archive-trash');
  expect(desk).toContain('folha-icon-picker');
  expect(desk).not.toContain('Selecione uma reportagem para editar no jornal');
 });
});

describe('Gravuras do Reino e calendário do Editor-Chefe',()=>{
 it('a tela usa o cabeçalho editorial, só Jornal e o emblema dourado',()=>{
  const desk=read('src/components/newspaper/NewspaperEditorialDesk.tsx');
  const css=read('src/components/newspaper/newspaper-editorial.css');
  expect(desk).not.toContain('SEGUNDA TEMPORADA');
  expect(desk).toContain('emblema_integrado.webp');
  expect(desk).toContain('folha-brand-divider');
  expect(css).toContain('.folha-brand-divider');
  expect(desk).toContain('folha-font-');
 });
});

describe('Pente fino: data do HUB, configurações sem edição e cabeçalho contínuo',()=>{
 const hub=read('src/components/newspaper/NewspaperHub.tsx');
 const css=read('src/components/newspaper/newspaper-editorial.css');
 it('o Editor-Chefe lê a data pela projeção pública e nunca fica travado esperando o HUB',()=>{
  expect(read('src/lib/newspaper/data.ts')).toContain("db.rpc('get_public_campaign_time')");
  expect(hub).toContain('useCampaignTime(!editorial)');
  expect(hub).not.toContain('Aguarde a data oficial do HUB Temporal');
 });
 it('o cabeçalho editorial não usa imagem esticada e traz o divisor dourado do front',()=>{
  expect(css).toContain('.folha-brand-divider');
  expect(css).toContain('.folha-top-folio');
  expect(css).not.toContain('cabecalho_folha.webp');
  expect(css).not.toContain('100% 100%');
 });
 it('a folha mostra a data uma vez e a imagem inteira na altura automática',()=>{
  const canvas=read('src/components/newspaper/NewspaperCanvas.tsx');
  expect(canvas).toContain('newspaper-img-auto');
  expect(canvas).toContain('!compactMasthead&&<div className="newspaper-meta"');
  expect(hub).toContain('<NewspaperCanvas compactMasthead edition={displayEdition}');
 });
});

describe('Melhorias do Jornal: acervo editável, agendamento, atalhos e recursos',()=>{
 const desk=read('src/components/newspaper/NewspaperEditorialDesk.tsx');
 const data=read('src/lib/newspaper/data.ts');
 const editing=read('src/lib/newspaper/editing.ts');
 it('a folha deixou de listar gravuras fixas: só o acervo do banco aparece',()=>{
  expect(desk).not.toContain('NEWSPAPER_ENGRAVINGS.map');
  expect(data).toContain('restoreOriginalEngravings');
  expect(read('src/lib/newspaper/model.ts')).toContain('NEWSPAPER_ENGRAVINGS');
 });
 it('a publicação agendada é decidida pelo relógio do HUB, nunca pelo chamador',()=>{
  expect(data).toContain("db.rpc('publish_due_campaign_newspapers')");
  expect(editing).toContain('date.year*100000+date.month*1000+inMonth');
 });
 it('atalhos de Ctrl+Z, Y, C, X, V e D valem para blocos e deixam o texto com o navegador',()=>{
  const hook=read('src/components/newspaper/useNewspaperShortcuts.ts');
  for(const e of ["'copy'","'cut'","'paste'","'keydown'"])expect(hook).toContain(e);
  expect(hook).toContain('isTextTarget(event.target)');
  expect(desk).toContain('useNewspaperShortcuts');
 });
 it('os brasões são WebP, as fontes do título são do próprio site e não há PNG sobrando',()=>{
  expect(desk).toContain('/newspaper/brasao_folha.webp');
  const css=read('src/components/newspaper/newspaper.css');
  expect(css).toContain('/newspaper/fonts/UnifrakturMaguntia-Book.woff');
  expect(read('src/styles.css')).toContain('/newspaper/fonts/Cinzel-Variable.woff');
  expect(css).not.toContain('fonts.googleapis.com');
  expect(css.split('\n')[0]).not.toContain('UnifrakturMaguntia');
 });
});

describe('Relatório de revisão: o que foi aceito e o que ficou de fora',()=>{
 const canvas=read('src/components/newspaper/NewspaperCanvas.tsx');
 const css=read('src/components/newspaper/newspaper.css');
 const hub=read('src/components/newspaper/NewspaperHub.tsx');
 it('bloco fixo é um botão visível, não um menu de botão direito (que quebra a correção ortográfica e o toque)',()=>{
  expect(canvas).toContain('newspaper-lock-button');
  expect(canvas).not.toContain('onContextMenu');
  expect(hub).toContain('movePreservingPinned');
  expect(hub).toContain('reorderPreservingPinned');
  expect(hub).toContain('Bloco fixo: destrave o cadeado antes de remover.');
 });
 it('o refluxo vale só para o arraste; presets e controle numérico continuam livres',()=>{
  expect(hub).toContain('resizeWithReflow(source,id,patch)');
  expect(canvas).toContain('base:edition.blocks');
 });
 it('as colunas da fileira têm a mesma altura e a letra capitular usa a fonte hospedada',()=>{
  expect(css).toMatch(/\.newspaper-grid\{[^}]*align-items:stretch/);
  expect(css).toContain('.newspaper-dropcap::first-letter');
 });
 it('a exportação da folha segue pelo recurso de impressão do navegador, sem biblioteca nova de captura',()=>{
  const pkg=read('package.json');
  for(const lib of ['pdfme','html2canvas','html2pdf'])expect(pkg).not.toContain(lib);
  expect(read('src/components/newspaper/NewspaperEditorialDesk.tsx')).toContain('window.print()');
 });
 it('a auditoria não grava nada: só compara o pedido (imutável) com a folha',()=>{
  const audit=read('src/lib/newspaper/audit.ts');
  expect(audit).not.toMatch(/supabase|\.rpc\(|\.from\(/);
 });
});
