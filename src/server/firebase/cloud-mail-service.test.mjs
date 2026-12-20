import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {CloudMailError,createFirebaseCloudMail} from './cloud-mail-service.mjs';

const snapshot='a'.repeat(64);
const h=x=>createHash('sha256').update(x).digest('hex');
const sampleToken='firebase-synthetic-valid-idtoken';
const req=(overrides={})=>({
  requestKey:'a-valid-key_1234',
  originHouseId:'house-a',recipientKind:'house',recipientHouseId:'house-b',
  subject:'Convite',content:'Solicitamos audiência',...overrides,
});
const doc=v=>({exists:v!==undefined,data:()=>v});

function fixture(role='jogador'){
  const records=new Map();
  const root=name=>records.set(name+'/'+snapshot,{status:'complete',private:true});
  ['migrationDomainStage','migrationAuthStage','migrationTimeEngineStage'].forEach(root);
  records.set('migrationTimeEngineStage/'+snapshot+'/calendar/current',{
    year:1522,month:0,day:10,festival:null,version:5,
  });
  records.set('campaignCloudRuntime/'+snapshot,{
    status:'active',private:true,sourceSnapshotId:snapshot,
    sourceSnapshotReconciled:true,mailWriteApproved:true,
    applicationEnabled:true,openRound:3,calendarVersion:5,
  });
  records.set('campaignMailRuntime/'+snapshot,{
    status:'active',private:true,sourceSnapshotId:snapshot,
    sourceLiveReconciled:true,applicationEnabled:true,mailEnabled:true,
    openRound:3,calendarVersion:5,
  });
  records.set('migrationDomainStage/'+snapshot+'/access/player-1',{
    userId:'player-1',profile:role,active:true,
    requirePasswordChange:false,admin:role==='narrador',
    playerId:role==='jogador'?'player-source-id':null,
    memberHouseIds:role==='jogador'?['house-a']:[],
    editHouseIds:role==='jogador'?['house-a']:[],
  });
  for(const name of ['house-a','house-b'])
    records.set('migrationDomainStage/'+snapshot+'/houses/'+h('house:'+name),{
      active:true,season:2,sourceId:name,name,
    });
  function node(path='',isCollection=false){
    return {
      path,
      collection(name){return node(path?path+'/'+name:name,true);},
      doc(id){return node(path+'/'+id,false);},
      async get(){
        if(!isCollection)return doc(records.get(path));
        const prefix=path+'/';
        const docs=[...records.entries()].filter(([id])=>
          id.startsWith(prefix)&&!id.slice(prefix.length).includes('/'))
          .map(([id,value])=>({
            id:id.slice(prefix.length),data:()=>value,ref:node(id,false),
          }));
        return {size:docs.length,docs};
      },
    };
  }
  const db={
    collection:name=>node(name,true),
    async runTransaction(work){
      const writes=[];
      const tx={
        get:ref=>ref.get(),
        create(ref,value){writes.push({type:'create',path:ref.path,value});},
        update(ref,value){writes.push({type:'update',path:ref.path,value});},
        delete(ref){writes.push({type:'delete',path:ref.path});},
      };
      const result=await work(tx);
      for(const w of writes){
        if(w.type==='create'&&records.has(w.path))
          throw Error('duplicate document');
        if(w.type==='update'&&!records.has(w.path))
          throw Error('missing document');
      }
      for(const w of writes){
        if(w.type==='delete'){records.delete(w.path);continue;}
        records.set(w.path,w.type==='create'?structuredClone(w.value):
          {...records.get(w.path),...structuredClone(w.value)});
      }
      return result;
    },
  };
  const auth={
    async verifyIdToken(value,revoked){
      assert.equal(revoked,true);
      if(value!=='firebase-synthetic-valid-idtoken')throw Error('revoked');
      return {uid:'player-1'};
    },
    async getUser(uid){return {uid,disabled:false};},
  };
  const service=(override={})=>createFirebaseCloudMail({
    db,auth,snapshotId:snapshot,projectId:'cormyr',enabled:true,
    env:{},clock:()=>'2026-11-16T12:34:56.000Z',...override,
  });
  return {records,db,auth,service};
}
async function rejects(fn,code,status=403){
  await assert.rejects(fn,e=>e instanceof CloudMailError&&
    e.code===code&&e.status===status);
}

test('mail records the published operational date and round, preserving the import',async()=>{
  const f=fixture();
  const runtime='campaignCloudRuntime/'+snapshot;
  const calendar={year:1522,month:1,day:20,festival:null,version:6};
  f.records.set(runtime,{...f.records.get(runtime),calendarSource:'operational',calendar,
    calendarVersion:6,openRound:8});
  const gate='campaignMailRuntime/'+snapshot;
  f.records.set(gate,{...f.records.get(gate),calendarVersion:6,openRound:8});
  assert.equal((await f.service().status(sampleToken)).canSend,true);
  const sent=await f.service().send(sampleToken,req());
  assert.equal(sent.deliveryRound,8);
  assert.equal(f.records.get(runtime+'/letters/'+sent.id).campaignDate,'1522-02-20');
  assert.equal(f.records.get('migrationTimeEngineStage/'+snapshot+'/calendar/current').version,5);
});

test('Service is Cloud-only, explicit off by default and denies emulators',()=>{
  const {db,auth}=fixture();
  const p={db,auth,snapshotId:snapshot,projectId:'cormyr',env:{}};
  assert.throws(()=>createFirebaseCloudMail(p),/cloud_mail_disabled/);
  assert.throws(()=>createFirebaseCloudMail({...p,enabled:true,
    projectId:'demo-cormyr-migration'}),/cloud_mail_disabled/);
  assert.throws(()=>createFirebaseCloudMail({...p,enabled:true,
    env:{FIRESTORE_EMULATOR_HOST:'127.0.0.1:8080'}}),/cloud_mail_disabled/);
  assert.throws(()=>createFirebaseCloudMail({...p,enabled:true,
    snapshotId:'invalid'}),/cloud_mail_disabled/);
});

test('No player mail operations survive missing, inactive or old-season Houses',async()=>{
  const f=fixture('jogador');
  const access='migrationDomainStage/'+snapshot+'/access/player-1';
  const house='migrationDomainStage/'+snapshot+'/houses/'+h('house:house-a');
  const originalAccess=f.records.get(access);
  const originalHouse=f.records.get(house);
  for(const changes of [
    {memberHouseIds:[],editHouseIds:[]},
    {memberHouseIds:['house-a','house-a'],editHouseIds:['house-a']},
    {memberHouseIds:['house-missing'],editHouseIds:['house-missing']},
    {memberHouseIds:['house-a'],editHouseIds:['house-a','house-a']},
  ]){
    f.records.set(access,{...originalAccess,...changes});
    await rejects(()=>f.service().status(sampleToken),'access_denied');
    await rejects(()=>f.service().send(sampleToken,req()),'access_denied');
    await rejects(()=>f.service().markRead(sampleToken,{
      source:'imported',letterId:'historical-001',
    }),'access_denied');
  }
  f.records.set(access,originalAccess);
  for(const changes of [
    {active:false},{season:1},{sourceId:'house-b'},
  ]){
    f.records.set(house,{...originalHouse,...changes});
    await rejects(()=>f.service().status(sampleToken),'access_denied');
    await rejects(()=>f.service().send(sampleToken,req()),'access_denied');
  }
  f.records.delete(house);
  await rejects(()=>f.service().send(sampleToken,req()),'access_denied');
  assert.equal([...f.records].some(([key])=>
    key.startsWith('campaignCloudRuntime/'+snapshot+'/letters/')),false);
});

test('The enabled owner can send once; retries do not double-send or double-count',async()=>{
  const {records,service}=fixture();
  const before=[...records].filter(([k])=>k.startsWith('migration'));
  const srv=service();
  const a=await srv.send(sampleToken,req());
  assert.equal(a.duplicate,false);
  assert.equal(a.state,'delivered');
  assert.equal(a.deliveryRound,3);
  assert.match(a.id,/^[a-f0-9]{64}$/);
  const letter=records.get('campaignCloudRuntime/'+snapshot+'/letters/'+a.id);
  assert.equal(letter.senderUid,'player-1');
  assert.equal(letter.originHouseId,'house-a');
  assert.equal(letter.recipientHouseId,'house-b');
  assert.equal(letter.campaignDate,'1522-01-10');
  assert.equal(letter.publicationState,'delivered');
  assert.equal(letter.source,'firebase-cloud');
  assert.equal(letter.content,'Solicitamos audiência');
  const b=await srv.send(sampleToken,req());
  assert.equal(b.duplicate,true);
  assert.equal(b.id,a.id);
  const prefix='campaignCloudRuntime/'+snapshot+'/mailSenderRoundCounts/';
  assert.equal([...records].find(([k])=>k.startsWith(prefix))[1].count,1);
  await rejects(()=>srv.send(sampleToken,req({subject:'Outra carta'})),
    'request_key_conflict',409);
  assert.deepEqual([...records].filter(([k])=>k.startsWith('migration')),before);
});

test('Original composer explicit date allows any day in the open désdia and rejects outside dates',async()=>{
  const f=fixture();
  const sent=await f.service().send(sampleToken,req({expectedCampaignDate:'1522-01-10'}));
  assert.equal(sent.state,'delivered');
  const inDesdia=await f.service().send(sampleToken,req({
   requestKey:'fresh-date-key-same-desdia',expectedCampaignDate:'1522-01-04',
  }));
  assert.equal(inDesdia.state,'delivered');
  assert.equal(f.records.get('campaignCloudRuntime/'+snapshot+'/letters/'+inDesdia.id).campaignDate,'1522-01-04');
  await rejects(()=>f.service().send(sampleToken,req({
   requestKey:'fresh-date-key-1',expectedCampaignDate:'1522-01-11',
  })),'campaign_date_changed',409);
  await rejects(()=>f.service().send(sampleToken,req({
   requestKey:'fresh-date-key-2',expectedCampaignDate:'../tampered',
  })),'invalid_mail_request',400);
  await rejects(()=>f.service().send(sampleToken,req({
   requestKey:'fresh-date-key-3',expectedCampaignDate:'1522-01-31',
  })),'invalid_mail_request',400);
  assert.equal([...f.records].filter(([k])=>k.includes('/letters/')).length,2);
});

test('One private gate or stale calendar stops every write',async()=>{
  const f=fixture();
  const key='campaignCloudRuntime/'+snapshot;
  const base=f.records.get(key);
  for(const field of ['sourceSnapshotReconciled','mailWriteApproved','applicationEnabled']){
    f.records.set(key,{...base,[field]:false});
    await rejects(()=>f.service().send(sampleToken,req()),
      'mail_runtime_not_approved',503);
  }
  f.records.set(key,{...base,calendarVersion:4});
  await rejects(()=>f.service().send(sampleToken,req()),
    'mail_runtime_not_approved',503);
  f.records.set(key,base);
  f.records.set('migrationDomainStage/'+snapshot,{status:'incomplete',private:true});
  await rejects(()=>f.service().send(sampleToken,req()),
    'migration_stage_not_ready',503);
});

test('Cloud replies allow days inside the open désdia and reject dates outside it',async()=>{
 const f=fixture();
 const id='e'.repeat(64);
 f.records.set('campaignCloudRuntime/'+snapshot+'/letters/'+id,{
  id,source:'firebase-cloud',sourceSnapshotId:snapshot,
  senderUid:'another',senderPlayerId:null,originHouseId:null,
  recipientKind:'house',recipientHouseId:'house-a',recipientPlayerId:null,
  subject:'Conversa',content:'Pergunta',publicationState:'delivered',deletedAt:null,
 });
 const okReply=await f.service().reply(sampleToken,{
  requestKey:'reply-same-desdia-1',letterId:id,content:'Resposta no dia 5',
  expectedCampaignDate:'1522-01-05',
 });
 assert.equal(okReply.state,'delivered');
 assert.equal(f.records.get('campaignCloudRuntime/'+snapshot+'/letters/'+okReply.id).campaignDate,'1522-01-05');
 await rejects(()=>f.service().reply(sampleToken,{
  requestKey:'reply-test-123',letterId:id,content:'Resposta',
  expectedCampaignDate:'1522-01-11',
 }),'campaign_date_changed',409);
 assert.equal([...f.records].filter(([path])=>path.includes('/letters/')).length,2);
});
test('Independent mail runtime must be approved for sends, replies and receipts',async()=>{
  const f=fixture();
  const path='campaignMailRuntime/'+snapshot;
  const approved=f.records.get(path);
  for(const [field,value] of [
    ['status','pending'],['private',false],
    ['sourceSnapshotId','b'.repeat(64)],
    ['sourceLiveReconciled',false],['applicationEnabled',false],
    ['mailEnabled',false],['openRound',4],['calendarVersion',4],
  ]){
    f.records.set(path,{...approved,[field]:value});
    assert.equal((await f.service().status(sampleToken)).canSend,false);
    await rejects(()=>f.service().send(sampleToken,req()),
      'mail_runtime_not_approved',503);
    await rejects(()=>f.service().markRead(sampleToken,{
      source:'imported',letterId:'historical-001',
    }),'mail_runtime_not_approved',503);
    await rejects(()=>f.service().reply(sampleToken,{
      requestKey:'a-valid-key_1234',letterId:'c'.repeat(64),
      content:'Resposta',
    }),'mail_runtime_not_approved',503);
    assert.equal([...f.records].some(([k])=>k.includes('/letters/')),false);
  }
  f.records.delete(path);
  assert.equal((await f.service().status(sampleToken)).canSend,false);
  await rejects(()=>f.service().send(sampleToken,req()),
    'mail_runtime_not_approved',503);
  f.records.set(path,approved);
  assert.equal((await f.service().status(sampleToken)).canSend,true);
});

