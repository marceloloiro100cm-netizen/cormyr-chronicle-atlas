import {afterEach,expect,it,vi} from 'vitest';
import {cleanup,fireEvent,render,screen,within} from '@testing-library/react';
import {QueryClient,QueryClientProvider} from '@tanstack/react-query';
import {NobleHouseHub} from '@/components/house/hub';
import {newHouseState} from '@/lib/house/types';

vi.mock('@/lib/visual-preview/server-fn',()=>({useServerFn:()=>vi.fn()}));
vi.mock('@/lib/calendar/campaign-time',()=>({useCampaignTime:()=>({data:null})}));
vi.mock('@/lib/firebase-workspace/db',()=>({workspaceDb:{rpc:async()=>({data:[],error:null})}}));

function openHouse(search:string,phase:'draft'|'active'='active'){
 window.history.replaceState(null,'','/firebase-access?aba=ficha&'+search);
 const client=new QueryClient({defaultOptions:{queries:{retry:false,staleTime:Infinity}}});
 client.setQueryData(['noble-house','house'],{
  state:{...newHouseState('house'),phase},admin:false,version:1,ledger:[],catalog:[],houses:[],
 });
 client.setQueryData(['spy-dossiers','house'],Array.from({length:14},(_,n)=>({
  id:'id-'+n,ownerHouseName:'Teste',ownerHouseId:'house',targetHouseName:'Alvo '+String(n).padStart(2,'0'),
  targetHouseId:'alvo-'+n,updatedAt:'2026-12-01',findings:[],history:[],
 })));
 render(<QueryClientProvider client={client}>
   <NobleHouseHub house={{id:'house',name:'Teste',castle:null,crest:null,lord_name:'Lorde Teste',region:null}}
     npcs={[]} courtMembers={[{id:'npc',title:'Castelão de teste'}]} canEdit npcManager={<p>Lista da Corte</p>}/>
 </QueryClientProvider>);
 return within(screen.getByRole('navigation',{name:'Gerenciamento da casa'}));
}
afterEach(()=>{cleanup();window.history.replaceState(null,'','/');});

it('abre as dez seções de campanha e preserva a seleção do jogador',()=>{
 const nav=openHouse('parte=kingdom');
 const links=nav.getAllByRole('link');
 expect(links).toHaveLength(10);
 expect(nav.getByText('Visão geral')).toHaveAttribute('aria-current','page');
 for(const link of links){
  fireEvent.click(link);
  expect(link).toHaveAttribute('aria-current','page');
  expect(screen.getByRole('main')).not.toBeEmptyDOMElement();
  if(link.textContent==='Corte'){
   expect(screen.getByText('Lista da Corte')).toBeVisible();
   expect(screen.getByText('Titular: Lorde Teste')).toBeVisible();
  }
 }
});
it('recupera uma seção inexistente e permite criação para Casa em rascunho',()=>{
 const nav=openHouse('parte=inválida','draft');
 expect(nav.getByText('Visão geral')).toHaveAttribute('aria-current','page');
 fireEvent.click(nav.getByText('Criação'));
 expect(nav.getByText('Criação')).toHaveAttribute('aria-current','page');
 expect(screen.getByRole('button',{name:'Enviar para aprovação'})).toBeVisible();
});
it('abre operações para um link obsoleto de espionagem e limpa o dossiê ao mudar de seção',()=>{
 const nav=openHouse('parte=spy&espionagem=antiga&dossie=antigo&modalidade=antiga');
 expect(screen.getByRole('link',{name:'Agentes e Missões'})).toHaveAttribute('aria-current','page');
 fireEvent.click(screen.getByRole('link',{name:'Dossiê'}));
 expect(screen.getByRole('link',{name:'Dossiê'})).toHaveAttribute('aria-current','page');
 fireEvent.click(nav.getByText('Corte'));
 expect(window.location.search).toBe('?aba=ficha&parte=court');
});
it('abre um dossiê da segunda página por link e sincroniza a seleção ao paginar',()=>{
 openHouse('parte=spy&espionagem=dossies&dossie=id-13&modalidade=army');
 expect(screen.getByText('Página 2 de 2')).toBeVisible();
 expect(screen.getByRole('region',{name:'Dossiê da Casa Alvo 13'})).toBeVisible();
 fireEvent.click(screen.getByRole('button',{name:'Anterior'}));
 expect(screen.getByRole('region',{name:'Dossiê da Casa Alvo 00'})).toBeVisible();
 expect(window.location.search).not.toContain('modalidade');
 fireEvent.click(screen.getByRole('button',{name:'Próxima'}));
 expect(screen.getByRole('region',{name:'Dossiê da Casa Alvo 12'})).toBeVisible();
 fireEvent.change(screen.getByLabelText('Casa-alvo'),{target:{value:'Alvo 03'}});
 expect(screen.getByRole('region',{name:'Dossiê da Casa Alvo 03'})).toBeVisible();
});
it('carrega os integrantes e campos de cargo personalizado na Corte',()=>{
 openHouse('parte=court');
 fireEvent.change(screen.getByRole('combobox',{name:'Cargo na Corte'}),{target:{value:'Membro da Corte / Outro'}});
 const role=screen.getByRole('textbox',{name:'Nome do cargo'});
 expect(role).toBeRequired();
 fireEvent.change(role,{target:{value:'Mestre das Adegas'}});
 const member=screen.getByRole('combobox',{name:'Integrante já cadastrado'});
 fireEvent.change(member,{target:{value:'npc'}});
 expect(member).toHaveDisplayValue('Castelão de teste');
 expect(screen.getByRole('textbox',{name:'Notas do vínculo'})).toBeEnabled();
 expect(screen.getByRole('button',{name:'Vincular cargo'})).toBeEnabled();
});
