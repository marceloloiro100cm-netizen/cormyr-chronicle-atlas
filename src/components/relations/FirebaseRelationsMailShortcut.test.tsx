import {afterEach,describe,expect,it,vi} from 'vitest';
import {cleanup,fireEvent,render,screen,waitFor} from '@testing-library/react';
const mocks=vi.hoisted(()=>({request:vi.fn()}));
vi.mock('./relations-audience-client',()=>({relationsRequest:mocks.request}));
import {FirebaseRelationsMailShortcut} from './FirebaseRelationsMailShortcut';
afterEach(()=>{cleanup();mocks.request.mockReset();});
const overview={houses:[
  {id:'house-a',kind:'house',name:'Casa Ashkar'},
  {id:'house-b',kind:'house',name:'Casa Goldfin'},
],entities:[]};
const delivered={id:'mail-1',title:'Carta entregue',campaignDate:'1522-10-21',
  originHouseId:'house-a',targetHouseId:'house-b'};
describe('Teia: consequência diplomática pela Chancelaria Firebase',()=>{
  it('pré-seleciona a direção comprovada, mas exige justificativa e aprovação posterior',async()=>{
    mocks.request.mockImplementation(async(req:{action:string})=>{
      if(req.action==='overview')return overview;
      if(req.action==='listEvidence')return {mail:[delivered],newspaper:[]};
      if(req.action==='proposeConsequence')return {id:'new-consequence'};
      throw Error('unexpected');
    });
    render(<FirebaseRelationsMailShortcut/>);
    fireEvent.click(screen.getByRole('button',{name:'Abrir impacto diplomático de Missiva'}));
    expect(await screen.findByRole('option',{name:/Carta entregue/})).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Missiva entregue (fonte oficial)'),
      {target:{value:'mail-1'}});
    expect(screen.getByLabelText('Casa ou entidade de origem')).toHaveValue('house:house-a');
    expect(screen.getByLabelText('Casa ou entidade de destino')).toHaveValue('house:house-b');
    fireEvent.change(screen.getByLabelText('Justificativa diplomática'),
      {target:{value:'A correspondência mostrou uma aproximação política entre as cortes.'}});
    fireEvent.click(screen.getByRole('button',{name:'Adicionar consequência à fila da Teia'}));
    await waitFor(()=>expect(mocks.request).toHaveBeenCalledWith(
      expect.objectContaining({
        action:'proposeConsequence',source:{kind:'house',id:'house-a'},
        target:{kind:'house',id:'house-b'},delta:1,
        evidenceModule:'cloud_mail',evidenceId:'mail-1',expectedVersion:0,
      })));
    expect(await screen.findByText(/Nenhuma disposição foi alterada/)).toBeInTheDocument();
    expect(mocks.request).not.toHaveBeenCalledWith(
      expect.objectContaining({action:'applyConsequence'}));
  });
  it('não permite criar efeito com carta não verificada',async()=>{
    mocks.request.mockImplementation(async(req:{action:string})=>{
      if(req.action==='overview')return overview;
      if(req.action==='listEvidence')return {mail:[],newspaper:[]};
      throw Error('unexpected');
    });
    render(<FirebaseRelationsMailShortcut/>);
    fireEvent.click(screen.getByRole('button',{name:'Abrir impacto diplomático de Missiva'}));
    expect(await screen.findByText(/Não existem Missivas Firebase entregues/)).toBeInTheDocument();
    expect(screen.getByRole('button',{name:'Adicionar consequência à fila da Teia'})).toBeDisabled();
    expect(mocks.request).not.toHaveBeenCalledWith(
      expect.objectContaining({action:'proposeConsequence'}));
  });
});
