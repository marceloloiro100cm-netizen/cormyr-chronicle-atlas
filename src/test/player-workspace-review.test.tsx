import {afterEach,expect,it,vi} from 'vitest';
import {cleanup,fireEvent,render,screen,within} from '@testing-library/react';
import {QueryClient,QueryClientProvider} from '@tanstack/react-query';
import {PlayerWeekDashboard} from '@/components/players/PlayerWeekDashboard';
import {HouseQuickDrawer} from '@/components/players/chancelaria/HouseQuickDrawer';
import {MailRecipientPicker} from '@/components/players/mail-recipients';
import {newHouseState} from '@/lib/house/types';
import type {Panel} from '@/components/players/panel-data';

vi.mock('@/lib/visual-preview/server-fn',()=>({useServerFn:()=>vi.fn()}));
vi.mock('@/lib/house/house.functions',()=>({loadHouseHub:vi.fn()}));
vi.mock('@/lib/calendar/campaign-time',()=>({useCampaignTime:()=>({data:null})}));
vi.mock('@/components/players/narrator/narrator-ui',()=>({HouseMark:()=>null,Icon:()=>null}));

afterEach(cleanup);

const house={id:'teste',name:'Casa de nome muito longo',lord_name:null,castle:null,region:null,crest:null} as Panel['houses'][number];
const data={user:{id:'a'},letters:[],rounds:[{status:'open',number:4}],members:[],houses:[
 {id:'ashkar',name:'Ashkar',active:true,season:2},
 {id:'grantass',name:'Grantass',active:true,season:2},
]} as unknown as Panel;

it('mantém os sete saldos e a contagem de unidades ativas no resumo e em Minha Casa',()=>{
 const client=new QueryClient();
 const state=newHouseState('teste');
 client.setQueryData(['noble-house',house.id],{state:{...state,units:[
  {id:'a',name:'Unidade atual',types:['personal-guard'],training:'elite',costs:[],destroyed:false},
  {id:'b',name:'Unidade antiga',types:[],costs:[],destroyed:true},
 ]}});
 const open=vi.fn();
 const {container}=render(<QueryClientProvider client={client}>
  <PlayerWeekDashboard data={data} house={house} mailStatus="loading" unreadMail={0}
    newspaperUnread={0} weekFestivals={[]} onOpenTab={open}/>
  <HouseQuickDrawer house={house} onClose={vi.fn()} onOpenSheet={open}/>
 </QueryClientProvider>);
 expect(screen.getByText('Consultando missivas…')).toBeInTheDocument();
 expect(screen.queryByText('Nenhuma resposta pendente')).toBeNull();
 expect(container.querySelectorAll('.pwd-res-chip')).toHaveLength(7);
 expect(container.querySelectorAll('.chn-hd-res-item')).toHaveLength(7);
 expect(container.querySelector('.pwd-counts')).toHaveTextContent('Unidades ativas 1');
 const drawer=screen.getByRole('complementary');
 expect(within(drawer).getByText('Unidades ativas · 1')).toBeInTheDocument();
 expect(drawer).toHaveTextContent('Guarda Pessoal (Elite)');
 expect(within(drawer).queryByText('Unidade antiga')).toBeNull();
 fireEvent.click(screen.getByRole('button',{name:'Escrever missiva'}));
 expect(open).toHaveBeenCalledWith('missivas',{compor:'1'});
 fireEvent.click(screen.getByRole('button',{name:'Espionagem'}));
 expect(open).toHaveBeenCalledWith('ficha',{parte:'spy'});
 client.clear();
});

it('mostra um único aviso de leitura do narrador e explica a seleção de Casas fora da busca',()=>{
 const select=vi.fn();
 render(<MailRecipientPicker data={data} targets={[]} me={undefined} onChange={select}/>);
 expect(screen.getByText('O narrador também lê as missivas entre Casas.')).toBeInTheDocument();
 expect(screen.queryByText(/fora da busca/)).toBeNull();
 fireEvent.change(screen.getByRole('searchbox'),{target:{value:'Ashkar'}});
 const coast=screen.getByRole('region',{name:'Destinatários de Dragon Coast'});
 expect(within(coast).getByText('Inclui as Casas fora da busca.')).toBeInTheDocument();
 fireEvent.click(within(coast).getByRole('checkbox',{name:'Selecionar todas as casas de Dragon Coast'}));
 expect(select).toHaveBeenCalledWith(['h:ashkar','h:grantass']);
});
