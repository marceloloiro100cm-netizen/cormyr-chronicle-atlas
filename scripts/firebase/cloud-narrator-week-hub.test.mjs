import test from 'node:test';
import {createHash} from 'node:crypto';
import {createFirebaseCloudMail} from '../../src/server/firebase/cloud-mail-service.mjs';
import assert from 'node:assert/strict';
import {createFirebaseNarratorWeekDraft,undoBlocker,planEventPublication,seasonsOf}
  from '../../src/server/firebase/cloud-narrator-week-draft.mjs';

/* Hub Temporal V2.1: volta no tempo, desfazer, temporadas, festivais e ajustes. */
const HASH='d'.repeat(64);
const D=(year,month,day,festival=null)=>({year,month,day,festival});

function fixture(){
  const data=new Map();
  let seq=0;
  for(const name of ['migrationDomainStage','migrationAuthStage','migrationTimeEngineStage'])
    data.set(name+'/'+HASH,{status:'complete',private:true});
  data.set('migrationDomainStage/'+HASH+'/access/narrator-1',{userId:'narrator-1',active:true,
    profile:'narrador',admin:true,requirePasswordChange:false});
  data.set('migrationTimeEngineStage/'+HASH+'/calendar/current',{year:1522,month:9,day:1,festival:null,version:4});
  const cal={year:1522,month:9,day:15,festival:null,version:5};
  data.set('campaignCloudRuntime/'+HASH,{status:'active',private:true,calendarSource:'operational',
    sourceSnapshotId:HASH,sourceSnapshotReconciled:true,applicationEnabled:true,
    sourceAuthority:'owner_adopted_firebase',calendar:cal,calendarVersion:5,openRound:3,
    publishedTimeVersion:5,publicTimeApproved:true,mailWriteApproved:true,launchDraftVersion:1});
  data.set('campaignMailRuntime/'+HASH,{status:'active',private:true,sourceSnapshotId:HASH,
    applicationEnabled:true,mailEnabled:true,sourceLiveReconciled:true,calendarVersion:5,openRound:3});
  const query=(path,filters=[],max=Infinity)=>({path,query:true,filters,max,
    where(field,op,value){return query(path,[...filters,[field,value]],max);},
    limit(n){return query(path,filters,n);},
    select(){return query(path,filters,max);}});
  const ref=path=>({path,id:path.split('/').at(-1),
    collection(name){return ref(path+'/'+name);},doc(name){return ref(path+'/'+name);},
    where(f,o,v){return query(path).where(f,o,v);},limit(n){return query(path,[],n);},
    select(){return query(path);},
    async get(){
      if(path.endsWith('/rows')){
        const docs=[...data].filter(([p])=>p.startsWith(path+'/')).map(([,v])=>({data:()=>v}));
        return {docs,size:docs.length};
      }
      return {exists:data.has(path),data:()=>data.get(path)};
    }});
  const db={collection(name){return ref(name);},async runTransaction(cb){
    const writes=[];
    const tx={getAll(...refs){return Promise.all(refs.map(r=>tx.get(r)));},async get(r){
      assert.equal(writes.length,0,'Firestore exige todas as leituras antes da escrita');
      if(r.query)return {docs:[...data].filter(([p])=>p.startsWith(r.path+'/')&&!p.slice(r.path.length+1).includes('/'))
        .filter(([,v])=>r.filters.every(([f,val])=>v?.[f]===val)).slice(0,r.max)
        .map(([p,v])=>({id:p.split('/').at(-1),data:()=>v}))};
      const v=data.get(r.path);return {id:r.id,exists:v!==undefined,data:()=>v};
    },set(r,v){writes.push([r.path,v]);},
      delete(r){writes.push([r.path,undefined]);},
      update(r,v){assert.ok(data.has(r.path));writes.push([r.path,{...data.get(r.path),...v}]);},
      create(r,v){if(data.has(r.path))throw Error('already exists: '+r.path);writes.push([r.path,v]);}};
    const out=await cb(tx);
    for(const [p,v] of writes){if(v===undefined)data.delete(p);else data.set(p,v);}
    return out;
  }};
  const auth={async verifyIdToken(t){if(t!=='valid-token')throw Error('bad');return {uid:'narrator-1'};},
    async getUser(uid){return {uid,disabled:false};}};
  const service=createFirebaseNarratorWeekDraft({db,auth,projectId:'cormyr',snapshotId:HASH,
    enabled:true,env:{},now:()=>'2026-11-21T15:00:00.000Z',newId:()=>'id-'+String(++seq).padStart(6,'0')});
  const mail=createFirebaseCloudMail({db,auth:{...auth,verifyIdToken:async()=>({uid:'player-1'})},
    projectId:'cormyr',snapshotId:HASH,enabled:true,env:{},clock:()=>'2026-11-20T15:00:00.000Z'});
  return {service,mail,data,root:'campaignCloudRuntime/'+HASH};
}
const adv=(c={})=>({expectedCalendarVersion:5,expectedOpenRound:3,proposedDate:D(1522,9,21),
  reason:'Abertura da Semana 4 pelo Hub Temporal',requestKey:'hub-advance-0001',...c});
