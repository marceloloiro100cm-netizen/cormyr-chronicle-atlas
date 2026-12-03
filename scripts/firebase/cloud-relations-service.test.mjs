import assert from 'node:assert/strict';
import {describe,it} from 'node:test';
import {
  narratorAllowed,relationId,parseAttitude,parseEntity,parseTie,
  parseObligation,transitionAllowed,digest,validHarptosKey,
} from './cloud-relations-core.mjs';
import {createFirebaseCloudRelations} from './cloud-relations-service.mjs';
import {canonicalHouseStateHash} from './cloud-relations-signals.mjs';

const snapshot='a'.repeat(64);
const a={kind:'house',id:'house-a'},b={kind:'house',id:'house-b'};
const makeRef=(path,store)=>({
  path,id:path.split('/').at(-1),
  doc(id){return makeRef(path+'/'+id,store);},
  collection(name){return makeRef(path+'/'+name,store);},
  async get(){return path.endsWith('/rows')?
    makeQuery(path,store,Infinity).get():makeDoc(path,store.get(path));},
  limit(max){return makeQuery(path,store,max);},
  orderBy(field,dir){return makeQuery(path,store,Infinity,field,dir);},
  where(field,operator,value){return makeQuery(path,store,Infinity,null,'asc',
    [{field,operator,value}]);},
});
function makeDoc(path,value){
  return {path,id:path.split('/').at(-1),exists:value!==undefined,
    data:()=>value?structuredClone(value):undefined};
}
function makeQuery(path,store,max,sortField=null,sortDirection='asc',filters=[],after=null){
  return {
    async get(){
      const prefix=path+'/';
      let rows=[...store.entries()].filter(([k,v])=>
        k.startsWith(prefix)&&!k.slice(prefix.length).includes('/')&&
        filters.every(({field,operator,value})=>{
          if(operator!=='==')throw Error('unsupported_fake_filter');
          const fieldValue=field.split('.').reduce((obj,name)=>obj?.[name],v);
          return fieldValue===value;
        }));
      if(sortField)rows.sort((a,b)=>{
        const getValue=([k,v])=>sortField==='__name__'?k.split('/').at(-1):
          String(v[sortField]??'');
        const result=getValue(a).localeCompare(getValue(b));
        if(result!==0)return sortDirection==='desc'?-result:result;
        // Firestore uses document name as a stable implicit tie-breaker.
        const byName=a[0].localeCompare(b[0]);
        return sortDirection==='desc'?-byName:byName;
      });
      if(after!==null){
        const anchorIndex=rows.findIndex(([k])=>k===after.path);
        if(anchorIndex<0)throw Error('missing_query_cursor_snapshot');
        rows=rows.slice(anchorIndex+1);
      }
      const docs=rows.slice(0,max).map(([key,value])=>makeDoc(key,value));
      return {docs,size:docs.length};
    },
    limit(n){return makeQuery(path,store,n,sortField,sortDirection,filters,after);},
    // The real Firestore query uses a field projection to limit read volume.
    select(...fields){
      assert.deepEqual(fields,['houseId','state.houseId','state.vassals']);
      return makeQuery(path,store,max,sortField,sortDirection,filters,after);
    },
    orderBy(k,d){return makeQuery(path,store,max,k,d??'asc',filters,after);},
    where(field,operator,value){return makeQuery(path,store,max,sortField,
      sortDirection,[...filters,{field,operator,value}],after);},
    startAfter(doc){return makeQuery(path,store,max,sortField,sortDirection,
      filters,doc);},
  };
}
function fixture({spyEnabled=false}={}){
  const store=new Map();
  const db={
    collection(path){return makeRef(path,store);},
    async runTransaction(callback){
      let writing=false;
      const planned=new Map();
      const tx={
        async get(ref){
          if(writing)throw Error('read_after_write');
          return ref.get();
        },
        create(ref,value){
          writing=true;
          if(store.has(ref.path)||planned.has(ref.path))
            throw Error('duplicate_document');
          planned.set(ref.path,structuredClone(value));
        },
        set(ref,value){writing=true;planned.set(ref.path,structuredClone(value));},
        update(ref,value){
          writing=true;
          if(!store.has(ref.path)&&!planned.has(ref.path))
            throw Error('missing_document');
          planned.set(ref.path,structuredClone(value));
        },
        delete(ref){writing=true;planned.set(ref.path,null);},
      };
      // Enforce Firestore-style atomicity: failed callbacks commit nothing.
      const result=await callback(tx);
      for(const [path,value] of planned){
        if(value===null)store.delete(path);
        else store.set(path,value);
      }
      return result;
    },
  };
  const put=(path,value)=>store.set(path,value);
  const domain='migrationDomainStage/'+snapshot,
    authStage='migrationAuthStage/'+snapshot,
    temporal='migrationTimeEngineStage/'+snapshot,
    runtime='campaignCloudRuntime/'+snapshot;
  for(const root of [domain,authStage,temporal])
    put(root,{private:true,status:'complete'});
  put(temporal+'/calendar/current',{year:1522,month:9,day:21,version:30,festival:null});
  put(runtime,{private:true,status:'active',applicationEnabled:true,
    sourceSnapshotId:snapshot,sourceSnapshotReconciled:true});
  const house=id=>put(domain+'/houses/'+digest('house:'+id),{
    sourceId:id,name:id,active:true,region:'Dragon Coast',season:2});
  house(a.id);house(b.id);
  const scope=(role='narrador',active=true,admin=role==='narrador')=>({
    userId:'uid-'+role,profile:role,active,admin,requirePasswordChange:false,
    memberHouseIds:role==='jogador'?[a.id]:[],
    editHouseIds:role==='jogador'?[a.id]:[]});
  for(const role of ['narrador','editor','jogador'])
    put(domain+'/access/uid-'+role,scope(role));
  put(domain+'/access/uid-jogador-b',{
    userId:'uid-jogador-b',profile:'jogador',active:true,admin:false,
    requirePasswordChange:false,memberHouseIds:[b.id],editHouseIds:[b.id],
  });
  let isDisabled=false,userChecks=0,revokeAtCheck=Infinity;
  const auth={
    async verifyIdToken(token,revoked){
      assert.equal(revoked,true);
      return {uid:token==='valid-narrator'?'uid-narrador':
        token==='valid-editor'?'uid-editor':
        token==='valid-jogador'?'uid-jogador':
        token==='valid-jogador-b'?'uid-jogador-b':'uid-invalid'};
    },
    async getUser(uid){return {uid,disabled:isDisabled||++userChecks>=revokeAtCheck};},
  };
  const service=createFirebaseCloudRelations({db,auth,snapshotId:snapshot,
    projectId:'cormyr',enabled:true,
    env:spyEnabled?{CORMYR_FIREBASE_SPY_ENABLED:'true'}:{},
    clock:()=>'2026-11-30T14:00:00Z'});
  return {service,store,put,domain,runtime,setDisabled:x=>{isDisabled=x;},
    revokeAtCheck:n=>{revokeAtCheck=n;}};
}
const key=n=>('test_request_key_'+n);
describe('Teia de Relações — domínio e autorização',()=>{
  it('separates directional opinions; validates all basic records',()=>{
    assert.notEqual(relationId(a,b),relationId(b,a));
    assert.throws(()=>relationId({kind:'npc',id:'..'},b),/invalid_entity_ref/);
    assert.throws(()=>relationId({kind:'npc',id:'.'},b),/invalid_entity_ref/);
    assert.throws(()=>relationId(a,a),/self_relation/);
    assert.equal(narratorAllowed('x',{userId:'x',active:true,
      requirePasswordChange:false,admin:true,profile:'narrador'}),true);
    assert.equal(narratorAllowed('x',{userId:'x',active:true,
      requirePasswordChange:false,admin:false,profile:'jogador'}),false);
    assert.throws(()=>parseAttitude({source:a,target:b,disposition:5,
      reason:'Descrição significativa',requestKey:key(1),expectedVersion:0}));
    assert.ok(parseEntity({kind:'npc',name:'Mestre do Porto',region:'Suzail',
      role:'Corretor',requestKey:key(2),expectedVersion:0}));
    assert.ok(parseTie({source:a,target:b,tieType:'alliance',title:'Aliança',
      status:'proposed',reason:'Decisão registrada',requestKey:key(3),
      expectedVersion:0}));
    // Fonte única: vassalagem só vem do acervo (data.js), nunca de um pacto novo.
    assert.throws(()=>parseTie({source:a,target:b,tieType:'vassalage',title:'Juramento',
      status:'active',reason:'Decisão registrada',requestKey:key(3),
      expectedVersion:0}),/vassalage_uses_catalog/);
    // Fonte única: casamento entre Casas só vem do catálogo documental.
    assert.throws(()=>parseTie({source:a,target:b,tieType:'political_marriage',title:'Casamento',
      status:'active',reason:'Decisão registrada',requestKey:key(3),
      expectedVersion:0}),/marriage_uses_catalog/);
    assert.ok(parseObligation({debtor:a,creditor:b,obligationType:'debt',
      title:'Deve um navio',reason:'Compromisso registrado',
      requestKey:key(4),expectedVersion:0}));
    assert.equal(transitionAllowed('tie','broken','active'),false);
  });
  it('does not reveal any records to player, disabled account, or missing identity',async()=>{
    const f=fixture();
    const check=async(token,action)=>assert.rejects(
      f.service.execute(token,{action}),
      e=>e.status===403||e.status===401);
    await check('valid-jogador','overview');
    await check('unknown-any','overview');
    // O Editor-Chefe consulta, mas nunca o catálogo de evidências (missivas).
    await check('valid-editor','listEvidence');
    f.setDisabled(true);
    await check('valid-narrator','overview');
    f.setDisabled(false);
    f.put(f.domain+'/access/uid-narrador',{userId:'uid-narrador',
      profile:'narrador',admin:false,active:true,requirePasswordChange:false});
    await check('valid-narrator','overview');
  });
  it('keeps mutation versions and idempotency with an immutable audit event',async()=>{
    const f=fixture(),token='valid-narrator';
    const first=await f.service.execute(token,{action:'createEntity',
      kind:'merchant',name:'Companhia do Porto',region:'Marsember',
      role:'Comércio',description:'Comércio regional',
      expectedVersion:0,requestKey:key(10)});
    assert.equal(first.version,1);
    assert.equal(first.duplicate,false);
    const again=await f.service.execute(token,{action:'createEntity',
      kind:'merchant',name:'Companhia do Porto',region:'Marsember',
      role:'Comércio',description:'Comércio regional',
      expectedVersion:0,requestKey:key(10)});
    assert.equal(again.id,first.id);
    assert.equal(again.duplicate,true);
    await assert.rejects(f.service.execute(token,{action:'createEntity',
      kind:'merchant',name:'Outra Companhia',region:'Marsember',
      role:'Comércio',expectedVersion:0,requestKey:key(10)}),
      e=>e.status===409);
    const relation=await f.service.execute(token,{action:'setAttitude',
      source:a,target:b,disposition:2,reason:'Tratado firmado na corte',
      expectedVersion:0,requestKey:key(11)});
    assert.equal(relation.version,1);
    const reversed=await f.service.execute(token,{action:'setAttitude',
      source:b,target:a,disposition:-1,reason:'Desconfiança antiga',
      expectedVersion:0,requestKey:key(12)});
    assert.notEqual(relation.id,reversed.id);
    await assert.rejects(f.service.execute(token,{action:'setAttitude',
      source:a,target:b,disposition:3,reason:'Nova aproximação diplomática',
      expectedVersion:0,requestKey:key(13)}),e=>e.status===409);
    const page=await f.service.execute(token,{action:'overview'});
    assert.ok(page.houses.length>=173);
    assert.ok(page.houses.some(h=>h.id==='phelles'&&h.kind==='house'));
    assert.ok(page.houses.some(h=>h.id==='evenhand'));
    assert.equal(page.attitudes.length,2);
    assert.equal(page.entities.length,7);
    assert.ok(page.entities.some(e=>e.name==='Zhentarim'&&e.kind==='faction'));
    assert.ok(page.entities.some(e=>e.name==='Companhia de Comércio'&&e.kind==='merchant'));
    assert.equal(page.events.length,3);
    assert.equal(page.attitudes.find(x=>x.id===relation.id).disposition,2);
  });
  it('rejects references to nonexistent houses and invalid pact transitions',async()=>{
    const f=fixture(),token='valid-narrator';
    await assert.rejects(f.service.execute(token,{action:'setAttitude',
      source:a,target:{kind:'house',id:'absent'},disposition:1,
      reason:'Conversa diplomática formal',requestKey:key(20),
      expectedVersion:0}),e=>e.status===404);
    const pact=await f.service.execute(token,{action:'createTie',source:a,target:b,
      tieType:'treaty',title:'Acordo de Estradas',terms:'Livre passagem',
      status:'proposed',reason:'Acordo escrito em missiva',
      expectedVersion:0,requestKey:key(21)});
    await assert.rejects(f.service.execute(token,{action:'transitionTie',id:pact.id,
      status:'fulfilled',reason:'Pacto concluído sem ratificação',
      expectedVersion:1,requestKey:key(22)}),e=>e.status===409);
    const ratified=await f.service.execute(token,{action:'transitionTie',id:pact.id,
      status:'active',reason:'Pacto ratificado na corte',
      expectedVersion:1,requestKey:key(23)});
    assert.equal(ratified.version,2);
  });
  it('fails closed when runtime is disabled or snapshot is incomplete',async()=>{
    const f=fixture();
    f.put(f.runtime,{status:'inactive',private:true,applicationEnabled:false,
      sourceSnapshotId:snapshot,sourceSnapshotReconciled:false});
    await assert.rejects(f.service.execute('valid-narrator',{action:'overview'}),
      e=>e.status===503);
    assert.throws(()=>createFirebaseCloudRelations({
      db:{},auth:{},snapshotId:snapshot,projectId:'cormyr',enabled:false}),
      e=>e.status===503);
  });
});

