import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {createGameAccountService,readGameRanking,GAME_COLLECTIONS,GAME_QUOTAS} from './game-account-service.mjs';
import {cleanNickname,cleanSummary,conditionHolds,earnedAchievements,emptyAccount,accountAfter,leaderboardScore,rankOf} from './game-rules.mjs';
import {GAME_CONTRACT} from './game-contract.mjs';
import {createGameGate} from './game-access-gate.mjs';
import {SNAP,MINUTE,campaignSeed,fakeAuth,fakeFirestore} from './game-test-fixture.mjs';
import {createFirebaseCloudReadonly} from './cloud-readonly-service.mjs';
import {createFirebaseAccountService} from './cloud-account-service.mjs';

const RUN='partida-0001',RUN2='partida-0002';

function setup({ranking=true,publicEnabled=false}={}){
  const f=fakeFirestore(campaignSeed()),clock={t:Date.parse('2026-12-29T12:00:00Z')},auth=fakeAuth(clock),now=()=>clock.t;
  const gate=createGameGate({auth,db:f.db,snapshotId:SNAP,enabled:true,publicEnabled,env:{},now});
  const service=createGameAccountService({gate,db:f.db,rankingEnabled:ranking,now});
  /** Só os documentos do jogo; os da campanha têm de ficar como estavam. */
  const game=()=>[...f.documents].filter(([k])=>k.startsWith('game'));
  return {...f,clock,auth,gate,service,game,wait:m=>{clock.t+=m*MINUTE;}};
}
const summary=(over={})=>({campanha:'marcha-de-ferro',versao:1,geral:'odila',dif:'veterano',venceu:true,motivo:null,meses:60,ano:1460,
  batalhas:20,vitorias:18,derrotas:2,batalhasAMao:5,baixas:420,recuperados:510,abatidos:2500,incursoes:5,lugares:13,lugaresTotal:13,
  marcas:['tobin-ponte','ficou','sapadores','escrito'],unicas:[],unicasPerdidas:[],decretos:3,valas:2,titulo:'Comando da Marcha de Ferro',...over});
const rejects=(promise,code,status)=>assert.rejects(promise,e=>{assert.equal(e.code,code);if(status)assert.equal(e.status,status);return true;});
const saveInput=(over={})=>({campanha:'marcha-de-ferro',vaga:'auto',versaoBase:0,aparelho:'casa',partida:RUN,
  estado:JSON.stringify({v:2,dia:4}),resumo:summary({meses:4,batalhas:2,vitorias:2,derrotas:0,batalhasAMao:0,incursoes:0,lugares:2}),...over});
/** Partida vista pelo servidor o bastante para valer na classificação. */
async function witness(s,token,run=RUN,over={}){
  for(let i=0;i<3;i++){await s.service.seen(token,{partida:run,resumo:summary({meses:i+1,...over})});s.wait(5);}
}

test('desligado por padrão, e nunca funciona em emulador',()=>{
  const {db}=fakeFirestore(),auth=fakeAuth({t:0});
  for(const options of [{},{enabled:'true'},{enabled:true,env:{FIRESTORE_EMULATOR_HOST:'x'}},{enabled:true,projectId:'outro'}])
    assert.throws(()=>createGameGate({auth,db,snapshotId:SNAP,env:{},...options}),e=>e.code==='game_disabled'&&e.status===503);
});

test('ACESSO: só conta com ficha ativa no site; as outras são recusadas em toda ação e nada é criado',async()=>{
  const s=setup(),before=JSON.stringify([...s.documents]);
  const actions={profile:[],setProfile:[{apelido:'Intrusa',publico:true}],save:[saveInput()],load:[saveInput()],removeSave:[saveInput()],
    seen:[{partida:RUN,resumo:summary()}],finish:[{partida:RUN,resumo:summary()}],history:[],ranking:[{campanha:'marcha-de-ferro'}],hall:[{campanha:'marcha-de-ferro'}],erase:[{confirmacao:'APAGAR'}]};
  assert.deepEqual(Object.keys(actions).sort(),Object.keys(s.service).sort(),'ação nova precisa entrar neste teste');
  for(const [name,args] of Object.entries(actions)){
    for(const token of [undefined,'','curto','credencial-forjada9'])await rejects(s.service[name](token,...args),'authentication_required',401);
    for(const token of ['credencial-estranha','credencial-inativa','credencial-nova','credencial-anonima'])await rejects(s.service[name](token,...args),'access_denied',403);
  }
  assert.equal(JSON.stringify([...s.documents]),before);
  assert.equal([...s.touched].some(x=>x.slice(2).startsWith('game')),false,'nem leitura no jogo');
  assert.equal((await s.service.profile('credencial-gm')).novo,true,'o Narrador também joga');
});