const event=(data,root,id,date,extra={})=>data.set(root+'/scheduleEvents/'+id,{id,version:1,
  draft:{date,title:'Evento '+id,description:'',deleted:false,scope:'kingdom',region:null,...extra},published:null});

test('abertura publica só os rascunhos do período da nova semana, menos os desmarcados',async()=>{
  const {service,data,root}=fixture();
  event(data,root,'evt-in-period1','1522-10-24');
  event(data,root,'evt-in-period2','1522-10-27');
  event(data,root,'evt-next-month','1522-11-05');
  event(data,root,'evt-other-year','1300-10-24');
  const r=await service.advance('valid-token',adv({excludeEventIds:['evt-in-period2']}));
  assert.equal(r.publishedEvents,1);
  assert.ok(data.get(root+'/scheduleEvents/evt-in-period1').published);
  for(const id of ['evt-in-period2','evt-next-month','evt-other-year'])
    assert.equal(data.get(root+'/scheduleEvents/'+id).published,null,id);
  const audit=data.get('campaignNarratorDrafts/'+HASH+'/calendarAudit/'+data.get(root).lastAdvanceAuditId);
  assert.equal(audit.eventsBefore.length,1);
});

test('volta no tempo exige confirmação, avança a semana e não cobra meses das Casas',async()=>{
  const {service,data,root}=fixture();
  await assert.rejects(service.advance('valid-token',adv({proposedDate:D(1522,8,1)})),
    e=>e.code==='advance_backdate_forbidden');
  const r=await service.advance('valid-token',adv({proposedDate:D(1522,8,1),
    allowBackdate:true,acknowledgeIrreversibleEffects:true}));
  assert.equal(r.openRound,4);assert.equal(r.monthsCrossed,0);
  assert.equal(data.get(root).pendingHouseEffectMonths,0);
  const hist=await service.history('valid-token');
  assert.equal(hist[0].flashback,true);
  await assert.rejects(service.advance('valid-token',adv({expectedCalendarVersion:6,expectedOpenRound:4,
    proposedDate:D(1400,0,1),allowBackdate:true,acknowledgeIrreversibleEffects:true,requestKey:'hub-advance-0002'})),
    e=>e.code==='flashback_too_far');
});