test('Disabled, revoked and access-inactive Firebase accounts cannot send',async()=>{
  const f=fixture();
  f.auth.getUser=async(uid)=>({uid,disabled:true});
  await rejects(()=>f.service().send(sampleToken,req()),
    'authentication_required',401);
  f.auth.getUser=async(uid)=>({uid,disabled:false});
  await rejects(()=>f.service().send('bad-token',req()),
    'authentication_required',401);
  const key='migrationDomainStage/'+snapshot+'/access/player-1';
  const raw=f.records.get(key);
  f.records.set(key,{...raw,active:false});
  await rejects(()=>f.service().send(sampleToken,req()),'access_denied');
  f.records.set(key,{...raw,requirePasswordChange:true});
  await rejects(()=>f.service().send(sampleToken,req()),'access_denied');
});

test('A player cannot send from another House or to a nonexisting House',async()=>{
  const f=fixture();
  await rejects(()=>f.service().send(sampleToken,
    req({originHouseId:'house-b'})),'origin_house_not_authorized');
  await rejects(()=>f.service().send(sampleToken,
    req({recipientHouseId:'house-c'})),'house_unavailable',404);
  await rejects(()=>f.service().send(sampleToken,
    req({originHouseId:null})),'origin_house_not_authorized');
});

test('Narrator is authorized only for House recipients, not narrator-to-narrator',async()=>{
  const f=fixture('narrador');
  const out=await f.service().send(sampleToken,
    req({originHouseId:null}));
  assert.equal(out.duplicate,false);
  await rejects(()=>f.service().send(sampleToken,
    req({recipientKind:'narrator',recipientHouseId:null,originHouseId:null,
      requestKey:'different-key-1'})),'invalid_origin_house',400);
  // Editor-Chefe lê, mas nunca escreve (decisão de 19/11/2026).
  const editor=fixture('editor');
  await rejects(()=>editor.service().send(sampleToken,req()),'editor_read_only');
});

test('Players may address Narrator from their own authorized House',async()=>{
  const f=fixture();
  const result=await f.service().send(sampleToken,req({
    recipientKind:'narrator',recipientHouseId:null,
  }));
  const row=f.records.get('campaignCloudRuntime/'+snapshot+'/letters/'+result.id);
  assert.equal(row.recipientKind,'narrator');
  assert.equal(row.recipientHouseId,null);
});

test('Inputs are bounded and sender per-round limit is enforced',async()=>{
  const f=fixture();
  await rejects(()=>f.service().send(sampleToken,
    req({content:'a'.repeat(21_000)})),'invalid_mail_request',400);
  await rejects(()=>f.service().send(sampleToken,
    req({subject:' '*5})),'invalid_mail_request',400);
  await rejects(()=>f.service().send(sampleToken,
    req({requestKey:'x'})),'invalid_mail_request',400);
  const countId=h('mail-count:player-1:3');
  f.records.set('campaignCloudRuntime/'+snapshot+
    '/mailSenderRoundCounts/'+countId,{count:100,round:3,actorUid:'player-1'});
  await rejects(()=>f.service().send(sampleToken,req()),'mail_round_limit',429);
});

test('Status reveals no private campaign data and never lets the editor send',async()=>{
  const f=fixture();
  const status=await f.service().status(sampleToken);
  assert.equal(status.canSend,true);
  assert.deepEqual(status.originHouseIds,['house-a']);
  assert.ok(!JSON.stringify(status).includes('player-1'));
  const e=fixture('editor');
  const editorStatus=await e.service().status(sampleToken);
  assert.equal(editorStatus.canSend,false);
  assert.deepEqual(editorStatus.originHouseIds,[]);
  f.records.get('campaignCloudRuntime/'+snapshot).mailWriteApproved=false;
  assert.equal((await f.service().status(sampleToken)).canSend,false);
});

test('Harptos festival yields the canonical, fixed campaign date',async()=>{
  const f=fixture();
  f.records.set('migrationTimeEngineStage/'+snapshot+'/calendar/current',{
    year:1522,month:0,day:1,festival:'midwinter',version:5,
  });
  const r=await f.service().send(sampleToken,req());
  const row=f.records.get('campaignCloudRuntime/'+snapshot+'/letters/'+r.id);
  assert.equal(row.campaignDate,'1522-F-midwinter');
});

test('Imported delivered mail records an individual receipt without changing migration snapshot',async()=>{
  const f=fixture();
  const importedId='historical-001';
  const path='migrationDomainStage/'+snapshot+'/letters/'+h('letter:'+importedId);
  const value={
    sourceId:importedId,publicationState:'delivered',deletedAt:null,
    senderUid:'external-author',recipientHouseId:'house-a',
    recipientPlayerId:null,subject:'Carta antiga',content:'Texto',
    createdAt:'2026-11-15T10:00:00Z',
  };
  f.records.set(path,value);
  const before=[...f.records].filter(([key])=>key.startsWith('migration'));
  const first=await f.service().markRead(sampleToken,{
    source:'imported',letterId:importedId,
  });
  assert.equal(first.recorded,true);
  assert.equal(first.alreadyRecorded,false);
  assert.equal(first.readAt,'2026-11-16T12:34:56.000Z');
  const second=await f.service().markRead(sampleToken,{
    source:'imported',letterId:importedId,
  });
  assert.equal(second.alreadyRecorded,true);
  assert.equal(second.readAt,first.readAt);
  const reads=[...f.records].filter(([key])=>
    key.startsWith('campaignCloudRuntime/'+snapshot+'/mailReadReceipts/'));
  assert.equal(reads.length,1);
  assert.equal(reads[0][1].viewerUid,'player-1');
  assert.deepEqual([...f.records].filter(([key])=>key.startsWith('migration')),before);
});

test('Only Narrator can mark an imported, explicitly narrator-addressed letter as read',async()=>{
  const id='historical-to-narrator';
  const path='migrationDomainStage/'+snapshot+'/letters/'+h('letter:'+id);
  const row={
    sourceId:id,recipientKind:'narrator',recipientHouseId:null,
    recipientPlayerId:null,senderUid:'other-author',
    publicationState:'delivered',deletedAt:null,
    subject:'Carta reservada',content:'Ao Narrador',
  };
  const gm=fixture('narrador');
  gm.records.set(path,row);
  const reply=await gm.service().markRead(sampleToken,{source:'imported',letterId:id});
  assert.equal(reply.recorded,true);
  assert.equal(reply.alreadyRecorded,false);
  assert.equal((await gm.service().markRead(sampleToken,{source:'imported',letterId:id})).alreadyRecorded,true);
  const player=fixture();
  player.records.set(path,row);
  await rejects(()=>player.service().markRead(sampleToken,{source:'imported',letterId:id}),
    'access_denied',403);
  // Rascunhos e excluídas continuam bloqueadas até para o Narrador.
  const draftNarrator=fixture('narrador');
  draftNarrator.records.set(path,{...row,publicationState:'draft'});
  await rejects(()=>draftNarrator.service().markRead(sampleToken,{source:'imported',letterId:id}),
    'access_denied',403);
  assert.equal([...player.records].some(([k])=>k.includes('mailReadReceipts/')),false);
});

test('A player cannot mark unrelated, sent, deleted or draft letters as read',async()=>{
  const f=fixture();
  const root='migrationDomainStage/'+snapshot+'/letters/';
  const base={
    publicationState:'delivered',deletedAt:null,
    senderUid:'other-author',recipientPlayerId:null,
    recipientHouseId:'house-b',
  };
  for(const [id,changes] of [
    ['other-house',{}],
    ['own-sent',{senderUid:'player-1',recipientHouseId:'house-a'}],
    ['draft',{publicationState:'draft',recipientHouseId:'house-a'}],
    ['deleted',{deletedAt:'2026-11-16T10:00:00Z',recipientHouseId:'house-a'}],
    ['ambiguous',{recipientPlayerId:'player-source-id',recipientHouseId:'house-a'}],
  ])f.records.set(root+h('letter:'+id),{...base,sourceId:id,...changes});
  for(const id of ['other-house','own-sent','draft','deleted','ambiguous']){
    await rejects(()=>f.service().markRead(sampleToken,{
      source:'imported',letterId:id,
    }),'access_denied',403);
  }
  assert.equal([...f.records].filter(([k])=>k.includes('mailReadReceipts/')).length,0);
});

test('Firebase Cloud runtime letters use separate source and reject forged source',async()=>{
  const f=fixture();
  const id=h('cloud-letter');
  const path='campaignCloudRuntime/'+snapshot+'/letters/'+id;
  f.records.set(path,{
    id,source:'firebase-cloud',publicationState:'delivered',
    deletedAt:null,senderUid:'other-author',recipientKind:'house',
    recipientHouseId:'house-a',recipientPlayerId:null,
  });
  const first=await f.service().markRead(sampleToken,{
    source:'firebase-cloud',letterId:id,
  });
  assert.equal(first.alreadyRecorded,false);
  await rejects(()=>f.service().markRead(sampleToken,{
    source:'imported',letterId:id,
  }),'access_denied',403);
  await rejects(()=>f.service().markRead(sampleToken,{
    source:'firebase-cloud',letterId:'../private',
  }),'invalid_receipt_request',400);
  await rejects(()=>f.service().markRead(sampleToken,{
    source:'firebase-cloud',letterId:id,uid:'another',
  }),'invalid_receipt_request',400);
  const root='campaignCloudRuntime/'+snapshot;
  f.records.set(root,{...f.records.get(root),mailWriteApproved:false});
  await rejects(()=>f.service().markRead(sampleToken,{
    source:'firebase-cloud',letterId:id,
  }),'mail_runtime_not_approved',503);
});

test('Narrator may acknowledge delivered Cloud mail (direct and mediation) without touching drafts',async()=>{
  const f=fixture('narrador');
  const root='campaignCloudRuntime/'+snapshot+'/letters/';
  const directId=h('to-narrator');
  const houseId=h('to-house');
  const draftId=h('draft-house');
  for(const [id,kind,state] of [[directId,'narrator','delivered'],[houseId,'house','delivered'],[draftId,'house','draft']]){
    f.records.set(root+id,{
      id,source:'firebase-cloud',publicationState:state,deletedAt:null,
      senderUid:'player-other',recipientKind:kind,
      recipientHouseId:kind==='narrator'?null:'house-a',
      recipientPlayerId:null,
    });
  }
  assert.equal((await f.service().markRead(sampleToken,{
    source:'firebase-cloud',letterId:directId,
  })).recorded,true);
  // Mediação (Entre Casas) entregue também pode ser marcada como analisada pelo Narrador.
  assert.equal((await f.service().markRead(sampleToken,{
    source:'firebase-cloud',letterId:houseId,
  })).recorded,true);
  // Rascunho continua negado.
  await rejects(()=>f.service().markRead(sampleToken,{
    source:'firebase-cloud',letterId:draftId,
  }),'access_denied',403);
  // O Editor-Chefe lê toda missiva entregue e registra só a própria leitura.
  const editor=fixture('editor');
  editor.records.set(root+directId,f.records.get(root+directId));
  assert.equal((await editor.service().markRead(sampleToken,{
    source:'firebase-cloud',letterId:directId,
  })).recorded,true);
});

test('Revoked account and in-transaction membership change fail closed on read receipt',async()=>{
  const f=fixture();
  const id='membership-check';
  f.records.set('migrationDomainStage/'+snapshot+'/letters/'+h('letter:'+id),{
    sourceId:id,publicationState:'delivered',deletedAt:null,
    senderUid:'someone-else',recipientPlayerId:null,recipientHouseId:'house-a',
  });
  f.auth.getUser=async uid=>({uid,disabled:true});
  await rejects(()=>f.service().markRead(sampleToken,{source:'imported',letterId:id}),
    'authentication_required',401);
  f.auth.getUser=async uid=>({uid,disabled:false});
  f.records.set('migrationDomainStage/'+snapshot+'/access/player-1',{
    ...f.records.get('migrationDomainStage/'+snapshot+'/access/player-1'),
    memberHouseIds:[],editHouseIds:[],
  });
  await rejects(()=>f.service().markRead(sampleToken,{source:'imported',letterId:id}),
    'access_denied',403);
});


