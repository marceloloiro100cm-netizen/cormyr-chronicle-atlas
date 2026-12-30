import {afterEach,beforeEach,describe,expect,it,vi} from 'vitest';
import {readFileSync} from 'node:fs';
import {createGameGate} from '../server/firebase/game-access-gate.mjs';
// @ts-expect-error fixture de teste sem tipos
import {SNAP,campaignSeed,fakeAuth,fakeFirestore} from '../server/firebase/game-test-fixture.mjs';

/** As rotas do jogo por fora: chaves, origem, cookie e conta, com Auth e Firestore de mentira. */
const world=vi.hoisted(()=>({services:null as unknown,calls:0}));
vi.mock('@/lib/firebase/admin.server',()=>({getFirebaseAdminServices:async()=>{world.calls++;return world.services;}}));
import {handleGame} from '@/routes/api/firebase-game';
import {handleGameSession} from '@/routes/api/firebase-game-session';
import {handleGameStatus} from '@/routes/api/public/game-status';
import {handleGameFile} from '@/routes/jogo.$';
import {shouldBlockLegacyRequest,isGamePage} from '@/lib/archive-only';

const ORIGIN='https://atlas.cormyr.com.br';
const post=(path:string,token?:string,body?:unknown,headers:Record<string,string>={},method='POST')=>new Request(ORIGIN+path,{method,
  headers:{origin:ORIGIN,...(token?{authorization:'Bearer '+token}:{}),...(body===undefined?{}:{'content-type':'application/json'}),...headers},
  ...(body===undefined?{}:{body:JSON.stringify(body)})});
const code=async(r:Response)=>[r.status,(await r.json() as {error?:string}).error];
let documents:Map<string,unknown>;

beforeEach(()=>{
  const f=fakeFirestore(campaignSeed());documents=f.documents;world.calls=0;
  world.services={db:f.db,auth:fakeAuth({t:Date.now()})};
  vi.stubEnv('CORMYR_FIREBASE_SNAPSHOT_ID',SNAP);vi.stubEnv('CORMYR_FIREBASE_CLOUD_READ_ENABLED','true');
  vi.stubEnv('CORMYR_FIREBASE_GAME_ENABLED','true');vi.stubEnv('CORMYR_FIREBASE_GAME_RANKING_ENABLED','false');vi.stubEnv('CORMYR_FIREBASE_GAME_PUBLIC_ENABLED','false');
});
afterEach(()=>vi.unstubAllEnvs());

describe('chaves do jogo',()=>{
  it('desligado: nada responde, nem consulta o Firebase; só o valor exato "true" liga',async()=>{
    for(const value of ['','false','TRUE','1']){
      vi.stubEnv('CORMYR_FIREBASE_GAME_ENABLED',value);
      expect(await code(await handleGame(post('/api/firebase-game','credencial-ana',{acao:'perfil'})))).toEqual([503,'game_disabled']);
      expect(await code(await handleGameSession(post('/api/firebase-game-session','credencial-ana')))).toEqual([503,'game_disabled']);
      expect((await handleGameFile(new Request(ORIGIN+'/jogo/index.html'))).status).toBe(503);
      expect(await handleGameStatus().json()).toEqual({ativo:false,aberto:false});
    }
    expect(world.calls).toBe(0);
  });
  it('abrir ao público é outra chave e não liga o jogo sozinha',async()=>{
    expect(await handleGameStatus().json()).toEqual({ativo:true,aberto:false});
    vi.stubEnv('CORMYR_FIREBASE_GAME_PUBLIC_ENABLED','true');
    expect(await handleGameStatus().json()).toEqual({ativo:true,aberto:true});
    vi.stubEnv('CORMYR_FIREBASE_GAME_ENABLED','false');
    expect(await handleGameStatus().json()).toEqual({ativo:false,aberto:false});
  });
  it('apphosting.yaml: jogo ligado, aberto ao público não',()=>{
    const yaml=readFileSync('apphosting.yaml','utf8'),value=(name:string)=>new RegExp(`variable: ${name}\\n\\s+value: "(\\w+)"`).exec(yaml)?.[1];
    expect(value('CORMYR_FIREBASE_GAME_ENABLED')).toBe('true');
    expect(value('CORMYR_FIREBASE_GAME_PUBLIC_ENABLED')).toBe('false');
  });
});