test('ACESSO: conta desativada perde tudo na chamada seguinte e some da classificação',async()=>{
  const s=setup();
  await s.service.setProfile('credencial-ana',{apelido:'Ana Marl',publico:true});await witness(s,'credencial-ana');
  await s.service.finish('credencial-ana',{partida:RUN,resumo:summary()});
  assert.equal((await s.service.ranking('credencial-bia',{campanha:'marcha-de-ferro'})).itens.length,1);
  s.documents.get('migrationDomainStage/'+SNAP+'/access/ana').active=false;
  await rejects(s.service.save('credencial-ana',saveInput()),'access_denied',403);
  assert.equal((await s.service.ranking('credencial-bia',{campanha:'marcha-de-ferro'})).itens.length,0);
  s.documents.get('migrationDomainStage/'+SNAP+'/access/ana').active=true;s.auth.revoked.add('ana');
  await rejects(s.service.profile('credencial-ana'),'authentication_required',401);
});

test('ACESSO: falha ao ler a ficha nunca vira permissão',async()=>{
  const s=setup();s.documents.delete('migrationDomainStage/'+SNAP);
  await rejects(s.service.profile('credencial-ana'),'game_unavailable',503);
});

test('ACESSO: a chave de abrir ao público é outra, e só ela deixa entrar quem não tem ficha',async()=>{
  const s=setup({publicEnabled:true});
  assert.equal((await s.service.profile('credencial-estranha')).novo,true);
  await rejects(s.service.profile('credencial-anonima'),'authentication_required',401);
  await rejects(s.service.setProfile('credencial-senha',{apelido:'Sem Google',publico:true}),'google_required',403);
  assert.equal((await s.service.setProfile('credencial-senha',{apelido:'Sem Google',publico:false})).publico,false);
  const council=createFirebaseCloudReadonly({auth:s.auth,db:s.db,snapshotId:SNAP,projectId:'cormyr',enabled:true,env:{}});
  await rejects(council.session('credencial-estranha'),'access_denied',403);
});

test('perfil novo: sem apelido, patente mais baixa, nada gravado só por entrar',async()=>{
  const s=setup(),p=await s.service.profile('credencial-ana');
  assert.equal(p.novo,true);assert.equal(p.apelido,null);assert.equal(p.publico,false);assert.equal(p.patente.nome,'Lâmina');
  assert.equal(s.game().length,0);
});

test('e-mail, nome e foto do Google nunca são gravados nem devolvidos',async()=>{
  const s=setup(),out=[];
  out.push(await s.service.setProfile('credencial-ana',{apelido:'Cabo Holt',publico:true}));
  out.push(await s.service.save('credencial-ana',saveInput()));
  await witness(s,'credencial-ana');
  out.push(await s.service.finish('credencial-ana',{partida:RUN,resumo:{...summary(),email:'ana@example.test',nome:'Nome Civil ana'}}));
  out.push(await s.service.history('credencial-ana'),await s.service.profile('credencial-ana'),await readGameRanking(s.db,'marcha-de-ferro'));
  const everything=JSON.stringify(s.game())+JSON.stringify(out);
  assert.doesNotMatch(everything,/example\.test|Nome Civil/);
  assert.doesNotMatch(JSON.stringify(out),/"ana"/,'o uid não sai na resposta');
});

