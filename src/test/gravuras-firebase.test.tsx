import {describe,expect,it,vi} from 'vitest';
import {fireEvent,render,screen,waitFor,within} from '@testing-library/react';
import {QueryClient,QueryClientProvider} from '@tanstack/react-query';
import {planOverlayMutation,mergeOverlay} from '@/lib/firebase-workspace/operational-table-overlay';
import type {NewspaperEngraving} from '@/lib/newspaper/model';

const NOW='2026-12-03T10:00:00.000Z';
const SNAP='a'.repeat(64);
const firebasePath=`newspaper-media/${SNAP}/engraving/12345678-1234-4123-8123-123456789abc.png`;
const legacyRow={id:'ouro',name:'Ouro suspeito',image_path:'5f1c2d3e-0000-4000-8000-000000000000.png',
  public_src:null,in_collection:true,created_at:'2026-10-01T00:00:00Z'};

// O workspace Firebase está ativo nestes testes de tela.
vi.mock('@/lib/newspaper/firebase-editorial-bridge',async(orig)=>({
  ...(await orig<typeof import('@/lib/newspaper/firebase-editorial-bridge')>()),
  isFirebaseNewspaperWorkspace:()=>true,
}));
vi.mock('@/lib/newspaper/firebase-newspaper-media',async(orig)=>({
  ...(await orig<typeof import('@/lib/newspaper/firebase-newspaper-media')>()),
  readFirebaseNewspaperMedia:async()=>{throw Error('missing');},
}));

describe('Gravuras: o servidor só aceita imagens do acervo Firebase',()=>{
  it('reenviar troca a imagem da MESMA gravura e guarda o caminho antigo',()=>{
    const plan=planOverlayMutation('campaign_newspaper_engravings','editor',[legacyRow],
      [{op:'update',args:[{image_path:firebasePath,legacy_image_path:legacyRow.image_path}]},{op:'eq',args:['id','ouro']}],NOW);
    const [row]=mergeOverlay([legacyRow],plan.writes,'id');
    expect(row).toMatchObject({id:'ouro',name:'Ouro suspeito',in_collection:true,image_path:firebasePath,
      legacy_image_path:legacyRow.image_path});
  });
  it('recusa caminhos fora do acervo de gravuras, mas mantém as outras gravações',()=>{
    for(const image_path of ['../x.png','https://exemplo.com/a.png',`newspaper-media/${SNAP}/commission/12345678-1234-4123-8123-123456789abc.png`])
      expect(()=>planOverlayMutation('campaign_newspaper_engravings','editor',[legacyRow],
        [{op:'update',args:[{image_path}]},{op:'eq',args:['id','ouro']}],NOW)).toThrow('invalid_engraving_image');
    expect(()=>planOverlayMutation('campaign_newspaper_engravings','editor',[legacyRow],
      [{op:'update',args:[{legacy_image_path:'../../segredo'}]},{op:'eq',args:['id','ouro']}],NOW)).toThrow('invalid_engraving_image');
    // Marcar/desmarcar no acervo continua funcionando em gravuras antigas.
    const toggle=planOverlayMutation('campaign_newspaper_engravings','editor',[legacyRow],
      [{op:'update',args:[{in_collection:false}]},{op:'eq',args:['id','ouro']}],NOW);
    expect(toggle.writes[0]!.row).toMatchObject({in_collection:false,image_path:legacyRow.image_path});
    expect(()=>planOverlayMutation('campaign_newspaper_engravings','jogador',[legacyRow],
      [{op:'update',args:[{image_path:firebasePath}]},{op:'eq',args:['id','ouro']}],NOW)).toThrow();
  });
});

describe('Gravuras: tela do acervo',()=>{
  const renderWith=async(items:NewspaperEngraving[],onReplace=vi.fn(async()=>true))=>{
    const {NewspaperEngravings}=await import('@/components/newspaper/NewspaperEngravings');
    render(<QueryClientProvider client={new QueryClient()}>
      <NewspaperEngravings items={items} busy={false} onUpload={vi.fn(async()=>true)} onToggle={vi.fn()}
        onDelete={vi.fn()} onRestore={vi.fn()} onReplace={onReplace}/></QueryClientProvider>);
    return onReplace;
  };
  it('diz por que a gravura antiga está sem imagem e reenvia para a mesma gravura',async()=>{
    const onReplace=await renderWith([legacyRow]);
    const tile=screen.getByText('Ouro suspeito').closest('figure')!;
    expect(within(tile).getByText('Imagem antiga, ainda não migrada para o Firebase')).toBeInTheDocument();
    const file=new File(['png'],'ouro.png',{type:'image/png'});
    fireEvent.change(within(tile).getByLabelText('Reenviar imagem da gravura Ouro suspeito'),{target:{files:[file]}});
    await waitFor(()=>expect(onReplace).toHaveBeenCalledWith(expect.objectContaining({id:'ouro'}),file));
  });
  it('imagem Firebase que não abre também pode ser reenviada; originais do Reino não',async()=>{
    await renderWith([
      {...legacyRow,id:'f',name:'Torre',image_path:firebasePath},
      {...legacyRow,id:'o',name:'Castelo de Cormyr',image_path:null,public_src:'/newspaper/gravuras/castelo_cormyr.jpg'},
    ]);
    await waitFor(()=>expect(screen.getByText('Imagem indisponível no acervo Firebase')).toBeInTheDocument());
    expect(screen.getByLabelText('Reenviar imagem da gravura Torre')).toBeInTheDocument();
    expect(screen.queryByLabelText('Reenviar imagem da gravura Castelo de Cormyr')).toBeNull();
  });
});
