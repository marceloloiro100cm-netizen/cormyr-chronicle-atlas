import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,mkdtempSync,mkdirSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createGameGate,closedGameCookie,GAME_COOKIE,GAME_COOKIE_PATH,GAME_COOKIE_SECONDS,GAME_DECISION_MS} from './game-access-gate.mjs';
import {createGameLibrary,serveGameFile,GAME_CSP,GAME_PAGE} from './game-files.mjs';
import {SNAP,campaignSeed,fakeAuth,fakeFirestore} from './game-test-fixture.mjs';

const INDEX='<!doctype html><title>jogo</title>'+' '.repeat(2000),SOUND=Buffer.from(Array.from({length:5000},(_,i)=>i%256));
function setup({publicEnabled=false,semPermissao=false}={}){
  const folder=mkdtempSync(join(tmpdir(),'jogo-teste-'));
  mkdirSync(join(folder,'assets'));
  writeFileSync(join(folder,'index.html'),INDEX);writeFileSync(join(folder,'assets/som.mp3'),SOUND);
  writeFileSync(join(folder,'fora-do-manifesto.txt'),'segredo');
  writeFileSync(join(folder,'manifesto.json'),JSON.stringify({versao:'x',arquivos:{'index.html':{bytes:INDEX.length},'assets/som.mp3':{bytes:SOUND.length}}}));
  const f=fakeFirestore(campaignSeed()),clock={t:Date.parse('2026-12-30T12:00:00Z')},auth=fakeAuth(clock,{semPermissao});
  const gate=()=>createGameGate({auth,db:f.db,snapshotId:SNAP,enabled:true,publicEnabled,env:{},now:()=>clock.t});
  const library=createGameLibrary({folder});
  const get=(path,{cookie,...headers}={},method='GET')=>serveGameFile(new Request('https://atlas.example'+path,
    {method,headers:{...(cookie?{cookie}:{}),...headers}}),{gate:gate(),library});
  const enter=async token=>(await gate().openSession(token)).split(';')[0];
  return {...f,clock,auth,gate,get,enter,library,done:()=>rmSync(folder,{recursive:true,force:true})};
}
const withSetup=(name,run,options)=>test(name,async()=>{const s=setup(options);try{await run(s);}finally{s.done();}});
const INSIDE=['/jogo/index.html','/jogo/','/jogo/assets/som.mp3','/jogo/nao-existe.js','/jogo/manifesto.json'];

withSetup('sem cookie, nenhum arquivo sai, e a recusa não conta quais nomes existem',async s=>{
  for(const path of INSIDE){
    const r=await s.get(path);
    assert.equal(r.status,401);assert.match(r.headers.get('cache-control'),/no-store/);
    assert.equal(await r.text(),'Entre pelo Atlas para jogar.');
  }
});

withSetup('conta autorizada: cookie HttpOnly só de /jogo, e o arquivo sai sem ficar em cache público',async s=>{
  const set=await s.gate().openSession('credencial-ana');
  for(const part of ['HttpOnly','Secure','SameSite=Strict','Path='+GAME_COOKIE_PATH,'Max-Age='+GAME_COOKIE_SECONDS])assert.ok(set.includes(part),part);
  assert.doesNotMatch(set,/Domain=/);
  const r=await s.get('/jogo/index.html',{cookie:set.split(';')[0]});
  assert.equal(r.status,200);assert.equal(await r.text(),INDEX);
  assert.equal(r.headers.get('cache-control'),'private, no-cache, must-revalidate');
  assert.match(r.headers.get('vary'),/Cookie/);assert.equal(r.headers.get('content-security-policy'),GAME_CSP);
  assert.match(r.headers.get('content-type'),/text\/html/);assert.equal(r.headers.get('x-content-type-options'),'nosniff');
});