describe('quem entra',()=>{
  it('conta ativa recebe o cookie; visitante e conta estranha não, e nada é gravado',async()=>{
    const before=documents.size;
    expect(await code(await handleGameSession(post('/api/firebase-game-session')))).toEqual([401,'authentication_required']);
    expect(await code(await handleGameSession(post('/api/firebase-game-session','credencial-estranha')))).toEqual([403,'access_denied']);
    expect(await code(await handleGameSession(post('/api/firebase-game-session','credencial-inativa')))).toEqual([403,'access_denied']);
    expect(await code(await handleGame(post('/api/firebase-game','credencial-estranha',{acao:'perfil'})))).toEqual([403,'access_denied']);
    expect(documents.size).toBe(before);
    const ok=await handleGameSession(post('/api/firebase-game-session','credencial-ana',undefined,{cookie:'cormyr-locale=pt'}));
    expect(ok.status).toBe(200);
    expect(ok.headers.get('set-cookie')).toMatch(/^__session=[^;]+; Path=\/jogo; Max-Age=3600; HttpOnly; Secure; SameSite=Strict$/);
    expect(ok.headers.get('cache-control')).toContain('no-store');
    const cookie=ok.headers.get('set-cookie')!.split(';')[0]!;
    expect((await handleGameFile(new Request(ORIGIN+'/jogo/index.html',{headers:{cookie}}))).status).toBe(200);
    expect((await handleGameFile(new Request(ORIGIN+'/jogo/index.html'))).status).toBe(401);
  });
  it('sair apaga o cookie mesmo com o jogo desligado',async()=>{
    vi.stubEnv('CORMYR_FIREBASE_GAME_ENABLED','false');
    const r=await handleGameSession(post('/api/firebase-game-session',undefined,undefined,{},'DELETE'));
    expect(r.status).toBe(204);expect(r.headers.get('set-cookie')).toMatch(/^__session=; Path=\/jogo; Max-Age=0/);
  });
  it('sem a leitura do Conselho ligada, o portão não tem como conferir e fecha',async()=>{
    vi.stubEnv('CORMYR_FIREBASE_CLOUD_READ_ENABLED','false');
    expect(await code(await handleGameSession(post('/api/firebase-game-session','credencial-ana')))).toEqual([503,'game_disabled']);
  });
  it('erro interno vira 503 sem detalhe',async()=>{
    const log=vi.spyOn(console,'error').mockImplementation(()=>{});
    world.services=null;
    expect(await code(await handleGame(post('/api/firebase-game','credencial-ana',{acao:'perfil'})))).toEqual([503,'game_unavailable']);
    log.mockRestore();
  });
  it('o portão do teste é o de verdade',()=>{expect(()=>createGameGate({auth:{},db:{},snapshotId:SNAP})).toThrow('game_disabled');});
});

describe('API da conta',()=>{
  const call=(body:unknown,headers:Record<string,string>={},path='/api/firebase-game')=>handleGame(post(path,'credencial-ana',body,headers));
  it('responde ao jogador e recusa outra origem, cookie, consulta, ação e corpo inválidos',async()=>{
    const ok=await call({acao:'perfil'});
    expect(ok.status).toBe(200);expect((await ok.json() as {resultado:{novo:boolean}}).resultado.novo).toBe(true);
    expect(await code(await call({acao:'perfil'},{origin:'https://outro.example'}))).toEqual([403,'request_rejected']);
    expect(await code(await call({acao:'perfil'},{cookie:'__session=x'}))).toEqual([403,'request_rejected']);
    expect(await code(await call({acao:'perfil'},{},'/api/firebase-game?x=1'))).toEqual([403,'request_rejected']);
    for(const acao of ['apagar','constructor','__proto__',null,undefined])expect(await code(await call({acao}))).toEqual([400,'invalid_action']);
    expect(await code(await call([1]))).toEqual([400,'invalid_json']);
    expect(await code(await call({acao:'perfil',x:'a'.repeat(470_000)}))).toEqual([413,'body_too_large']);
    expect(await code(await call({acao:'classificacao',campanha:'marcha-de-ferro'}))).toEqual([503,'ranking_disabled']);
  });
});

describe('fronteiras do site',()=>{
  it('só os três endereços exatos do jogo passam pela barreira das APIs antigas',()=>{
    for(const p of ['/api/firebase-game','/api/firebase-game-session','/api/public/game-status'])expect(shouldBlockLegacyRequest(p)).toBe(false);
    for(const p of ['/api/firebase-game/x','/api/firebase-games','/api/public/game-ranking'])expect(shouldBlockLegacyRequest(p)).toBe(true);
    expect(isGamePage('/guerras-cormyrianas')).toBe(true);expect(isGamePage('/guerras-cormyrianas/x')).toBe(false);
  });
  it('o menu do Atlas tem o item logo abaixo de Notebook LM, escondido até o servidor dizer que está ligado',()=>{
    const html=readFileSync('public/cormyr/index.html','utf8');
    expect(html).toContain('data-view="notebook-lm">Notebook LM</a><a id="game-nav-link" href="/guerras-cormyrianas" hidden>Guerras Cormyrianas</a>');
    expect(html).toMatch(/game-link\.js\?v=/);
    expect(readFileSync('public/cormyr/game-link.js','utf8')).toContain('/api/public/game-status');
    expect(readFileSync('public/cormyr/language.js','utf8')).toContain("'Guerras Cormyrianas':['Cormyrian Wars','Guerras Cormyrianas','Kriege von Cormyr']");
  });
});