test('apelido: um por pessoa, sem sósia, sem cara de contato, e troca libera o antigo',async()=>{
  const s=setup();
  await s.service.setProfile('credencial-ana',{apelido:'  Cabo   Holt ',publico:false});
  await rejects(s.service.setProfile('credencial-bia',{apelido:'cábo-holt',publico:false}),'nickname_taken',409);
  for(const bad of ['ab','a'.repeat(25),'a@b.com','www.site.com','<b>oi</b>','11 98888 7777','Кабо Холт',42,null])
    await rejects(s.service.setProfile('credencial-bia',{apelido:bad,publico:false}),'invalid_nickname');
  await rejects(s.service.setProfile('credencial-bia',{apelido:'Narrador',publico:false}),'nickname_reserved');
  await s.service.setProfile('credencial-ana',{apelido:'Sor Garrick',publico:false});
  assert.equal((await s.service.setProfile('credencial-bia',{apelido:'Cabo Holt',publico:false})).apelido,'Cabo Holt');
  assert.equal([...s.documents.keys()].filter(k=>k.startsWith('gameNicknames/')).length,2);
});

test('salvos: versão sobe, repetição não duplica, e o estado volta igual',async()=>{
  const s=setup(),first=await s.service.save('credencial-ana',saveInput());
  assert.equal(first.salvo.versao,1);
  assert.equal((await s.service.save('credencial-ana',saveInput())).repetido,true);
  const next=saveInput({versaoBase:1,estado:JSON.stringify({v:2,dia:5})});
  assert.equal((await s.service.save('credencial-ana',next)).salvo.versao,2);
  const loaded=await s.service.load('credencial-ana',{campanha:'marcha-de-ferro',vaga:'auto'});
  assert.equal(loaded.estado,next.estado);assert.equal(loaded.versao,2);
  assert.equal((await s.service.profile('credencial-ana')).salvos.length,1);
});

test('conflito entre aparelhos: nada se perde, o jogador decide e fica uma cópia anterior',async()=>{
  const s=setup(),home=saveInput(),phone=saveInput({aparelho:'telefone',estado:JSON.stringify({v:2,dia:9})});
  await s.service.save('credencial-ana',home);
  await assert.rejects(s.service.save('credencial-ana',phone),e=>e.code==='save_conflict'&&e.status===409&&
    e.detail.nuvem.versao===1&&e.detail.nuvem.aparelho==='casa');
  assert.equal((await s.service.load('credencial-ana',home)).estado,home.estado);
  const chosen=await s.service.save('credencial-ana',{...phone,versaoBase:1});
  assert.equal(chosen.salvo.anterior.aparelho,'casa');
  assert.equal((await s.service.load('credencial-ana',{...home,anterior:true})).estado,home.estado);
  await rejects(s.service.removeSave('credencial-ana',{...home,versaoBase:1}),'save_conflict',409);
  assert.equal((await s.service.removeSave('credencial-ana',{...home,versaoBase:2})).apagado,true);
  await rejects(s.service.load('credencial-ana',home),'save_not_found',404);
  assert.equal([...s.documents.keys()].some(k=>k.includes('/saves/')),false);
});

test('salvo inválido, grande demais, em vaga ou campanha que não existe é recusado',async()=>{
  const s=setup(),t='credencial-ana';
  await rejects(s.service.save(t,saveInput({estado:'{'})),'invalid_save');
  await rejects(s.service.save(t,saveInput({estado:'[1]'})),'invalid_save');
  await rejects(s.service.save(t,saveInput({estado:JSON.stringify({x:'á'.repeat(GAME_QUOTAS.saveBytes/2)})})),'save_too_large',413);
  await rejects(s.service.save(t,saveInput({vaga:'9'})),'invalid_slot');
  await rejects(s.service.save(t,saveInput({vaga:'../x'})),'invalid_slot');
  await rejects(s.service.save(t,saveInput({campanha:'__proto__'})),'unknown_campaign');
  await rejects(s.service.save(t,saveInput({partida:'x/y'})),'invalid_run');
  await rejects(s.service.save(t,saveInput({versaoBase:-1})),'invalid_request');
  assert.equal(s.game().length,0);
});