test('desfazer reverte data, semana e eventos; bloqueia com missiva nova',async()=>{
  const {service,data,root}=fixture();
  event(data,root,'evt-in-period1','1522-10-24');
  const before=JSON.stringify(data.get(root+'/scheduleEvents/evt-in-period1'));
  await service.advance('valid-token',adv());
  const hub=await service.hubData('valid-token');
  assert.equal(hub.undo.available,true);
  data.set(root+'/letters/l-1',{creationRound:4,publicationState:'delivered',deletedAt:null,campaignDate:'1522-10-22'});
  await assert.rejects(service.undo('valid-token',{expectedCalendarVersion:6,expectedOpenRound:4,requestKey:'undo-key-0001'}),
    e=>e.code==='undo_new_week_has_mail');
  data.delete(root+'/letters/l-1');
  const u=await service.undo('valid-token',{expectedCalendarVersion:6,expectedOpenRound:4,requestKey:'undo-key-0001'});
  assert.equal(u.openRound,3);assert.equal(u.calendar.day,15);assert.equal(u.calendar.version,7);
  assert.equal(data.get('campaignMailRuntime/'+HASH).openRound,3);
  assert.equal(data.get('campaignMailRuntime/'+HASH).calendarVersion,7);
  assert.equal(JSON.stringify(data.get(root+'/scheduleEvents/evt-in-period1')),before);
  const again=await service.undo('valid-token',{expectedCalendarVersion:7,expectedOpenRound:3,requestKey:'undo-key-0001'});
  assert.equal(again.duplicate,true);
  // A semana pode ser reaberta depois do desfazer, com a mesma chave de antes.
  const re=await service.advance('valid-token',adv({expectedCalendarVersion:7}));
  assert.equal(re.duplicate,false);assert.equal(re.openRound,4);
  const hist=await service.history('valid-token');
  assert.ok(hist.some(h=>h.action==='undo_advance'));
  assert.ok(hist.some(h=>h.action==='advance_week'&&h.undone));
});

test('desfazer não reverte economia das Casas nem virada de ano',()=>{
  const live={openRound:4,calendarVersion:6};
  const base={action:'advance_week',eventsBefore:[],from:D(1522,9,21),to:{...D(1522,10,1),version:6},toRound:4};
  assert.equal(undoBlocker({...base,monthsCrossed:1},live).reason,'undo_house_effects_applied');
  assert.equal(undoBlocker({...base,monthsCrossed:0,to:{...D(1523,0,1),version:6}},live).reason,'undo_house_effects_applied');
  assert.equal(undoBlocker({...base,monthsCrossed:0,to:{...D(1522,9,25),version:6}},live).available,true);
  assert.equal(undoBlocker({...base,monthsCrossed:0,to:{...D(1522,9,25),version:7}},live).reason,'undo_calendar_changed');
  assert.equal(undoBlocker(undefined,live).reason,'no_hub_opening');
});

test('nova temporada muda a era sem efeitos mensais e pode ser desfeita',async()=>{
  const {service,data,root}=fixture();
  assert.deepEqual(seasonsOf(data.get(root)).map(s=>s.number),[2]);
  const r=await service.startSeason('valid-token',{expectedCalendarVersion:5,expectedOpenRound:3,
    proposedDate:D(1300,3,5),name:'A Era Antiga',reason:'Início da Temporada 3 em 1300',requestKey:'season-key-001'});
  assert.equal(r.season,3);assert.equal(r.openRound,4);assert.equal(r.calendar.year,1300);
  const live=data.get(root);
  assert.equal(live.pendingHouseEffectMonths,undefined);
  assert.deepEqual(live.seasons.map(s=>[s.number,s.status,s.startRound??null,s.endRound??null]),
    [[2,'closed',null,3],[3,'active',4,null]]);
  assert.equal([...data.keys()].some(k=>k.includes('characterYearTransitions')),false);
  const u=await service.undo('valid-token',{expectedCalendarVersion:6,expectedOpenRound:4,requestKey:'undo-season-01'});
  assert.equal(u.calendar.year,1522);
  assert.equal(data.get(root).seasons,null);
});

test('festivais e ajustes ficam no runtime, com versão e auditoria',async()=>{
  const {service,data,root}=fixture();
  const f=await service.saveFestival('valid-token',{name:'Feira da Colheita',scope:'region',region:'1',
    date:D(1522,9,25),repeat:'once',durationDays:3,notify:true,description:''});
  assert.equal(f.version,1);
  await assert.rejects(service.saveFestival('valid-token',{id:f.id,version:9,name:'X',scope:'kingdom',region:null,
    date:D(1522,9,25),repeat:'once',durationDays:1,notify:true}),e=>e.code==='festival_version_conflict');
  const s=await service.saveSettings('valid-token',{newspaperOneEditionPerWeek:true,fixedFestivalNotify:{'feast-moon':false}});
  assert.equal(s.settings.newspaperOneEditionPerWeek,true);
  await assert.rejects(service.saveSettings('valid-token',{fixedFestivalNotify:{nope:true}}),e=>e.code==='invalid_settings');
  const hub=await service.hubData('valid-token');
  assert.equal(hub.festivals.length,1);
  assert.equal(hub.fixedFestivalNotify['feast-moon'],false);
  await service.deleteFestival('valid-token',{id:f.id,version:1});
  assert.equal((await service.hubData('valid-token')).festivals.length,0);
  assert.equal(data.get(root).newspaperOneEditionPerWeek,true);
});