describe('Teia de Relações — consequências diplomáticas',()=>{
  it('queues without changing the relation, then applies once with a traceable audit',async()=>{
    const f=fixture(),token='valid-narrator';
    const relation=await f.service.execute(token,{action:'setAttitude',
      source:a,target:b,disposition:1,reason:'Tratado antigo entre as Casas',
      expectedVersion:0,requestKey:key(90)});
    const proposal={action:'proposeConsequence',source:a,target:b,delta:-2,
      evidenceModule:'manual',evidenceId:null,reason:'Rompimento das negociações após o ultimato',
      expectedVersion:0,requestKey:key(91)};
    const q=await f.service.execute(token,proposal);
    assert.equal(q.status,'pending');
    assert.equal((await f.service.execute(token,{action:'overview'}))
      .attitudes.find(x=>x.id===relation.id).disposition,1);
    const duplicate=await f.service.execute(token,proposal);
    assert.equal(duplicate.duplicate,true);
    assert.equal(duplicate.id,q.id);
    await assert.rejects(f.service.execute(token,{action:'applyConsequence',
      id:q.id,reason:'Aprovado após examinar as missivas e a disputa',
      expectedVersion:1,expectedAttitudeVersion:99,requestKey:key(92)}),
      e=>e.status===409);
    const decision={action:'applyConsequence',id:q.id,
      reason:'Aprovado após examinar as missivas e a disputa',
      expectedVersion:1,expectedAttitudeVersion:1,requestKey:key(93)};
    const applied=await f.service.execute(token,decision);
    assert.equal(applied.status,'applied');
    const again=await f.service.execute(token,decision);
    assert.equal(again.duplicate,true);
    const state=await f.service.execute(token,{action:'overview'});
    assert.equal(state.attitudes.find(x=>x.id===relation.id).disposition,-1);
    assert.equal(state.attitudes.find(x=>x.id===relation.id).version,2);
    assert.equal(state.consequences.find(x=>x.id===q.id).status,'applied');
    assert.equal(state.consequences.find(x=>x.id===q.id).afterDisposition,-1);
    assert.equal(state.consequences.find(x=>x.id===q.id).reviewedCampaignDate,'1522-10-21');
    assert.equal(state.totals.pendingConsequences,0);
    assert.equal(state.events.filter(x=>x.action==='consequence_attitude_applied').length,1);
    await assert.rejects(f.service.execute(token,{...decision,requestKey:key(94)}),
      e=>e.status===409);
  });

  it('lets the Editor-Chefe consult the Narrator Teia but never write, read evidence or espionage',async()=>{
    const f=fixture({spyEnabled:true});
    f.put(f.runtime,{...f.store.get(f.runtime),spyReadApproved:true});
    const op={id:'operation-1',ownerHouseId:a.id,targetType:'house',targetId:b.id,
      status:'operating',missionKind:'house_recon',assetId:'secret-agent-id',
      requestedFields:['treasury'],version:2};
    f.put(f.runtime+'/spyOperations/'+digest('operation:'+op.id),
      {key:op.id,sourceSnapshotId:snapshot,payload:op});
    await f.service.execute('valid-narrator',{action:'setAttitude',source:a,target:b,
      disposition:2,reason:'Aliança selada na corte',expectedVersion:0,requestKey:key(900)});
    const view=await f.service.execute('valid-editor',{action:'overview'});
    assert.equal(view.attitudes.length,1);
    assert.equal(view.attitudes[0].disposition,2);
    const signals=await f.service.execute('valid-editor',{action:'focusSignals',focus:a});
    assert.equal(signals.spyCoverage,'restricted');
    assert.deepEqual(signals.spyMissions,[]);
    assert.equal(JSON.stringify(signals).includes('operation-1'),false);
    const narrator=await f.service.execute('valid-narrator',{action:'focusSignals',focus:a});
    assert.equal(narrator.spyMissions.length,1);
    for(const action of [
      {action:'createEntity',kind:'npc',name:'Escriba',region:'Suzail',role:'Cronista',
        expectedVersion:0,requestKey:key(901)},
      {action:'setAttitude',source:a,target:b,disposition:-1,reason:'Tentativa do editor',
        expectedVersion:1,requestKey:key(902)},
      {action:'createTie',source:a,target:b,tieType:'treaty',title:'Tratado',status:'proposed',
        reason:'Tentativa do editor',expectedVersion:0,requestKey:key(903)},
      {action:'createObligation',debtor:a,creditor:b,obligationType:'debt',title:'Dívida',
        reason:'Tentativa do editor',expectedVersion:0,requestKey:key(904)},
      {action:'focusSpyArchive',focus:a},
      {action:'listEvidence'},
      {action:'listNarratorBulletins'},
    ])await assert.rejects(f.service.execute('valid-editor',action),
      e=>e.status===403||e.status===400,action.action);
    const after=await f.service.execute('valid-narrator',{action:'overview'});
    assert.equal(after.attitudes[0].disposition,2);
    assert.deepEqual(after.entities.filter(e=>e.name==='Escriba'),[]);
  });
  it('denies the read-only Teia to an editor bound to a House or still changing password',async()=>{
    const f=fixture();
    f.put(f.domain+'/access/uid-editor',{userId:'uid-editor',profile:'editor',active:true,admin:false,
      requirePasswordChange:false,memberHouseIds:[a.id],editHouseIds:[]});
    await assert.rejects(f.service.execute('valid-editor',{action:'overview'}),e=>e.status===403);
    f.put(f.domain+'/access/uid-editor',{userId:'uid-editor',profile:'editor',active:true,admin:false,
      requirePasswordChange:true,memberHouseIds:[],editHouseIds:[]});
    await assert.rejects(f.service.execute('valid-editor',{action:'overview'}),e=>e.status===403);
  });
  it('rejects manual effects without a baseline and permits a separate rejection',async()=>{
    const f=fixture(),token='valid-narrator';
    const base={action:'proposeConsequence',source:a,target:b,delta:1,
      evidenceModule:'manual',evidenceId:null,reason:'Ação diplomática observada na corte',
      expectedVersion:0,requestKey:key(100)};
    const created=await f.service.execute(token,base);
    await assert.rejects(f.service.execute(token,{action:'applyConsequence',
      id:created.id,reason:'Concordância após leitura da correspondência',
      expectedVersion:1,expectedAttitudeVersion:1,requestKey:key(101)}),
      e=>e.status===409);
    await assert.rejects(f.service.execute('valid-editor',base),e=>e.status===403);
    await assert.rejects(f.service.execute('valid-jogador',base),e=>e.status===403);
    const review=await f.service.execute(token,{action:'rejectConsequence',
      id:created.id,reason:'Não há evidência política suficiente',
      expectedVersion:1,requestKey:key(102)});
    assert.equal(review.status,'rejected');
    assert.equal((await f.service.execute(token,{action:'overview'})).attitudes.length,0);
  });

  it('verifies real Cloud mail/newspaper records before queueing an effect',async()=>{
    const f=fixture(),token='valid-narrator';
    const id=digest('cloud-mail-for-test');
    const input={action:'proposeConsequence',source:a,target:b,delta:1,
      evidenceModule:'cloud_mail',evidenceId:id,
      reason:'A carta entregou uma proposta diplomática relevante',
      expectedVersion:0,requestKey:key(110)};
    await assert.rejects(f.service.execute(token,input),e=>e.status===404);
    f.put(f.runtime+'/letters/'+id,{id,source:'firebase-cloud',
      sourceSnapshotId:snapshot,publicationState:'scheduled',
      deliveredAt:null,deletedAt:null});
    await assert.rejects(f.service.execute(token,input),e=>e.status===409);
    f.put(f.runtime+'/letters/'+id,{id,source:'firebase-cloud',
      sourceSnapshotId:snapshot,publicationState:'delivered',
      deliveredAt:'2026-11-30T14:00:00Z',deletedAt:null});
    assert.equal((await f.service.execute(token,input)).status,'pending');
    const journalId='cloud-'+digest('published-edition');
    const news={action:'proposeConsequence',source:b,target:a,delta:-1,
      evidenceModule:'cloud_newspaper',evidenceId:journalId,
      reason:'Edição publicada gerou reação política significativa',
      expectedVersion:0,requestKey:key(111)};
    f.put(f.runtime+'/publishedNewspapers/'+journalId,{id:journalId,
      source:'firebase-cloud',sourceSnapshotId:snapshot,
      state:'draft',publishedAt:null,cancelledAt:null});
    await assert.rejects(f.service.execute(token,news),e=>e.status===409);
    f.put(f.runtime+'/publishedNewspapers/'+journalId,{id:journalId,
      source:'firebase-cloud',sourceSnapshotId:snapshot,state:'published',
      publishedAt:'2026-11-30T14:00:00Z',cancelledAt:null});
    assert.equal((await f.service.execute(token,news)).status,'pending');
  });

  it('does not collide two directional refs with colon-containing IDs',()=>{
    assert.notEqual(relationId({kind:'npc',id:'a:b'}, {kind:'npc',id:'c'}),
      relationId({kind:'npc',id:'a'}, {kind:'npc',id:'b:c'}));
  });
});