withSetup('cookie forjado, de outra pessoa trocado, repetido ou com outro nome não abre',async s=>{
  const good=await s.enter('credencial-ana'),value=good.slice(GAME_COOKIE.length+1);
  for(const cookie of [`${GAME_COOKIE}=forjado-com-tamanho-ok`,`${GAME_COOKIE}=${value.replace('ana','gm')}`,`${GAME_COOKIE}=${value}x`,
    `outro=${value}`,`${good}; ${GAME_COOKIE}=${value}`,`${GAME_COOKIE}=`,`${GAME_COOKIE}=credencial-ana`,`${GAME_COOKIE}=s.credencial-ana`,`${GAME_COOKIE}=t.${value.slice(2)}`,`${GAME_COOKIE}=x.${value.slice(2)}`])
    assert.equal((await s.get('/jogo/index.html',{cookie})).status,401,cookie);
  assert.equal((await s.get('/jogo/index.html',{cookie:good})).status,200);
  assert.equal((await s.get('/jogo/index.html',{authorization:'Bearer credencial-ana'})).status,401,'token não vale no lugar do cookie');
});

withSetup('cookie vencido fecha',async s=>{
  const cookie=await s.enter('credencial-ana');
  s.clock.t+=GAME_COOKIE_SECONDS*1000-1;assert.equal((await s.get('/jogo/index.html',{cookie})).status,200);
  s.clock.t+=GAME_DECISION_MS;assert.equal((await s.get('/jogo/index.html',{cookie})).status,401);
});

withSetup('conta desconhecida, inativa ou sem senha trocada não recebe cookie, e nada é gravado',async s=>{
  const before=JSON.stringify([...s.documents]);
  for(const who of ['estranha','inativa','nova','anonima'])await assert.rejects(s.enter('credencial-'+who),e=>e.status===403&&e.code==='access_denied');
  await assert.rejects(s.enter('credencial-forjada9'),e=>e.status===401);
  assert.equal(JSON.stringify([...s.documents]),before);
  assert.equal([...s.touched].some(x=>x.startsWith('w ')),false);
});

withSetup('conta desativada com o jogo aberto: os arquivos fecham em até 5 segundos, a revogação também',async s=>{
  const ana=await s.enter('credencial-ana'),bia=await s.enter('credencial-bia');
  assert.equal((await s.get('/jogo/index.html',{cookie:ana})).status,200);
  s.documents.get('migrationDomainStage/'+SNAP+'/access/ana').active=false;s.auth.revoked.add('bia');
  assert.ok(GAME_DECISION_MS<=5000);s.clock.t+=GAME_DECISION_MS;
  assert.equal((await s.get('/jogo/index.html',{cookie:ana})).status,403);
  assert.equal((await s.get('/jogo/index.html',{cookie:bia})).status,401);
});

withSetup('uma tela com centenas de arquivos confere a conta uma vez, não centenas',async s=>{
  const cookie=await s.enter('credencial-ana'),before=s.auth.calls();
  await Promise.all(Array.from({length:300},()=>s.get('/jogo/assets/som.mp3',{cookie})));
  assert.equal(s.auth.calls()-before,1);
});

withSetup('sem a permissão de criar cookie de sessão, o jogo abre com o token e a conferência é a mesma',async s=>{
  const warn=console.warn;console.warn=()=>{};
  try{
    const cookie=await s.enter('credencial-ana');
    assert.match(cookie,/^__session=t\./);assert.equal((await s.get('/jogo/index.html',{cookie})).status,200);
    await assert.rejects(s.enter('credencial-estranha'),e=>e.status===403);
    s.auth.revoked.add('ana');s.clock.t+=GAME_DECISION_MS;
    assert.equal((await s.get('/jogo/index.html',{cookie})).status,401);
  }finally{console.warn=warn;}
},{semPermissao:true});

withSetup('sair: o cookie é apagado com os mesmos atributos',async()=>{
  const gone=closedGameCookie();
  assert.match(gone,/^__session=; Path=\/jogo; Max-Age=0; HttpOnly; Secure; SameSite=Strict$/);
});

withSetup('nada fora do manifesto sai: nem com .., nem codificado, nem o próprio manifesto',async s=>{
  const cookie=await s.enter('credencial-ana');
  for(const path of ['/jogo/../package.json','/jogo/%2e%2e/%2e%2e/etc/passwd','/jogo/..%2f..%2fetc%2fpasswd','/jogo/%2fetc%2fpasswd','/jogo//etc/passwd',
    '/jogo/assets/..%2ffora-do-manifesto.txt','/jogo/assets%5c..%5cfora-do-manifesto.txt','/jogo/fora-do-manifesto.txt','/jogo/manifesto.json',
    '/jogo/index.html%00.txt','/jogo/%E0%A4%A','/jogo/__proto__','/jogo/constructor','/jogo/INDEX.HTML','/jogo/assets/'])
    assert.equal((await s.get(path,{cookie})).status,404,path);
});