test('Recipient House replies atomically to author House without client routing',async()=>{
  const f=fixture();
  const originalId=h('received-from-b');
  const root='campaignCloudRuntime/'+snapshot+'/';
  const incoming={
    id:originalId,source:'firebase-cloud',sourceSnapshotId:snapshot,
    publicationState:'delivered',deletedAt:null,senderUid:'writer-b',
    originHouseId:'house-b',recipientKind:'house',
    recipientHouseId:'house-a',recipientPlayerId:null,
    subject:'Convite de outro feudo',content:'Saudações',
  };
  f.records.set(root+'letters/'+originalId,incoming);
  const before=[...f.records].filter(([p])=>p.startsWith('migration'));
  const first=await f.service().reply(sampleToken,{
    requestKey:'reply-to-b-001',letterId:originalId,content:'Recebido com honra',
  });
  assert.equal(first.duplicate,false);
  const written=f.records.get(root+'letters/'+first.id);
  assert.equal(written.replyToId,originalId);
  assert.equal(written.originHouseId,'house-a');
  assert.equal(written.recipientKind,'house');
  assert.equal(written.recipientHouseId,'house-b');
  assert.equal(written.subject,'Re: Convite de outro feudo');
  assert.equal(written.content,'Recebido com honra');
  assert.equal(f.records.get(root+'mailAudits/'+first.id).action,'reply');
  const second=await f.service().reply(sampleToken,{
    requestKey:'reply-to-b-001',letterId:originalId,content:'Recebido com honra',
  });
  assert.equal(second.duplicate,true);
  assert.equal(first.id,second.id);
  await rejects(()=>f.service().reply(sampleToken,{
    requestKey:'reply-to-b-001',letterId:originalId,content:'Texto diferente',
  }),'request_key_conflict',409);
  assert.equal(f.records.get(root+'mailSenderRoundCounts/'+h('mail-count:player-1:3')).count,1);
  assert.deepEqual([...f.records].filter(([p])=>p.startsWith('migration')),before);
});

test('Narrator replies only to a letter addressed to Narrator',async()=>{
  const f=fixture('narrador'),id=h('house-to-gm');
  const root='campaignCloudRuntime/'+snapshot+'/';
  f.records.set(root+'letters/'+id,{
    id,source:'firebase-cloud',sourceSnapshotId:snapshot,
    publicationState:'delivered',deletedAt:null,senderUid:'player-other',
    originHouseId:'house-a',recipientKind:'narrator',
    recipientHouseId:null,recipientPlayerId:null,
    subject:'Petição',content:'Solicitamos audiência',
  });
  const response=await f.service().reply(sampleToken,{
    requestKey:'narrator-reply-1',letterId:id,content:'Audiência concedida',
  });
  const letter=f.records.get(root+'letters/'+response.id);
  assert.equal(letter.originHouseId,null);
  assert.equal(letter.recipientKind,'house');
  assert.equal(letter.recipientHouseId,'house-a');
  assert.equal(letter.replyToId,id);
});

/** The mailbox reads from the immutable workspace import, not the typed
 * domain stage used by reply writes. Both representations must be reconciled. */
const placeArchivedLetter=(f,row)=>{
  const root='campaignWorkspaceImports/'+snapshot;
  f.records.set(root,{status:'complete',private:true,formatVersion:1});
  const table=root+'/tables/campaign_letters';
  f.records.set(table,{rowCount:1});
  f.records.set(table+'/rows/archived-letter',{row});
};

test('Santa Vigília: Narrador marks archived correspondence Sem ação, reopens and marks unread',async()=>{
  const f=fixture('narrador'),id='santa-vigilia-to-narrator';
  const original={
    id,sender_user_id:'otavio-goldfin',origin_house_id:'house-a',
    recipient_player_id:null,recipient_house_id:null,
    subject:'Naufrágio da Santa Vigília',content:'Ao Narrador',
    publication_state:'delivered',deleted_at:null,
  };
  placeArchivedLetter(f,original);
  const before=structuredClone(f.records.get('campaignWorkspaceImports/'+snapshot+
    '/tables/campaign_letters/rows/archived-letter'));
  const receiptPath='campaignCloudRuntime/'+snapshot+'/mailReadReceipts/'+
    h('mail-read-v1:player-1:imported:'+id);
  const marked=await f.service().setNoAction(sampleToken,{
    source:'imported',letterId:id,noAction:true,
  });
  assert.equal(marked.noAction,true);
  assert.equal(typeof marked.noActionAt,'string');
  assert.equal(f.records.get(receiptPath).noActionAt,marked.noActionAt);
  assert.equal(f.records.get(receiptPath).viewerUid,'player-1');
  // Reopening changes only the Narrator's receipt, not the archived letter.
  const reopened=await f.service().setNoAction(sampleToken,{
    source:'imported',letterId:id,noAction:false,
  });
  assert.equal(reopened.noActionAt,null);
  assert.equal(f.records.get(receiptPath).noActionAt,null);
  const markedRead=await f.service().markRead(sampleToken,{source:'imported',letterId:id});
  assert.equal(markedRead.recorded,true);
  const unread=await f.service().markUnread(sampleToken,{source:'imported',letterId:id});
  assert.equal(unread.alreadyUnread,false);
  assert.equal(f.records.has(receiptPath),false);
  assert.deepEqual(f.records.get('campaignWorkspaceImports/'+snapshot+
    '/tables/campaign_letters/rows/archived-letter'),before);
  assert.equal([...f.records.keys()].some(k=>k.startsWith('migrationDomainStage/'+snapshot+'/letters/')),false);
});

test('Narrator receipt actions reconcile an incomplete typed historic letter without rewriting it',async()=>{
  const f=fixture('narrador'),id='santa-vigilia-incomplete-stage';
  placeArchivedLetter(f,{
    id,sender_user_id:'otavio-goldfin',origin_house_id:'house-a',
    recipient_house_id:null,recipient_player_id:null,
    subject:'Naufrágio da Santa Vigília',content:'Ao Narrador',
    publication_state:'delivered',deleted_at:null,
  });
  const stagePath='migrationDomainStage/'+snapshot+'/letters/'+h('letter:'+id);
  f.records.set(stagePath,{sourceId:id,publicationState:'delivered',
    deletedAt:null,senderUid:null,recipientKind:'house'});
  const before=structuredClone(f.records.get(stagePath));
  assert.equal((await f.service().markRead(sampleToken,{
    source:'imported',letterId:id,
  })).recorded,true);
  assert.equal((await f.service().setNoAction(sampleToken,{
    source:'imported',letterId:id,noAction:true,
  })).noAction,true);
  assert.equal((await f.service().markUnread(sampleToken,{
    source:'imported',letterId:id,
  })).recorded,false);
  assert.deepEqual(f.records.get(stagePath),before);
});

test('Narrator archive receipt fallback fails closed for deleted, scheduled and conflicting mail',async()=>{
  const id='santa-vigilia-guardrails';
  const row={
    id,sender_user_id:'otavio-goldfin',origin_house_id:'house-a',
    recipient_house_id:null,recipient_player_id:null,
    subject:'Naufrágio da Santa Vigília',content:'Ao Narrador',
    publication_state:'delivered',deleted_at:null,
  };
  const ops=[
    svc=>svc.markRead(sampleToken,{source:'imported',letterId:id}),
    svc=>svc.markUnread(sampleToken,{source:'imported',letterId:id}),
    svc=>svc.setNoAction(sampleToken,{source:'imported',letterId:id,noAction:true}),
  ];
  const scenarios=[
    f=>placeArchivedLetter(f,{...row,deleted_at:'2026-11-29T21:00:00Z'}),
    f=>placeArchivedLetter(f,{...row,publication_state:'draft'}),
    f=>placeArchivedLetter(f,{...row,publication_state:'scheduled',delivery_week:4}),
    f=>{
      placeArchivedLetter(f,row);
      f.records.set('migrationDomainStage/'+snapshot+'/letters/'+h('letter:'+id),{
        sourceId:'another-letter',publicationState:'delivered',deletedAt:null,
      });
    },
    f=>{
      placeArchivedLetter(f,row);
      f.records.set('migrationDomainStage/'+snapshot+'/letters/'+h('letter:'+id),{
        sourceId:id,senderUid:'otavio-goldfin',publicationState:'draft',deletedAt:null,
      });
    },
    f=>{
      placeArchivedLetter(f,row);
      f.records.set('migrationDomainStage/'+snapshot+'/letters/'+h('letter:'+id),{
        sourceId:id,senderUid:'otavio-goldfin',publicationState:'delivered',
        deletedAt:'2026-11-29T21:00:00Z',
      });
    },
    f=>{
      placeArchivedLetter(f,row);
      f.records.set('campaignCloudRuntime/'+snapshot+'/legacyMailModeration/'+h('legacy-mail:'+id),{
        letterId:id,deletedAt:'2026-11-29T21:00:00Z',
      });
    },
  ];
  for(const setUp of scenarios){
    for(const run of ops){
      const f=fixture('narrador');setUp(f);
      await rejects(()=>run(f.service()),'access_denied',403);
      assert.equal([...f.records.keys()].some(k=>k.includes('/mailReadReceipts/')),false);
    }
  }
});

test('Historical receipt fallback cannot expand player or Editor permissions',async()=>{
  const id='santa-vigilia-private';const row={
    id,sender_user_id:'otavio-goldfin',origin_house_id:'house-a',
    recipient_house_id:null,recipient_player_id:null,
    subject:'Private mail',content:'Ao Narrador',publication_state:'delivered',
    deleted_at:null,
  };
  for(const role of ['jogador','editor']){
    const f=fixture(role);
    placeArchivedLetter(f,row);
    const actions=[
      [()=>f.service().markRead(sampleToken,{source:'imported',letterId:id}),'access_denied'],
      [()=>f.service().markUnread(sampleToken,{source:'imported',letterId:id}),'access_denied'],
      [()=>f.service().setNoAction(sampleToken,{source:'imported',letterId:id,noAction:true}),
        role==='editor'?'editor_read_only':'access_denied'],
    ];
    for(const [run,code] of actions)await rejects(run,code,403);
    assert.equal([...f.records.keys()].some(k=>k.includes('/mailReadReceipts/')),false);
  }
});

test('Goldfin -> Narrador: mismatched typed stage cannot block a verified original reply',async()=>{
  const f=fixture('narrador'),id='goldfin-to-narrator-imported';
  const stage='migrationDomainStage/'+snapshot+'/letters/'+h('letter:'+id);
  // An old stage can misclassify a direct-to-Narrator letter as to a House.
  // The original archive still records the two NULL recipient columns.
  const original={
    id,sender_user_id:'otavio-goldfin',origin_house_id:'house-a',
    recipient_player_id:null,recipient_house_id:null,subject:'Oportunidade de negócios em Elversult',
    content:'Mestra Valora,',publication_state:'delivered',deleted_at:null,
    letter_kind:'reservada',
  };
  const divergent={
    sourceId:id,senderUid:original.sender_user_id,originHouseId:null,
    recipientKind:'house',recipientHouseId:'house-a',recipientPlayerId:null,
    subject:original.subject,content:original.content,
    publicationState:'delivered',deletedAt:null,
  };
  placeArchivedLetter(f,original);
  f.records.set(stage,divergent);
  const before=structuredClone(f.records.get(stage));
  const result=await f.service().reply(sampleToken,{
    requestKey:'goldfin-reply-reconciliation-1',letterId:id,
    content:'Resposta oficial do Narrador',deliveryRound:3,
  });
  const written=f.records.get('campaignCloudRuntime/'+snapshot+'/letters/'+result.id);
  assert.equal(written.replyToId,id);
  assert.equal(written.threadRootId,id);
  assert.equal(written.originHouseId,null);
  assert.equal(written.recipientKind,'house');
  assert.equal(written.recipientHouseId,'house-a');
  assert.deepEqual(f.records.get(stage),before);
  assert.deepEqual(f.records.get('campaignWorkspaceImports/'+snapshot+
    '/tables/campaign_letters/rows/archived-letter').row,original);
});

test('Goldfin -> Narrador: verified original works if typed letter is absent',async()=>{
  const f=fixture('narrador'),id='untyped-direct-to-narrator';
  placeArchivedLetter(f,{
    id,sender_user_id:'otavio-goldfin',origin_house_id:'house-a',
    recipient_player_id:null,recipient_house_id:null,
    subject:'Carta original',content:'Ao Narrador',
    publication_state:'delivered',deleted_at:null,
  });
  const result=await f.service().reply(sampleToken,{
    requestKey:'goldfin-untyped-reply-1',letterId:id,content:'Ao lorde Hektor',
  });
  assert.equal(f.records.get('campaignCloudRuntime/'+snapshot+
    '/letters/'+result.id).recipientHouseId,'house-a');
});