describe('Teia de Relações — sinais consultivos de Casas e Espionagem',()=>{
  it('reads only corroborated, reconciled vassals without making political ties',async()=>{
    const f=fixture(),token='valid-narrator';
    const state={houseId:a.id,vassals:[
      {id:'v1',houseId:b.id,name:'Casa Vassala',status:'approved',loyalty:'loyal'},
      {id:'v2',houseId:'house-unknown',name:'Sem Casa oficial',status:'proposed'},
    ]};
    const originalState={houseId:a.id,vassals:[]};
    f.put('migrationNobleHouseStage/'+snapshot+'/sheets/'+digest('noble-sheet:'+a.id),
      {houseId:a.id,version:2,state:originalState});
    f.put(f.runtime+'/houseEconomies/'+digest('house:'+a.id),{
      houseId:a.id,private:true,status:'active',sourceSnapshotId:snapshot,
      sourceReconciled:true,seedVerified:true,sourceSheetVersion:2,
      stateHash:canonicalHouseStateHash(state),
      sourceStateHash:canonicalHouseStateHash(originalState),state,
    });
    const signals=await f.service.execute(token,{
      action:'focusSignals',focus:a,
    });
    assert.equal(signals.vassalCoverage,'operational');
    assert.equal(signals.spyCoverage,'disabled');
    assert.equal(signals.vassals.length,2);
    assert.equal(signals.vassals[0].linkedHouseId,b.id);
    assert.equal(signals.vassals[1].linkedHouseId,null);
    const overview=await f.service.execute(token,{action:'overview'});
    assert.deepEqual(overview.ties,[]);
    assert.deepEqual(overview.attitudes,[]);
    assert.deepEqual(overview.events,[]);
    assert.deepEqual(signals.spyMissions,[]);
  });

  it('does not pass unverified house economies as authoritative vassalage',async()=>{
    const f=fixture();
    f.put(f.runtime+'/houseEconomies/'+digest('house:'+a.id),{
      houseId:a.id,status:'active',private:true,state:{houseId:a.id,
        vassals:[{id:'v1',houseId:b.id,name:'Invalid',status:'approved'}]},
    });
    const signals=await f.service.execute('valid-narrator',{
      action:'focusSignals',focus:a,
    });
    assert.equal(signals.vassalCoverage,'unavailable');
    assert.deepEqual(signals.vassals,[]);
  });

  it('gates spy overlays by current approval and reveals only operational summaries',async()=>{
    const f=fixture({spyEnabled:true}),token='valid-narrator';
    let result=await f.service.execute(token,{action:'focusSignals',focus:a});
    assert.equal(result.spyCoverage,'not_approved');
    f.put(f.runtime,{...f.store.get(f.runtime),spyReadApproved:true});
    const op={id:'operation-1',ownerHouseId:a.id,targetType:'house',targetId:b.id,
      status:'operating',missionKind:'house_recon',assetId:'secret-agent-id',
      requestedFields:['treasury'],version:2};
    f.put(f.runtime+'/spyOperations/'+digest('operation:'+op.id),
      {key:op.id,sourceSnapshotId:snapshot,payload:op});
    result=await f.service.execute(token,{action:'focusSignals',focus:a});
    assert.equal(result.spyCoverage,'operational_only');
    assert.deepEqual(result.spyMissions.map(x=>[x.id,x.role]),
      [['operation-1','origin']]);
    assert.equal(JSON.stringify(result).includes('secret-agent-id'),false);
    assert.equal(JSON.stringify(result).includes('treasury'),false);
    result=await f.service.execute(token,{action:'focusSignals',focus:b});
    assert.equal(result.spyMissions[0].role,'target');
  });

  it('denies the focal advisory view to players and inactive identities',async()=>{
    const f=fixture();
    for(const token of ['valid-jogador','unknown-any']){
      await assert.rejects(f.service.execute(token,{
        action:'focusSignals',focus:a,
      }),e=>[401,403].includes(e.status));
    }
    await assert.rejects(f.service.execute('valid-narrator',{
      action:'focusSignals',focus:{kind:'npc',id:'x'},
    }),e=>e.status===400);
    f.setDisabled(true);
    await assert.rejects(f.service.execute('valid-narrator',{
      action:'focusSignals',focus:a,
    }),e=>e.status===401);
  });

  it('rejects forged spy operation wrappers instead of leaking partial records',async()=>{
    const f=fixture({spyEnabled:true});
    f.put(f.runtime,{...f.store.get(f.runtime),spyReadApproved:true});
    f.put(f.runtime+'/spyOperations/'+digest('operation:'+'op-1'),{
      key:'op-1',sourceSnapshotId:snapshot,payload:{
        id:'op-1',ownerHouseId:a.id,targetType:'house',targetId:b.id,
        missionKind:'house_recon',status:'impossible'},
    });
    await assert.rejects(f.service.execute('valid-narrator',{
      action:'focusSignals',focus:a,
    }),e=>e.status===503);
  });
});

describe('Teia de Relações — suserania inversa reconciliada',()=>{
  const putEconomy=(f,{hashValid=true,status='approved'}={})=>{
    const origin={houseId:b.id,vassals:[]};
    const current={houseId:b.id,vassals:[{
      id:'approved-vassal',name:'Casa subordinada',houseId:a.id,
      status,loyalty:'loyal',
    }]};
    f.put('migrationNobleHouseStage/'+snapshot+'/sheets/'+digest('noble-sheet:'+b.id),
      {houseId:b.id,version:8,state:origin});
    f.put(f.runtime+'/houseEconomies/'+digest('house:'+b.id),{
      houseId:b.id,status:'active',private:true,
      sourceSnapshotId:snapshot,sourceReconciled:true,seedVerified:true,
      sourceSheetVersion:8,sourceStateHash:canonicalHouseStateHash(origin),
      stateHash:hashValid?canonicalHouseStateHash(current):'f'.repeat(64),
      state:current,
    });
  };

  it('finds the official suzerain from an independently reconciled foreign House',async()=>{
    const f=fixture();putEconomy(f);
    const result=await f.service.execute('valid-narrator',{
      action:'focusSuzerains',focus:a,
    });
    assert.equal(result.coverage,'partial_operational');
    assert.equal(result.scannedOperationalHouses,1);
    assert.deepEqual(result.links,[{
      ownerHouseId:b.id,ownerName:b.id,vassalRecordId:'approved-vassal',
      status:'approved',loyalty:'loyal',
    }]);
    const overview=await f.service.execute('valid-narrator',{action:'overview'});
    assert.deepEqual(overview.ties,[]);
    assert.deepEqual(overview.attitudes,[]);
  });

  it('scans 19 reconciled candidate suzerains across bounded parallel batches',async()=>{
    const f=fixture();
    for(let index=0;index<19;index++){
      const id='suzerain-'+String(index).padStart(2,'0');
      f.put('migrationDomainStage/'+snapshot+'/houses/'+digest('house:'+id),{
        sourceId:id,name:'Casa '+String(index).padStart(2,'0'),active:true,
      });
      const original={houseId:id,vassals:[]};
      const current={houseId:id,vassals:[{
        id:'v-'+index,houseId:a.id,name:'Casa subordinada',
        status:index%2===0?'approved':'proposed',loyalty:'neutral',
      }]};
      f.put('migrationNobleHouseStage/'+snapshot+'/sheets/'+digest('noble-sheet:'+id),{
        houseId:id,version:2,state:original,
      });
      f.put(f.runtime+'/houseEconomies/'+digest('house:'+id),{
        houseId:id,private:true,status:'active',
        sourceSnapshotId:snapshot,sourceReconciled:true,seedVerified:true,
        sourceSheetVersion:2,sourceStateHash:canonicalHouseStateHash(original),
        stateHash:canonicalHouseStateHash(current),state:current,
      });
    }
    const result=await f.service.execute('valid-narrator',{
      action:'focusSuzerains',focus:a,
    });
    assert.equal(result.coverage,'partial_operational');
    assert.equal(result.scannedOperationalHouses,19);
    assert.equal(result.links.length,19);
    assert.equal(result.links[0].ownerHouseId,'suzerain-00');
    assert.equal(result.links.at(-1).ownerHouseId,'suzerain-18');
    assert.equal(result.links.filter(x=>x.status==='approved').length,10);
  });

  it('labels absent operational sources as partial coverage, never an absolute negative',async()=>{
    const f=fixture();
    const result=await f.service.execute('valid-narrator',{
      action:'focusSuzerains',focus:a,
    });
    assert.equal(result.coverage,'partial_operational');
    assert.equal(result.scannedOperationalHouses,0);
    assert.deepEqual(result.links,[]);
  });

  it('fails closed on tampered foreign source hashes, never reporting a forged suzerain',async()=>{
    const f=fixture();putEconomy(f,{hashValid:false});
    await assert.rejects(f.service.execute('valid-narrator',{
      action:'focusSuzerains',focus:a,
    }),e=>e.status===503);
  });

  it('rejects non-House targets and blocks player access',async()=>{
    const f=fixture();putEconomy(f);
    for(const token of ['valid-jogador','unknown-any'])
      await assert.rejects(f.service.execute(token,{
        action:'focusSuzerains',focus:a,
      }),e=>e.status===401||e.status===403);
    await assert.rejects(f.service.execute('valid-narrator',{
      action:'focusSuzerains',focus:{kind:'npc',id:'n1'},
    }),e=>e.status===400);
    await assert.rejects(f.service.execute('valid-narrator',{
      action:'focusSuzerains',focus:a,secret:'x',
    }),e=>e.status===400);
  });
});

