import {afterEach,beforeEach,describe,expect,it,vi} from 'vitest';
import {act,cleanup,render,screen,waitFor} from '@testing-library/react';
import {QueryClient,QueryClientProvider} from '@tanstack/react-query';
import {I18nProvider} from '@/lib/i18n/context';

/** A página do jogo por fora: quem vê o iframe, quem vai para o login e quem é recusado. */
const auth=vi.hoisted(()=>{
  const listeners=new Set<(s:unknown)=>void>();
  const state={uid:null as string|null,
    current:()=>state.uid?{uid:state.uid}:null,getToken:async()=>state.uid?'token-de-'+state.uid:null,
    signOut:()=>{state.uid=null;listeners.forEach(l=>l(null));},subscribe:(l:(s:unknown)=>void)=>{listeners.add(l);return ()=>listeners.delete(l);}};
  return state;
});
vi.mock('@/lib/auth/firebase-pilot-session',()=>({firebasePilotAuth:()=>auth}));
import {GamePage} from './GamePage';

const replace=vi.fn(),assign=vi.fn();
let session=200,status:unknown={ativo:true,aberto:false},account:[number,unknown]=[200,{resultado:{}}];
const calls:string[]=[];
beforeEach(()=>{
  auth.uid=null;session=200;status={ativo:true,aberto:false};account=[200,{resultado:{}}];calls.length=0;replace.mockClear();assign.mockClear();
  vi.stubGlobal('location',{...window.location,replace,assign});
  vi.stubGlobal('fetch',vi.fn(async(url:string,init?:RequestInit)=>{
    calls.push((init?.method??'GET')+' '+url+' '+(init?.credentials??''));
    if(url==='/api/public/game-status')return Response.json(status);
    if(url==='/api/firebase-game-session')return Response.json(session===503?{error:'game_build_missing'}:{},{status:session});
    return Response.json(account[1],{status:account[0]});
  }));
});
afterEach(()=>{cleanup();vi.unstubAllGlobals();delete window.ATLAS_CONTA;});
const open=()=>render(<QueryClientProvider client={new QueryClient()}><I18nProvider initialLocale="pt"><GamePage/></I18nProvider></QueryClientProvider>);
const frame=()=>document.querySelector('iframe');

describe('GamePage',()=>{
  it('visitante vai para a tela de login do site e não vê o jogo',async()=>{
    open();
    await waitFor(()=>expect(replace).toHaveBeenCalledWith('/auth?next=%2Fguerras-cormyrianas'));
    expect(frame()).toBeNull();expect(calls.some(c=>c.includes('game-session'))).toBe(false);
  });
  it('conta autorizada: abre a sessão, mostra o jogo e oferece a ponte',async()=>{
    auth.uid='ana';open();
    await waitFor(()=>expect(frame()?.getAttribute('src')).toBe('/jogo/index.html'));
    expect(calls).toContain('POST /api/firebase-game-session same-origin');
    expect(window.ATLAS_CONTA?.sessao()).toEqual({entrou:true,conta:'ana'});
    expect(screen.getByRole('link',{name:/Voltar ao Atlas/}).getAttribute('href')).toBe('/cormyr/index.html');
  });
  it('conta sem acesso recebe a recusa, sem jogo, e pode trocar de conta',async()=>{
    auth.uid='estranha';session=403;open();
    await screen.findByText('Os portões ainda estão fechados para esta conta');
    expect(frame()).toBeNull();
    act(()=>screen.getByRole('button',{name:'Entrar com outra conta'}).click());
    expect(auth.uid).toBeNull();expect(replace).toHaveBeenCalledWith('/auth?next=%2Fguerras-cormyrianas');
  });
  it('sessão recusada sai antes de ir ao login, para não ficar em círculo',async()=>{
    auth.uid='ana';session=401;open();
    await waitFor(()=>expect(replace).toHaveBeenCalledWith('/auth?next=%2Fguerras-cormyrianas'));
    expect(auth.uid).toBeNull();expect(replace).toHaveBeenCalledTimes(1);expect(frame()).toBeNull();
  });
  it('acesso desativado no meio do jogo: a recusa da API fecha o iframe',async()=>{
    auth.uid='ana';open();await waitFor(()=>expect(frame()).not.toBeNull());
    account=[403,{error:'access_denied'}];
    await act(async()=>{expect((await window.ATLAS_CONTA!.pedir('perfil')).ok).toBe(false);});
    expect(frame()).toBeNull();expect(screen.getByText(/portões ainda estão fechados/)).toBeTruthy();
  });
  it('sair da conta fecha o jogo e volta ao Atlas',async()=>{
    auth.uid='ana';open();await waitFor(()=>expect(frame()).not.toBeNull());
    act(()=>window.ATLAS_CONTA!.sair());
    expect(replace).toHaveBeenCalledWith('/cormyr/index.html');
  });
  it('desligado ou sem versão copiada mostra que está em preparação',async()=>{
    status={ativo:false,aberto:false};open();await screen.findByText('A tropa ainda não chegou');cleanup();
    status={ativo:true,aberto:false};auth.uid='ana';session=503;open();await screen.findByText('A tropa ainda não chegou');
    expect(frame()).toBeNull();
  });
});