test('um jogador não lê, não altera e não apaga nada de outro',async()=>{
  const s=setup();
  await s.service.setProfile('credencial-ana',{apelido:'Ana Marl',publico:true});
  await s.service.save('credencial-ana',saveInput());
  await witness(s,'credencial-ana');await s.service.finish('credencial-ana',{partida:RUN,resumo:summary()});
  const of=who=>JSON.stringify(s.game().filter(([k,v])=>k.includes(who)||v.uid===who)),before=of('ana');
  await rejects(s.service.load('credencial-bia',saveInput()),'save_not_found',404);
  assert.deepEqual((await s.service.history('credencial-bia')).partidas,[]);
  await s.service.save('credencial-bia',saveInput());
  await s.service.finish('credencial-bia',{partida:RUN,resumo:summary()});
  await s.service.erase('credencial-bia',{confirmacao:'APAGAR',uid:'ana'});
  assert.equal(of('ana'),before);assert.equal(of('bia'),'[]');
});

test('fim de campanha: o servidor calcula conquistas e patente e ignora as que o navegador disser',async()=>{
  const s=setup(),r=await s.service.finish('credencial-ana',{partida:RUN,resumo:summary(),
    conquistas:['cinco-invernos'],novas:['cinco-invernos'],pontos:999999,patente:'alto-marechal'});
  assert.deepEqual([...r.novas].sort(),['ate-o-ultimo-nome','contar-cabecas','guarda-da-estrada','mais-cobertores','soldo-igual']);
  assert.equal(r.patente.nome,'Primeira Espada');assert.equal(r.patente.pontos,70);
  assert.equal(r.conta.campanhas,1);assert.deepEqual(r.conta.vitoriasPorDif,{veterano:1});
  assert.ok(r.partida.pontos<5000);
  const again=await s.service.finish('credencial-ana',{partida:RUN,resumo:summary()});
  assert.equal(again.repetida,true);assert.equal(again.conta.campanhas,1);
  const [run]=(await s.service.history('credencial-ana')).partidas;
  assert.deepEqual([run.campanha,run.geral,run.dificuldade],['A Marcha de Ferro','Amaury Downshield','Veterano']);
  assert.ok(run.escolhas.includes('Tobin Marl foi trabalhar na ponte'));assert.equal(r.conquistas.find(a=>a.id==='soldo-igual').nome,'Soldo Igual');
});

test('campanha fora do contrato continua legível: o histórico antigo não se perde',async()=>{
  const s=setup();await s.service.save('credencial-ana',saveInput());await s.service.finish('credencial-ana',{partida:RUN,resumo:summary()});
  const service=createGameAccountService({gate:s.gate,db:s.db,contract:{...GAME_CONTRACT,campanhas:{},conquistas:[]},now:()=>s.clock.t});
  const p=await service.profile('credencial-ana'),[run]=(await service.history('credencial-ana')).partidas;
  assert.equal(p.conquistas.length,5);assert.equal(p.salvos[0].nomes.campanha,'marcha-de-ferro');assert.equal(run.campanha,'marcha-de-ferro');assert.deepEqual(run.escolhas,[]);
});

test('recarregar e terminar melhor melhora a mesma partida; terminar pior não estraga',async()=>{
  const s=setup(),lost=summary({venceu:false,motivo:'moral',vitorias:3,batalhas:6,derrotas:3,incursoes:1,batalhasAMao:0,lugares:3,marcas:[]});
  const a=await s.service.finish('credencial-ana',{partida:RUN,resumo:lost});
  assert.deepEqual(a.conta,{campanhas:1,vitoriasPorDif:{},geraisVencedores:[]});
  const b=await s.service.finish('credencial-ana',{partida:RUN,resumo:summary()});
  assert.deepEqual(b.conta,{campanhas:1,vitoriasPorDif:{veterano:1},geraisVencedores:['odila']});
  assert.equal(b.partida.resumo.venceu,true);
  const c=await s.service.finish('credencial-ana',{partida:RUN,resumo:lost});
  assert.equal(c.partida.resumo.venceu,true);assert.equal(c.conta.campanhas,1);
  await rejects(s.service.finish('credencial-ana',{partida:RUN,resumo:summary({dif:'recruta'})}),'run_mismatch',409);
});

test('conquista de conta: três generais vencedores, somados pelo servidor',async()=>{
  const s=setup();let last;
  for(const [i,geral] of ['odila','caio','ysolda'].entries())last=await s.service.finish('credencial-ana',{partida:'partida-gen-'+i,resumo:summary({geral,meses:60+i})});
  assert.ok(last.novas.includes('tres-maos-no-mapa'));
});