test('seleção de eventos aplica exclusões pendentes de qualquer data',()=>{
  const doc=(id,draft)=>({id,data:()=>({id,version:1,draft})});
  const chosen=planEventPublication([
    doc('evt-delete-1',{date:'1520-01-01',title:'',description:'',deleted:true}),
    doc('evt-later-01',{date:'1522-12-01',title:'x',description:'',deleted:false}),
  ],D(1522,9,21));
  assert.deepEqual(chosen.map(d=>d.id),['evt-delete-1']);
});

const hash=s=>createHash('sha256').update(s).digest('hex');
function mailWeek(house='Ashkar',region='Dragon Coast'){
  const f=fixture(),{data,root,mail}=f;
  const domain='migrationDomainStage/'+HASH;
  const player={userId:'player-1',profile:'jogador',admin:false,active:true,requirePasswordChange:false,
    playerId:'p1',memberHouseIds:[house],editHouseIds:[house],attrHouseIds:[]};
  data.set(domain+'/access/player-1',player);
  data.set(domain+'/houses/'+hash('house:'+house),{sourceId:house,active:true,season:2,region,name:house});
  data.set(root,{...data.get(root),missiveActionEconomyEnabled:true,missivePriorityLimits:{'1':2,'2':2}});
  function letter(name,extra={}){
    const id=hash(name);
    data.set(root+'/letters/'+id,{id,source:'firebase-cloud',sourceSnapshotId:HASH,
      senderUid:'narrator-1',originHouseId:null,recipientKind:'house',recipientHouseId:house,
      recipientPlayerId:null,publicationState:'delivered',deletedAt:null,creationRound:3,deliveryRound:3,
      deliveredAt:'2026-11-15T10:00:00Z',subject:name,content:'Teste',...extra});
    return id;
  }
  const mark=(letterId,noAction=false,priorityTarget=letterId)=>mail.setNoAction('valid-token',
    {letterId,source:'firebase-cloud',priorityTarget,noAction});
  const decision=(id,uid='player-1')=>data.get(root+'/mailActionDecisions/'+hash('mail-decision:'+uid+':'+id));
  const audit=()=>data.get('campaignNarratorDrafts/'+HASH+'/calendarAudit/'+data.get(root).lastAdvanceAuditId);
  return {...f,player,letter,mark,decision,audit};
}

for(const [group,house,region] of [['1','Ashkar','Dragon Coast'],['2','Harcourt','Horselands']]){
  test(house+': quaisquer dois de seis assuntos são prioritários e os outros quatro são negligenciados na virada',async()=>{
    for(let i=0;i<5;i++)for(let j=i+1;j<6;j++){
      const {service,data,mail,root,letter,mark,decision,audit}=mailWeek(house,region);
      const ids=Array.from({length:6},(_,n)=>letter('assunto-'+n,{deliveryRound:n<4?3:2}));
      const targets=ids.map((id,n)=>n<4?id:letter('retorno-'+n,{threadRootId:id,replyToId:id}));
      await mark(ids[i],false,targets[i]);
      await mark(ids[j],false,targets[j]);
      const third=ids.findIndex((_,n)=>n!==i&&n!==j);
      await assert.rejects(mark(ids[third],false,targets[third]),e=>e.code==='mail_priority_limit');
      for(const n of [i,j])await mail.reply('valid-token',{letterId:targets[n],
        requestKey:'resposta-semanal-'+n,content:'Assunto tratado'});
      const counter=root+'/mailPriorityRoundCounts/'+hash('mail-priority:player-1:3:'+group);
      assert.equal(data.get(counter).count,2);
      assert.equal(data.get(counter).reserved,0);
      const before=structuredClone([...data].filter(([p])=>p.includes('/mailReadReceipts/')));
      assert.equal((await service.advance('valid-token',adv())).openRound,4);
      assert.equal(audit().autoNeglected,4);
      assert.equal((await service.advance('valid-token',adv())).duplicate,true);
      assert.equal(data.get(counter).count,2);
      assert.deepEqual([...data].filter(([p])=>p.includes('/mailReadReceipts/')),before);
      for(const [n,id] of ids.entries()){
        const d=decision(id),priority=n===i||n===j;
        assert.equal(d.history[3].state,priority?'prioritaria':'negligenciada');
        assert.equal(d.history[3].target,targets[n]);
        assert.equal(d.history[3].automatic===true,!priority);
        assert.deepEqual(d.byTarget['3:'+targets[n]],d.history[3]);
        assert.equal(d.history[4],undefined);
      }
    }
  });
}

