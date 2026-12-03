import {describe,expect,it,vi} from 'vitest';
import {fireEvent,render,screen,within} from '@testing-library/react';
import {QueryClient,QueryClientProvider} from '@tanstack/react-query';
import type {EditorLetter} from '@/lib/newspaper/letters';
import type {NewspaperEngraving} from '@/lib/newspaper/model';
import {applyLetterDecision,uniqueLetters,type LetterPage} from '@/lib/newspaper/letter-pages';
import {NewspaperLettersDesk} from '@/components/newspaper/NewspaperLettersDesk';

// Workspace Firebase ativo: caminhos fora do acervo Firebase são "antigos".
vi.mock('@/lib/newspaper/firebase-editorial-bridge',async(orig)=>({
  ...(await orig<typeof import('@/lib/newspaper/firebase-editorial-bridge')>()),
  isFirebaseNewspaperWorkspace:()=>true,
}));

const engraving=(over:Partial<NewspaperEngraving>):NewspaperEngraving=>({id:'x',name:'Gravura',image_path:null,
  public_src:null,in_collection:true,created_at:'2026-10-01T00:00:00Z',...over});

describe('1. Seletor de gravuras em Ferramentas da Edição',()=>{
  const renderPicker=async(items:NewspaperEngraving[],onUse=vi.fn())=>{
    const {EngravingPickerButton,EngravingPickerNote}=await import('@/components/newspaper/NewspaperEngravings');
    render(<QueryClientProvider client={new QueryClient()}>
      <div>{items.map(e=><EngravingPickerButton key={e.id} item={e} onUse={onUse}/>)}</div>
      <EngravingPickerNote items={items}/></QueryClientProvider>);
    return onUse;
  };
  it('gravura sem imagem utilizável fica desabilitada, avisa e não é escolhida',async()=>{
    const onUse=await renderPicker([
      engraving({id:'ouro',name:'Ouro suspeito',image_path:'5f1c2d3e-0000-4000-8000-000000000000.png'}),
      engraving({id:'vazia',name:'Sem arquivo'}),
      engraving({id:'castelo',name:'Castelo de Cormyr',public_src:'/newspaper/gravuras/castelo_cormyr.jpg'}),
    ]);
    const ouro=screen.getByRole('button',{name:/Ouro suspeito: Sem imagem utilizável/});
    expect(ouro).toBeDisabled();
    expect(within(ouro).getByText('Reenviar')).toBeInTheDocument();
    fireEvent.click(ouro);
    expect(screen.getByRole('button',{name:/Sem arquivo: Sem imagem utilizável/})).toBeDisabled();
    expect(onUse).not.toHaveBeenCalled();
    expect(screen.getByText(/2 gravuras estão sem imagem utilizável/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button',{name:'Usar gravura: Castelo de Cormyr'}));
    expect(onUse).toHaveBeenCalledWith(expect.objectContaining({id:'castelo'}));
  });
  it('sem gravuras antigas não mostra aviso nenhum',async()=>{
    await renderPicker([engraving({id:'c',name:'Castelo',public_src:'/newspaper/gravuras/castelo_cormyr.jpg'})]);
    expect(screen.queryByText(/sem imagem utilizável/)).toBeNull();
  });
});

const letter=(over:Partial<EditorLetter>):EditorLetter=>({id:'a'.repeat(64),characterName:'Mestra Ilvara',region:'Crownlands',
  text:'Prezada Redação, o barão compra cavalos demais.',state:'pending',createdAt:'2026-12-01T10:00:00Z',
  reviewedAt:null,reviewNote:'',version:1,senderTag:'abc123',...over});

describe('2. Contador de cartas atualiza na hora',()=>{
  const pages=():{pages:LetterPage[]}=>({pages:[
    {letters:[letter({}),letter({id:'b'.repeat(64),state:'approved'})],nextCursor:'b'.repeat(64),pending:5},
    {letters:[letter({id:'b'.repeat(64),state:'approved'}),letter({id:'c'.repeat(64)})],nextCursor:null,pending:5},
  ]});
  it('aprovar tira da fila e baixa o contador sem esperar o servidor',()=>{
    const next=applyLetterDecision(pages(),letter({}),'approved','  Saiu na nº 4. ','2026-12-03T10:00:00Z');
    expect(next.pages[0]!.pending).toBe(4);
    expect(next.pages[0]!.letters[0]).toMatchObject({state:'approved',version:2,reviewNote:'Saiu na nº 4.',
      reviewedAt:'2026-12-03T10:00:00Z'});
    // Voltar à fila conta de novo; decisão igual não muda nada.
    const back=applyLetterDecision(next,next.pages[0]!.letters[0]!,'pending','Saiu na nº 4.','2026-12-03T10:01:00Z');
    expect(back.pages[0]!.pending).toBe(5);
    const same=pages();
    expect(applyLetterDecision(same,letter({}),'pending','','x')).toBe(same);
  });
  it('as páginas juntas não repetem carta empurrada por uma nova',()=>{
    expect(uniqueLetters(pages().pages).map(l=>l.id[0])).toEqual(['a','b','c']);
    expect(uniqueLetters(undefined)).toEqual([]);
  });
});

describe('3. Fila de cartas com "carregar mais"',()=>{
  it('o contador usa o total do servidor e o botão busca as mais antigas',()=>{
    const onLoadMore=vi.fn();
    render(<NewspaperLettersDesk loading={false} error={null} onRetry={()=>undefined} onReview={vi.fn(async()=>undefined)}
      letters={[letter({}),letter({id:'b'.repeat(64),state:'approved',characterName:'Sor Bran'})]}
      pendingTotal={5} hasMore loadingMore={false} onLoadMore={onLoadMore}/>);
    expect(screen.getByRole('tab',{name:/Aguardando\s*5/})).toBeInTheDocument();
    expect(screen.getByRole('tab',{name:/Publicadas\s*1\+/})).toBeInTheDocument();
    expect(screen.getByText('Mostrando 1 de 5 aguardando.')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button',{name:'Carregar cartas mais antigas'}));
    expect(onLoadMore).toHaveBeenCalledTimes(1);
  });
  it('sem mais páginas não mostra o botão',()=>{
    render(<NewspaperLettersDesk loading={false} error={null} onRetry={()=>undefined} onReview={vi.fn(async()=>undefined)}
      letters={[letter({})]} pendingTotal={1}/>);
    expect(screen.queryByRole('button',{name:/Carregar cartas/})).toBeNull();
  });
});
