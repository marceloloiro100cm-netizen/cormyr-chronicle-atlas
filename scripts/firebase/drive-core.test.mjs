import test from 'node:test';
import assert from 'node:assert/strict';
import {validateEnvelope,allowed,canonical,digest,decide,retryDelay,filename,stamp,DriveError} from './drive-core.mjs';

const U1='11111111-1111-4111-8111-111111111111',U2='22222222-2222-4222-8222-222222222222';
const env=(o={})=>({schema:'cormyr-record-v1',entityType:'record',id:U1,houseId:'h1',playerId:null,visibility:'house',
  version:2,baseVersion:1,title:'T',content:'C',kind:'document',createdAt:'2026-01-01T00:00:00+00:00',
  updatedAt:'2026-01-02T00:00:00+00:00',authorName:'',mutationId:U1,origin:'site',...o});
const hb={id:'b',scope:'house',houseId:'h1',playerId:null,enabled:true,privacyReviewed:true,runtimeAuthorized:true,confirmedBy:'adm'};
const pb={...hb,scope:'player',houseId:null,playerId:U2,ownerUserId:'u'};
const code=fn=>{try{fn();}catch(e){assert.ok(e instanceof DriveError);return e.code;}return null;};
test('envelope validation is strict',()=>{
  assert.doesNotThrow(()=>validateEnvelope(env()));
  for(const bad of [env({extra:1}),env({schema:'x'}),env({version:0}),env({id:'nope'}),env({kind:'other'}),
    env({title:'x'.repeat(501)}),env({origin:'cloud'}),null,{...env(),mailLinks:{}}])
    assert.equal(code(()=>validateEnvelope(bad)),'invalid');
  const noTitle=env();delete noTitle.title;assert.equal(code(()=>validateEnvelope(noTitle)),'invalid');
});
test('allowed by scope and authorization flags',()=>{
  assert.equal(allowed(hb,env()),true);
  assert.equal(allowed(hb,env({houseId:'h2'})),false);
  assert.equal(allowed(hb,env({playerId:U2})),false);
  assert.equal(allowed(pb,env({visibility:'player',playerId:U2,houseId:'h1'})),true);
  assert.equal(allowed({...hb,runtimeAuthorized:false},env()),false);
  assert.equal(allowed({...hb,scope:'master'},env({visibility:'master'})),false); // record never master
});
test('decide and retry delay',()=>{
  const base=env({version:1,baseVersion:0}),site=base;
  assert.equal(decide(base,site,site),'noop');
  assert.equal(decide(base,env({version:1,baseVersion:0,content:'N'}),base),'export');
  assert.equal(decide(base,site,env({version:2,baseVersion:1,content:'R'})),'import');
  assert.equal(decide(base,env({version:1,baseVersion:0,content:'S'}),env({version:2,baseVersion:1,content:'R'})),'conflict');
  assert.deepEqual([1,2,3,9,30].map(retryDelay),[30000,60000,120000,3600000,3600000]);
});
const rec=(o={})=>({id:U1,houseId:'h1',playerId:null,visibility:'house',version:2,title:'T',content:'C',kind:'document',
  createdAt:'2026-01-01T00:00:00.000Z',updatedAt:'2026-01-02T00:00:00.000Z',...o});
