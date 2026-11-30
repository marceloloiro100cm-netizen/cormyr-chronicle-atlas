import {afterEach,describe,expect,it,vi} from 'vitest';
import {cleanup,fireEvent,render,screen} from '@testing-library/react';
const mocks=vi.hoisted(()=>({request:vi.fn()}));
vi.mock('./relations-audience-client',()=>({relationsRequest:mocks.request}));
import {FirebaseRelationsNarratorPreview} from './FirebaseRelationsNarratorPreview';

afterEach(()=>{cleanup();mocks.request.mockReset();});
describe('Teia: prévia do Narrador Firebase',()=>{
  it('mostra comunicados da Casa sem impersonar jogador ou exibir suas propostas privadas',async()=>{
    mocks.request.mockResolvedValue({
      audience:'narrador',campaignDate:'1522-10-21',calendarVersion:1,
      houses:[{id:'house-a',name:'Casa Ashkar'},{id:'house-b',name:'Casa Goldfin'}],
      notices:[{id:'pub-a',sourceHouseId:'house-a',targetHouseId:'house-b',
        type:'trade',title:'Comércio divulgado',summary:'Convite autorizado e público.',
        publishedAt:'2026-11-30T18:00:00Z'}],
      pagination:{notices:{hasMore:false,nextCursor:null},
        proposals:{hasMore:false,nextCursor:null}},
      editableHouseIds:[],proposals:[],
    });
    const back=vi.fn();
    render(<FirebaseRelationsNarratorPreview playerName="Representante"
      houses={[{id:'house-a',name:'Casa Ashkar'}]} onReturn={back}/>);
    expect(await screen.findByText('Comércio divulgado')).toBeInTheDocument();
    expect(screen.getByText(/O teste real de acesso exige entrar com uma conta/)).toBeInTheDocument();
    expect(screen.queryByRole('button',{name:/Enviar proposta/})).toBeNull();
    expect(mocks.request).toHaveBeenCalledWith({action:'audienceOverview'});
    fireEvent.click(screen.getByRole('button',{name:'Voltar ao Narrador'}));
    expect(back).toHaveBeenCalledTimes(1);
  });
  it('não apresenta dados narrativos privados se o escopo efetivo mudar',async()=>{
    mocks.request.mockResolvedValue({
      audience:'jogador',notices:[{title:'NÃO EXIBIR',id:'secret'}],
      pagination:{notices:{hasMore:false}},houses:[],
    });
    render(<FirebaseRelationsNarratorPreview playerName="Representante"
      houses={[{id:'house-a',name:'Casa Ashkar'}]} onReturn={()=>{}}/>);
    expect(await screen.findByRole('alert')).toHaveTextContent('Confirme a sessão de Narrador.');
    expect(screen.queryByText('NÃO EXIBIR')).toBeNull();
  });
});