test('desfazer restaura pendências, preserva reservas e decisões manuais e permite nova virada',async()=>{
  const {service,mail,letter,decision,mark,audit}=mailWeek();
  const reserved=letter('reservada'),manual=letter('manual'),released=letter('liberada'),other=letter('sem marca');
  await mark(reserved);
  await mark(manual,true);
  await mark(released);
  await mail.releasePriority('valid-token',{root:released,target:released});
  const before=[reserved,manual,released,other].map(id=>structuredClone(decision(id)));
  await service.advance('valid-token',adv());
  assert.equal(audit().autoNeglected,2);
  assert.deepEqual(decision(reserved),before[0]);
  assert.deepEqual(decision(manual),before[1]);
  assert.equal(decision(released).history[3].state,'negligenciada');
  await service.undo('valid-token',{expectedCalendarVersion:6,expectedOpenRound:4,requestKey:'undo-auto-001'});
  assert.deepEqual([reserved,manual,released,other].map(id=>decision(id)),before);
  await service.advance('valid-token',adv({expectedCalendarVersion:7}));
  assert.equal(audit().autoNeglected,2);
});

test('sem escolhas, só entram assuntos entregues do narrador que ainda aguardam o jogador',async()=>{
  const {service,letter,decision,audit}=mailWeek();
  const pending=letter('pendente'),scheduled=letter('chegou',{publicationState:'scheduled'});
  const answered=letter('respondida'),deleted=letter('removida',{deletedAt:'2026-11-12T00:00:00Z'});
  const outgoing={senderUid:'player-1',originHouseId:'Ashkar',recipientHouseId:null,recipientKind:'narrator'};
  letter('resposta anterior à regra',{...outgoing,threadRootId:answered,replyToId:answered,deliveredAt:'2026-11-16T10:00:00Z'});
  letter('rascunho de resposta',{...outgoing,threadRootId:pending,replyToId:pending,publicationState:'draft'});
  const excluded=[answered,deleted,letter('rascunho',{publicationState:'draft'}),
    letter('entre casas',{senderUid:'player-2',originHouseId:'Outra'}),letter('outra casa',{recipientHouseId:'Outra'}),
    letter('futura',{publicationState:'scheduled',deliveryRound:4}),letter('ação própria',outgoing)];
  await service.advance('valid-token',adv());
  assert.equal(audit().autoNeglected,2);
  for(const id of excluded)assert.equal(decision(id),undefined);
  for(const id of [pending,scheduled])assert.equal(decision(id).history[3].state,'negligenciada');
});