test('resultado impossível é recusado',async()=>{
  const s=setup(),bad=[{meses:3},{vitorias:19},{vitorias:-1},{baixas:1.5},{baixas:1e9},{lugares:2},{lugares:14,lugaresTotal:14},{abatidos:10},
    {batalhasAMao:21},{incursoes:19},{marcas:['tobin-ponte','tobin-casa']},{meses:NaN},{meses:'60'}];
  for(const over of bad)await rejects(s.service.finish('credencial-ana',{partida:RUN,resumo:summary(over)}),'impossible_result',422);
  await rejects(s.service.finish('credencial-ana',{partida:RUN,resumo:summary({geral:'olivier'})}),'unknown_general');
  await rejects(s.service.finish('credencial-ana',{partida:RUN,resumo:summary({dif:'facil'})}),'unknown_difficulty');
  await rejects(s.service.finish('credencial-ana',{partida:RUN,resumo:summary({venceu:'sim'})}),'invalid_summary');
  await rejects(s.service.finish('credencial-ana',{partida:RUN,resumo:null}),'invalid_summary');
  assert.equal(s.game().length,0);
  assert.deepEqual(cleanSummary(summary({marcas:['ficou','marca-do-futuro'],extra:'<script>'})).marcas,['ficou']);
  assert.equal('extra' in cleanSummary(summary({extra:1})),false);
});

test('classificação: só com apelido, consentimento, Google e partida vista pelo servidor',async()=>{
  const s=setup(),board=()=>readGameRanking(s.db,'marcha-de-ferro');
  await s.service.setProfile('credencial-ana',{apelido:'Ana Marl',publico:true});
  const rushed=await s.service.finish('credencial-ana',{partida:RUN2,resumo:summary()});
  assert.equal(rushed.partida.conferida,false);assert.equal((await board()).itens.length,0);
  await witness(s,'credencial-ana');
  assert.equal((await s.service.finish('credencial-ana',{partida:RUN,resumo:summary({meses:61})})).partida.conferida,true);
  assert.deepEqual((await board()).itens.map(r=>[r.posicao,r.apelido,r.geral]),[[1,'Ana Marl','odila']]);
  await witness(s,'credencial-bia');await s.service.finish('credencial-bia',{partida:RUN,resumo:summary({meses:40})});
  assert.equal((await board()).itens.length,1,'sem consentimento não aparece');
  await s.service.setProfile('credencial-bia',{apelido:'Bia Holt',publico:true});
  assert.deepEqual((await board()).itens.map(r=>r.apelido),['Bia Holt','Ana Marl']);
  const mine=await s.service.ranking('credencial-ana',{campanha:'marcha-de-ferro'});
  assert.equal(mine.voce.posicao,2);assert.equal(mine.itens.filter(r=>r.voce).length,1);
  await s.service.setProfile('credencial-bia',{apelido:'Bia Holt',publico:false});
  assert.deepEqual((await board()).itens.map(r=>r.apelido),['Ana Marl']);
});

test('o dono pode tirar alguém da classificação e a pessoa não volta sozinha',async()=>{
  const s=setup();
  await s.service.setProfile('credencial-ana',{apelido:'Ana Marl',publico:true});
  s.documents.get('gameProfiles/ana').rankBloqueado=true;
  await witness(s,'credencial-ana');await s.service.finish('credencial-ana',{partida:RUN,resumo:summary()});
  await s.service.setProfile('credencial-ana',{apelido:'Ana Nova',publico:true});
  assert.equal((await readGameRanking(s.db,'marcha-de-ferro')).itens.length,0);
});

test('classificação desligada sozinha: patente, histórico e conquistas continuam',async()=>{
  const s=setup({ranking:false});
  await s.service.setProfile('credencial-ana',{apelido:'Ana Marl',publico:true});await witness(s,'credencial-ana');
  const r=await s.service.finish('credencial-ana',{partida:RUN,resumo:summary()});
  assert.ok(r.novas.length);assert.equal(r.classificacao,false);
  await rejects(s.service.ranking('credencial-ana',{campanha:'marcha-de-ferro'}),'ranking_disabled',503);
  assert.equal([...s.documents.keys()].some(k=>k.startsWith('gameRankings/')),false);
});