test('Reconciliation never broadens player, individual, deleted or unrelated mail',async()=>{
  const id='private-archive-attempt';
  const base={
    id,sender_user_id:'other',origin_house_id:'house-a',
    recipient_player_id:null,recipient_house_id:null,
    subject:'Carta',content:'Conteúdo',publication_state:'delivered',deleted_at:null,
  };
  for(const change of [
    {recipient_house_id:'house-b'},
    {recipient_player_id:'other-player'},
    {origin_house_id:null},
    {deleted_at:'2026-11-29T12:00:00Z'},
    {publication_state:'scheduled'},
    {sender_user_id:'player-1'},
  ]){
    const f=fixture('narrador');
    placeArchivedLetter(f,{...base,...change});
    await rejects(()=>f.service().reply(sampleToken,{
      requestKey:'narrator-invalid-archive-1',letterId:id,content:'Impróprio',
    }),'reply_not_authorized',403);
    assert.equal([...f.records.keys()].some(k=>k.startsWith(
      'campaignCloudRuntime/'+snapshot+'/letters/')),false);
  }
  const player=fixture('jogador');
  placeArchivedLetter(player,base);
  await rejects(()=>player.service().reply(sampleToken,{
    requestKey:'player-cannot-fallback-1',letterId:id,content:'Indevido',
  }),'reply_not_authorized',403);
  const cancelled=fixture('narrador');
  placeArchivedLetter(cancelled,base);
  cancelled.records.set('campaignCloudRuntime/'+snapshot+
    '/legacyMailModeration/'+h('legacy-mail:'+id),{
      deletedAt:'2026-11-29T13:00:00Z',
    });
  await rejects(()=>cancelled.service().reply(sampleToken,{
    requestKey:'narrator-moderated-1',letterId:id,content:'Indevido',
  }),'reply_not_authorized',403);
  const ambiguous=fixture('narrador');
  placeArchivedLetter(ambiguous,base);
  ambiguous.records.set('migrationDomainStage/'+snapshot+
    '/letters/'+h('letter:'+id),{
      sourceId:'other-letter',publicationState:'delivered',deletedAt:null,
    });
  await rejects(()=>ambiguous.service().reply(sampleToken,{
    requestKey:'narrator-cross-linked-1',letterId:id,content:'Indevido',
  }),'reply_not_authorized',403);
});

test('Reply rejects forged direction, foreign House, sent, draft and deleted letters',async()=>{
  const f=fixture(),root='campaignCloudRuntime/'+snapshot+'/letters/';
  const cases=[
    ['foreign-house',{recipientHouseId:'house-b'}],
    ['sender',{senderUid:'player-1'}],
    ['draft',{publicationState:'draft'}],
    ['deleted',{deletedAt:'2026-11-16T11:00:00Z'}],
    ['foreign-snapshot',{sourceSnapshotId:'b'.repeat(64)}],
    ['source-imported',{source:'imported'}],
    ['different-recipient',{recipientKind:'narrator',recipientHouseId:null}],
    ['invalid-origin',{originHouseId:'../danger'}],
    ['same-house',{originHouseId:'house-a'}],
  ];
  const base={
    source:'firebase-cloud',sourceSnapshotId:snapshot,
    publicationState:'delivered',deletedAt:null,senderUid:'external-player',
    originHouseId:'house-b',recipientKind:'house',recipientHouseId:'house-a',
    recipientPlayerId:null,subject:'Pedido',content:'Responda',
  };
  for(const [k,override] of cases){
    const id=h(k);
    f.records.set(root+id,{...base,...override,id});
    await rejects(()=>f.service().reply(sampleToken,{
      requestKey:'reply-'+k+'-01',letterId:id,content:'Resposta',
    }),'reply_not_authorized');
  }
  await rejects(()=>f.service().reply(sampleToken,{
    requestKey:'reply-missing-1',letterId:h('missing'),content:'Resposta',
  }),'reply_not_authorized');
  assert.equal([...f.records].filter(([k])=>k.includes('/mailAudits/')).length,0);
});

test('Reply refuses extra browser-selected destinations, bad IDs and missing edit scope',async()=>{
  const f=fixture();
  const id=h('reply-scope'),root='campaignCloudRuntime/'+snapshot+'/';
  f.records.set(root+'letters/'+id,{
    id,source:'firebase-cloud',sourceSnapshotId:snapshot,
    publicationState:'delivered',deletedAt:null,senderUid:'other',
    originHouseId:'house-b',recipientKind:'house',recipientHouseId:'house-a',
    recipientPlayerId:null,subject:'Hello',content:'World',
  });
  for(const input of [
    {requestKey:'reply-scope-1',letterId:id,content:'Okay',recipientHouseId:'house-c'},
    {requestKey:'reply-scope-1',letterId:'../hidden',content:'Okay'},
    {requestKey:'reply-scope-1',letterId:id,content:''},
    {requestKey:'short',letterId:id,content:'Okay'},
  ])await rejects(()=>f.service().reply(sampleToken,input),'invalid_reply_request',400);
  const access='migrationDomainStage/'+snapshot+'/access/player-1';
  f.records.set(access,{...f.records.get(access),
    memberHouseIds:['house-a'],editHouseIds:[]});
  await rejects(()=>f.service().reply(sampleToken,{
    requestKey:'reply-scope-2',letterId:id,content:'Okay',
  }),'reply_not_authorized');
  const editor=fixture('editor');
  editor.records.set(root+'letters/'+id,f.records.get(root+'letters/'+id));
  await rejects(()=>editor.service().reply(sampleToken,{
    requestKey:'reply-editor-1',letterId:id,content:'Okay',
  }),'editor_read_only');
});

test('Reply fails closed on runtime revocation and cannot bypass round limits',async()=>{
  const f=fixture(),id=h('reply-gated'),root='campaignCloudRuntime/'+snapshot+'/';
  f.records.set(root+'letters/'+id,{
    id,source:'firebase-cloud',sourceSnapshotId:snapshot,
    publicationState:'delivered',deletedAt:null,senderUid:'writer-b',
    originHouseId:'house-b',recipientKind:'house',recipientHouseId:'house-a',
    recipientPlayerId:null,subject:'Convite',content:'Olá',
  });
  const live=f.records.get(root.slice(0,-1));
  f.records.set(root.slice(0,-1),{...live,sourceSnapshotReconciled:false});
  await rejects(()=>f.service().reply(sampleToken,{
    requestKey:'reply-gated-1',letterId:id,content:'Resposta',
  }),'mail_runtime_not_approved',503);
  f.records.set(root.slice(0,-1),live);
  f.records.set(root+'mailSenderRoundCounts/'+h('mail-count:player-1:3'),{
    count:100,round:3,actorUid:'player-1',
  });
  await rejects(()=>f.service().reply(sampleToken,{
    requestKey:'reply-gated-1',letterId:id,content:'Resposta',
  }),'mail_round_limit',429);
  f.auth.getUser=async(uid)=>({uid,disabled:true});
  await rejects(()=>f.service().reply(sampleToken,{
    requestKey:'reply-gated-1',letterId:id,content:'Resposta',
  }),'authentication_required',401);
});


test('A two-House send is atomic, idempotent and deducts both copies once',async()=>{
 const f=fixture(),service=f.service();
 const items=[
   req({requestKey:'batch-1234_0',recipientHouseId:'house-b'}),
   req({requestKey:'batch-1234_1',recipientHouseId:'house-a'}),
 ];
 const before=[...f.records].filter(([k])=>k.startsWith('migration'));
 const first=await service.sendBatch(sampleToken,items);
 assert.equal(first.duplicate,false);
 assert.equal(first.ids.length,2);
 assert.equal(first.deliveryRound,3);
 for(const id of first.ids){
  const record=f.records.get('campaignCloudRuntime/'+snapshot+'/letters/'+id);
  assert.equal(record.batchKey,'batch-1234_0');
  assert.equal(record.publicationState,'delivered');
 }
 assert.equal((await service.sendBatch(sampleToken,items)).duplicate,true);
 const counter=[...f.records].filter(([p])=>p.includes('mailSenderRoundCounts/'));
 assert.equal(counter[0][1].count,2);
 assert.deepEqual([...f.records].filter(([k])=>k.startsWith('migration')),before);
 await rejects(()=>service.sendBatch(sampleToken,[
   items[0],{...items[1],subject:'A different letter'},
 ]),'invalid_mail_batch',400);
 assert.equal(counter[0][1].count,2);
});

test('Invalid multi-send target fails before any recipient is written',async()=>{
 const f=fixture();
 for(const invalid of [
  [req({requestKey:'a-batch-11',recipientHouseId:'house-b'}),
   req({requestKey:'a-batch-12',recipientHouseId:'missing'})],
  [req({requestKey:'same-request',recipientHouseId:'house-a'}),
   req({requestKey:'same-request',recipientHouseId:'house-b'})],
 ]){
  await assert.rejects(()=>f.service().sendBatch(sampleToken,invalid));
  assert.equal([...f.records].filter(([k])=>k.includes('/letters/')).length,0);
 }
});


/* ---- Ciclo de vida v4: não lida, cancelar, restaurar, editar, Editor-Chefe ---- */
const letterPath=id=>'campaignCloudRuntime/'+snapshot+'/letters/'+id;
function asRole(f,role,extra={}){
  const access='migrationDomainStage/'+snapshot+'/access/player-1';
  f.records.set(access,{...f.records.get(access),profile:role,
    admin:role==='narrador',playerId:role==='jogador'?'player-source-id':null,
    memberHouseIds:role==='jogador'?['house-a']:[],
    editHouseIds:role==='jogador'?['house-a']:[],...extra});
}
function openRound(f,round){
  for(const path of ['campaignCloudRuntime/'+snapshot,'campaignMailRuntime/'+snapshot])
    f.records.set(path,{...f.records.get(path),openRound:round});
}

test('author edits during the open week with versions, history and audit',async()=>{
  const f=fixture();
  const sent=await f.service().send(sampleToken,req());
  const r=await f.service().edit(sampleToken,{letterId:sent.id,expectedVersion:1,
    subject:'Convite revisto',content:'Texto corrigido'});
  assert.deepEqual(r,{edited:true,unchanged:false,version:2});
  const row=f.records.get(letterPath(sent.id));
  assert.equal(row.subject,'Convite revisto');assert.equal(row.version,2);
  const history=[...f.records.entries()].filter(([k])=>k.includes('/letterVersions/'));
  assert.equal(history.length,1);
  assert.equal(history[0][1].content,'Solicitamos audiência');
  assert.equal(history[0][1].version,1);
  await rejects(()=>f.service().edit(sampleToken,{letterId:sent.id,expectedVersion:1,
    subject:'x',content:'y'}),'letter_version_conflict',409);
  const same=await f.service().edit(sampleToken,{letterId:sent.id,expectedVersion:2,
    subject:'Convite revisto',content:'Texto corrigido'});
  assert.equal(same.unchanged,true);
  const audits=[...f.records.entries()].filter(([k,v])=>k.includes('/mailAudits/')&&v.action==='edit');
  assert.equal(audits.length,1);
});

test('closing the week blocks author edit, cancel and restore',async()=>{
  const f=fixture();
  const sent=await f.service().send(sampleToken,req());
  openRound(f,4);
  await rejects(()=>f.service().edit(sampleToken,{letterId:sent.id,expectedVersion:1,
    subject:'a',content:'b'}),'mail_week_closed',409);
  await rejects(()=>f.service().cancel(sampleToken,{letterId:sent.id,expectedVersion:1}),
    'mail_week_closed',409);
  assert.equal(f.records.get(letterPath(sent.id)).deletedAt,null);
});

test('author cancels at any moment of the open week and may restore it',async()=>{
  const f=fixture();
  const sent=await f.service().send(sampleToken,req());
  const c=await f.service().cancel(sampleToken,{letterId:sent.id,expectedVersion:1});
  assert.deepEqual(c,{removed:true,alreadyRemoved:false,version:2,removalKind:'cancelada'});
  const row=f.records.get(letterPath(sent.id));
  assert.equal(row.deletedAt,'2026-11-16T12:34:56.000Z');
  assert.equal(row.content,'Solicitamos audiência','texto preservado para auditoria');
  const again=await f.service().cancel(sampleToken,{letterId:sent.id,expectedVersion:1});
  assert.equal(again.alreadyRemoved,true);
  await rejects(()=>f.service().reply(sampleToken,{requestKey:'reply-key_1234',
    letterId:sent.id,content:'x'}),'reply_not_authorized');
  const r=await f.service().restore(sampleToken,{letterId:sent.id,expectedVersion:2});
  assert.deepEqual(r,{restored:true,alreadyActive:false,version:3});
  assert.equal(f.records.get(letterPath(sent.id)).deletedAt,null);
});

test('only the author or the Narrator can withdraw; Narrator removal is restorable only by Narrator',async()=>{
  const f=fixture();
  const sent=await f.service().send(sampleToken,req());
  // Outro jogador (mesmo uid de teste com outra Casa de edição) não é o autor da origem.
  asRole(f,'jogador',{memberHouseIds:['house-b'],editHouseIds:['house-b']});
  await rejects(()=>f.service().cancel(sampleToken,{letterId:sent.id,expectedVersion:1}),
    'mail_week_closed',409);
  asRole(f,'narrador');
  const removed=await f.service().cancel(sampleToken,{letterId:sent.id,expectedVersion:1});
  assert.equal(removed.removalKind,'excluida');
  asRole(f,'jogador');
  await rejects(()=>f.service().restore(sampleToken,{letterId:sent.id,expectedVersion:2}),
    'restore_not_allowed',403);
  asRole(f,'narrador');
  assert.equal((await f.service().restore(sampleToken,{letterId:sent.id,expectedVersion:2})).version,3);
  const actions=[...f.records.entries()].filter(([k])=>k.includes('/mailAudits/')).map(([,v])=>v.action).sort();
  assert.deepEqual(actions,['remove','restore','send']);
});