describe('Teia de Relações — arquivo de Espionagem importado',()=>{
  const setArchive=(f,rows)=>{
    const root='campaignWorkspaceImports/'+snapshot;
    f.put(root,{status:'complete',private:true});
    f.put(root+'/tables/spy_operations',{rowCount:rows.length});
    rows.forEach((row,i)=>f.put(root+'/tables/spy_operations/rows/row-'+i,{row}));
  };
  const row=(id,owner,target,status='completed')=>({
    id,asset_id:'hidden-agent',owner_house_id:owner,
    target_type:'house',target_id:target,mission_kind:'house_recon',status,
    requested_fields:['secret'],roll_result:19,
  });

  it('returns only matching official House records and marks imported state, never current',async()=>{
    const f=fixture();
    const input=[row('old-1',a.id,b.id,'traveling'),
      row('old-2',b.id,a.id,'completed'),row('other',b.id,'house-c')];
    setArchive(f,input);
    const result=await f.service.execute('valid-narrator',{
      action:'focusSpyArchive',focus:a,
    });
    assert.equal(result.coverage,'verified_import_snapshot');
    assert.deepEqual(result.missions.map(x=>[x.id,x.role,x.statusAtImport]),
      [['old-1','origin','traveling'],['old-2','target','completed']]);
    assert.equal(JSON.stringify(result).includes('hidden-agent'),false);
    assert.equal(JSON.stringify(result).includes('secret'),false);
    assert.equal(JSON.stringify(result).includes('roll_result'),false);
    const again=await f.service.execute('valid-narrator',{action:'focusSpyArchive',focus:a});
    assert.deepEqual(again,result);
  });

  it('does not treat missing imported source as zero historical espionage',async()=>{
    const f=fixture();
    await assert.rejects(f.service.execute('valid-narrator',{
      action:'focusSpyArchive',focus:a,
    }),e=>e.status===503&&e.code==='relations_spy_archive_unavailable');
  });

  it('denies players, editors and arbitrary extra fields before the archive is read',async()=>{
    const f=fixture();setArchive(f,[row('old-1',a.id,b.id)]);
    for(const token of ['valid-jogador','valid-editor','unknown-any'])
      await assert.rejects(f.service.execute(token,{
        action:'focusSpyArchive',focus:a,
      }),e=>e.status===401||e.status===403);
    await assert.rejects(f.service.execute('valid-narrator',{
      action:'focusSpyArchive',focus:a,debug:true,
    }),e=>e.status===400);
    await assert.rejects(f.service.execute('valid-narrator',{
      action:'focusSpyArchive',focus:{kind:'npc',id:'npc-1'},
    }),e=>e.status===400);
  });

  it('returns no partial archive for duplicate or forged imported source rows',async()=>{
    const f=fixture();setArchive(f,[row('old-1',a.id,b.id),row('old-1',a.id,b.id)]);
    await assert.rejects(f.service.execute('valid-narrator',{
      action:'focusSpyArchive',focus:a,
    }),e=>e.status===503&&e.code==='relations_spy_archive_invalid');
  });
});

describe('Teia de Relações — seletor de fontes',()=>{
  it('lists final cloud sources only, without reading correspondence content',async()=>{
    const f=fixture(),runtime=f.runtime,mailId=digest('cloud-mail-delivered'),
      another=digest('cloud-mail-draft'),newsId='cloud-'+digest('news-published');
    f.put(runtime+'/letters/'+mailId,{id:mailId,source:'firebase-cloud',
      sourceSnapshotId:snapshot,publicationState:'delivered',
      deliveredAt:'2026-11-29T15:00:00Z',createdAt:'2026-11-28T15:00:00Z',
      campaignDate:'1522-10-21',deletedAt:null,
      originHouseId:a.id,recipientHouseId:b.id,
      senderUid:'uid-secreto',recipientPlayerId:'player-secreto',
      subject:'Tratado entre cidades',content:'conteudo confidencial que não pode sair'});
    f.put(runtime+'/letters/'+another,{id:another,source:'firebase-cloud',
      sourceSnapshotId:snapshot,publicationState:'scheduled',
      deliveredAt:null,createdAt:'2026-11-30T15:00:00Z',
      subject:'Rascunho não entregue',content:'segredo'});
    f.put(runtime+'/publishedNewspapers/'+newsId,{id:newsId,source:'firebase-cloud',
      sourceSnapshotId:snapshot,state:'published',
      publishedAt:'2026-11-28T15:00:00Z',campaignDate:'1522-10-21',
      title:'A Folha Sem Selo · Segunda edição',blocks:[{text:'segredo editorial'}],
      cancelledAt:null});
    const sources=await f.service.execute('valid-narrator',{action:'listEvidence'});
    assert.equal(sources.mail.length,1);
    assert.equal(sources.mail[0].id,mailId);
    assert.equal(sources.mail[0].originHouseId,a.id);
    assert.equal(sources.mail[0].targetHouseId,b.id);
    assert.equal(sources.newspaper.length,1);
    assert.equal(sources.newspaper[0].id,newsId);
    assert.equal(JSON.stringify(sources).includes('conteudo confidencial'),false);
    assert.equal(JSON.stringify(sources).includes('segredo editorial'),false);
    assert.equal(JSON.stringify(sources).includes('uid-secreto'),false);
    assert.equal(JSON.stringify(sources).includes('player-secreto'),false);
    await assert.rejects(f.service.execute('valid-editor',{action:'listEvidence'}),
      e=>e.status===403);
    await assert.rejects(f.service.execute('valid-jogador',{action:'listEvidence'}),
      e=>e.status===403);
  });
});

describe('Teia de Relações — fonte revogada',()=>{
  it('aborts review if the cited Cloud letter was deleted after proposal',async()=>{
    const f=fixture(),token='valid-narrator';
    await f.service.execute(token,{action:'setAttitude',source:a,target:b,
      disposition:0,reason:'Situação diplomática inicial oficial',
      expectedVersion:0,requestKey:key(150)});
    const id=digest('reviewed-cloud-letter');
    f.put(f.runtime+'/letters/'+id,{id,source:'firebase-cloud',
      sourceSnapshotId:snapshot,publicationState:'delivered',
      deliveredAt:'2026-11-30T15:00:00Z',deletedAt:null});
    const queue=await f.service.execute(token,{
      action:'proposeConsequence',source:a,target:b,delta:2,
      evidenceModule:'cloud_mail',evidenceId:id,
      reason:'A carta oficial anunciou o acordo de paz',
      expectedVersion:0,requestKey:key(151)});
    f.put(f.runtime+'/letters/'+id,{id,source:'firebase-cloud',
      sourceSnapshotId:snapshot,publicationState:'delivered',
      deliveredAt:'2026-11-30T15:00:00Z',deletedAt:'2026-12-01T11:00:00Z'});
    await assert.rejects(f.service.execute(token,{
      action:'applyConsequence',id:queue.id,
      reason:'Validar a reconciliação diplomática',
      expectedVersion:1,expectedAttitudeVersion:1,requestKey:key(152),
    }),e=>e.status===409);
    const state=await f.service.execute(token,{action:'overview'});
    assert.equal(state.attitudes[0].disposition,0);
    assert.equal(state.consequences[0].status,'pending');
  });
});

describe('Teia de Relações — edição de entidades e recuperação',()=>{
  it('edits and archives registered entities without altering previous relations or immutable events',async()=>{
    const f=fixture(),token='valid-narrator';
    const entity=await f.service.execute(token,{
      action:'createEntity',kind:'npc',name:'Arauto da Coroa',
      region:'Suzail',role:'Mensageiro',description:'Representante oficial',
      expectedVersion:0,requestKey:key(170),
    });
    const first=await f.service.execute(token,{action:'setAttitude',
      source:a,target:{kind:'npc',id:entity.id},disposition:1,
      reason:'Acordo reconhecido pelo Conselho',expectedVersion:0,
      requestKey:key(171)});
    const updated=await f.service.execute(token,{
      action:'updateEntity',id:entity.id,kind:'npc',name:'Arauto da Coroa Renomeado',
      region:'Arabel',role:'Emissário',description:'Nova jurisdição',
      expectedVersion:1,requestKey:key(172),
    });
    assert.equal(updated.version,2);
    await assert.rejects(f.service.execute(token,{
      action:'updateEntity',id:entity.id,kind:'npc',name:'Título indevido',
      region:'Arabel',role:'Emissário',expectedVersion:1,
      requestKey:key(173)}),e=>e.status===409);
    await assert.rejects(f.service.execute(token,{
      action:'updateEntity',id:entity.id,kind:'faction',name:'Arauto da Coroa Renomeado',
      region:'Arabel',role:'Emissário',expectedVersion:2,
      requestKey:key(174)}),e=>e.status===409);
    const archived=await f.service.execute(token,{action:'archiveEntity',
      id:entity.id,expectedVersion:2,reason:'O Arauto deixou o reino',
      requestKey:key(175)});
    assert.equal(archived.archived,true);
    const state=await f.service.execute(token,{action:'overview'});
    const record=state.entities.find(x=>x.id===entity.id);
    assert.equal(record.archived,true);
    assert.equal(record.version,3);
    assert.equal(record.name,'Arauto da Coroa Renomeado');
    assert.equal(state.attitudes.find(x=>x.id===first.id).disposition,1);
    assert.equal(state.events.length,4);
    assert.equal(state.totals.entities,
      state.houses.filter(h=>!h.archived).length+
        state.entities.filter(e=>!e.archived).length);
    await assert.rejects(f.service.execute(token,{action:'setAttitude',
      source:{kind:'npc',id:entity.id},target:b,disposition:1,
      reason:'Tentativa de relação após o arquivamento',expectedVersion:0,
      requestKey:key(176)}),e=>e.status===404);
    assert.equal(f.store.size>0,true);
  });
  it('does not partially commit a failed transaction or expose it as an event',async()=>{
    const f=fixture(),token='valid-narrator';
    const input={action:'createEntity',kind:'npc',name:'Representante',
      region:'Proskur',role:'Embaixador',expectedVersion:0,requestKey:key(180)};
    const initial=await f.service.execute(token,input);
    const count=f.store.size;
    await assert.rejects(f.service.execute(token,{
      ...input,requestKey:key(181)}),e=>e.status===409);
    assert.equal(f.store.size,count);
    assert.equal((await f.service.execute(token,{action:'overview'})).entities.length,7);
    assert.equal((await f.service.execute(token,input)).id,initial.id);
  });
});

