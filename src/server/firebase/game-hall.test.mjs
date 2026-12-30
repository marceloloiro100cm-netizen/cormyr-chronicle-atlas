import test from 'node:test';
import assert from 'node:assert/strict';
import {createGameAccountService} from './game-account-service.mjs';
import {decisionsOf} from './game-hall.mjs';
import {GAME_CONTRACT} from './game-contract.mjs';
import {createGameGate} from './game-access-gate.mjs';
import {WORKSPACE_ROOT} from './workspace-import.mjs';
import {SNAP,MINUTE,campaignSeed,fakeAuth,fakeFirestore} from './game-test-fixture.mjs';

const ID='marcha-de-ferro',C=GAME_CONTRACT.campanhas[ID];
const run=(over={})=>({campanha:ID,versao:1,geral:'odila',dif:'veterano',venceu:true,motivo:null,meses:60,ano:1460,batalhas:20,vitorias:18,derrotas:2,
  batalhasAMao:5,baixas:420,recuperados:510,abatidos:2500,incursoes:5,lugares:13,lugaresTotal:13,marcas:[],unicas:['golem'],unicasPerdidas:['colher'],
  decretos:3,valas:2,titulo:null,...over});
function setup(ranking=true){
  const f=fakeFirestore(campaignSeed()),clock={t:Date.parse('2026-12-30T12:00:00Z')},names={},base=fakeAuth(clock),now=()=>clock.t;
  const auth={...base,getUser:async uid=>({...await base.getUser(uid),displayName:names[uid]})};
  const gate=createGameGate({auth,db:f.db,snapshotId:SNAP,enabled:true,publicEnabled:false,env:{},now});
  return {...f,names,clock,service:createGameAccountService({gate,db:f.db,rankingEnabled:ranking,now})};
}
const T=u=>'credencial-'+u,hall=(s,u)=>s.service.hall(T(u),{campanha:ID});
const end=(s,u,n,over)=>s.service.finish(T(u),{partida:`partida-${u}-${n}`,resumo:run(over)});