test('cotas: por minuto, por janela e por dia',async()=>{
  const s=setup();
  for(let i=0;i<GAME_QUOTAS.requestsPerMinute;i++)await s.service.profile('credencial-bia');
  await rejects(s.service.profile('credencial-bia'),'too_many_requests',429);
  s.wait(2);await s.service.profile('credencial-bia');
  for(let i=0;i<GAME_QUOTAS.writesPerWindow;i++)await s.service.seen('credencial-ana',{partida:RUN,resumo:summary()});
  await rejects(s.service.seen('credencial-ana',{partida:RUN,resumo:summary()}),'too_many_requests',429);
  s.wait(11);
  for(let i=0;i<GAME_QUOTAS.finishesPerDay;i++)await s.service.finish('credencial-ana',{partida:'partida-dia-'+i,resumo:summary()});
  await rejects(s.service.finish('credencial-ana',{partida:'partida-dia-x',resumo:summary()}),'too_many_requests',429);
  s.wait(24*60);await s.service.finish('credencial-ana',{partida:'partida-dia-x',resumo:summary()});
});

test('apagar tudo: só com confirmação, e não sobra nada da pessoa',async()=>{
  const s=setup(),t='credencial-ana';
  await s.service.setProfile(t,{apelido:'Ana Marl',publico:true});await s.service.save(t,saveInput());
  await s.service.save(t,saveInput({versaoBase:1,aparelho:'telefone',estado:'{"v":3}'}));
  await witness(s,t);await s.service.finish(t,{partida:RUN,resumo:summary()});
  await rejects(s.service.erase(t,{}),'confirmation_required');
  await s.service.erase(t,{confirmacao:'APAGAR'});
  assert.equal(s.game().length,0);
  assert.equal((await s.service.profile(t)).novo,true);
  await s.service.erase(t,{confirmacao:'APAGAR'});
});

test('ISOLAMENTO: o serviço do jogo só toca nas três coleções dele e a campanha fica intacta',async()=>{
  const s=setup(),t='credencial-ana',campaign=()=>JSON.stringify([...s.documents].filter(([k])=>!k.startsWith('game'))),before=campaign();
  // Portão já respondido: sobra só o que o serviço lê e grava por conta própria.
  const service=createGameAccountService({gate:{byIdToken:async()=>({uid:'ana',mayRank:true}),activePlayers:async()=>null},db:s.db,rankingEnabled:true,now:()=>s.clock.t});
  const alone={...s,service};
  await service.setProfile(t,{apelido:'Ana Marl',publico:true});await service.save(t,saveInput());await service.load(t,saveInput());
  await witness(alone,t);await service.finish(t,{partida:RUN,resumo:summary()});await service.history(t);await service.ranking(t,{campanha:'marcha-de-ferro'});await service.hall(t,{campanha:'marcha-de-ferro'});
  await service.removeSave(t,saveInput({versaoBase:1}));await service.erase(t,{confirmacao:'APAGAR'});
  assert.deepEqual([...new Set([...s.touched].map(x=>x.slice(2).split('/')[0]))].sort(),Object.values(GAME_COLLECTIONS).sort());
  assert.equal(campaign(),before);
  for(const file of ['game-account-service.mjs','game-rules.mjs','game-hall.mjs']){
    const source=readFileSync(new URL('./'+file,import.meta.url),'utf8');
    const imports=[...source.matchAll(/from '([^']+)'/g)].map(m=>m[1]);
    assert.ok(imports.every(i=>i==='node:crypto'||['./game-contract.mjs','./game-rules.mjs','./game-hall.mjs'].includes(i)),imports.join());
  }
  for(const file of ['game-account-service.mjs','game-rules.mjs','game-access-gate.mjs','game-files.mjs'])
    assert.doesNotMatch(readFileSync(new URL('./'+file,import.meta.url),'utf8'),/setCustomUserClaims|updateUser|createUser|deleteUser|createCustomToken/);
});

test('ISOLAMENTO: o portão só lê; com o serviço completo, nenhuma gravação sai das coleções do jogo',async()=>{
  const s=setup(),t='credencial-ana';
  await s.service.setProfile(t,{apelido:'Ana Marl',publico:true});await s.service.save(t,saveInput());await witness(s,t);
  await s.service.finish(t,{partida:RUN,resumo:summary()});await s.gate.openSession(t);
  const written=[...s.touched].filter(x=>x.startsWith('w ')).map(x=>x.slice(2).split('/')[0]);
  assert.deepEqual([...new Set(written)].sort(),Object.values(GAME_COLLECTIONS).sort());
});

