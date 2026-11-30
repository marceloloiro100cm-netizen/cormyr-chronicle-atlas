import {afterEach,describe,expect,it,vi} from 'vitest';
import {cleanup,fireEvent,render,screen,waitFor} from '@testing-library/react';
const mocks=vi.hoisted(()=>({role:{value:'editor' as 'editor'|'jogador'},
  request:vi.fn()}));
vi.mock('./relations-audience-client',()=>({relationsRequest:mocks.request}));
import {FirebaseRelationsAudienceLauncher} from './FirebaseRelationsAudience';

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
