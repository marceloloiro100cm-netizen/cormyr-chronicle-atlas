import {afterEach,describe,expect,it,vi} from 'vitest';
import {cleanup,fireEvent,render,screen,waitFor} from '@testing-library/react';
const mocks=vi.hoisted(()=>({request:vi.fn()}));
vi.mock('./relations-audience-client',()=>({relationsRequest:mocks.request}));
import {FirebaseRelationsForwardedDesk} from './FirebaseRelationsForwardedDesk';
import {FirebaseRelationsIncoming} from './FirebaseRelationsIncoming';

const houses=[{id:'a',name:'Casa A',region:'Dragon Coast'},
  {id:'b',name:'Casa B',region:'Dragon Coast'}];
const forwarded={id:'forward-1',sourceProposalId:'proposal-1',
  sourceHouseId:'a',targetHouseId:'b',title:'Convite autorizado',
  summary:'O Narrador convidou esta Casa a responder sobre uma audiência.',
  status:'awaiting',version:1,createdAt:'2026-11-30T20:00:00Z',
  reply:null,answeredAt:null};
afterEach(()=>{cleanup();mocks.request.mockReset();vi.unstubAllGlobals();});

describe('Teia: mediação privada entre Casas',()=>{
  it('o Narrador encaminha texto próprio, não a mensagem integral do jogador',async()=>{
    vi.stubGlobal('confirm',()=>true);
    let published=false;
    mocks.request.mockImplementation(async(req:{action:string;[key:string]:unknown})=>{
      if(req.action==='listNarratorForwarded')return {
        rows:published?[forwarded]:[],hasMore:false,nextCursor:null};
      if(req.action==='forwardPlayerProposal'){
        published=true;
        return {id:'forward-1',status:'awaiting',version:1};
      }
      throw Error('unsupported');
    });
    render(<FirebaseRelationsForwardedDesk houses={houses} requests={[{
      id:'proposal-1',title:'Pedido original',houseId:'a',targetHouseId:'b',
      status:'pending',version:1,
    }]}/>);
    const select=await screen.findByLabelText('Proposta pendente para encaminhar');
    fireEvent.change(select,{target:{value:'proposal-1'}});
    fireEvent.change(screen.getByLabelText('Título aprovado pelo Narrador'),
      {target:{value:'Convite autorizado'}});
    fireEvent.change(screen.getByLabelText('Mensagem autorizada à Casa de destino'),
      {target:{value:'O Narrador convidou esta Casa a responder sobre uma audiência.'}});
    fireEvent.click(screen.getByRole('button',{name:'Encaminhar somente este texto'}));
    await waitFor(()=>expect(mocks.request).toHaveBeenCalledWith(
      expect.objectContaining({action:'forwardPlayerProposal',
        proposalId:'proposal-1',expectedVersion:1,title:'Convite autorizado',
        summary:'O Narrador convidou esta Casa a responder sobre uma audiência.'})));
    expect(await screen.findByText(/Texto autorizado entregue/)).toBeInTheDocument();
    const payload=mocks.request.mock.calls.find(([p])=>p.action==='forwardPlayerProposal')?.[0];
    expect(payload).not.toHaveProperty('message');
    expect(payload).not.toHaveProperty('createdBy');
    expect(screen.getByText('Histórico de encaminhamentos')).toBeInTheDocument();
  });
  it('a destinatária vê texto aprovado e responde só ao Narrador',async()=>{
    vi.stubGlobal('confirm',()=>true);
    let answered=false;
    mocks.request.mockImplementation(async(req:{action:string;houseId?:string})=>{
      if(req.action==='listIncomingForwarded'&&req.houseId==='b')return {
        rows:[answered?{...forwarded,status:'answered',version:2,
          reply:'A Casa aceita conversar apenas com mediação.',
          answeredAt:'2026-11-30T21:00:00Z'}:forwarded],
        hasMore:false,nextCursor:null};
      if(req.action==='respondForwarded'){answered=true;return {id:'forward-1',version:2};}
      throw Error('unauthorized_request');
    });
    render(<FirebaseRelationsIncoming houseId="b" houses={houses}/>);
    expect(await screen.findByText('Convite autorizado')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Sua resposta privada ao Narrador'),
      {target:{value:'A Casa aceita conversar apenas com mediação.'}});
    fireEvent.click(screen.getByRole('button',{name:'Responder ao Narrador'}));
    await waitFor(()=>expect(mocks.request).toHaveBeenCalledWith(
      expect.objectContaining({action:'respondForwarded',
        id:'forward-1',expectedVersion:1,
        reply:'A Casa aceita conversar apenas com mediação.'})));
    expect(await screen.findByText(/Resposta enviada ao Narrador/))
      .toBeInTheDocument();
    expect(screen.queryByRole('button',{name:'Responder ao Narrador'})).toBeNull();
  });
});