test('lifecycle rejects forged ids, imported letters and malformed envelopes',async()=>{
  const f=fixture();
  for(const bad of [{letterId:'historical-001',expectedVersion:1},
    {letterId:'a'.repeat(64),expectedVersion:0},{letterId:'a'.repeat(64)},
    {letterId:'a'.repeat(64),expectedVersion:1,senderUid:'x'}])
    await rejects(()=>f.service().cancel(sampleToken,bad),'invalid_mail_lifecycle_request',400);
  await rejects(()=>f.service().cancel(sampleToken,{letterId:'b'.repeat(64),expectedVersion:1}),
    'letter_not_found',404);
});

test('reading only counts when marked: markUnread removes the own receipt',async()=>{
  const f=fixture();
  asRole(f,'narrador');
  const toA=await f.service().send(sampleToken,req({originHouseId:null,recipientHouseId:'house-a'}));
  // O destinatário é outro uid: simula a sessão do jogador da Casa A.
  f.records.set(letterPath(toA.id),{...f.records.get(letterPath(toA.id)),senderUid:'gm-uid'});
  asRole(f,'jogador');
  await f.service().markRead(sampleToken,{source:'firebase-cloud',letterId:toA.id});
  const receipts=()=>[...f.records.keys()].filter(k=>k.includes('/mailReadReceipts/'));
  assert.equal(receipts().length,1);
  assert.deepEqual(await f.service().markUnread(sampleToken,{source:'firebase-cloud',letterId:toA.id}),
    {recorded:false,alreadyUnread:false});
  assert.equal(receipts().length,0);
  assert.equal((await f.service().markUnread(sampleToken,{source:'firebase-cloud',letterId:toA.id})).alreadyUnread,true);
  await rejects(()=>f.service().markUnread(sampleToken,{source:'firebase-cloud',letterId:toA.id,uid:'x'}),
    'invalid_receipt_request',400);
});

test('Narrator and player can toggle Sem ação (noAction) on delivered mail while Editor stays read-only',async()=>{
  const f=fixture();
  asRole(f,'narrador');
  const toA=await f.service().send(sampleToken,req({originHouseId:null,recipientHouseId:'house-a'}));
  f.records.set(letterPath(toA.id),{...f.records.get(letterPath(toA.id)),senderUid:'gm-uid'});
  // Narrador marca e desmarca Sem ação.
  const nOn=await f.service().setNoAction(sampleToken,{source:'firebase-cloud',letterId:toA.id,noAction:true});
  assert.equal(nOn.noAction,true);
  assert.equal(typeof nOn.noActionAt,'string');
  const nOff=await f.service().setNoAction(sampleToken,{source:'firebase-cloud',letterId:toA.id,noAction:false});
  assert.equal(nOff.noAction,false);
  assert.equal(nOff.noActionAt,null);
  // Jogador destinatário também pode marcar Sem ação.
  asRole(f,'jogador');
  const pOn=await f.service().setNoAction(sampleToken,{source:'firebase-cloud',letterId:toA.id,noAction:true});
  assert.equal(pOn.noAction,true);
  assert.equal(typeof pOn.noActionAt,'string');
  // Jogador remetente de uma conversa (para dispensar resposta recebida no fio) também pode marcar Sem ação na raiz.
  const fromA=await f.service().send(sampleToken,req({requestKey:'player-root-noact',originHouseId:'house-a',recipientKind:'narrator',recipientHouseId:null}));
  const pOwn=await f.service().setNoAction(sampleToken,{source:'firebase-cloud',letterId:fromA.id,noAction:true});
  assert.equal(pOwn.noAction,true);
  // Editor-Chefe é somente leitura e nunca pode marcar Sem ação.
  asRole(f,'editor');
  await rejects(()=>f.service().setNoAction(sampleToken,{source:'firebase-cloud',letterId:toA.id,noAction:true}),
    'editor_read_only',403);
  await rejects(()=>f.service().setNoAction(sampleToken,{source:'firebase-cloud',letterId:toA.id,noAction:'yes'}),
    'invalid_receipt_request',400);
});

test('Editor-Chefe reads and marks delivered mail but never writes',async()=>{
  const f=fixture();
  asRole(f,'narrador');
  const toA=await f.service().send(sampleToken,req({originHouseId:null,recipientHouseId:'house-a'}));
  f.records.set(letterPath(toA.id),{...f.records.get(letterPath(toA.id)),senderUid:'gm-uid'});
  asRole(f,'editor');
  const status=await f.service().status(sampleToken);
  assert.equal(status.canSend,false);
  const read=await f.service().markRead(sampleToken,{source:'firebase-cloud',letterId:toA.id});
  assert.equal(read.recorded,true);
  assert.equal((await f.service().markUnread(sampleToken,{source:'firebase-cloud',letterId:toA.id})).alreadyUnread,false);
  await rejects(()=>f.service().send(sampleToken,req({originHouseId:null})),'editor_read_only');
  await rejects(()=>f.service().reply(sampleToken,{requestKey:'reply-key_1234',letterId:toA.id,content:'x'}),'editor_read_only');
  await rejects(()=>f.service().cancel(sampleToken,{letterId:toA.id,expectedVersion:1}),'editor_read_only');
  await rejects(()=>f.service().edit(sampleToken,{letterId:toA.id,expectedVersion:1,subject:'a',content:'b'}),'editor_read_only');
  // Um Editor nunca pode carregar Casas.
  asRole(f,'editor',{memberHouseIds:['house-a']});
  await rejects(()=>f.service().markRead(sampleToken,{source:'firebase-cloud',letterId:toA.id}),'access_denied');
  // Excluída deixa de ser legível também para o Editor.
  asRole(f,'narrador');
  await f.service().cancel(sampleToken,{letterId:toA.id,expectedVersion:1});
  asRole(f,'editor');
  await rejects(()=>f.service().markRead(sampleToken,{source:'firebase-cloud',letterId:toA.id}),'access_denied');
});

/* ---- Rascunhos, entrega programada, assinatura e vínculos ---- */
test('drafts stay with the author until scheduled; scheduled letters deliver when the week opens',async()=>{
  const f=fixture();
  const d=await f.service().send(sampleToken,req({draft:true}));
  assert.equal(d.state,'draft');assert.equal(d.deliveryRound,null);
  const row=()=>f.records.get(letterPath(d.id));
  assert.equal(row().deliveredAt,null);
  // Rascunho pode ser editado com vínculos e descartado a qualquer momento.
  await f.service().edit(sampleToken,{letterId:d.id,expectedVersion:1,subject:'Plano',content:'Texto',
    courtMemberId:'court-1',courtAssignment:'executor',unitId:'unit-1'});
  assert.equal(row().courtMemberId,'court-1');
  const s=await f.service().schedule(sampleToken,{letterId:d.id,expectedVersion:2,deliveryRound:4});
  assert.deepEqual(s,{state:'scheduled',deliveryRound:4,version:3});
  // Destinatário ainda não pode responder nem marcar leitura.
  await rejects(()=>f.service().schedule(sampleToken,{letterId:d.id,expectedVersion:3,deliveryRound:4}),'not_a_draft',409);
  // Programada continua editável e cancelável pelo autor até a entrega.
  await f.service().edit(sampleToken,{letterId:d.id,expectedVersion:3,subject:'Plano final',content:'Texto final'});
  openRound(f,4);
  // Entregue com a Semana 4 aberta: segue editável pela regra da semana aberta.
  const after=await f.service().edit(sampleToken,{letterId:d.id,expectedVersion:4,subject:'Plano final',content:'Texto final!'});
  assert.equal(after.edited,true);
  openRound(f,5);
  await rejects(()=>f.service().cancel(sampleToken,{letterId:d.id,expectedVersion:5}),'mail_week_closed',409);
});

test('players schedule at most one week ahead and never into the past; Narrator up to eight',async()=>{
  const f=fixture();
  await rejects(()=>f.service().send(sampleToken,req({deliveryRound:5})),'invalid_delivery_round',400);
  await rejects(()=>f.service().send(sampleToken,req({deliveryRound:2,requestKey:'past-round-key'})),'invalid_delivery_round',400);
  const next=await f.service().send(sampleToken,req({deliveryRound:4,requestKey:'next-round-key'}));
  assert.equal(next.state,'scheduled');
  asRole(f,'narrador');
  const far=await f.service().send(sampleToken,req({originHouseId:null,deliveryRound:11,requestKey:'narrator-far-key'}));
  assert.deepEqual([far.state,far.deliveryRound],['scheduled',11]);
  const now=await f.service().send(sampleToken,req({originHouseId:null,deliveryRound:3,requestKey:'narrator-now-key',signedBy:'Vetrus, Intendente'}));
  assert.equal(now.state,'delivered');
  assert.equal(f.records.get(letterPath(now.id)).signedBy,'Vetrus, Intendente');
});

test('signature is Narrator-only; court and unit links are player-House-only',async()=>{
  const f=fixture();
  await rejects(()=>f.service().send(sampleToken,req({signedBy:'NPC'})),'signature_not_allowed',400);
  const linked=await f.service().send(sampleToken,req({courtMemberId:'c1',courtAssignment:'order_recipient',unitId:'u1',requestKey:'linked-key-01'}));
  const row=f.records.get(letterPath(linked.id));
  assert.deepEqual([row.courtMemberId,row.courtAssignment,row.unitId],['c1','order_recipient','u1']);
  asRole(f,'narrador');
  await rejects(()=>f.service().send(sampleToken,req({originHouseId:null,unitId:'u1',requestKey:'narrator-link-key'})),'links_not_allowed',400);
  await rejects(()=>f.service().send(sampleToken,req({originHouseId:null,courtMemberId:'c1',requestKey:'narrator-bad-key'})),'invalid_mail_request',400);
});

function representationFixture(){
 const f=fixture('narrador');
 const root='campaignCloudRuntime/'+snapshot;
 const runtime=f.records.get(root);
 f.records.set(root,{...runtime,representationReadApproved:true,
   representationWriteApproved:true});
 f.records.set('migrationDomainStage/'+snapshot+'/access/player-2',{
   userId:'player-2',profile:'jogador',active:true,
   requirePasswordChange:false,admin:false,
   playerId:'player-source-2',
   memberHouseIds:['house-a'],editHouseIds:['house-a'],
 });
 f.records.set(root+'/representationSessions/player-1',{
   actorUid:'player-1',representedUid:'player-2',playerId:'player-source-2',
   nonce:'33333333-3333-4333-8333-333333333333',
   startedAt:new Date().toISOString(),
   expiresAt:new Date(Date.now()+30*60_000).toISOString(),
   sourceSnapshotId:snapshot,
 });
 return {...f,represented:()=>f.service({
   env:{CORMYR_FIREBASE_REPRESENTATION_ENABLED:'true'},
 })};
}

test('Representação Cloud: o Narrador assina auditoria mas o jogador é o autor',async()=>{
 const f=representationFixture(),svc=f.represented();
 const result=await svc.sendRepresented(sampleToken,req());
 const base='campaignCloudRuntime/'+snapshot;
 assert.equal(result.duplicate,false);
 const letter=f.records.get(base+'/letters/'+result.id);
 assert.equal(letter.senderUid,'player-2');
 assert.equal(letter.senderPlayerId,'player-source-2');
 assert.equal(letter.administrativeActorUid,'player-1');
 const audit=f.records.get(base+'/mailAudits/'+result.id);
 assert.equal(audit.actorUid,'player-1');
 assert.equal(audit.representedUid,'player-2');
 assert.equal([...f.records].filter(([p])=>p.includes('/representationAudits/')).length,1);
 const duplicate=await svc.sendRepresented(sampleToken,req());
 assert.equal(duplicate.id,result.id);
 assert.equal(duplicate.duplicate,true);
 assert.equal([...f.records].filter(([p])=>p.includes('/representationAudits/')).length,1);
 const cancelled=await svc.cancelRepresented(sampleToken,{
  letterId:result.id,expectedVersion:1,
 });
 assert.equal(cancelled.removed,true);
 assert.equal(f.records.get(base+'/letters/'+result.id).administrativeActorUid,'player-1');
 assert.equal([...f.records].filter(([p])=>p.includes('/representationAudits/')).length,2);
});

