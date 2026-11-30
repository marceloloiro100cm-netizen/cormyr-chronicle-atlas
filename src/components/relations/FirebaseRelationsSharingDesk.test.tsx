import {afterEach,describe,expect,it,vi} from 'vitest';
import {cleanup,fireEvent,render,screen,waitFor} from '@testing-library/react';

const mocks=vi.hoisted(()=>({request:vi.fn()}));
vi.mock('./relations-audience-client',()=>({relationsRequest:mocks.request}));
import {FirebaseRelationsSharingDesk} from './FirebaseRelationsSharingDesk';

const page=(rows:unknown[],hasMore=false,nextCursor:string|null=null)=>
  ({rows,hasMore,nextCursor});
const bulletin=(id:string,title:string)=>({
  id,title,summary:'Comunicado diplomático divulgado oficialmente.',
  sourceHouseId:'a',targetHouseId:'b',type:'treaty',
  state:'published',version:1,
});
const proposal=(id:string,title:string)=>({
  id,title,message:'Solicito audiência com os enviados do reino.',
  houseId:'a',targetHouseId:'b',type:'contact',
  status:'pending',createdBy:'uid-jogador',version:1,reply:null,
});
const initial=()=>({
  audience:'narrador',campaignDate:'1522-10-21',calendarVersion:10,
  houses:[{id:'a',name:'Casa A',region:'Costa do Dragão'},
    {id:'b',name:'Casa B',region:'Costa do Dragão'}],
  notices:[],proposals:[],editableHouseIds:[],
  pagination:{notices:{hasMore:false,nextCursor:null},
    proposals:{hasMore:false,nextCursor:null}},
});
afterEach(()=>{cleanup();mocks.request.mockReset();});
describe('Teia — paginação da moderação do Narrador',()=>{
  it('mantém fila pendente separada do histórico completo',async()=>{
    mocks.request.mockImplementation(async(input:{action:string;status?:string})=>{
      if(input.action==='audienceOverview')return initial();
      if(input.action==='listNarratorBulletins')return page([]);
      if(input.action==='listNarratorRequests')return input.status==='all'
        ?page([proposal('p-done','Proposta analisada')])
        :page([proposal('p-new','Proposta pendente')]);
      throw Error('unknown_action');
    });
    render(<FirebaseRelationsSharingDesk/>);
    expect(await screen.findByText(/Proposta pendente/)).toBeInTheDocument();
    expect(screen.queryByText(/Proposta analisada/)).toBeNull();
    fireEvent.click(screen.getByRole('button',{name:'Todas as propostas'}));
    expect(await screen.findByText(/Proposta analisada/)).toBeInTheDocument();
    expect(screen.queryByText(/Proposta pendente/)).toBeNull();
    expect(mocks.request).toHaveBeenCalledWith({
      action:'listNarratorRequests',status:'all',
    });
    fireEvent.click(screen.getByRole('button',{name:'Pendentes de análise'}));
    expect(await screen.findByText(/Proposta pendente/)).toBeInTheDocument();
  });
  it('carrega novas páginas independentes de comunicados e propostas',async()=>{
    mocks.request.mockImplementation(async(input:{action:string;cursor?:string})=>{
      if(input.action==='audienceOverview')return initial();
      if(input.action==='listNarratorBulletins')
        return input.cursor==='b-1'
          ?page([bulletin('b-2','Publicação adicional')])
          :page([bulletin('b-1','Publicação inicial')],true,'b-1');
      if(input.action==='listNarratorRequests')
        return input.cursor==='p-1'
          ?page([proposal('p-2','Proposta adicional')])
          :page([proposal('p-1','Proposta inicial')],true,'p-1');
      throw Error('unknown_action');
    });
    render(<FirebaseRelationsSharingDesk/>);
    expect(await screen.findByText('Publicação inicial')).toBeInTheDocument();
    expect(screen.getByText(/Proposta inicial/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button',{name:'Carregar mais comunicados'}));
    expect(await screen.findByText('Publicação adicional')).toBeInTheDocument();
    expect(screen.queryByRole('button',{name:'Carregar mais comunicados'})).toBeNull();
    fireEvent.click(screen.getByRole('button',{name:'Carregar mais propostas'}));
    expect(await screen.findByText(/Proposta adicional/)).toBeInTheDocument();
    expect(screen.queryByRole('button',{name:'Carregar mais propostas'})).toBeNull();
    await waitFor(()=>expect(mocks.request).toHaveBeenCalledWith({
      action:'listNarratorBulletins',cursor:'b-1',
    }));
    expect(mocks.request).toHaveBeenCalledWith({
      action:'listNarratorRequests',cursor:'p-1',status:'pending',
    });
  });
});