describe('Teia de Relações — vencimentos no calendário de Harptos',()=>{
  it('accepts genuine Harptos days and the leap-year Shieldmeet festival',()=>{
    assert.equal(validHarptosKey('1522-10-21'),true);
    assert.equal(validHarptosKey('1524-07-30'),true);
    assert.equal(validHarptosKey('1524-F-shieldmeet'),true);
    assert.equal(validHarptosKey('1522-F-midwinter'),true);
  });
  it('rejects Gregorian-only dates, invalid months, invalid festivals and missing Shieldmeet',()=>{
    for(const invalid of ['1522-00-01','1522-13-01','1522-10-31',
      '1522-10-00','1522-02-31','0000-01-01','1522-2-12',
      '1522-F-shieldmeet','1524-F-falsefestival','1522-12-32',
      '2026-11-30T12:00:00Z']){
      assert.equal(validHarptosKey(invalid),false,invalid);
      assert.throws(()=>parseTie({source:a,target:b,tieType:'alliance',
        title:'Acordo de proteção',status:'active',endDate:invalid,
        reason:'Tratado com prazo oficial',expectedVersion:0,requestKey:key(201)}),
        /invalid_tie/,invalid);
      assert.throws(()=>parseObligation({debtor:a,creditor:b,
        obligationType:'debt',title:'Dívida diplomática',dueDate:invalid,
        reason:'Pagamento com data oficial',expectedVersion:0,requestKey:key(202)}),
        /invalid_obligation/,invalid);
    }
  });
  it('keeps historical records isolated when a narrator sends an invalid deadline',async()=>{
    const f=fixture(),token='valid-narrator';
    await assert.rejects(f.service.execute(token,{
      action:'createObligation',debtor:a,creditor:b,
      obligationType:'promise',title:'Prazo inventado',dueDate:'1522-13-31',
      reason:'Obrigação não deve ser criada',expectedVersion:0,
      requestKey:key(203),
    }),e=>e.status===400);
    assert.equal((await f.service.execute(token,{action:'overview'})).obligations.length,0);
  });
});

describe('Teia de Relações — calendário oficial e agenda informativa',()=>{
  it('rejects a private overview when the HUB date changes during the read',async()=>{
    const f=fixture(),calendarPath='migrationTimeEngineStage/'+snapshot+'/calendar/current';
    const originalEntries=f.store.entries.bind(f.store);
    let changed=false;
    f.store.entries=()=>{
      if(!changed){
        changed=true;
        f.put(calendarPath,{year:1522,month:9,day:22,version:31,festival:null});
      }
      return originalEntries();
    };
    await assert.rejects(f.service.execute('valid-narrator',{action:'overview'}),
      e=>e.status===409&&e.code==='relations_calendar_changed');
    assert.equal(changed,true);
  });
  it('returns the authenticated HUB date without changing treaty and obligation states',async()=>{
    const f=fixture(),token='valid-narrator';
    const pact=await f.service.execute(token,{
      action:'createTie',source:a,target:b,tieType:'treaty',title:'Trégua do Conselho',
      status:'active',endDate:'1522-10-21',reason:'Trégua do Conselho aprovada',
      expectedVersion:0,requestKey:key(220),
    });
    const debt=await f.service.execute(token,{
      action:'createObligation',debtor:a,creditor:b,obligationType:'debt',
      title:'Pagamento de tributos',dueDate:'1522-10-21',
      reason:'Pagamento acordado pelo Conselho',
      expectedVersion:0,requestKey:key(221),
    });
    let overview=await f.service.execute(token,{action:'overview'});
    assert.equal(overview.campaignDate,'1522-10-21');
    assert.equal(overview.calendarVersion,30);
    assert.equal(overview.ties.find(x=>x.id===pact.id).status,'active');
    assert.equal(overview.obligations.find(x=>x.id===debt.id).status,'open');
    f.put('migrationTimeEngineStage/'+snapshot+'/calendar/current',{
      year:1522,month:9,day:29,version:31,festival:null,
    });
    overview=await f.service.execute(token,{action:'overview'});
    assert.equal(overview.campaignDate,'1522-10-29');
    assert.equal(overview.calendarVersion,31);
    assert.equal(overview.ties.find(x=>x.id===pact.id).status,'active');
    assert.equal(overview.obligations.find(x=>x.id===debt.id).status,'open');
    assert.equal(overview.ties.find(x=>x.id===pact.id).endDate,'1522-10-21');
    assert.equal(overview.obligations.find(x=>x.id===debt.id).dueDate,'1522-10-21');
    assert.equal(overview.events.filter(x=>x.subjectId===pact.id||x.subjectId===debt.id).length,2);
  });
});

describe('Teia de Relações — paginação real no Firestore',()=>{
  it('loads 1,201 political records in stable 100-item pages without full scans',async()=>{
    const f=fixture(),root=f.runtime+'/relationsAttitudes';
    for(let i=0;i<1201;i++){
      const id='rel-'+String(i).padStart(5,'0');
      f.put(root+'/'+id,{id,source:a,target:b,disposition:i%7-3,
        version:1,reason:'Tratado da Casa',updatedAt:'2026-11-30T14:00:00Z'});
    }
    const initial=await f.service.execute('valid-narrator',{action:'overview'});
    assert.equal(initial.attitudes.length,100);
    assert.equal(initial.pagination.attitudes.hasMore,true);
    assert.equal(initial.pagination.attitudes.nextCursor,'rel-00099');
    assert.equal(initial.totals.attitudes,100);
    const seen=new Set(initial.attitudes.map(x=>x.id));
    let cursor=initial.pagination.attitudes.nextCursor;
    let remaining=initial.pagination.attitudes.hasMore,pages=0;
    while(remaining){
      const next=await f.service.execute('valid-narrator',{
        action:'listPage',collection:'attitudes',cursor});
      for(const row of next.rows){
        assert.equal(seen.has(row.id),false,'Duplicate row across Firestore cursor pages');
        seen.add(row.id);
      }
      pages++;
      remaining=next.hasMore;
      cursor=next.nextCursor;
      assert.ok(pages<20,'Cursor did not terminate');
    }
    assert.equal(seen.size,1201);
    assert.equal(pages,12);
    assert.equal(cursor,null);
  });
  it('preserves access, cursor and collection guards for all page operations',async()=>{
    const f=fixture();
    for(const action of [
      {action:'listPage',collection:'attitudes',cursor:null},
      {action:'focusRecords',focus:a},
      {action:'getAttitude',source:a,target:b},
    ]){
      for(const token of ['valid-jogador','unknown-any'])
        await assert.rejects(f.service.execute(token,action),
          e=>e.status===403||e.status===401);
      // Editor-Chefe: mesma leitura do Narrador, sem escrita.
      await f.service.execute('valid-editor',action);
    }
    const invalid=[
      {action:'listPage',collection:'access',cursor:null},
      {action:'listPage',collection:'attitudes',cursor:'../attack'},
      {action:'listPage',collection:'attitudes',cursor:'nonexistent'},
      {action:'listPage',collection:'attitudes',cursor:null,role:'narrador'},
      {action:'focusRecords',focus:{kind:'house',id:'a/b'}},
      {action:'focusRecords',focus:a,extra:'private'},
      {action:'getAttitude',source:a,target:a},
    ];
    for(const action of invalid)
      await assert.rejects(f.service.execute('valid-narrator',action),
        e=>[400,409].includes(e.status));
  });
  it('isolates focal incoming/outgoing relationships, pact and favor, and supports exact off-page decision',async()=>{
    const f=fixture(),root=f.runtime;
    f.put(root+'/relationsAttitudes/'+relationId(a,b),{
      id:relationId(a,b),source:a,target:b,disposition:-2,version:3,
      reason:'Interesse contrário registrado'});
    f.put(root+'/relationsAttitudes/'+relationId(b,a),{
      id:relationId(b,a),source:b,target:a,disposition:2,version:4,
      reason:'Apoio de longo prazo'});
    const other={kind:'npc',id:'house-a'};
    f.put(root+'/relationsAttitudes/other-kind-ref',{
      id:'other-kind-ref',source:other,target:b,disposition:3,version:1});
    f.put(root+'/relationsTies/tie-foo',{
      id:'tie-foo',source:a,target:b,status:'active',title:'Acordo oficial'});
    f.put(root+'/relationsTies/tie-other',{
      id:'tie-other',source:other,target:b,status:'active',title:'Não é a Casa'});
    f.put(root+'/relationsObligations/obl-foo',{
      id:'obl-foo',debtor:b,creditor:a,status:'open',title:'Dívida'});
    const focus=await f.service.execute('valid-narrator',{
      action:'focusRecords',focus:a});
    assert.deepEqual(focus.attitudes.map(x=>x.id).sort(),
      [relationId(a,b),relationId(b,a)].sort());
    assert.deepEqual(focus.ties.map(x=>x.id),['tie-foo']);
    assert.deepEqual(focus.obligations.map(x=>x.id),['obl-foo']);
    const relation=await f.service.execute('valid-narrator',{
      action:'getAttitude',source:a,target:b});
    assert.equal(relation.disposition,-2);
    assert.equal(relation.version,3);
    assert.equal(await f.service.execute('valid-narrator',{
      action:'getAttitude',source:a,target:other}),null);
  });
});

describe('Teia de Relações — histórico paginado e imutável',()=>{
  it('navigates 235 archived decisions by timestamp descending and preserves ties by document ID',async()=>{
    const f=fixture(),root=f.runtime+'/relationsEvents';
    const expected=[];
    for(let i=0;i<235;i++){
      const id='event-'+String(i).padStart(4,'0');
      const at='2026-11-30T'+String(Math.floor(i/4)%24).padStart(2,'0')+
        ':'+String(Math.floor(i/96)).padStart(2,'0')+':00Z';
      f.put(root+'/'+id,{id,at,action:'setAttitude',
        reason:'Decisão histórica nº '+i,kind:'attitude',
        campaignDate:'1522-10-21',subjectId:'subject-'+i});
      expected.push({id,at});
    }
    expected.sort((a,b)=>b.at.localeCompare(a.at)||b.id.localeCompare(a.id));
    const first=await f.service.execute('valid-narrator',{action:'overview'});
    assert.equal(first.events.length,100);
    assert.equal(first.pagination.events.hasMore,true);
    let list=[...first.events],cursor=first.pagination.events.nextCursor;
    while(cursor){
      const page=await f.service.execute('valid-narrator',{
        action:'listPage',collection:'events',cursor});
      list.push(...page.rows);
      cursor=page.nextCursor;
      if(list.length>235)throw Error('audit pagination did not terminate');
    }
    assert.equal(list.length,235);
    assert.deepEqual(list.map(x=>x.id),expected.map(x=>x.id));
    assert.equal(new Set(list.map(x=>x.id)).size,235);
  });
  it('restricts audit cursor access to the narrator and the read-only Editor-Chefe',async()=>{
    const f=fixture();
    await f.service.execute('valid-editor',{action:'listPage',collection:'events',cursor:null});
    for(const token of ['valid-jogador','unknown-any']){
      await assert.rejects(f.service.execute(token,{
        action:'listPage',collection:'events',cursor:null}),
        error=>error.status===403||error.status===401);
    }
  });
});

