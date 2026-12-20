import {afterEach,describe,expect,it,vi} from 'vitest';
import {cleanup,fireEvent,render,screen} from '@testing-library/react';
import {QueryClient,QueryClientProvider} from '@tanstack/react-query';
import {houseNavigationVisible} from '@/lib/house/navigation';
import {resolveLinkNames,rememberSignature,loadRecentSignatures} from '@/lib/mail/link-labels';
import type {Panel} from '@/components/players/panel-data';

const mock=vi.hoisted(()=>({rpc:vi.fn()}));
vi.mock('@/lib/firebase-workspace/db',()=>{
 const chain:Record<string,unknown>={};
 Object.assign(chain,{select:()=>chain,eq:()=>chain,maybeSingle:()=>chain,
  then:(resolve:(v:unknown)=>unknown)=>resolve({data:[],error:null})});
 return {workspaceDb:{rpc:mock.rpc,from:()=>chain}};
});
vi.mock('@/lib/calendar/campaign-time',()=>({useCampaignTime:()=>({data:{year:1522,month:9,day:21,festival:null}})}));
vi.mock('@/components/players/narrator-mail-notes',()=>({NarratorMailNotes:()=>null}));
vi.mock('@/components/players/letter-consequences',()=>({LetterConsequences:()=>null}));
vi.mock('@/components/campaign-content',()=>({CampaignContent:({content}:{content:string})=><p>{content}</p>,ImagePicker:()=>null,uploadImages:async(c:string)=>c,uploadAttachments:async(c:string)=>c}));

import {ChancelariaMissivas} from '@/components/players/chancelaria/ChancelariaMissivas';

afterEach(()=>{cleanup();mock.rpc.mockReset();localStorage.clear();});