test('ISOLAMENTO: jogar não muda o que a pessoa pode no Conselho',async()=>{
  const s=setup(),t='credencial-ana';
  const auth={...s.auth,getUserByEmail:async()=>{throw Error('x');},listUsers:async()=>({users:[]}),createUser:async()=>{throw Error('x');},updateUser:async()=>{throw Error('x');},revokeRefreshTokens:async()=>{}};
  const council=createFirebaseCloudReadonly({auth,db:s.db,snapshotId:SNAP,projectId:'cormyr',enabled:true,env:{}});
  const accounts=createFirebaseAccountService({db:s.db,auth,snapshotId:SNAP,projectId:'cormyr',enabled:true,env:{}});
  const view=async()=>JSON.stringify([await council.session(t),await accounts.status(t),await council.session('credencial-estranha').catch(e=>e.code)]);
  const before=await view();
  await s.service.setProfile(t,{apelido:'Ana Marl',publico:true});await s.service.save(t,saveInput());
  await witness(s,t);await s.service.finish(t,{partida:RUN,resumo:summary()});
  assert.equal(await view(),before);
  await assert.rejects(accounts.list(t),e=>e.status===403);
});

test('regras do Firestore continuam negando tudo ao navegador',()=>{
  const rules=readFileSync(new URL('../../../firebase/firestore.rules',import.meta.url),'utf8');
  assert.match(rules,/match \/\{document=\*\*\} \{ allow read, write: if false; \}/);
  assert.doesNotMatch(rules,/game(?:Profiles|Nicknames|Rankings)/);
});

test('contrato: 12 conquistas ou mais, ids únicos, 4 ou mais ligadas a escolhas da história, 8 patentes em ordem',()=>{
  const list=GAME_CONTRACT.conquistas;
  assert.ok(list.length>=12);assert.equal(new Set(list.map(a=>a.id)).size,list.length);
  assert.ok(list.filter(a=>a.todos.some(c=>c.campo==='marcas')).length>=4);
  assert.equal(GAME_CONTRACT.patentes.length,8);
  assert.ok(GAME_CONTRACT.patentes.every((p,i,l)=>i===0?p.pontos===0:p.pontos>l[i-1].pontos));
  assert.doesNotMatch(JSON.stringify(GAME_CONTRACT),/\u2014/);
  assert.equal(rankOf(0,emptyAccount()).id,'lamina');
  assert.equal(rankOf(12,{campanhas:40,vitoriasPorDif:{recruta:10,veterano:10,implacavel:10},geraisVencedores:[]}).proxima,null);
});

test('operadores do contrato',()=>{
  const d={n:3,s:'x',b:true,l:['a','b'],o:{k:2}},is=(campo,op,valor)=>conditionHolds({campo,op,valor},d);
  assert.deepEqual([is('n','=',3),is('n','!=',3),is('n','>=',3),is('n','<=',2),is('l','tem','a'),is('l','naoTem','a'),is('l','>=',2),is('o.k','>=',2),
    is('falta','>=',1),is('falta','tem','a'),is('falta','naoTem','a'),is('s','>=',1),is('b','=',true),is('n','eval','1'),is('__proto__.x','=',1)],
  [true,false,true,false,true,false,true,true,false,false,true,false,true,false,false]);
});

test('pontuação e apelido são previsíveis',()=>{
  assert.equal(leaderboardScore(cleanSummary(summary({venceu:false}))),0);
  const points=over=>leaderboardScore(cleanSummary(summary(over)));
  assert.ok(points({meses:40})>points({meses:80}));assert.ok(points({baixas:100})>points({baixas:900}));
  assert.ok(points({dif:'implacavel'})>points({})&&points({})>points({dif:'recruta'}));
  assert.equal(cleanNickname('D’Arc 2'),'D’Arc 2');
});