describe('Teia de Relações — decisões manuais e irreversibilidade',()=>{
  it('supports ratification, suspension and resumption without fabricating diplomatic opinion',async()=>{
    const f=fixture(),token='valid-narrator';
    const created=await f.service.execute(token,{action:'createTie',
      source:a,target:b,tieType:'treaty',title:'Trégua de Estradas',
      terms:'Acesso concedido',status:'proposed',
      reason:'Acordo debatido na Chancelaria',expectedVersion:0,
      requestKey:key(300)});
    const moves=[['active','Ratificação pelo Narrador'],
      ['suspended','Interrupção diplomática'],
      ['active','Retomada aprovada pelas Casas'],
      ['fulfilled','Cláusulas do tratado cumpridas']];
    let version=created.version;
    for(let i=0;i<moves.length;i++){
      const [status,reason]=moves[i];
      const next=await f.service.execute(token,{action:'transitionTie',
        id:created.id,status,reason,expectedVersion:version,
        requestKey:key(301+i)});
      assert.equal(next.status,status);
      assert.equal(next.version,++version);
    }
    await assert.rejects(f.service.execute(token,{action:'transitionTie',
      id:created.id,status:'active',reason:'Tentativa de reabrir acordo final',
      expectedVersion:version,requestKey:key(306)}),
      error=>error.status===409);
    const state=await f.service.execute(token,{action:'overview'});
    assert.equal(state.ties.find(x=>x.id===created.id).status,'fulfilled');
    assert.equal(state.attitudes.length,0,'Pactos não criam opinião política automaticamente');
    assert.equal(state.events.filter(x=>x.subjectId===created.id).length,5);
  });
  it('records the rejection of a proposed treaty and keeps it in the audit',async()=>{
    const f=fixture(),token='valid-narrator';
    const item=await f.service.execute(token,{action:'createTie',
      source:a,target:b,tieType:'alliance',title:'Aliança rejeitada',
      status:'proposed',reason:'Proposta apresentada à corte',
      expectedVersion:0,requestKey:key(310)});
    const result=await f.service.execute(token,{action:'transitionTie',
      id:item.id,status:'rejected',reason:'A proposta foi recusada pelo Conselho',
      expectedVersion:1,requestKey:key(311)});
    assert.equal(result.status,'rejected');
    assert.equal((await f.service.execute(token,{action:'overview'}))
      .events.filter(e=>e.subjectId===item.id).length,2);
    await assert.rejects(f.service.execute(token,{action:'transitionTie',
      id:item.id,status:'active',reason:'Tentativa de reviver tratado',
      expectedVersion:2,requestKey:key(312)}),e=>e.status===409);
  });
  it('supports forgiven, broken and cancelled obligations as independent final outcomes',async()=>{
    const outcomes=['fulfilled','forgiven','broken','cancelled'];
    for(let i=0;i<outcomes.length;i++){
      const f=fixture(),token='valid-narrator';
      const created=await f.service.execute(token,{action:'createObligation',
        debtor:a,creditor:b,obligationType:'major_favor',
        title:'Compromisso do Conselho',details:'Apoio diplomático',
        reason:'Promessa formal feita pelo Narrador',expectedVersion:0,
        requestKey:key(320+i*3)});
      assert.equal(created.status,'open','Toda obrigação começa em aberto');
      const result=await f.service.execute(token,{action:'transitionObligation',
        id:created.id,status:outcomes[i],
        reason:'Decisão final do Narrador sobre o compromisso',
        expectedVersion:1,requestKey:key(321+i*3)});
      assert.equal(result.status,outcomes[i]);
      assert.equal((await f.service.execute(token,{action:'overview'}))
        .events.filter(x=>x.subjectId===created.id).length,2);
      await assert.rejects(f.service.execute(token,{action:'transitionObligation',
        id:created.id,status:'open',
        reason:'Reversão não permitida de compromisso final',
        expectedVersion:2,requestKey:key(322+i*3)}),e=>e.status===409);
    }
  });
});

describe('Teia de Relações — revogação durante consultas privadas',()=>{
  it('discards already read results if Auth access is disabled before the response',async()=>{
    const requests=[
      {action:'overview'},
      {action:'listEvidence'},
      {action:'listPage',collection:'attitudes',cursor:null},
      {action:'listPage',collection:'events',cursor:null},
      {action:'focusRecords',focus:a},
      {action:'getAttitude',source:a,target:b},
    ];
    for(const request of requests){
      const f=fixture();
      f.revokeAtCheck(2);
      await assert.rejects(f.service.execute('valid-narrator',request),
        e=>e.status===401&&e.code==='authentication_required',
        'Auth revocation must close '+request.action);
    }
  });
});