test('Representação Cloud: responde às missivas autorizadas, sem token do jogador',async()=>{
 const f=representationFixture(),svc=f.represented();
 const incoming=await f.service().send(sampleToken,req({
  requestKey:'narrator-letter-1234',originHouseId:null,
  recipientKind:'house',recipientHouseId:'house-a',
 }));
 await rejects(()=>svc.cancelRepresented(sampleToken,{
  letterId:incoming.id,expectedVersion:1,
 }),'cancel_not_allowed');
 const response=await svc.replyRepresented(sampleToken,{
  letterId:incoming.id,requestKey:'represented-reply-12',
  content:'Resposta legitimamente autorizada',
  expectedCampaignDate:'1522-01-10',
 });
 const letter=f.records.get('campaignCloudRuntime/'+snapshot+'/letters/'+response.id);
 assert.equal(letter.senderUid,'player-2');
 assert.equal(letter.administrativeActorUid,'player-1');
 assert.equal(letter.replyToId,incoming.id);
 assert.equal(letter.originHouseId,'house-a');
 assert.equal(letter.recipientKind,'narrator');
 assert.equal(letter.recipientHouseId,null);
});

test('Representação Cloud: gates, expiração e revogação negam toda escrita',async()=>{
 const f=representationFixture(),root='campaignCloudRuntime/'+snapshot;
 const runtime=f.records.get(root),session=root+'/representationSessions/player-1';
 const access='migrationDomainStage/'+snapshot+'/access/player-2';
 const originalAccess=f.records.get(access),originalSession=f.records.get(session);
 const svc=f.represented();
 for(const field of ['representationReadApproved','representationWriteApproved']){
  f.records.set(root,{...runtime,[field]:false});
  await rejects(()=>svc.sendRepresented(sampleToken,req()),'representation_write_not_approved',503);
 }
 f.records.set(root,runtime);
 f.records.set(session,{...originalSession,expiresAt:'2020-01-01T00:00:00Z'});
 await rejects(()=>svc.sendRepresented(sampleToken,req()),'representation_expired');
 f.records.set(session,originalSession);
 f.records.set(access,{...originalAccess,active:false});
 await rejects(()=>svc.sendRepresented(sampleToken,req()),'access_denied');
 f.records.set(access,originalAccess);
 const noFlag=f.service({env:{}});
 await rejects(()=>noFlag.sendRepresented(sampleToken,req()),'representation_disabled',501);
 assert.equal([...f.records].filter(([p])=>p.includes('/letters/')).length,0);
});


test('A current House author replies to imported delivered letter without changing migration documents',async()=>{
 const f=fixture();
 const id='historic-to-house';
 const path='migrationDomainStage/'+snapshot+'/letters/'+h('letter:'+id);
 f.records.set(path,{sourceId:id,senderUid:'narrator-source',
  senderPlayerId:null,recipientKind:'house',recipientHouseId:'house-a',
  recipientPlayerId:null,originHouseId:null,publicationState:'delivered',
  deletedAt:null,letterKind:'reservada',subject:'Carta importada',content:'Texto intacto'});
 const before=structuredClone(f.records.get(path));
 const r=await f.service().reply(sampleToken,{
  requestKey:'legacy-house-reply-001',letterId:id,
  content:'Resposta oficial',expectedCampaignDate:'1522-01-10',
 });
 const written=f.records.get('campaignCloudRuntime/'+snapshot+'/letters/'+r.id);
 assert.equal(written.threadRootId,id);
 assert.equal(written.replyToId,id);
 assert.equal(written.originHouseId,'house-a');
 assert.equal(written.recipientKind,'narrator');
 assert.equal(written.campaignDate,'1522-01-10');
 assert.deepEqual(f.records.get(path),before);
 await rejects(()=>f.service().reply(sampleToken,{
  requestKey:'forged-reply-target',letterId:id,content:'x',
  recipientHouseId:'house-b',
 }),'invalid_reply_request',400);
});

test('House cannot reply to a foreign archived letter or choose destination',async()=>{
 const f=fixture();
 const id='only-other-house';
 const path='migrationDomainStage/'+snapshot+'/letters/'+h('letter:'+id);
 f.records.set(path,{sourceId:id,senderUid:'narrator-source',
  recipientKind:'house',recipientHouseId:'house-b',recipientPlayerId:null,
  originHouseId:null,publicationState:'delivered',deletedAt:null,
  subject:'Privado',content:'Segredo'});
 await rejects(()=>f.service().reply(sampleToken,{
  requestKey:'unauthorized-legacy-01',letterId:id,content:'Indevido',
 }),'reply_not_authorized',403);
 assert.equal([...f.records.keys()].some(x=>x.includes('letters/')&&
   x.startsWith('campaignCloudRuntime/')),false);
});

test('Imported letter to a named person uses that persons House and current editing grant',async()=>{
 const f=fixture(),id='historic-to-person';
 const path='migrationDomainStage/'+snapshot+'/letters/'+h('letter:'+id);
 f.records.set(path,{sourceId:id,senderUid:'narrator-source',
  recipientKind:'player',recipientHouseId:null,recipientPlayerId:'legacy-person',
  originHouseId:null,publicationState:'delivered',deletedAt:null,
  subject:'Carta ao governante',content:'Conteúdo'});
 f.records.set('migrationDomainStage/'+snapshot+'/players/'+h('player:legacy-person'),{
  id:'legacy-person',rosterHouseId:'house-a',
 });
 const r=await f.service().reply(sampleToken,{
  requestKey:'legacy-person-answer-01',letterId:id,content:'Casa responde',
 });
 assert.equal(f.records.get('campaignCloudRuntime/'+snapshot+'/letters/'+r.id).originHouseId,'house-a');
});

test('Narrator can answer a historical reply, preserving its archived parent and root',async()=>{
 const f=fixture('narrador'),id='legacy-archive-root',replyId='legacy-reply-01';
 const path='migrationDomainStage/'+snapshot+'/letters/'+h('letter:'+id);
 f.records.set(path,{sourceId:id,senderUid:'player-1',
  recipientKind:'house',recipientHouseId:'house-a',recipientPlayerId:null,
  originHouseId:null,publicationState:'delivered',deletedAt:null,
  subject:'Carta geral da Mesa',content:'Raiz'});
 const hist='migrationMailHistoryStage/'+snapshot;
 f.records.set(hist,{status:'complete',private:true});
 f.records.set(hist+'/replies/'+h('reply:'+replyId),{
  sourceId:replyId,letterId:h('letter:'+id),authorUid:'other-author',
  recipientUid:'player-1',publicationState:'delivered',deletedAt:null,
  content:'Retorno da Casa'});
 const before=structuredClone(f.records.get(hist+'/replies/'+h('reply:'+replyId)));
 const r=await f.service().reply(sampleToken,{
  requestKey:'reply-to-legacy-reply',letterId:id,replyId,content:'Resposta no fio',
 });
 const sent=f.records.get('campaignCloudRuntime/'+snapshot+'/letters/'+r.id);
 assert.equal(sent.replyToId,replyId);
 assert.equal(sent.threadRootId,id);
 assert.equal(sent.recipientHouseId,'house-a');
 assert.equal(sent.originHouseId,null);
 assert.deepEqual(f.records.get(hist+'/replies/'+h('reply:'+replyId)),before);
 await rejects(()=>f.service().reply(sampleToken,{
  requestKey:'forged-historical-id',letterId:id,replyId:'not-the-reply',
  content:'x',
 }),'reply_not_authorized',403);
});

test('Narrator replies to the House after a legacy general broadcast was answered in a closed week',async()=>{
 const gm=fixture('narrador'),id='cavaleiro-bandido',replyId='historical-ashkar-response';
 const path='migrationDomainStage/'+snapshot+'/letters/'+h('letter:'+id);
 gm.records.set(path,{
  sourceId:id,senderUid:'player-1',
  recipientKind:'narrator',recipientHouseId:null,recipientPlayerId:null,
  originHouseId:null,letterKind:'geral',
  publicationState:'delivered',deletedAt:null,
  subject:'Cavaleiro Bandido',content:'Relato do narrador da Semana 2',
 });
 const previous=structuredClone(gm.records.get(path));
 const history='migrationMailHistoryStage/'+snapshot;
 const responsePath=history+'/replies/'+h('reply:'+replyId);
 gm.records.set(history,{status:'complete',private:true});
 gm.records.set(responsePath,{
  sourceId:replyId,letterId:h('letter:'+id),
  authorUid:'historical-ashkar-player',recipientUid:'player-1',
  publicationState:'delivered',deletedAt:null,
  content:'Dois soldados irão ao amanhecer',
 });
 gm.records.set('migrationDomainStage/'+snapshot+'/access/historical-ashkar-player',{
  userId:'historical-ashkar-player',profile:'jogador',
  editHouseIds:['house-a'],memberHouseIds:['house-a'],
 });
 const prevResponse=structuredClone(gm.records.get(responsePath));
 const sent=await gm.service().reply(sampleToken,{
  requestKey:'reply-cavaleiro-bandido-3',letterId:id,
  replyId,content:'Ordem recebida. Prossigam na Semana 3.',
 });
 const created=gm.records.get('campaignCloudRuntime/'+snapshot+'/letters/'+sent.id);
 assert.equal(created.originHouseId,null);
 assert.equal(created.recipientHouseId,'house-a');
 assert.equal(created.recipientKind,'house');
 assert.equal(created.replyToId,replyId);
 assert.equal(created.threadRootId,id);
 assert.equal(created.creationRound,3);
 assert.deepEqual(gm.records.get(path),previous);
 assert.deepEqual(gm.records.get(responsePath),prevResponse);
});
test('Legacy broadcast reply rejects a forged or ambiguous responding House',async()=>{
 const gm=fixture('narrador'),id='cavaleiro-bandido-no-house',replyId='historical-ambiguous';
 gm.records.set('migrationDomainStage/'+snapshot+'/letters/'+h('letter:'+id),{
  sourceId:id,senderUid:'player-1',recipientKind:'narrator',
  recipientHouseId:null,recipientPlayerId:null,originHouseId:null,
  letterKind:'geral',publicationState:'delivered',deletedAt:null,
  subject:'Cavaleiro Bandido',content:'Relato',
 });
 const history='migrationMailHistoryStage/'+snapshot;
 gm.records.set(history,{status:'complete',private:true});
 gm.records.set(history+'/replies/'+h('reply:'+replyId),{
  sourceId:replyId,letterId:h('letter:'+id),authorUid:'unknown-player',
  recipientUid:'player-1',publicationState:'delivered',deletedAt:null,
  content:'Resposta sem Casa autenticada',
 });
 const run=()=>gm.service().reply(sampleToken,{
  requestKey:'no-house-legacy',letterId:id,replyId,content:'Teste',
 });
 await rejects(run,'reply_house_unverified',409);
 gm.records.set('migrationDomainStage/'+snapshot+'/access/unknown-player',{
  userId:'unknown-player',profile:'jogador',
  editHouseIds:['house-a','house-b'],memberHouseIds:['house-a','house-b'],
 });
 await rejects(run,'reply_house_unverified',409);
 assert.equal([...gm.records.keys()].some(x=>x.startsWith(
  'campaignCloudRuntime/'+snapshot+'/letters/')),false);
});

test('House answers a legacy Narrator reply to its originally addressed letter',async()=>{
 const f=fixture(),id='root-house-to-narrator',replyId='reply-from-narrator';
 const path='migrationDomainStage/'+snapshot+'/letters/'+h('letter:'+id);
 f.records.set(path,{sourceId:id,senderUid:'historical-house-author',
  recipientKind:'narrator',recipientHouseId:null,recipientPlayerId:null,
  originHouseId:'house-a',publicationState:'delivered',deletedAt:null,
  subject:'Pedido da Casa',content:'Resposta pendente'});
 const hist='migrationMailHistoryStage/'+snapshot;
 f.records.set(hist,{status:'complete',private:true});
 f.records.set(hist+'/replies/'+h('reply:'+replyId),{
  sourceId:replyId,letterId:h('letter:'+id),authorUid:'historical-narrator',
  recipientUid:'player-1',publicationState:'delivered',
  deletedAt:null,content:'Ordem do Narrador',
 });
 const r=await f.service().reply(sampleToken,{
  requestKey:'house-followup-on-historical-01',letterId:id,
  replyId,content:'Resposta da Casa em aberto',
 });
 const cloud=f.records.get('campaignCloudRuntime/'+snapshot+'/letters/'+r.id);
 assert.equal(cloud.originHouseId,'house-a');
 assert.equal(cloud.recipientKind,'narrator');
 assert.equal(cloud.threadRootId,id);
 assert.equal(cloud.replyToId,replyId);
 await rejects(()=>f.service().reply(sampleToken,{
  requestKey:'house-historical-forged-id',letterId:id,
  replyId:'reply-from-another-thread',content:'Outra Casa',
 }),'reply_not_authorized',403);
});