const gamePack=new URL('../../../game-build/campanhas/marcha-de-ferro/conquistas.js',import.meta.url);
test('o avaliador do jogo e o do servidor dão a mesma resposta',{skip:!existsSync(gamePack)&&'jogo ainda não copiado'},()=>{
  // O jogo usa script clássico; o package.json do site é ESM, então carrega por vm.
  const vm=createRequire(import.meta.url)('node:vm'),box=vm.createContext({});
  for(const file of ['../../js/conquistas.js','conquistas.js'])vm.runInContext(readFileSync(new URL(file,gamePack),'utf8'),box);
  box.casos=[];const accounts=[];
  for(let i=0;i<400;i++){
    const pick=l=>l[(i*7+l.length*3+i%l.length)%l.length],marks=Object.keys(GAME_CONTRACT.campanhas['marcha-de-ferro'].marcas).filter((_,j)=>(i*31+j*17)%5===0);
    const r={...summary({geral:pick(['odila','caio','ysolda']),dif:pick(['recruta','veterano','implacavel']),venceu:i%3!==0,derrotas:i%6,recuperados:(i*37)%900,incursoes:i%7}),marcas:marks};
    const a=accountAfter({campanhas:i%4,vitoriasPorDif:{recruta:i%3},geraisVencedores:['odila','caio'].slice(0,i%3)},r);
    accounts.push([r,a]);
  }
  box.casos=JSON.stringify(accounts);
  const theirs=JSON.parse(vm.runInContext('JSON.stringify(JSON.parse(casos).map(([r,a])=>{const q=CONQUISTAS.conferir(r,a);return [q,CONQUISTAS.patente(q.length,a).id];}))',box));
  accounts.forEach(([r,a],i)=>{const q=earnedAchievements(r,a);assert.deepEqual(theirs[i],[q,rankOf(q.length,a).id]);});
});

test('Goblins: recuperar escolhas do catálogo sem duplicar a partida nem promover ao ranking',async()=>{
  const s=setup(),post=decisoes=>s.service.finish('credencial-ana',{partida:RUN,resumo:summary({
    campanha:'guerra-dos-goblins',geral:'helena',ano:1371,meses:12,valas:0,marcas:[],decisoes
  })});
  const a=await post([]),b=await post(['arquivo.resumo','cacada.ouvir']);
  assert.deepEqual(b.partida.resumo.decisoes,['arquivo.resumo','cacada.ouvir']);
  assert.equal(b.partida.em,a.partida.em);
  assert.equal(b.partida.conferida,false);
  assert.deepEqual(b.conta,a.conta);
  assert.equal((await post(b.partida.resumo.decisoes)).repetida,true);
  assert.equal((await s.service.history('credencial-ana')).partidas.length,1);
});

test('convite privado exige Google verificado e libera apenas o jogo, inclusive cookie e Hall',async()=>{
  const s=setup(),token='credencial-estranha',email='estranha@example.test',key='gameInvites/'+email;
  const user={uid:'estranha',email,disabled:false,emailVerified:true,providerData:[{providerId:'google.com',email}]};
  const original=s.auth.getUser;
  s.auth.getUser=async uid=>uid===user.uid?user:original(uid);
  s.auth.getUserByEmail=async address=>address===email?user:null;
  s.documents.set(key,{active:true});
  await rejects(s.service.profile(token),'access_denied',403);
  const id=s.auth.users.get('estranha');
  id.email_verified=true;
  id.firebase.sign_in_provider='password';
  await rejects(s.service.profile(token),'access_denied',403);
  id.firebase.sign_in_provider='google.com';
  assert.equal((await s.service.profile(token)).novo,true);
  const cookie=(await s.gate.openSession(token)).split(';')[0].split('=')[1];
  assert.equal((await s.gate.byCookie(cookie)).uid,user.uid);
  assert.equal((await s.gate.activePlayers()).has(user.uid),true);
  const council=createFirebaseCloudReadonly({auth:s.auth,db:s.db,snapshotId:SNAP,projectId:'cormyr',enabled:true,env:{}});
  await rejects(council.session(token),'access_denied',403);
  user.disabled=true;
  await rejects(s.service.profile(token),'authentication_required',401);
  user.disabled=false;
  s.documents.get(key).active=false;
  await rejects(s.service.profile(token),'access_denied',403);
  assert.equal((await s.gate.activePlayers()).has(user.uid),false);
});