describe('Teia compartilhada — público/editor, jogador e moderação exclusiva do Narrador',()=>{
  const bulletin={action:'publishBulletin',sourceHouseId:a.id,targetHouseId:b.id,
    type:'alliance',title:'Aliança de estradas',
    summary:'As duas Casas reconheceram publicamente seu acordo de passagem.',
    expectedVersion:0,requestKey:key(9850)};
  const proposal={action:'submitPlayerProposal',houseId:a.id,targetHouseId:b.id,
    type:'contact',title:'Pedir audiência',
    message:'Solicitamos uma audiência diplomática para discutir segurança.',
    requestKey:key(9860)};
  it('starts with only official House names; never exposes existing private records',async()=>{
    const f=fixture();
    f.put(f.runtime+'/relationsAttitudes/secret-attitude',{id:'secret-attitude',
      source:a,target:b,disposition:-3,reason:'hidden-attitude'});
    f.put(f.runtime+'/relationsTies/private-treaty',{id:'private-treaty',
      source:a,target:b,title:'hidden-treaty',terms:'hidden-terms',status:'active'});
    f.put(f.runtime+'/spyOperations/spying',{id:'spying',codename:'hidden-agent'});
    for(const token of ['valid-jogador','valid-editor']){
      const view=await f.service.execute(token,{action:'audienceOverview'});
      assert.ok(view.houses.length>=173);
      assert.ok(view.houses.some(h=>h.id==='phelles'));
      assert.deepEqual(view.notices,[]);
      assert.deepEqual(view.proposals,[]);
      const serialized=JSON.stringify(view);
      for(const secret of ['hidden-attitude','hidden-treaty','hidden-terms',
        'hidden-agent','secret-attitude','private-treaty'])
        assert.equal(serialized.includes(secret),false,secret);
    }
    await assert.rejects(f.service.execute('valid-jogador',{action:'overview'}),
      e=>e.status===403);
    await assert.rejects(f.service.execute('valid-jogador',{action:'focusSignals',focus:a}),
      e=>e.status===403);
  });
  it('only explicit narrator-authored bulletins appear for both audiences',async()=>{
    const f=fixture();
    const result=await f.service.execute('valid-narrator',bulletin);
    assert.equal(result.status,null);
    const replay=await f.service.execute('valid-narrator',bulletin);
    assert.equal(replay.duplicate,true);
    assert.equal(replay.id,result.id);
    const op=f.store.get(f.runtime+'/relationsBulletins/'+result.id);
    f.put(f.runtime+'/relationsBulletins/'+result.id,{
      ...op,internalDecision:'do-not-reveal',secretAgent:'do-not-reveal-spy',
    });
    for(const role of ['valid-jogador','valid-editor']){
      const view=await f.service.execute(role,{action:'audienceOverview'});
      assert.equal(view.notices.length,1);
      assert.equal(view.notices[0].title,bulletin.title);
      assert.ok(!JSON.stringify(view).includes('do-not-reveal'));
      assert.deepEqual(Object.keys(view.notices[0]).sort(),
        ['id','sourceHouseId','targetHouseId','type','title','summary','publishedAt'].sort());
    }
    const gm=await f.service.execute('valid-narrator',{action:'listNarratorBulletins'});
    assert.equal(gm.rows.length,1);
    const end=await f.service.execute('valid-narrator',{
      action:'withdrawBulletin',id:result.id,expectedVersion:1,
      reason:'O comunicado foi substituído pelo novo despacho.',
      requestKey:key(9851),
    });
    assert.equal(end.version,2);
    for(const role of ['valid-jogador','valid-editor']){
      const view=await f.service.execute(role,{action:'audienceOverview'});
      assert.deepEqual(view.notices,[]);
    }
    assert.deepEqual((await f.service.execute('valid-narrator',{
      action:'overview',
    })).ties,[]);
  });
  it('refuses player/editor publication, forged fields, and invalid official Houses',async()=>{
    const f=fixture();
    for(const role of ['valid-jogador','valid-editor']){
      await assert.rejects(f.service.execute(role,bulletin),
        e=>e.status===403);
      await assert.rejects(f.service.execute(role,{action:'listNarratorBulletins'}),
        e=>e.status===403);
      await assert.rejects(f.service.execute(role,{action:'listNarratorRequests'}),
        e=>e.status===403);
    }
    await assert.rejects(f.service.execute('valid-narrator',{
      ...bulletin,targetHouseId:'house-not-registered',
      requestKey:key(9852),
    }),e=>e.status===404);
    await assert.rejects(f.service.execute('valid-narrator',{
      ...bulletin,spyDossier:'secret',
      requestKey:key(9853),
    }),e=>e.status===400);
    await assert.rejects(f.service.execute('valid-jogador',{
      action:'audienceOverview',role:'narrador',
    }),e=>e.status===400);
  });
  it('lets players propose from editable Houses only; proposals are hidden from Editor',async()=>{
    const f=fixture();
    const result=await f.service.execute('valid-jogador',proposal);
    assert.equal(result.status,'pending');
    const re=await f.service.execute('valid-jogador',proposal);
    assert.equal(re.id,result.id);
    assert.equal(re.duplicate,true);
    const player=await f.service.execute('valid-jogador',{action:'audienceOverview'});
    const editor=await f.service.execute('valid-editor',{action:'audienceOverview'});
    assert.deepEqual(player.editableHouseIds,[a.id]);
    assert.equal(player.proposals.length,1);
    assert.equal(player.proposals[0].id,result.id);
    assert.deepEqual(editor.proposals,[]);
    assert.deepEqual(editor.editableHouseIds,[]);
    assert.equal(JSON.stringify(editor).includes(proposal.message),false);
    await assert.rejects(f.service.execute('valid-editor',proposal),
      e=>e.status===403);
    await assert.rejects(f.service.execute('valid-jogador',{
      ...proposal,houseId:b.id,targetHouseId:a.id,requestKey:key(9861),
    }),e=>e.status===403);
    await assert.rejects(f.service.execute('valid-jogador',{
      ...proposal,targetHouseId:a.id,requestKey:key(9862),
    }),e=>e.status===400);
    await assert.rejects(f.service.execute('valid-jogador',{
      ...proposal,admin:true,requestKey:key(9863),
    }),e=>e.status===400);
    const narrator=await f.service.execute('valid-narrator',{
      action:'listNarratorRequests',
    });
    assert.equal(narrator.rows.length,1);
    assert.equal(narrator.rows[0].message,proposal.message);
  });
  it('allows narrator response but never creates a public bulletin or political tie',async()=>{
    const f=fixture();
    const created=await f.service.execute('valid-jogador',proposal);
    const decision=await f.service.execute('valid-narrator',{
      action:'reviewPlayerProposal',id:created.id,expectedVersion:1,
      decision:'acknowledged',reply:'A solicitação foi recebida pelo conselho.',
      requestKey:key(9870),
    });
    assert.equal(decision.version,2);
    const player=await f.service.execute('valid-jogador',{action:'audienceOverview'});
    assert.equal(player.proposals[0].status,'acknowledged');
    assert.equal(player.proposals[0].reply,'A solicitação foi recebida pelo conselho.');
    const editor=await f.service.execute('valid-editor',{action:'audienceOverview'});
    assert.deepEqual(editor.notices,[]);
    assert.equal(JSON.stringify(editor).includes('A solicitação'),false);
    const gm=await f.service.execute('valid-narrator',{action:'overview'});
    assert.deepEqual(gm.ties,[]);
    assert.deepEqual(gm.attitudes,[]);
    await assert.rejects(f.service.execute('valid-jogador',{
      action:'reviewPlayerProposal',id:created.id,expectedVersion:2,
      decision:'declined',reply:'Tentativa de modificação indevida',
      requestKey:key(9871),
    }),e=>e.status===403);
  });
  it('keeps public diplomacy available after player loses a former House',async()=>{
    const f=fixture();
    const created=await f.service.execute('valid-jogador',proposal);
    assert.ok(created.id);
    const oldScope={userId:'uid-jogador',profile:'jogador',
      active:true,admin:false,requirePasswordChange:false,
      memberHouseIds:[],editHouseIds:[]};
    f.put(f.domain+'/access/uid-jogador',oldScope);
    const shared=await f.service.execute('valid-jogador',{action:'audienceOverview'});
    assert.equal(shared.audience,'jogador');
    assert.ok(shared.houses.length>=173);
    assert.deepEqual(shared.editableHouseIds,[]);
    assert.deepEqual(shared.proposals,[]);
    assert.equal(JSON.stringify(shared).includes(proposal.message),false);
    await assert.rejects(f.service.execute('valid-jogador',proposal),
      e=>e.status===403);
    // Regranted permission makes the preserved proposal visible to its same author.
    f.put(f.domain+'/access/uid-jogador',{
      ...oldScope,memberHouseIds:[a.id],editHouseIds:[a.id],
    });
    const restored=await f.service.execute('valid-jogador',{action:'audienceOverview'});
    assert.equal(restored.proposals[0].id,created.id);
  });
  it('pages 124 private player proposals and Narrator requests by authenticated UID',async()=>{
    const f=fixture();
    for(let i=0;i<124;i++){
      const id='prop-'+String(i).padStart(4,'0');
      f.put(f.runtime+'/relationsPlayerRequests/'+id,{
        id,houseId:a.id,targetHouseId:b.id,type:'contact',
        title:'Consulta diplomática '+i,
        message:'Mensagem reservada da Casa à sua própria administração.',
        status:'pending',version:1,schemaVersion:1,createdBy:'uid-jogador',
        createdAt:'2026-11-30T12:00:00Z',
        internalNarratorNote:'never-show-secret-'+i,
      });
    }
    // Another account's proposal must NEVER be included in the player's pages.
    f.put(f.runtime+'/relationsPlayerRequests/prop-other',{
      id:'prop-other',houseId:a.id,targetHouseId:b.id,type:'contact',
      title:'Outra Casa',message:'Nunca revelar mensagem privada de outro jogador.',
      status:'pending',version:1,schemaVersion:1,createdBy:'uid-different',
      createdAt:'2026-11-30T12:00:00Z',
    });
    const initial=await f.service.execute('valid-jogador',{action:'audienceOverview'});
    assert.equal(initial.proposals.length,50);
    assert.equal(initial.pagination.proposals.hasMore,true);
    const playerRows=[...initial.proposals];
    let cursor=initial.pagination.proposals.nextCursor;
    while(cursor){
      const page=await f.service.execute('valid-jogador',{
        action:'audienceProposalsPage',cursor,
      });
      playerRows.push(...page.rows);
      cursor=page.nextCursor;
    }
    assert.equal(playerRows.length,124);
    assert.equal(new Set(playerRows.map(row=>row.id)).size,124);
    assert.ok(!JSON.stringify(playerRows).includes('never-show-secret'));
    assert.ok(!JSON.stringify(playerRows).includes('prop-other'));
    await assert.rejects(f.service.execute('valid-editor',{
      action:'audienceProposalsPage',cursor:initial.pagination.proposals.nextCursor,
    }),e=>e.status===403);
    await assert.rejects(f.service.execute('valid-jogador',{
      action:'audienceProposalsPage',cursor:'prop-other',
    }),e=>e.status===409);
    const narratorRows=[];
    let gmCursor=null;
    do{
      const page=await f.service.execute('valid-narrator',{
        action:'listNarratorRequests',
        ...(gmCursor?{cursor:gmCursor}:{}),
      });
      narratorRows.push(...page.rows);
      gmCursor=page.nextCursor;
    }while(gmCursor);
    assert.equal(narratorRows.length,125);
    assert.equal(new Set(narratorRows.map(row=>row.id)).size,125);
  });
  it('paginates Narrator bulletins including withdrawn, never publicizing them',async()=>{
    const f=fixture();
    for(let i=0;i<121;i++){
      const id='note-'+String(i).padStart(4,'0');
      f.put(f.runtime+'/relationsBulletins/'+id,{
        id,sourceHouseId:a.id,targetHouseId:b.id,type:'treaty',
        title:'Boletim oficial '+i,
        summary:'Informação divulgada pela corte para as Casas e a Redação.',
        state:i%7===0?'withdrawn':'published',schemaVersion:1,version:1,
        publishedAt:'2026-11-30T18:00:00Z',
      });
    }
    const all=[];
    let cursor=null;
    do{
      const page=await f.service.execute('valid-narrator',{
        action:'listNarratorBulletins',...(cursor?{cursor}:{}),
      });
      all.push(...page.rows);
      cursor=page.nextCursor;
    }while(cursor);
    assert.equal(all.length,121);
    assert.equal(new Set(all.map(row=>row.id)).size,121);
    assert.ok(all.some(row=>row.state==='withdrawn'));
    const editor=await f.service.execute('valid-editor',{action:'audienceOverview'});
    assert.equal(editor.notices.every(row=>!all.some(item=>
      item.id===row.id&&item.state==='withdrawn')),true);
    await assert.rejects(f.service.execute('valid-editor',{
      action:'listNarratorBulletins',cursor:all[49].id,
    }),e=>e.status===403);
  });
  it('filters pending Narrator proposals across pages without hiding older pending records',async()=>{
    const f=fixture();
    for(let i=0;i<112;i++){
      const id='queue-'+String(i).padStart(4,'0');
      f.put(f.runtime+'/relationsPlayerRequests/'+id,{
        id,houseId:a.id,targetHouseId:b.id,type:'contact',
        title:'Proposta diplomática '+i,
        message:'O lorde solicita uma audiência com a Casa vizinha.',
        status:i%4===0?'acknowledged':'pending',
        version:1,schemaVersion:1,createdBy:'uid-jogador',
        createdAt:'2026-11-30T12:00:00Z',
        reply:i%4===0?'Proposta analisada pela corte.':null,
      });
    }
    const pending=[];
    let cursor=null;
    do{
      const page=await f.service.execute('valid-narrator',{
        action:'listNarratorRequests',status:'pending',
        ...(cursor?{cursor}:{}),
      });
      pending.push(...page.rows);
      cursor=page.nextCursor;
    }while(cursor);
    assert.equal(pending.length,84);
    assert.equal(pending.every(row=>row.status==='pending'),true);
    const complete=await f.service.execute('valid-narrator',{
      action:'listNarratorRequests',status:'all',
    });
    assert.equal(complete.rows.length,50);
    assert.ok(complete.rows.some(row=>row.status==='acknowledged'));
    await assert.rejects(f.service.execute('valid-narrator',{
      action:'listNarratorRequests',status:'pending',cursor:'queue-0000',
    }),e=>e.status===409);
    await assert.rejects(f.service.execute('valid-editor',{
      action:'listNarratorRequests',status:'pending',
    }),e=>e.status===403);
    await assert.rejects(f.service.execute('valid-jogador',{
      action:'listNarratorRequests',status:'invalid',
    }),e=>e.status===400);
  });
  it('redacts proposals from former Houses even across paginated pages',async()=>{
    const f=fixture();
    for(let i=0;i<60;i++){
      const id='old-'+String(i).padStart(4,'0');
      f.put(f.runtime+'/relationsPlayerRequests/'+id,{
        id,houseId:b.id,targetHouseId:a.id,type:'contact',
        title:'Antiga proposta '+i,
        message:'Mensagem da Casa à qual o jogador perdeu acesso.',
        status:'pending',version:1,schemaVersion:1,
        createdBy:'uid-jogador',createdAt:'2026-11-30T12:00:00Z',
      });
    }
    const view=await f.service.execute('valid-jogador',{action:'audienceOverview'});
    assert.deepEqual(view.proposals,[]);
    assert.equal(view.pagination.proposals.hasMore,true);
    const page=await f.service.execute('valid-jogador',{
      action:'audienceProposalsPage',cursor:view.pagination.proposals.nextCursor,
    });
    assert.deepEqual(page.rows,[]);
    assert.equal(page.hasMore,false);
  });
  it('pages 105 public notices deterministically without leaking withdrawn records',async()=>{
    const f=fixture();
    for(let i=0;i<105;i++){
      const id='pub-'+String(i).padStart(4,'0');
      f.put(f.runtime+'/relationsBulletins/'+id,{
        id,sourceHouseId:a.id,targetHouseId:b.id,type:'treaty',
        title:'Publicação número '+i,
        summary:'Despacho diplomático publicado para leitura de todas as Casas.',
        state:'published',schemaVersion:1,version:1,
        publishedAt:'2026-11-30T18:00:00Z',
      });
    }
    f.put(f.runtime+'/relationsBulletins/retired',{id:'retired',
      sourceHouseId:a.id,targetHouseId:b.id,type:'trade',
      title:'Antigo documento',summary:'Esta informação foi retirada da publicação.',
      state:'withdrawn',schemaVersion:1,version:2,publishedAt:'2026-11-30T18:00:00Z'});
    const first=await f.service.execute('valid-editor',{action:'audienceOverview'});
    assert.equal(first.notices.length,100);
    assert.equal(first.pagination.notices.hasMore,true);
    const second=await f.service.execute('valid-editor',{
      action:'audiencePage',cursor:first.pagination.notices.nextCursor,
    });
    assert.equal(second.rows.length,5);
    assert.equal(second.hasMore,false);
    assert.equal(new Set([...first.notices,...second.rows].map(x=>x.id)).size,105);
    assert.equal(JSON.stringify([...first.notices,...second.rows]).includes('retired'),false);
    await assert.rejects(f.service.execute('valid-editor',{
      action:'audiencePage',cursor:'../../raw-private',
    }),e=>e.status===400);
  });
});

