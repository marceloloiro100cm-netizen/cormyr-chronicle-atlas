import {afterEach,describe,expect,it,vi} from 'vitest';
import {cleanup,fireEvent,render,screen,waitFor} from '@testing-library/react';
const mocks=vi.hoisted(()=>({role:{value:'editor' as 'editor'|'jogador'},
  request:vi.fn()}));
vi.mock('./relations-audience-client',()=>({relationsRequest:mocks.request}));
import {FirebaseRelationsAudienceLauncher,FirebaseRelationsAudiencePanel} from './FirebaseRelationsAudience';

const houseA={id:'house-a',name:'Casa A',region:'Dragon Coast'};
const houseB={id:'house-b',name:'Casa B',region:'Dragon Coast'};
function sample(role:'jogador'|'editor'){
  return {audience:role,campaignDate:'1522-10-21',calendarVersion:10,
    houses:[houseA,houseB],
    notices:[{id:'pub-1',sourceHouseId:'house-a',targetHouseId:'house-b',
      type:'treaty',title:'Acordo da Estrada',
      summary:'Comunicado compartilhado: as duas Casas aprovaram uma trégua.',
      publishedAt:'2026-11-30T18:00:00Z'}],
    pagination:{notices:{hasMore:false,nextCursor:null},
      proposals:{hasMore:false,nextCursor:null}},
    editableHouseIds:role==='jogador'?['house-a']:[],
    proposals:role==='jogador'?[{id:'private-1',houseId:'house-a',
      targetHouseId:'house-b',type:'contact',title:'Minha proposta',
      message:'Conteúdo reservado da minha Casa.',status:'pending',
      version:1,createdAt:'2026-11-30T18:00:00Z',reply:null}]:[],
  };
}
afterEach(()=>{cleanup();mocks.request.mockReset();});
describe('Teia compartilhada na área Firebase',()=>{
  it('mostra o conteúdo na aba integrada do Jogador, sem botão flutuante',async()=>{
    mocks.request.mockImplementation(async(req:{action:string})=>{
      if(req.action==='audienceOverview')return sample('jogador');
      throw Error('unexpected');
    });
    render(<FirebaseRelationsAudiencePanel/>);
    expect(await screen.findByRole('heading',{name:'Relações Diplomáticas'})).toBeInTheDocument();
    expect(screen.getByText('Acordo da Estrada')).toBeInTheDocument();
    expect(await screen.findByRole('heading',{name:'Enviar proposta diplomática'})).toBeInTheDocument();
    expect(screen.getByText(/Minha proposta/)).toBeInTheDocument();
    expect(screen.queryByRole('button',{name:'Abrir Teia de Relações'})).toBeNull();
  });
  it('Editor-chefe vê somente comunicados, Casas e mapa, sem botões de propostas',async()=>{
    mocks.request.mockImplementation(async(request:{action:string})=>{
      if(request.action==='audienceOverview')return sample('editor');
      throw Error('unsupported');
    });
    render(<FirebaseRelationsAudienceLauncher profile="editor"/>);
    fireEvent.click(screen.getByRole('button',{name:'Abrir Teia de Relações'}));
    expect(await screen.findByRole('heading',{name:'Comunicados oficiais'}))
      .toBeInTheDocument();
    expect(screen.getByText('Acordo da Estrada')).toBeInTheDocument();
    expect(screen.getByText(/Visão pública da Redação/)).toBeInTheDocument();
    expect(screen.queryByRole('heading',{name:'Enviar proposta diplomática'})).toBeNull();
    expect(screen.queryByText('Minha proposta')).toBeNull();
    expect(mocks.request).toHaveBeenCalledWith({action:'audienceOverview'});
    fireEvent.click(screen.getByRole('button',{name:'Fechar Teia de Relações'}));
    expect(screen.queryByRole('dialog')).toBeNull();
  });
  it('permite buscar propostas antigas sem abrir mensagens de outras Casas',async()=>{
    mocks.request.mockImplementation(async(req:{action:string;cursor?:string})=>{
      if(req.action==='audienceOverview'){
        const page=sample('jogador');
        return {...page,pagination:{...page.pagination,
          proposals:{hasMore:true,nextCursor:'private-1'}}};
      }
      if(req.action==='audienceProposalsPage'&&req.cursor==='private-1')
        return {rows:[{id:'private-2',houseId:'house-a',targetHouseId:'house-b',
          type:'contact',title:'Proposta anterior',
          message:'Pedido anterior da mesma Casa ao Narrador.',
          status:'declined',version:2,
          createdAt:'2026-11-29T18:00:00Z',reply:'A corte recusou o pedido.'}],
          hasMore:false,nextCursor:null};
      throw Error('unsupported');
    });
    render(<FirebaseRelationsAudienceLauncher profile="jogador"/>);
    fireEvent.click(screen.getByRole('button',{name:'Abrir Teia de Relações'}));
    const more=await screen.findByRole('button',{name:'Carregar mais propostas'});
    fireEvent.click(more);
    expect(await screen.findByText(/Proposta anterior/)).toBeInTheDocument();
    expect(screen.getByText(/A corte recusou o pedido/)).toBeInTheDocument();
    expect(screen.queryByRole('button',{name:'Carregar mais propostas'})).toBeNull();
    expect(mocks.request).toHaveBeenCalledWith({
      action:'audienceProposalsPage',cursor:'private-1',
    });
  });
  it('não oculta Casas depois de 12 vínculos no mapa e identifica cobertura parcial',async()=>{
    const extras=Array.from({length:13},(_,i)=>({
      id:'house-'+String(i+1).padStart(2,'0'),name:'Casa '+(i+1),
      region:'Dragon Coast',
    }));
    mocks.request.mockImplementation(async(req:{action:string})=>{
      if(req.action!=='audienceOverview')throw Error('unexpected');
      const initial=sample('editor');
      return {...initial,houses:[houseA,...extras],
        notices:extras.map((h,i)=>({
          id:'bulletin-'+i,sourceHouseId:'house-a',targetHouseId:h.id,
          type:'trade',title:'Aviso '+i,
          summary:'Comunicado público e intencional do narrador.',
          publishedAt:'2026-11-30T18:00:00Z',
        })),
        pagination:{...initial.pagination,
          notices:{hasMore:true,nextCursor:'bulletin-12'}}};
    });
    render(<FirebaseRelationsAudienceLauncher profile="editor"/>);
    fireEvent.click(screen.getByRole('button',{name:'Abrir Teia de Relações'}));
    expect(await screen.findByText(/13 Casas relacionadas nos comunicados carregados/))
      .toBeInTheDocument();
    expect(screen.getByText(/Há outras páginas de comunicados/)).toBeInTheDocument();
    expect(screen.queryByRole('button',{name:'Casa 9 (1)'})).toBeNull();
    fireEvent.click(screen.getByRole('button',{name:'Próxima'}));
    expect(screen.getByRole('button',{name:'Casa 9 (1)'})).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button',{name:'Casa 9 (1)'}));
    expect(screen.getByRole('heading',{name:'Mapa de relações divulgadas'}))
      .toBeInTheDocument();
    expect(screen.getByRole('button',{name:'Casa A (1)'})).toBeInTheDocument();
  });
  it('filtra histórico do jogador e mostra datas de resposta sem abrir dados privados',async()=>{
    mocks.request.mockImplementation(async(req:{action:string})=>{
      if(req.action!=='audienceOverview')throw Error('unexpected');
      const initial=sample('jogador');
      return {...initial,proposals:[...initial.proposals,{
        id:'private-done',houseId:'house-a',targetHouseId:'house-b',
        type:'contact',title:'Resposta registrada',
        message:'Mensagem privada da mesma Casa.',
        status:'acknowledged',version:2,
        createdAt:'2026-11-30T18:00:00Z',
        reviewedCampaignDate:'1522-10-21',
        reply:'O Narrador confirmou a análise, sem tratado.',
      }]};
    });
    render(<FirebaseRelationsAudienceLauncher profile="jogador"/>);
    fireEvent.click(screen.getByRole('button',{name:'Abrir Teia de Relações'}));
    expect(await screen.findByText(/Minha proposta/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button',{name:'Respondidas'}));
    expect(screen.getByText(/Resposta registrada/)).toBeInTheDocument();
    expect(screen.getByText(/O Narrador confirmou a análise/)).toBeInTheDocument();
    expect(screen.queryByText(/Minha proposta/)).toBeNull();
    fireEvent.click(screen.getByRole('button',{name:'Em análise'}));
    expect(screen.getByText(/Minha proposta/)).toBeInTheDocument();
    expect(screen.queryByText(/Resposta registrada/)).toBeNull();
  });
  it('Jogador consulta vínculos publicados e submete proposta somente da Casa editável',async()=>{
    mocks.request.mockImplementation(async(request:{action:string})=>{
      if(request.action==='audienceOverview')return sample('jogador');
      if(request.action==='submitPlayerProposal')return {id:'proposal-new',version:1,status:'pending'};
      throw Error('unsupported');
    });
    render(<FirebaseRelationsAudienceLauncher profile="jogador"/>);
    fireEvent.click(screen.getByRole('button',{name:'Abrir Teia de Relações'}));
    expect(await screen.findByRole('heading',{name:'Enviar proposta diplomática'}))
      .toBeInTheDocument();
    expect(screen.getByText('Acordo da Estrada')).toBeInTheDocument();
    expect(screen.getByText(/Minha proposta/)).toBeInTheDocument();
    const title=screen.getByLabelText('Assunto') as HTMLInputElement;
    const message=screen.getByLabelText('Mensagem ao Narrador') as HTMLTextAreaElement;
    fireEvent.change(title,{target:{value:'Quero um encontro'}});
    fireEvent.change(message,{target:{value:'Solicitamos reunir as Casas em audiência para negociar.'}});
    fireEvent.click(screen.getByRole('button',{name:'Enviar ao Narrador'}));
    await waitFor(()=>expect(mocks.request).toHaveBeenCalledWith(
      expect.objectContaining({action:'submitPlayerProposal',houseId:'house-a',
        targetHouseId:'house-b',type:'contact',title:'Quero um encontro'})));
  });
});

it('redação copia somente comunicado autorizado com referência e alterna para lista',async()=>{
  const writeText=vi.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText}});
  mocks.request.mockResolvedValue(sample('editor'));
  render(<FirebaseRelationsAudienceLauncher profile="editor"/>);
  fireEvent.click(screen.getByRole('button',{name:'Abrir Teia de Relações'}));
  fireEvent.click(await screen.findByRole('button',{name:'Copiar pauta para a Folha'}));
  await waitFor(()=>expect(writeText).toHaveBeenCalledOnce());
  expect(writeText.mock.calls[0]?.[0]).toContain('pub-1');
  expect(writeText.mock.calls[0]?.[0]).not.toContain('Minha proposta');
  fireEvent.click(screen.getByRole('button',{name:'Lista',exact:true}));
  expect(screen.queryByRole('img',{name:/Rede divulgada/})).toBeNull();
  expect(screen.getByText('Acordo da Estrada')).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText('Filtrar pautas por vínculo'),{target:{value:'alliance'}});
  expect(screen.queryByText('Acordo da Estrada')).toBeNull();
});
