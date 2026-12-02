import test from 'node:test';
import assert from 'node:assert/strict';
import * as n from './newspaper-core.mjs';

const ID='11111111-1111-4111-8111-111111111111';
const KEY='22222222-2222-4222-8222-222222222222';
const acc=o=>({userId:'u',active:true,requirePasswordChange:false,profile:'jogador',admin:false,
  playerId:'p',memberHouseIds:['hA'],editHouseIds:['hA'],...o});
const narrator=n.newspaperScope({uid:'u',access:acc({profile:'narrador',admin:true,playerId:null})});
const leo=n.newspaperScope({uid:'u',access:acc(),player:{userId:'u',name:'  Leonardo ',active:true,
  requirePasswordChange:false,rosterHouseId:'espiao'}});
const plain=n.newspaperScope({uid:'u',access:acc()});
const code=(fn)=>{try{fn();}catch(e){return e.code;}return null;};
const draft=()=>n.createEdition({input:{campaignDate:'1522-01-05'},actorUid:'u',id:ID,editionNo:1,now:'2026-01-01T00:00:00.000Z'});

test('authorization: narrator or Leonardo of the spy house edit; players read', () => {
  assert.equal(narrator.canEdit,true);
  assert.equal(leo.canEdit,true);
  assert.equal(plain.canEdit,false);
  assert.equal(plain.canRead,true);
  const otherHouse=n.newspaperScope({uid:'u',access:acc(),player:{userId:'u',name:'leonardo',active:true,
    requirePasswordChange:false,rosterHouseId:'outra'}});
  assert.equal(otherHouse.canEdit,false);
  assert.equal(code(()=>n.newspaperScope({uid:'u',access:acc({requirePasswordChange:true})})),'denied');
  assert.equal(code(()=>n.newspaperScope({uid:'u',access:acc({active:false})})),'denied');
  assert.equal(n.newspaperScope({uid:'u',access:acc({playerId:null})}).canRead,false);
});

test('create forces draft, v1, revision 0 and validates fields', () => {
  const e=draft();
  assert.equal(e.state,'draft');assert.equal(e.version,1);assert.equal(e.publicationRevision,0);
  assert.equal(e.title,n.DEFAULT_TITLE);
  assert.equal(code(()=>n.createEdition({input:{campaignDate:'1522-01-05',state:'published'},actorUid:'u',id:ID,editionNo:1})),'denied');
  assert.equal(code(()=>n.createEdition({input:{campaignDate:'1522-13-01'},actorUid:'u',id:ID,editionNo:1})),'invalid');
  assert.equal(code(()=>n.createEdition({input:{campaignDate:'1522-01-05',pdfPath:'other/x.pdf'},actorUid:'u',id:ID,editionNo:1})),'invalid');
  assert.equal(code(()=>n.createEdition({input:{campaignDate:'1522-01-05',blocks:new Array(81).fill({})},actorUid:'u',id:ID,editionNo:1})),'invalid');
  assert.equal(code(()=>n.createEdition({input:{campaignDate:'1522-01-05',fontStyle:'comic'},actorUid:'u',id:ID,editionNo:1})),'invalid');
});

const sheet=(state,version=3)=>({houseId:'hA',version,state:{phase:'active',month:4,base:{wealth:5},
  permanent:{wealth:0},...state}});
const story=(o={})=>n.commissionStory({scope:plain,houseId:'hA',title:'Titulo',body:'Corpo da noticia longo',
  imagePath:null,key:KEY,sheet:sheet({}),existingByKey:null,ledgerKeyTaken:false,pendingCount:0,newId:()=>ID,
  now:'t',...o});

test('commission debits one permanent Wealth with ledger and idempotency', () => {
  const r=story();
  assert.equal(r.sheet.state.permanent.wealth,-1);
  assert.equal(r.sheet.version,4);
  assert.equal(r.ledger.action,'newspaper_commission');assert.equal(r.ledger.campaignMonth,4);
  assert.equal(r.ledger.operationKey,KEY);assert.equal(r.commission.state,'pending');
  assert.equal(r.result.remainingWealthEstimate,4);
  const again=story({existingByKey:{id:'x',houseId:'hA'}});
  assert.equal(again.alreadyApplied,true);assert.equal(again.houseVersion,3);
  assert.equal(code(()=>story({existingByKey:{id:'x',houseId:'hB'}})),'conflict');
  assert.equal(code(()=>story({ledgerKeyTaken:true})),'conflict');
  assert.equal(code(()=>story({pendingCount:3})),'invalid');
});