describe('Melhorias UX (Ondas 1, 2 e 3)',()=>{
 it('oculta a aba Criação para jogadores quando a Casa já está ativa e mantém para o Narrador e rascunhos',()=>{
  expect(houseNavigationVisible('creation',false,true,'active')).toBe(false);
  expect(houseNavigationVisible('creation',false,true,'draft')).toBe(true);
  expect(houseNavigationVisible('creation',true,true,'active')).toBe(true);
  expect(houseNavigationVisible('army',false,true,'active')).toBe(true);
 });

 it('resolve nomes reais de Corte e Unidade vinculadas e lembra assinaturas recentes de NPCs',()=>{
  const resolved=resolveLinkNames([{
   id:'harcourt',name:'Harcourt',
   court:[{id:'c1',name:'Sor Aldric',role:'Castelão'}],
   units:[{id:'u1',name:'Guarda da Ponte',available:true}],
  }],'c1','u1');
  expect(resolved).toEqual({courtLabel:'Sor Aldric · Castelão',unitLabel:'Guarda da Ponte'});

  rememberSignature('Conselho de Elversult');
  rememberSignature('Dragões Púrpuras');
  expect(loadRecentSignatures()).toEqual(['Dragões Púrpuras','Conselho de Elversult']);
 });

 function mountPlayer(content='A Coroa convoca o conselho da Casa.'){
  const letter={
   id:'b'.repeat(64),source:'firebase-cloud',sender_user_id:'narrador',sender_name:'Narrador',
   origin_house_id:null,recipient_house_id:'harcourt',recipient_player_id:null,
   subject:'Convocação real em Suzail',content,
   created_at:'2026-11-20T00:00:00Z',publication_state:'delivered',
   delivery_week:4,creation_week:4,conversation_id:'b'.repeat(64),letter_kind:'reservada',
   sync_state:'synced',last_synced_at:null,letter_number:2,
   court_member_id:'c1',military_unit_id:'u1',
  };
  mock.rpc.mockImplementation(async(name:string)=>{
   if(name==='mail_page'||name==='mail_player_snapshot')return {data:{total:1,letters:[letter],replies:[],revision:'a'.repeat(64)},error:null};
   if(name==='mail_compose_options')return {
    data:{players:[],houses:[{id:'harcourt',name:'Harcourt',version:1,court:[{id:'c1',name:'Sor Aldric',role:'Castelão'}],units:[{id:'u1',name:'Guarda da Ponte',available:true}]}]},
    error:null,
   };
   return {data:null,error:null};
  });
  const panel={
   admin:false,user:{id:'u-player'},
   players:[{id:'p1',user_id:'u-player',name:'Jogador',active:true,roster_house_id:'harcourt'}],
   members:[{player_id:'p1',house_id:'harcourt',can_edit:true}],
   receipts:[],rounds:[{number:4,status:'open'}],
   houses:[{id:'harcourt',name:'Harcourt',active:true,season:2,crest:null,lord_name:'Lady Genevieve',castle:'Honorwatch Keep',region:'Horselands'}],
  } as unknown as Panel;

  const client=new QueryClient({defaultOptions:{queries:{retry:false}}});
  render(<QueryClientProvider client={client}>
   <nav className="campaign-council-nav" aria-label="Áreas do Conselho do Jogador">Conselho da Casa</nav>
   <div><ChancelariaMissivas data={panel} me={panel.players[0]} onSave={vi.fn()} onError={vi.fn()}/></div>
  </QueryClientProvider>);
 }

 it('renderiza Chancelaria v5 para jogadores com brasão, nome real dos vínculos e sem avisos técnicos de Storage',async()=>{
  mountPlayer();
  expect(await screen.findByRole('heading',{name:'Convocação real em Suzail'})).toBeInTheDocument();
  expect(await screen.findByText(/Sor Aldric · Castelão/)).toBeInTheDocument();
  expect(screen.getByText(/Guarda da Ponte/)).toBeInTheDocument();
  expect(screen.getByRole('button',{name:/Minha Casa/})).toBeInTheDocument();
  expect(screen.queryByText(/homologação do Firebase Storage/i)).toBeNull();
  // O jogador também baixa as missivas que pode ler, em PDF ou MD.
  fireEvent.click(screen.getByRole('button',{name:'Baixar missivas'}));
  expect(screen.getByRole('menuitem',{name:/^PDF/})).toBeInTheDocument();
  expect(screen.getByRole('menuitem',{name:/^MD/})).toBeInTheDocument();
 });

 it('preserva a carta, os filtros e a resposta longa ao recolher colunas, ampliar e voltar com Esc',async()=>{
  mountPlayer('Um parágrafo da missiva.\n'.repeat(500));
  const subject=await screen.findByRole('heading',{name:'Convocação real em Suzail'});
  const button=(name:string)=>screen.getByLabelText(name);
  const click=(name:string)=>fireEvent.click(button(name));
  fireEvent.click(screen.getByRole('button',{name:'Filtros'}));
  const search=screen.getByRole('searchbox');
  fireEvent.change(search,{target:{value:'Suzail'}});
  fireEvent.click(screen.getByRole('button',{name:'Filtros (1)'}));
  click('Recolher pastas');
  click('Recolher conversas');
  expect(button('Mostrar conversas')).toHaveAttribute('aria-expanded','false');
  expect(button('Mostrar pastas')).toHaveAttribute('aria-expanded','false');

  fireEvent.click(screen.getByRole('button',{name:'Responder'}));
  const field=screen.getByLabelText('Texto da resposta');
  const text='Parágrafo da resposta.\n'.repeat(500);
  fireEvent.change(field,{target:{value:text}});
  click('Ampliar missiva em tela cheia');
  const nav=screen.getByText('Conselho da Casa');
  expect(nav).toHaveAttribute('data-mail-background');
  const reduce=screen.getByRole('button',{name:'Reduzir'});
  expect(reduce).toHaveTextContent('Reduzir');
  expect(reduce).toHaveAttribute('aria-pressed','true');
  expect(reduce.closest('[data-mail-background]')).toBeNull();
  fireEvent.click(reduce);
  expect(nav).not.toHaveAttribute('data-mail-background');
  expect(field).toHaveValue(text);
  click('Ampliar missiva em tela cheia');
  click('Expandir resposta');
  fireEvent.click(screen.getByRole('button',{name:'Ver carta'}));
  expect(field).toHaveValue(text);
  click('Expandir resposta');
  click('Recolher resposta');
  expect(screen.getByRole('button',{name:'Continuar resposta'})).toBeInTheDocument();
  fireEvent.keyDown(document,{key:'Escape'});
  expect(nav).not.toHaveAttribute('data-mail-background');
  expect(button('Ampliar missiva em tela cheia')).toHaveAttribute('aria-pressed','false');
  fireEvent.keyDown(document,{key:'r'});
  expect(screen.queryByRole('button',{name:'Continuar resposta'})).toBeNull();
  expect(screen.getByLabelText('Texto da resposta')).toBe(field);
  expect(field).toHaveValue(text);
  click('Mostrar conversas');
  click('Mostrar pastas');
  expect(subject).toBeInTheDocument();
  expect(search).toHaveValue('Suzail');
  expect(mock.rpc).not.toHaveBeenCalledWith('dated_mail_action',expect.anything());
 });
});