test('a nova semana tem saldo próprio e não substitui a decisão anterior',async()=>{
  const {service,letter,decision,mark,audit}=mailWeek();
  const first=letter('primeira'),second=letter('segunda'),late=letter('futura',{publicationState:'scheduled',deliveryRound:4});
  await service.advance('valid-token',adv());
  await mark(first);
  await mark(late);
  await service.advance('valid-token',adv({expectedCalendarVersion:6,expectedOpenRound:4,
    proposedDate:D(1522,9,22),requestKey:'hub-advance-0002'}));
  assert.equal(audit().autoNeglected,1);
  assert.equal(decision(first).history[3].state,'negligenciada');
  assert.equal(decision(first).history[4].state,'prioritaria');
  assert.equal(decision(second).history[3].state,'negligenciada');
  assert.equal(decision(second).history[4].state,'negligenciada');
  assert.equal(decision(late).history[3],undefined);
  assert.equal(decision(late).history[4].state,'prioritaria');
});

test('assuntos importados respeitam a última resposta, o destinatário e a lixeira',async()=>{
  const {service,data,root,letter,decision,audit}=mailWeek();
  const imported='campaignWorkspaceImports/'+HASH;
  data.set(imported,{status:'complete',private:true});
  const archive=(table,rows)=>{
    const path=imported+'/tables/'+table;
    data.set(path,{rowCount:rows.length});
    rows.forEach(row=>data.set(path+'/rows/'+row.id,{row}));
  };
  const delivered={publication_state:'delivered',delivery_week:2,delivered_at:'2026-11-01T10:00:00Z'};
  const base={...delivered,sender_user_id:'narrator-1',recipient_house_id:'Ashkar'};
  archive('campaign_players',[{id:'p1',user_id:'player-1',roster_house_id:'Ashkar'}]);
  archive('campaign_letters',[
    {...base,id:'respondida'},{...base,id:'continuacao'},{...base,id:'removida'},
    {...base,id:'pessoal',recipient_player_id:'p1',recipient_house_id:null},
    {...base,id:'outra',recipient_player_id:'p2',recipient_house_id:null},
    {...base,id:'houve-retorno',sender_user_id:'player-1',recipient_house_id:null,origin_house_id:'Ashkar'},
  ]);
  archive('letter_replies',[
    {...delivered,id:'resposta',letter_id:'respondida',author_user_id:'player-1',recipient_user_id:'narrator-1',delivery_week:3},
    {...delivered,id:'retorno',letter_id:'houve-retorno',author_user_id:'narrator-1',recipient_user_id:'player-1',delivery_week:3},
  ]);
  data.set(root+'/legacyMailModeration/'+hash('legacy-mail:removida'),{letterId:'removida',deletedAt:'2026-11-05T10:00:00Z'});
  const follow=letter('retorno da semana',{threadRootId:'continuacao',replyToId:'continuacao'});
  await service.advance('valid-token',adv());
  assert.equal(audit().autoNeglected,3);
  assert.equal(decision('continuacao').history[3].target,follow);
  assert.equal(decision('houve-retorno').history[3].target,'retorno');
  assert.equal(decision('pessoal').history[3].houseId,'Ashkar');
  for(const id of ['outra','respondida','removida',follow])assert.equal(decision(id),undefined);
});

test('apenas jogadores ativos com permissão de ação recebem o registro individual',async()=>{
  const {service,player,data,root,letter,decision,audit}=mailWeek();
  const id=letter('casa');
  const account=(uid,extra)=>data.set(root+'/accountAccess/'+uid,{...player,userId:uid,playerId:uid,...extra});
  account('player-1',{active:false});
  account('player-2',{editHouseIds:[]});
  account('player-3',{});
  account('player-4',{requirePasswordChange:true});
  await service.startSeason('valid-token',{...adv(),name:'Outra temporada'});
  assert.equal(audit().autoNeglected,1);
  for(const uid of ['player-1','player-2','player-4'])assert.equal(decision(id,uid),undefined);
  assert.equal(decision(id,'player-3').history[3].state,'negligenciada');
});

test('mudar apenas a data ou abrir semana com regra desligada não classifica',async()=>{
  const {service,data,root,letter,decision}=mailWeek();
  const id=letter('pendente');
  await service.changeDate('valid-token',adv({proposedDate:D(1522,9,16)}));
  assert.equal(decision(id),undefined);
  data.set(root,{...data.get(root),missiveActionEconomyEnabled:false});
  await service.advance('valid-token',adv({expectedCalendarVersion:6}));
  assert.equal(decision(id),undefined);
});