test('commission authorization, validation and available Wealth', () => {
  assert.equal(code(()=>story({scope:n.newspaperScope({uid:'u',access:acc({editHouseIds:[]})})})),'denied');
  assert.equal(story({scope:narrator}).alreadyApplied,false);
  assert.equal(code(()=>story({title:'ab'})),'invalid');
  assert.equal(code(()=>story({body:'curto'})),'invalid');
  assert.equal(code(()=>story({imagePath:'hB/x.png'})),'invalid');
  assert.equal(code(()=>story({sheet:{...sheet({}),state:{...sheet({}).state,phase:'draft'}}})),'invalid');
  assert.equal(code(()=>story({sheet:sheet({base:{wealth:0}})})),'invalid');
  // allocated costs reduce the available Wealth
  const held=sheet({base:{wealth:2},holdings:[{status:'active',allocatedCosts:{wealth:2}}]});
  assert.equal(code(()=>story({sheet:held})),'invalid');
  const units=sheet({base:{wealth:2},units:[{destroyed:false,costs:[{resource:'wealth',mode:'allocation',amount:1}]}]});
  assert.equal(story({sheet:units}).result.remainingWealthEstimate,0);
  const region=sheet({regionalApplied:true,method:'rolled',identity:{region:'Dragon Coast'},base:{wealth:0}});
  assert.equal(n.wealthAvailable(region.state).available,20);
  const imported=sheet({regionalApplied:true,method:'import',identity:{region:'Dragon Coast'},base:{wealth:0}});
  assert.equal(n.wealthAvailable(imported.state).available,0);
  const cons=sheet({base:{wealth:0},mailConsequences:[{active:true,changes:{wealth:2}},{active:false,changes:{wealth:9}}]});
  assert.equal(n.wealthAvailable(cons.state).available,2);
  const destroyed=sheet({base:{wealth:3},holdings:[{status:'destroyed',allocatedCosts:{wealth:2}},
    {status:'destroyed',lostAllocation:true,allocatedCosts:{wealth:1}}]});
  assert.equal(n.wealthAvailable(destroyed.state).available,1);
});

test('rejection refunds Wealth once and needs a note', () => {
  const c={id:ID,houseId:'hA',title:'T',state:'pending',costWealth:1};
  const s=sheet({permanent:{wealth:-1}});
  const r=n.rejectCommission({scope:narrator,commission:c,note:' sem espaço ',sheet:s,ledgerKey:KEY,now:'t'});
  assert.equal(r.sheet.state.permanent.wealth,0);assert.equal(r.commission.state,'rejected');
  assert.equal(r.commission.rejectionNote,'sem espaço');assert.equal(r.ledger.action,'newspaper_commission_refund');
  assert.equal(code(()=>n.rejectCommission({scope:plain,commission:c,note:'abc',sheet:s,ledgerKey:KEY})),'denied');
  assert.equal(code(()=>n.rejectCommission({scope:narrator,commission:c,note:'a',sheet:s,ledgerKey:KEY})),'invalid');
  assert.equal(code(()=>n.rejectCommission({scope:narrator,commission:{...c,state:'rejected'},note:'abc',sheet:s,ledgerKey:KEY})),'invalid');
});

test('seen marks answered commissions of the house only', () => {
  const cs=[{id:'1',houseId:'hA',state:'rejected',seenAt:null},{id:'2',houseId:'hA',state:'pending',seenAt:null},
    {id:'3',houseId:'hB',state:'published',seenAt:null},{id:'4',houseId:'hA',state:'published',seenAt:'x'}];
  assert.deepEqual(n.markCommissionsSeen({scope:plain,houseId:'hA',commissions:cs,now:'t'}).map(c=>c.id),['1']);
  assert.equal(code(()=>n.markCommissionsSeen({scope:plain,houseId:'hB',commissions:cs})),'denied');
});