test('Only Narrator moderates and restores imported letters via operational markers',async()=>{
 const gm=fixture('narrador'),id='legacy-for-moderation';
 const path='migrationDomainStage/'+snapshot+'/letters/'+h('letter:'+id);
 const row={sourceId:id,senderUid:'other-author',publicationState:'delivered',
  deletedAt:null,recipientKind:'house',recipientHouseId:'house-a',subject:'Importada',content:'Intacta'};
 gm.records.set(path,row);
 const before=structuredClone(gm.records.get(path));
 const removed=await gm.service().moderateImported(sampleToken,{letterId:id,action:'remove'});
 assert.equal(removed.removalKind,'excluida');
 const markerPath='campaignCloudRuntime/'+snapshot+'/legacyMailModeration/'+h('legacy-mail:'+id);
 assert.equal(typeof gm.records.get(markerPath).deletedAt,'string');
 await rejects(()=>gm.service().reply(sampleToken,{
  letterId:id,requestKey:'reply-to-removed-01',content:'Texto',
 }),'reply_not_authorized',403);
 const restored=await gm.service().moderateImported(sampleToken,{letterId:id,action:'restore'});
 assert.equal(restored.restored,true);
 assert.equal(gm.records.get(markerPath).deletedAt,null);
 assert.deepEqual(gm.records.get(path),before);
 const player=fixture('jogador');player.records.set(path,row);
 await rejects(()=>player.service().moderateImported(sampleToken,{
  letterId:id,action:'remove',
 }),'moderation_not_allowed',403);
});

test('Narrator delivers scheduled Week 4 letters immediately into open Week 3; non-Narrator denied',async()=>{
 const f=fixture();
 const pSched=await f.service().send(sampleToken,req({deliveryRound:4,requestKey:'player-sched-w4-1'}));
 assert.equal(pSched.state,'scheduled');
 await rejects(()=>f.service().deliverScheduled(sampleToken,{letterIds:[pSched.id]}),'access_denied',403);
 asRole(f,'editor');
 await rejects(()=>f.service().deliverScheduled(sampleToken,{letterIds:[pSched.id]}),'access_denied',403);
 asRole(f,'narrador');
 const gmSched=await f.service().send(sampleToken,req({originHouseId:null,recipientHouseId:'house-a',deliveryRound:4,requestKey:'gm-sched-w4-1'}));
 assert.equal(gmSched.state,'scheduled');
 const gmAlready=await f.service().send(sampleToken,req({originHouseId:null,recipientHouseId:'house-a',deliveryRound:3,requestKey:'gm-deliv-w3-1'}));
 assert.equal(gmAlready.state,'delivered');
 const res=await f.service().deliverScheduled(sampleToken,{letterIds:[pSched.id,gmSched.id,gmAlready.id]});
 assert.equal(res.deliveryRound,3);
 assert.deepEqual(res.deliveredIds,[pSched.id,gmSched.id]);
 for(const id of [pSched.id,gmSched.id]){
  const doc=f.records.get(letterPath(id));
  assert.equal(doc.publicationState,'delivered');
  assert.equal(doc.deliveryRound,3);
  assert.equal(typeof doc.deliveredAt,'string');
  assert.equal(doc.version,2);
 }
});

test('Imported scheduled letters deliver lazily when Hub opens their week (read + reply)',async()=>{
 const f=fixture(); // openRound = 3
 const id3='imported-sched-w3',id4='imported-sched-w4';
 const p3='migrationDomainStage/'+snapshot+'/letters/'+h('letter:'+id3);
 const p4='migrationDomainStage/'+snapshot+'/letters/'+h('letter:'+id4);
 f.records.set(p3,{sourceId:id3,senderUid:'narrator-source',senderPlayerId:null,
  recipientKind:'house',recipientHouseId:'house-a',recipientPlayerId:null,originHouseId:null,
  publicationState:'scheduled',deliveryRound:3,createdAt:'2026-11-10T10:00:00Z',deliveredAt:null,
  deletedAt:null,letterKind:'reservada',subject:'Carta S3',content:'Chega na S3'});
 f.records.set(p4,{sourceId:id4,senderUid:'narrator-source',senderPlayerId:null,
  recipientKind:'house',recipientHouseId:'house-a',recipientPlayerId:null,originHouseId:null,
  publicationState:'scheduled',deliveryRound:4,createdAt:'2026-11-10T10:00:00Z',deliveredAt:null,
  deletedAt:null,letterKind:'reservada',subject:'Carta S4',content:'Chega na S4'});
 // Semana 3 aberta: carta S3 pode ser lida e respondida; S4 segue bloqueada.
 const ack=await f.service().markRead(sampleToken,{source:'imported',letterId:id3});
 assert.equal(ack.recorded,true);
 const rep=await f.service().reply(sampleToken,{requestKey:'reply-imported-s3-01',letterId:id3,content:'Recebido na S3'});
 assert.equal(rep.state,'delivered');
 await rejects(()=>f.service().markRead(sampleToken,{source:'imported',letterId:id4}),'access_denied',403);
 await rejects(()=>f.service().reply(sampleToken,{requestKey:'reply-imported-s4-01',letterId:id4,content:'Cedo demais'}),'reply_not_authorized',403);
});

test('actions sent to narrator always cost priority; drafts, diplomacy and neglecting received letters are free',async()=>{
 const f=fixture(),service=f.service(),root='campaignCloudRuntime/'+snapshot;
 const house='migrationDomainStage/'+snapshot+'/houses/'+h('house:house-a');
 f.records.set(house,{...f.records.get(house),region:'Dragon Coast'});
 f.records.set(root,{...f.records.get(root),missiveActionEconomyEnabled:true,missivePriorityLimits:{'1':2,'2':3}});
 const direct=req({recipientKind:'narrator',recipientHouseId:null});
 const free=await service.send(sampleToken,req({requestKey:'diplomacy-free-1'}));
 assert.equal(f.records.get(root+'/letters/'+free.id).actionPriority,undefined);
 const counter=root+'/mailPriorityRoundCounts/'+h('mail-priority:player-1:3:1');
 const draft=await service.send(sampleToken,{...direct,requestKey:'draft-priority-1',draft:true});
 assert.equal(f.records.has(counter),false);
 const sent=await service.send(sampleToken,direct);
 assert.equal(f.records.get(root+'/letters/'+sent.id).actionPriority,'alta');
 assert.equal((await service.send(sampleToken,direct)).id,sent.id);
 assert.equal(f.records.get(counter).count,1);
 const parent=h('narrator-priority-parent');
 f.records.set(root+'/letters/'+parent,{id:parent,source:'firebase-cloud',sourceSnapshotId:snapshot,
  publicationState:'delivered',deletedAt:null,senderUid:'narrator',originHouseId:null,
  recipientKind:'house',recipientHouseId:'house-a',recipientPlayerId:null,subject:'Pedido',content:'Ordem'});
 await service.setNoAction(sampleToken,{source:'firebase-cloud',letterId:parent,noAction:true,priorityTarget:parent});
 assert.equal(f.records.get(counter).count,1);
 await service.setNoAction(sampleToken,{source:'firebase-cloud',letterId:parent,noAction:false,priorityTarget:parent});
 await service.setNoAction(sampleToken,{source:'firebase-cloud',letterId:parent,noAction:false,priorityTarget:parent});
 assert.equal(f.records.get(counter).count,2);
 const reply=await service.reply(sampleToken,{requestKey:'priority-reply-1',letterId:parent,content:'Resposta',actionPriority:'ignorado'});
 assert.equal(f.records.get(root+'/letters/'+reply.id).actionPriority,'alta');
 assert.equal(f.records.get(counter).count,2);
 await rejects(()=>service.reply(sampleToken,{requestKey:'priority-reply-2',letterId:parent,content:'Outra',actionPriority:'ignorado'}),'mail_priority_limit',429);
 await rejects(()=>service.send(sampleToken,{...direct,requestKey:'priority-over-limit',actionPriority:'ignorado'}),'mail_priority_limit',429);
 await rejects(()=>service.schedule(sampleToken,{letterId:draft.id,expectedVersion:1,deliveryRound:3,actionPriority:'ignorado'}),'mail_priority_limit',429);
 // New week, independent allowance; legacy negligent send still becomes priority.
 f.records.set(root,{...f.records.get(root),openRound:4});
 const gate='campaignMailRuntime/'+snapshot;
 f.records.set(gate,{...f.records.get(gate),openRound:4});
 const fresh=await service.send(sampleToken,{...direct,requestKey:'new-week-priority-1',actionPriority:'ignorado'});
 assert.equal(f.records.get(root+'/letters/'+fresh.id).actionPriority,'alta');
 assert.equal(f.records.get(root+'/mailPriorityRoundCounts/'+h('mail-priority:player-1:4:1')).count,1);
});
test('group budgets are independent and narrator sends are exempt',async()=>{
 const f=fixture(),root='campaignCloudRuntime/'+snapshot;
 const house='migrationDomainStage/'+snapshot+'/houses/'+h('house:house-a');
 f.records.set(house,{...f.records.get(house),region:'Horselands'});
 f.records.set(root,{...f.records.get(root),missiveActionEconomyEnabled:true,missivePriorityLimits:{'1':0,'2':1}});
 const direct=req({recipientKind:'narrator',recipientHouseId:null,actionPriority:'alta'});
 await f.service().send(sampleToken,direct);
 assert.equal(f.records.get(root+'/mailPriorityRoundCounts/'+h('mail-priority:player-1:3:2')).count,1);
 const narrator=fixture('narrador');
 narrator.records.set(root,{...narrator.records.get(root),missiveActionEconomyEnabled:true,missivePriorityLimits:{'1':0,'2':0}});
 await narrator.service().send(sampleToken,req({originHouseId:null,recipientHouseId:'house-a'}));
 assert.equal([...narrator.records.keys()].some(k=>k.includes('/mailPriorityRoundCounts/')),false);
});

test('weekly decision history, action cancellation, restoration and current configuration',async()=>{
 const f=fixture(),service=f.service(),root='campaignCloudRuntime/'+snapshot;
 const house='migrationDomainStage/'+snapshot+'/houses/'+h('house:house-a');
 f.records.set(house,{...f.records.get(house),region:'Dragon Coast'});
 f.records.set(root,{...f.records.get(root),missiveActionEconomyEnabled:true,missivePriorityLimits:{'1':3,'2':4}});
 const parent=h('weekly-decision-parent');
 f.records.set(root+'/letters/'+parent,{id:parent,source:'firebase-cloud',sourceSnapshotId:snapshot,
  publicationState:'delivered',deletedAt:null,senderUid:'narrator',originHouseId:null,
  recipientKind:'house',recipientHouseId:'house-a',recipientPlayerId:null,subject:'Pedido',content:'Ordem'});
 const mark=(noAction)=>service.setNoAction(sampleToken,{source:'firebase-cloud',letterId:parent,noAction,priorityTarget:parent});
 const counter=round=>root+'/mailPriorityRoundCounts/'+h('mail-priority:player-1:'+round+':1');
 const history=root+'/mailActionDecisions/'+h('mail-decision:player-1:'+parent);
 await mark(true);
 assert.equal(f.records.get(history).history['3'].state,'negligenciada');
 assert.equal(f.records.has(counter(3)),false);
 const gate='campaignMailRuntime/'+snapshot;
 f.records.set(root,{...f.records.get(root),openRound:4});
 f.records.set(gate,{...f.records.get(gate),openRound:4});
 await mark(false);
 assert.equal(f.records.get(counter(4)).count,1);
 assert.equal(f.records.get(history).history['3'].state,'negligenciada');
 assert.equal(f.records.get(history).history['4'].state,'prioritaria');
 await mark(true);
 assert.equal(f.records.get(counter(4)).count,0);
 await mark(false);
 const reply=await service.reply(sampleToken,{requestKey:'weekly-priority-reply',letterId:parent,content:'Agora resolvo'});
 assert.equal(f.records.get(counter(4)).count,1);
 await service.cancel(sampleToken,{letterId:reply.id,expectedVersion:1});
 assert.equal(f.records.get(counter(4)).count,0);
 assert.equal(f.records.get(history).history['4'].state,'pendente');
 await service.cancel(sampleToken,{letterId:reply.id,expectedVersion:1});
 assert.equal(f.records.get(counter(4)).count,0);
 await service.restore(sampleToken,{letterId:reply.id,expectedVersion:2});
 assert.equal(f.records.get(counter(4)).count,1);
 assert.equal(f.records.get(history).history['4'].state,'prioritaria');
 const direct=await service.send(sampleToken,req({requestKey:'weekly-direct-action',recipientKind:'narrator',recipientHouseId:null}));
 assert.equal(f.records.get(counter(4)).count,2);
 await service.cancel(sampleToken,{letterId:direct.id,expectedVersion:1});
 assert.equal(f.records.get(counter(4)).count,1);
 f.records.set(root,{...f.records.get(root),missivePriorityLimits:{'1':1,'2':4}});
 await rejects(()=>service.restore(sampleToken,{letterId:direct.id,expectedVersion:2}),'mail_priority_limit',429);
 f.records.set(root,{...f.records.get(root),missivePriorityLimits:{'1':2,'2':4}});
 await service.restore(sampleToken,{letterId:direct.id,expectedVersion:2});
 assert.equal(f.records.get(counter(4)).count,2);
});
test('narrator can continue a delivered individual thread without a player response',async()=>{
 const f=fixture('narrador'),service=f.service();
 const sent=await service.send(sampleToken,req({originHouseId:null,recipientHouseId:'house-a'}));
 const follow=await service.reply(sampleToken,{requestKey:'narrator-follow-up',letterId:sent.id,content:'A situação se agravou'});
 const row=f.records.get('campaignCloudRuntime/'+snapshot+'/letters/'+follow.id);
 assert.equal(row.threadRootId,sent.id);
 assert.equal(row.recipientHouseId,'house-a');
 assert.equal(row.originHouseId,null);
});

