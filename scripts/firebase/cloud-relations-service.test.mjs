import assert from 'node:assert/strict';
import {describe,it} from 'node:test';
import {
  narratorAllowed,relationId,parseAttitude,parseEntity,parseTie,
  parseObligation,transitionAllowed,digest,
} from './cloud-relations-core.mjs';
import {createFirebaseCloudRelations} from './cloud-relations-service.mjs';

const snapshot='a'.repeat(64);
const a={kind:'house',id:'house-a'},b={kind:'house',id:'house-b'};
const makeRef=(path,store)=>({
  path,id:path.split('/').at(-1),
  doc(id){return makeRef(path+'/'+id,store);},
  collection(name){return makeRef(path+'/'+name,store);},
  async get(){return makeDoc(path,store.get(path));},
  limit(max){return makeQuery(path,store,max);},
  orderBy(field,dir){return makeQuery(path,store,Infinity,field,dir);},
});
function makeDoc(path,value){
  return {id:path.split('/').at(-1),exists:value!==undefined,
    data:()=>value?structuredClone(value):undefined};
}
function makeQuery(path,store,max,sortField=null,sortDirection='asc'){
  return {
    async get(){
      const prefix=path+'/',rows=[...store.entries()].filter(([k])=>
        k.startsWith(prefix)&&!k.slice(prefix.length).includes('/'));
      if(sortField)rows.sort((a,b)=>{
        const v=String(a[1][sortField]??'').localeCompare(String(b[1][sortField]??''));
        return sortDirection==='desc'?-v:v;
      });
      const docs=rows.slice(0,max).map(([key,value])=>makeDoc(key,value));
      return {docs,size:docs.length};
    },
    limit(n){return makeQuery(path,store,n,sortField,sortDirection);},
    orderBy(k,d){return makeQuery(path,store,max,k,d);},
  };
}
function fixture(){
  const store=new Map();
  const db={
    collection(path){return makeRef(path,store);},
    async runTransaction(callback){
      let writing=false;
      const tx={
        async get(ref){
          if(writing)throw Error('read_after_write');
          return ref.get();
        },
        create(ref,value){
          writing=true;
          if(store.has(ref.path))throw Error('duplicate_document');
          store.set(ref.path,structuredClone(value));
        },
        set(ref,value){writing=true;store.set(ref.path,structuredClone(value));},
        update(ref,value){
          writing=true;
          if(!store.has(ref.path))throw Error('missing_document');
          store.set(ref.path,structuredClone(value));
        },
        delete(ref){writing=true;store.delete(ref.path);},
      };
      return callback(tx);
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
    userId:'uid-'+role,profile:role,active,admin,requirePasswordChange:false});
  for(const role of ['narrador','editor','jogador'])
    put(domain+'/access/uid-'+role,scope(role));
  let isDisabled=false;
  const auth={
    async verifyIdToken(token,revoked){
      assert.equal(revoked,true);
      return {uid:token==='valid-narrator'?'uid-narrador':
        token==='valid-editor'?'uid-editor':
        token==='valid-jogador'?'uid-jogador':'uid-invalid'};
    },
    async getUser(uid){return {uid,disabled:isDisabled};},
  };
  const service=createFirebaseCloudRelations({db,auth,snapshotId:snapshot,
    projectId:'cormyr',enabled:true,env:{},clock:()=>'2026-11-30T14:00:00Z'});
  return {service,store,put,domain,runtime,setDisabled:x=>{isDisabled=x;}};
}
const key=n=>('test_request_key_'+n);
describe('Teia de Relações — domínio e autorização',()=>{
  it('separates directional opinions; validates all basic records',()=>{
    assert.notEqual(relationId(a,b),relationId(b,a));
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
    assert.ok(parseObligation({debtor:a,creditor:b,obligationType:'debt',
      title:'Deve um navio',reason:'Compromisso registrado',
      requestKey:key(4),expectedVersion:0}));
    assert.equal(transitionAllowed('tie','broken','active'),false);
  });
  it('does not reveal any records to player, editor, disabled account, or missing identity',async()=>{
    const f=fixture();
    const check=async(token,action)=>assert.rejects(
      f.service.execute(token,{action}),
      e=>e.status===403||e.status===401);
    await check('valid-jogador','overview');
    await check('valid-editor','overview');
    await check('unknown-any','overview');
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
    assert.equal(page.houses.length,2);
    assert.equal(page.attitudes.length,2);
    assert.equal(page.entities.length,1);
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
