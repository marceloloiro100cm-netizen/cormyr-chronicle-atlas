import {afterEach,expect,it,vi} from 'vitest';
import {cleanup,fireEvent,render,screen,within} from '@testing-library/react';
import {QueryClient,QueryClientProvider} from '@tanstack/react-query';
import {PlayersArea} from '@/components/players/players-workspace';

vi.mock('@tanstack/react-router',async original=>({...await original<typeof import('@tanstack/react-router')>(),useNavigate:()=>vi.fn()}));
vi.mock('@/lib/auth/campaign-access-scope',async original=>({
 ...await original<typeof import('@/lib/auth/campaign-access-scope')>(),
 loadCampaignAccessScope:async()=>({profile:'jogador',active:true,userId:'user',playerId:'player',fingerprint:'fixture'}),
}));
vi.mock('@/lib/firebase-workspace/db',()=>({workspaceDb:{
 channel:()=>({on:()=>({subscribe:()=>({})})}),removeChannel:vi.fn(),
}}));
vi.mock('@/components/players/panel-data',()=>({
 loadPanel:async()=>({
  admin:false,user:{id:'user'},players:[{id:'player',user_id:'user',active:true,name:'Jogador'}],
  houses:[{id:'house',name:'Casa de teste',details:'História da família'}],
  members:[{player_id:'player',house_id:'house',can_edit:false}],
  rounds:[],receipts:[],records:[],replies:[],letters:[],
 }),loadFirebasePanelMail:vi.fn(),
}));
vi.mock('@/components/campaign-private-clock',()=>({default:()=>null}));
vi.mock('@/components/players/PlayerWeekDashboard',()=>({PlayerWeekDashboard:()=> <p>Semana de teste</p>}));
vi.mock('@/components/players/gallery-tab',()=>({GalleryTab:()=>{throw new Error('Falha simulada');}}));

function openTab(tab:string){
 window.history.replaceState(null,'','/firebase-access?aba='+tab);
 const client=new QueryClient({defaultOptions:{queries:{retry:false}}});
 render(<QueryClientProvider client={client}><PlayersArea/></QueryClientProvider>);
}
afterEach(()=>{cleanup();vi.restoreAllMocks();window.history.replaceState(null,'','/');});

it('abre o Resumo em links para uma aba desativada',async()=>{
 openTab('batalha');
 expect(await screen.findByText('Semana de teste')).toBeVisible();
 const nav=screen.getByRole('navigation',{name:'Seções da Casa'});
 expect(within(nav).getByRole('link',{name:'Resumo'})).toHaveAttribute('aria-current','page');
});
it('mantém a navegação disponível se uma aba falhar e recupera ao trocar',async()=>{
 vi.spyOn(console,'error').mockImplementation(()=>{});
 openTab('galeria');
 expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível abrir esta aba');
 const nav=screen.getByRole('navigation',{name:'Seções da Casa'});
 fireEvent.click(within(nav).getByRole('link',{name:'Resumo'}));
 expect(await screen.findByText('Semana de teste')).toBeVisible();
 expect(screen.queryByRole('alert')).toBeNull();
});