withSetup('304 também passa pelo portão: a cópia guardada não abre depois de sair',async s=>{
  const cookie=await s.enter('credencial-ana'),etag=(await s.get('/jogo/index.html',{cookie})).headers.get('etag');
  assert.equal((await s.get('/jogo/index.html',{cookie,'if-none-match':etag})).status,304);
  assert.equal((await s.get('/jogo/index.html',{'if-none-match':etag})).status,401);
});

withSetup('compactação, trechos de áudio, HEAD e outros métodos',async s=>{
  const cookie=await s.enter('credencial-ana');
  const zip=await s.get('/jogo/index.html',{cookie,'accept-encoding':'br, gzip'});
  assert.equal(zip.headers.get('content-encoding'),'gzip');assert.ok(Number(zip.headers.get('content-length'))<INDEX.length);
  const part=await s.get('/jogo/assets/som.mp3',{cookie,range:'bytes=0-1'});
  assert.equal(part.status,206);assert.equal(part.headers.get('content-range'),'bytes 0-1/5000');assert.equal((await part.arrayBuffer()).byteLength,2);
  assert.equal((await (await s.get('/jogo/assets/som.mp3',{cookie,range:'bytes=-10'})).arrayBuffer()).byteLength,10);
  assert.equal((await s.get('/jogo/assets/som.mp3',{cookie,range:'bytes=9000-'})).status,416);
  const head=await s.get('/jogo/assets/som.mp3',{cookie},'HEAD');
  assert.equal(head.status,200);assert.equal(head.headers.get('content-length'),'5000');assert.equal((await head.arrayBuffer()).byteLength,0);
  assert.equal((await s.get('/jogo/index.html',{cookie},'POST')).status,405);
});

withSetup('endereço aberto direto na barra volta para a página do Atlas',async s=>{
  const direct={'sec-fetch-dest':'document'},r=await s.get('/jogo/index.html',direct);
  assert.equal(r.status,303);assert.equal(r.headers.get('location'),GAME_PAGE);
  assert.equal((await s.get('/jogo/index.html',{...direct,cookie:await s.enter('credencial-ana')})).status,303);
});

withSetup('aberto ao público (chave futura): os arquivos saem sem cookie, ainda sem cache público',async s=>{
  const r=await s.get('/jogo/index.html');
  assert.equal(r.status,200);assert.match(r.headers.get('cache-control'),/^private/);
},{publicEnabled:true});

test('sem versão copiada responde 404 a quem pode entrar, e a biblioteca não está pronta',async()=>{
  const s=setup();
  try{
    const cookie=await s.enter('credencial-ana');
    const r=await serveGameFile(new Request('https://atlas.example/jogo/index.html',{headers:{cookie}}),{gate:s.gate(),library:null});
    assert.equal(r.status,404);
    assert.equal(await createGameLibrary({folder:'/pasta-que-nao-existe'}).ready(),false);assert.equal(await s.library.ready(),true);
  }finally{s.done();}
});

test('o jogo nunca está em public/, que é entregue a qualquer visitante',()=>{
  const root=new URL('../../../',import.meta.url);
  assert.equal(existsSync(new URL('public/jogo',root)),false);assert.equal(existsSync(new URL('public/game-build',root)),false);
  if(existsSync(new URL('game-build/manifesto.json',root))){
    const list=Object.keys(JSON.parse(readFileSync(new URL('game-build/manifesto.json',root),'utf8')).arquivos);
    assert.ok(list.includes('index.html')&&list.includes('LICENSE')&&list.includes('assets/CREDITS.md'));
    assert.ok(list.every(p=>existsSync(new URL('game-build/'+p,root))));
    assert.ok(list.every(p=>!/^(?:testes|tools|docs)\//.test(p)));
  }
});