test('mostra todos os que jogaram; sem apelido fica em branco; nada de uid ou dado do Google',async()=>{
  const s=setup();await end(s,'ana',1);await end(s,'bia',1,{venceu:false,motivo:'capital'});
  await s.service.setProfile(T('ana'),{apelido:'Dama Ana',publico:false});
  const h=await hall(s,'bia'),text=JSON.stringify(h);
  assert.equal(h.jogadores.length,2);
  assert.equal(h.jogadores.find(p=>!p.voce).nome,'Dama Ana');assert.equal(h.jogadores.find(p=>p.voce).nome,null);
  assert.doesNotMatch(text,/example\.test|Nome Civil|"ana"|"bia"/);
  assert.deepEqual(h.jogadores.find(p=>!p.voce).partidas[0].unicasPerdidas,[C.unicas.colher]);
});
test('decisão de outra pessoa só com consentimento; a própria sempre; o apelido pode ser escondido',async()=>{
  const s=setup();await end(s,'ana',1,{decisoes:['desertor.tobin-ponte'],marcas:['tobin-ponte']});
  const other=async()=>(await hall(s,'bia')).jogadores.find(p=>!p.voce);
  assert.equal((await other()).partidas[0].decisoes,null);
  assert.deepEqual((await hall(s,'ana')).jogadores[0].partidas[0].decisoes,{desertor:'tobin-ponte'});
  await s.service.setProfile(T('ana'),{apelido:'Dama Ana',publico:true});
  assert.deepEqual((await other()).partidas[0].decisoes,{desertor:'tobin-ponte'});
  await s.service.setProfile(T('ana'),{apelido:'Dama Ana',publico:true,hallOculto:true});
  assert.equal((await other()).nome,null);
});
test('porcentagem: primeira campanha de cada um, só quem decidiu, e só com amostra',async()=>{
  const s=setup(),card=async()=>(await hall(s,'ana')).decisoes.find(d=>d.id==='desertor');
  await end(s,'ana',1,{decisoes:['desertor.tobin-ponte']});s.clock.t+=MINUTE;
  await end(s,'ana',2,{decisoes:['desertor.tobin-casa'],meses:40});
  await end(s,'bia',1,{decisoes:['desertor.tobin-ponte']});
  assert.equal((await card()).total,2);assert.ok((await card()).opcoes.every(o=>o.n===null));
  await end(s,'senha',1,{decisoes:['desertor.tobin-perdao']});await end(s,'gm',1,{decisoes:[]});
  const d=await card();assert.equal(d.total,3);assert.equal((await hall(s,'ana')).primeiras,4);
  assert.deepEqual(Object.fromEntries(d.opcoes.map(o=>[o.id,o.n])),{'tobin-casa':0,'tobin-ponte':2,'tobin-perdao':1});
});
test('registro antigo: vale pela marca só quando toda opção da carta deixa marca',()=>{
  assert.equal(decisionsOf({marcas:['tobin-casa']},C).desertor,'tobin-casa');
  const partial=Object.entries(C.decisoes).find(([,d])=>d.opcoes.some(o=>o.marca)&&!d.opcoes.every(o=>o.marca));
  assert.equal(decisionsOf({marcas:[partial[1].opcoes.find(o=>o.marca).marca]},C)[partial[0]],undefined);
});
test('quem só começou aparece em marcha; conta sem acesso some; duas decisões na mesma carta contam uma; desligado recusa',async()=>{
  const s=setup();
  await s.service.save(T('bia'),{campanha:ID,vaga:'auto',versaoBase:0,aparelho:'casa',partida:'partida-0001',estado:'{"v":2}',
    resumo:run({meses:4,batalhas:2,vitorias:2,derrotas:0,batalhasAMao:0,incursoes:0,lugares:2})});
  const p=(await hall(s,'ana')).jogadores[0];assert.equal(p.campanhas,0);assert.equal(p.emCurso.lugares,2);
  s.documents.get(`migrationDomainStage/${SNAP}/access/bia`).active=false;
  assert.equal((await hall(s,'ana')).jogadores.length,0);
  await end(s,'ana',1,{decisoes:['desertor.tobin-ponte','desertor.tobin-casa','nada.x']});
  assert.deepEqual((await hall(s,'ana')).jogadores[0].partidas[0].decisoes,{desertor:'tobin-casa'});
  await assert.rejects(hall(setup(false),'ana'),e=>e.code==='ranking_disabled');
  await assert.rejects(s.service.hall(T('inativa'),{campanha:ID}),e=>e.status===403);
});
test('segredo: conquista secreta não ganha não revela o nome',async()=>{
  const h=await hall(setup(),'ana'),secret=GAME_CONTRACT.conquistas.filter(a=>a.secreta);
  for(const a of secret)assert.ok(!JSON.stringify(h.conquistas).includes(a.nome));
});
test('nome: o do cadastro de jogadores do site; sem ele, o da conta; depois o apelido; e-mail nunca',async()=>{
  const s=setup(),root=`${WORKSPACE_ROOT}/${SNAP}`,rows=[{id:'player-ana',user_id:'ana',name:'Ana do Cadastro'},{id:'antigo',user_id:'bia',name:'Linha Antiga'}];
  s.documents.set(root,{status:'complete',private:true});s.documents.set(root+'/tables/campaign_players',{rowCount:2,columns:[]});
  rows.forEach((row,i)=>s.documents.set(root+'/tables/campaign_players/rows/'+i,{row}));
  for(const u of ['ana','bia','gm'])await end(s,u,1);
  await s.service.setProfile(T('ana'),{apelido:'Dama Ana',publico:false});await s.service.setProfile(T('bia'),{apelido:'Dona Bia',publico:false});
  s.names.gm='Mestre da Mesa';s.names.senha='alguem@example.test';await end(s,'senha',1);
  assert.deepEqual((await hall(s,'ana')).jogadores.map(p=>p.nome).sort(),['Ana do Cadastro','Dona Bia','Mestre da Mesa',null].sort());
  await s.service.setProfile(T('ana'),{apelido:'Dama Ana',publico:false,hallOculto:true});
  assert.ok(!(await hall(s,'bia')).jogadores.some(p=>p.nome==='Ana do Cadastro'));
});