test('draft from a closed week can be edited and delivered in the current week with its action charged once',async()=>{
 const f=fixture(),service=f.service(),root='campaignCloudRuntime/'+snapshot;
 const house='migrationDomainStage/'+snapshot+'/houses/'+h('house:house-a');
 f.records.set(house,{...f.records.get(house),region:'Dragon Coast'});
 f.records.set(root,{...f.records.get(root),missiveActionEconomyEnabled:true,missivePriorityLimits:{'1':2,'2':2}});
 const draft=await service.send(sampleToken,req({requestKey:'older-draft-action',recipientKind:'narrator',recipientHouseId:null,draft:true,deliveryRound:3}));
 const counter3=root+'/mailPriorityRoundCounts/'+h('mail-priority:player-1:3:1');
 assert.equal(f.records.has(counter3),false);
 const gate='campaignMailRuntime/'+snapshot;
 f.records.set(root,{...f.records.get(root),openRound:4});
 f.records.set(gate,{...f.records.get(gate),openRound:4});
 await service.edit(sampleToken,{letterId:draft.id,expectedVersion:1,subject:'Ação revisada',content:'Texto atualizado'});
 const scheduled=await service.schedule(sampleToken,{letterId:draft.id,expectedVersion:2,deliveryRound:4});
 assert.equal(scheduled.state,'delivered');
 assert.equal(scheduled.deliveryRound,4);
 const counter4=root+'/mailPriorityRoundCounts/'+h('mail-priority:player-1:4:1');
 assert.equal(f.records.get(counter4).count,1);
 await service.cancel(sampleToken,{letterId:draft.id,expectedVersion:3});
 assert.equal(f.records.get(counter4).count,0);
 assert.equal(f.records.has(counter3),false);
});

test('draft from a previous week can be published using only the current allowance',async()=>{
 const f=fixture(),service=f.service(),root='campaignCloudRuntime/'+snapshot;
 const house='migrationDomainStage/'+snapshot+'/houses/'+h('house:house-a');
 f.records.set(house,{...f.records.get(house),region:'Dragon Coast'});
 f.records.set(root,{...f.records.get(root),missiveActionEconomyEnabled:true,missivePriorityLimits:{'1':1,'2':1}});
 const draft=await service.send(sampleToken,req({requestKey:'draft-cross-week',recipientKind:'narrator',recipientHouseId:null,draft:true}));
 const gate='campaignMailRuntime/'+snapshot;
 f.records.set(root,{...f.records.get(root),openRound:4});
 f.records.set(gate,{...f.records.get(gate),openRound:4});
 await service.schedule(sampleToken,{letterId:draft.id,expectedVersion:1,deliveryRound:3});
 assert.equal(f.records.get(root+'/letters/'+draft.id).deliveryRound,4);
 assert.equal(f.records.get(root+'/mailPriorityRoundCounts/'+h('mail-priority:player-1:4:1')).count,1);
 assert.equal(f.records.has(root+'/mailPriorityRoundCounts/'+h('mail-priority:player-1:3:1')),false);
});
test('multiple executions of one topic survive cancellation of one reply',async()=>{
 const f=fixture(),service=f.service(),root='campaignCloudRuntime/'+snapshot;
 const house='migrationDomainStage/'+snapshot+'/houses/'+h('house:house-a');
 f.records.set(house,{...f.records.get(house),region:'Dragon Coast'});
 f.records.set(root,{...f.records.get(root),missiveActionEconomyEnabled:true,missivePriorityLimits:{'1':3,'2':3}});
 const parent=h('multiple-executions-parent');
 f.records.set(root+'/letters/'+parent,{id:parent,source:'firebase-cloud',sourceSnapshotId:snapshot,
  publicationState:'delivered',deletedAt:null,senderUid:'narrator',originHouseId:null,
  recipientKind:'house',recipientHouseId:'house-a',recipientPlayerId:null,subject:'Pedido',content:'Ordem'});
 const mark=(noAction)=>service.setNoAction(sampleToken,{source:'firebase-cloud',letterId:parent,noAction,priorityTarget:parent});
 const counter=root+'/mailPriorityRoundCounts/'+h('mail-priority:player-1:3:1');
 await mark(false);
 assert.equal(f.records.get(counter).reserved,1);
 const first=await service.reply(sampleToken,{requestKey:'first-execution-reply',letterId:parent,content:'Primeira resposta'});
 assert.equal(f.records.get(counter).reserved,0);
 const second=await service.reply(sampleToken,{requestKey:'second-execution-reply',letterId:parent,content:'Complemento'});
 assert.equal(f.records.get(counter).count,2);
 await rejects(()=>mark(true),'priority_already_executed',409);
 await service.cancel(sampleToken,{letterId:second.id,expectedVersion:1});
 const history=f.records.get(root+'/mailActionDecisions/'+h('mail-decision:player-1:'+parent)).history['3'];
 assert.equal(history.state,'prioritaria');assert.equal(history.replyId,first.id);
 assert.equal(f.records.get(counter).count,1);
});

test('a reserved priority can be released after a narrator follow-up, without charging or changing the new message',async()=>{
 const f=fixture(),service=f.service(),root='campaignCloudRuntime/'+snapshot;
 const house='migrationDomainStage/'+snapshot+'/houses/'+h('house:house-a');
 f.records.set(house,{...f.records.get(house),region:'Dragon Coast'});
 f.records.set(root,{...f.records.get(root),missiveActionEconomyEnabled:true,missivePriorityLimits:{'1':1,'2':1}});
 const parent=h('reservation-old-parent'),follow=h('reservation-follow-up');
 const incoming={source:'firebase-cloud',sourceSnapshotId:snapshot,publicationState:'delivered',deletedAt:null,
  senderUid:'narrator',originHouseId:null,recipientKind:'house',recipientHouseId:'house-a',recipientPlayerId:null,subject:'Pedido',content:'Ordem'};
 f.records.set(root+'/letters/'+parent,{...incoming,id:parent});
 await service.setNoAction(sampleToken,{source:'firebase-cloud',letterId:parent,noAction:false,priorityTarget:parent});
 f.records.set(root+'/letters/'+follow,{...incoming,id:follow,threadRootId:parent,replyToId:parent});
 const counter=root+'/mailPriorityRoundCounts/'+h('mail-priority:player-1:3:1');
 assert.equal(f.records.get(counter).count,1);
 await rejects(()=>service.setNoAction(sampleToken,{source:'firebase-cloud',letterId:parent,noAction:false,priorityTarget:follow}),'mail_priority_limit',429);
 assert.equal((await service.releasePriority(sampleToken,{root:parent,target:parent})).released,true);
 assert.equal((await service.releasePriority(sampleToken,{root:parent,target:parent})).alreadyReleased,true);
 assert.equal(f.records.get(counter).count,0);assert.equal(f.records.get(counter).reserved,0);
 await service.setNoAction(sampleToken,{source:'firebase-cloud',letterId:parent,noAction:false,priorityTarget:follow});
 const history=f.records.get(root+'/mailActionDecisions/'+h('mail-decision:player-1:'+parent));
 assert.equal(history.byTarget['3:'+parent].state,'pendente');
 assert.equal(history.byTarget['3:'+follow].state,'prioritaria');
 await service.reply(sampleToken,{requestKey:'follow-up-after-release',letterId:follow,content:'Resposta'});
 assert.equal(f.records.get(counter).count,1);assert.equal(f.records.get(counter).reserved,0);
 await rejects(()=>service.releasePriority(sampleToken,{root:parent,target:follow}),'priority_already_executed',409);
 await rejects(()=>service.releasePriority(sampleToken,{root:h('unknown-root'),target:parent}),'priority_reservation_not_found',404);
});
test('draft publication validates the campaign date on the server and prevents advance actions',async()=>{
 const f=fixture(),service=f.service(),root='campaignCloudRuntime/'+snapshot;
 const house='migrationDomainStage/'+snapshot+'/houses/'+h('house:house-a');
 f.records.set(house,{...f.records.get(house),region:'Dragon Coast'});
 f.records.set(root,{...f.records.get(root),missiveActionEconomyEnabled:true,missivePriorityLimits:{'1':2,'2':2}});
 await rejects(()=>service.send(sampleToken,req({requestKey:'advance-action-rejected',recipientKind:'narrator',recipientHouseId:null,deliveryRound:4})),'priority_requires_current_round',409);
 const d=await service.send(sampleToken,req({requestKey:'draft-date-validation',recipientKind:'narrator',recipientHouseId:null,draft:true}));
 await rejects(()=>service.schedule(sampleToken,{letterId:d.id,expectedVersion:1,deliveryRound:4}),'priority_requires_current_round',409);
 const calendar={year:1522,month:0,day:11,festival:null,version:6};
 f.records.set(root,{...f.records.get(root),calendarSource:'operational',calendar,calendarVersion:6,openRound:4});
 const gate='campaignMailRuntime/'+snapshot;
 f.records.set(gate,{...f.records.get(gate),calendarVersion:6,openRound:4});
 await rejects(()=>service.schedule(sampleToken,{letterId:d.id,expectedVersion:1,deliveryRound:4}),'campaign_date_changed',409);
 await service.edit(sampleToken,{letterId:d.id,expectedVersion:1,subject:'Convite',content:'Solicitamos audiência',campaignDate:'1522-01-11'});
 const sent=await service.schedule(sampleToken,{letterId:d.id,expectedVersion:2,deliveryRound:4});
 assert.equal(sent.state,'delivered');
 assert.equal(f.records.get(root+'/mailPriorityRoundCounts/'+h('mail-priority:player-1:4:1')).count,1);
});

test('a região do saldo vale também para a reserva e a resposta de uma Casa importada sem região',async()=>{
  const f=fixture(),service=f.service(),root='campaignCloudRuntime/'+snapshot;
  const archive='campaignWorkspaceImports/'+snapshot;
  const setup={missiveActionEconomyEnabled:true,missivePriorityLimits:{'1':0,'2':1}};
  f.records.set(root,{...f.records.get(root),...setup});
  f.records.set(archive,{status:'complete',private:true,formatVersion:1});
  f.records.set(archive+'/tables/campaign_houses',{rowCount:1});
  const row=archive+'/tables/campaign_houses/rows/imported';
  f.records.set(row,{row:{id:'house-b',active:true,season:2,region:'Horselands'}});
  const id=h('convocacao');
  f.records.set(root+'/letters/'+id,{id,source:'firebase-cloud',sourceSnapshotId:snapshot,
    publicationState:'delivered',deletedAt:null,senderUid:'narrator',originHouseId:null,
    recipientKind:'house',recipientHouseId:'house-a',recipientPlayerId:null,subject:'Pedido',content:'Ordem'});
  const decision={source:'firebase-cloud',letterId:id,noAction:false,priorityTarget:id};
  await rejects(()=>service.setNoAction(sampleToken,decision),'mail_priority_group_unassigned',409);
  f.records.set(row,{row:{id:'house-a',active:true,season:2,region:'Horselands'}});
  await service.setNoAction(sampleToken,decision);
  const counter=root+'/mailPriorityRoundCounts/'+h('mail-priority:player-1:3:2');
  assert.equal(f.records.get(counter).reserved,1);
  const reply=await service.reply(sampleToken,{requestKey:'priority-from-archive',letterId:id,content:'Resposta'});
  assert.equal(f.records.get(root+'/letters/'+reply.id).priorityChargeGroup,'2');
  assert.equal(f.records.get(counter).count,1);
  assert.equal(f.records.get(counter).reserved,0);
  await rejects(()=>service.send(sampleToken,req({recipientKind:'narrator',recipientHouseId:null})),'mail_priority_limit',429);
});

test('a região atualizada pelo Narrador prevalece sobre a região antiga ao cobrar prioridade',async()=>{
  const f=fixture(),root='campaignCloudRuntime/'+snapshot;
  f.records.set(root,{...f.records.get(root),missiveActionEconomyEnabled:true,missivePriorityLimits:{'1':0,'2':1}});
  const imported='migrationDomainStage/'+snapshot+'/houses/'+h('house:house-a');
  f.records.set(imported,{...f.records.get(imported),region:'Dragon Coast'});
  f.records.set(root+'/operationalHouses/'+h('house:house-a'),{...f.records.get(imported),sourceSnapshotId:snapshot,region:'Horselands'});
  const sent=await f.service().send(sampleToken,req({recipientKind:'narrator',recipientHouseId:null}));
  assert.equal(f.records.get(root+'/letters/'+sent.id).priorityChargeGroup,'2');
});