describe('Teia — encaminhamento privado Casa-a-Casa com aceite do Narrador',()=>{
  it('não transmite a mensagem original nem permite Editor, autor ou outra Casa ler destino',async()=>{
    const f=fixture();
    const original=await f.service.execute('valid-jogador',{
      action:'submitPlayerProposal',houseId:a.id,targetHouseId:b.id,
      type:'contact',title:'Audiência reservada',
      message:'SEGREDO-DO-AUTOR: motivos internos que não podem ser transmitidos.',
      requestKey:key('author-forward'),
    });
    await assert.rejects(()=>f.service.execute('valid-jogador',{
      action:'forwardPlayerProposal',proposalId:original.id,
      title:'Convite',summary:'Não é autorizado criar comunicado.',
      requestKey:key('bad-narrator'),expectedVersion:1,
    }),e=>e.status===403);
    const forwarded=await f.service.execute('valid-narrator',{
      action:'forwardPlayerProposal',proposalId:original.id,expectedVersion:1,
      title:'Convite para audiência',
      summary:'O Conselho convida esta Casa a responder sobre uma audiência diplomática.',
      requestKey:key('narrator-forward'),
    });
    assert.equal(forwarded.status,'awaiting');
    const same=await f.service.execute('valid-narrator',{
      action:'forwardPlayerProposal',proposalId:original.id,expectedVersion:1,
      title:'Convite para audiência',
      summary:'O Conselho convida esta Casa a responder sobre uma audiência diplomática.',
      requestKey:key('narrator-forward'),
    });
    assert.equal(same.duplicate,true);
    await assert.rejects(()=>f.service.execute('valid-narrator',{
      action:'forwardPlayerProposal',proposalId:original.id,expectedVersion:1,
      title:'Outro encaminhamento',summary:'Não permitir envio duplicado da mesma proposta.',
      requestKey:key('second-forward'),
    }),e=>e.status===409);
    for(const token of ['valid-editor','valid-jogador']){
      await assert.rejects(()=>f.service.execute(token,{
        action:'listIncomingForwarded',houseId:b.id,
      }),e=>e.status===403);
    }
    await assert.rejects(()=>f.service.execute('valid-jogador-b',{
      action:'listIncomingForwarded',houseId:a.id,
    }),e=>e.status===403);
    const inbox=await f.service.execute('valid-jogador-b',{
      action:'listIncomingForwarded',houseId:b.id,
    });
    assert.equal(inbox.rows.length,1);
    assert.equal(inbox.rows[0].id,forwarded.id);
    assert.ok(!JSON.stringify(inbox).includes('SEGREDO-DO-AUTOR'));
    assert.ok(!JSON.stringify(inbox).includes(original.id));
    assert.ok(!JSON.stringify(inbox).includes('uid-jogador'));
    const reply=await f.service.execute('valid-jogador-b',{
      action:'respondForwarded',id:forwarded.id,expectedVersion:1,
      reply:'Nossa Casa enviará um representante ao encontro proposto.',
      requestKey:key('target-reply'),
    });
    assert.equal(reply.status,'answered');
    const replay=await f.service.execute('valid-jogador-b',{
      action:'respondForwarded',id:forwarded.id,expectedVersion:1,
      reply:'Nossa Casa enviará um representante ao encontro proposto.',
      requestKey:key('target-reply'),
    });
    assert.equal(replay.duplicate,true);
    // Losing House edit membership revokes even the idempotent replay endpoint.
    f.put(f.domain+'/access/uid-jogador-b',{
      userId:'uid-jogador-b',profile:'jogador',active:true,admin:false,
      requirePasswordChange:false,memberHouseIds:[b.id],editHouseIds:[],
    });
    await assert.rejects(()=>f.service.execute('valid-jogador-b',{
      action:'respondForwarded',id:forwarded.id,expectedVersion:1,
      reply:'Nossa Casa enviará um representante ao encontro proposto.',
      requestKey:key('target-reply'),
    }),e=>e.status===403);
    await assert.rejects(()=>f.service.execute('valid-jogador',{
      action:'respondForwarded',id:forwarded.id,expectedVersion:2,
      reply:'Minha Casa não tem direito de resposta.',requestKey:key('forbidden'),
    }),e=>e.status===403);
    const narrator=await f.service.execute('valid-narrator',{
      action:'listNarratorForwarded',
    });
    assert.equal(narrator.rows[0].sourceProposalId,original.id);
    assert.equal(narrator.rows[0].status,'answered');
    assert.match(narrator.rows[0].reply,/representante/);
    const author=await f.service.execute('valid-jogador',{
      action:'audienceOverview',
    });
    assert.equal(author.proposals[0].status,'pending');
    assert.equal(author.proposals[0].reply,null);
    assert.ok(!JSON.stringify(author).includes('representante'));
  });
});


describe('Teia — importação canônica sem alterar o estágio de Casas',()=>{
  it('Narrador vincula Casa de arquivo e organização canônica, sem falsificar disposição',async()=>{
    const f=fixture();
    const archive={kind:'house',id:'phelles'};
    const faction={kind:'faction',id:'catalog-faction-zhentarim'};
    const before=await f.service.execute('valid-narrator',{action:'overview'});
    assert.ok(before.houses.some(h=>h.id==='phelles'&&h.catalogOnly));
    assert.ok(before.entities.some(e=>e.id===faction.id&&e.catalogOnly));
    assert.equal(before.attitudes.length,0);
    const created=await f.service.execute('valid-narrator',{
      action:'setAttitude',source:archive,target:faction,disposition:-1,
      reason:'Decisão formal e documentada pelo narrador',
      expectedVersion:0,requestKey:key('archive-faction'),
    });
    assert.equal(created.version,1);
    const after=await f.service.execute('valid-narrator',{action:'overview'});
    assert.equal(after.attitudes.length,1);
    const opposite=await f.service.execute('valid-narrator',{
      action:'setAttitude',source:faction,target:archive,disposition:1,
      reason:'Perspectiva independente registrada pelo narrador',
      expectedVersion:0,requestKey:key('faction-archive'),
    });
    assert.notEqual(opposite.id,created.id);
    await assert.rejects(f.service.execute('valid-editor',{
      action:'setAttitude',source:faction,target:archive,disposition:0,
      reason:'Editor não decide política da campanha',expectedVersion:0,
      requestKey:key('editor-canon'),
    }),e=>e.status===403);
    const audience=await f.service.execute('valid-editor',{action:'audienceOverview'});
    assert.ok(audience.houses.some(h=>h.id==='phelles'));
    assert.ok(!JSON.stringify(audience).includes('Decisão formal'));
  });
  it('Jogador pode propor contato com Casa nobre do catálogo, mas só por sua Casa editável',async()=>{
    const f=fixture();
    const request={action:'submitPlayerProposal',houseId:a.id,targetHouseId:'phelles',
      type:'contact',title:'Audiência com a Coroa',
      message:'Solicitamos reunião formal com o emissário da Coroa nesta estação.',
      requestKey:key('proposal-crown')};
    const created=await f.service.execute('valid-jogador',request);
    assert.equal(created.status,'pending');
    await assert.rejects(f.service.execute('valid-editor',{...request,
      requestKey:key('editor-crown')}),e=>e.status===403);
    await assert.rejects(f.service.execute('valid-jogador',{
      ...request,houseId:'phelles',targetHouseId:a.id,
      requestKey:key('forged-crown'),
    }),e=>e.status===403);
  });
});


describe('Teia — arquivos extintos e sucessão confirmada em Helmlands',()=>{
  it('exibe Marliir e Obarskyr somente no acervo e mantém dez antigas vassalas sob Evenhand',async()=>{
    const f=fixture();
    const view=await f.service.execute('valid-narrator',{action:'overview'});
    // The fixture adds two operational Houses outside the canonical 173.
    assert.equal(view.houses.filter(h=>h.hierarchyKind!=='unmapped').length,173);
    assert.equal(view.houses.filter(h=>h.hierarchyKind!=='unmapped'&&!h.archived).length,171);
    assert.ok(view.houses.find(h=>h.id==='marliir').archived);
    assert.ok(view.houses.find(h=>h.id==='obarskyr').archived);
    const transfer=view.houses.filter(h=>h.formerParentHouseId==='marliir');
    assert.equal(transfer.length,10);
    assert.ok(transfer.every(h=>h.parentHouseId==='evenhand'&&!h.archived));
    assert.equal(view.houses.find(h=>h.id==='montgomery').parentHouseId,'iverson');
    assert.equal(view.totals.entities,view.houses.filter(h=>!h.archived).length+
      view.entities.filter(e=>!e.archived).length);
  });
  it('impede novos atos com Casas extintas preservando a consulta histórica',async()=>{
    const f=fixture();
    for(const id of ['marliir','obarskyr']){
      await assert.rejects(f.service.execute('valid-narrator',{
        action:'setAttitude',
        source:a,target:{kind:'house',id},
        disposition:1,reason:'Teste de ato indevido com Casa extinta',
        expectedVersion:0,requestKey:key('extinct-attitude-'+id),
      }),e=>e.status===409);
      await assert.rejects(f.service.execute('valid-jogador',{
        action:'submitPlayerProposal',houseId:a.id,targetHouseId:id,
        type:'contact',title:'Pedido impossível de contato',
        message:'Solicitamos uma audiência com uma Casa já extinta.',
        requestKey:key('extinct-proposal-'+id),
      }),e=>e.status===409);
    }
  });
});
