import assert from 'node:assert/strict';
import {describe,it} from 'node:test';
import {projectVassalSignals,projectSpyOperationalSignals,canonicalHouseStateHash} from './cloud-relations-signals.mjs';
const snap='a'.repeat(64);
describe('Teia — sinais oficiais, somente leitura',()=>{
  it('uses a stable hash independent of Firestore object insertion order',()=>{
    const left={houseId:'h1',vassals:[{id:'v1',name:'Vassala',status:'approved'}],
      identity:{region:'Dragon Coast',motto:'Honor'}};
    const right={identity:{motto:'Honor',region:'Dragon Coast'},
      vassals:[{status:'approved',name:'Vassala',id:'v1'}],houseId:'h1'};
    assert.equal(canonicalHouseStateHash(left),canonicalHouseStateHash(right));
    assert.notEqual(canonicalHouseStateHash(left),
      canonicalHouseStateHash({...left,identity:{...left.identity,motto:'Broken'}}));
    assert.throws(()=>canonicalHouseStateHash({a:undefined}),/invalid_house_state_hash/);
  });
  it('does not confuse proposed, approved and ended House vassalages',()=>{
    const source={houseId:'h1',vassals:[
      {id:'v1',houseId:'h2',name:'Casa Torchwinter',status:'approved',loyalty:'loyal'},
      {id:'v2',houseId:'not-canonical',name:'Casa sem cadastro',status:'proposed'},
      {id:'v3',houseId:'h3',name:'Casa antiga',status:'ended'},
    ]};
    const before=structuredClone(source);
    assert.deepEqual(projectVassalSignals(source,'h1',{h2:'Casa Torchwinter',h3:'Casa antiga'}),[
      {id:'v1',name:'Casa Torchwinter',status:'approved',loyalty:'loyal',linkedHouseId:'h2'},
      {id:'v2',name:'Casa sem cadastro',status:'proposed',loyalty:null,linkedHouseId:null},
      {id:'v3',name:'Casa antiga',status:'ended',loyalty:null,linkedHouseId:'h3'},
    ]);
    assert.deepEqual(source,before);
  });
  it('rejects bad vassalage sources instead of inventing an empty catalog',()=>{
    assert.throws(()=>projectVassalSignals(null,'h1',{}),/invalid_vassal_source/);
    assert.throws(()=>projectVassalSignals({houseId:'h2'},'h1',{}),/invalid_vassal_source/);
    assert.throws(()=>projectVassalSignals({houseId:'h1',vassals:[{id:'x',name:'Bad',
      houseId:'h2',status:'approved'},{id:'x',name:'Again',
      houseId:'h2',status:'approved'}]},'h1',{}),/invalid_vassal_source/);
  });
  it('shows only exact owner/target operational spy matches and never agents',()=>{
    const op=(id,owner,target,status='operating')=>({
      key:id,sourceSnapshotId:snap,
      payload:{id,ownerHouseId:owner,targetType:'house',targetId:target,
        status,missionKind:'house_recon',assetId:'secret-agent',requestedFields:['army']},
    });
    const rows=[op('op-1','h1','h2'),op('op-2','h2','h1'),
      op('op-3','h12','h3'),op('op-4','h2','h3'),
      {...op('region-op','h1','Dragon Coast'),payload:{
        ...op('region-op','h1','Dragon Coast').payload,targetType:'region'}},
    ];
    const projected=projectSpyOperationalSignals(rows,'h1',snap);
    assert.deepEqual(projected.map(p=>[p.id,p.role]),[['op-1','origin'],['op-2','target']]);
    const serialized=JSON.stringify(projected);
    assert.ok(!serialized.includes('secret-agent'));
    assert.ok(!serialized.includes('army'));
  });
  it('fails closed on forged overlays, duplicates and inconsistent snapshots',()=>{
    const op={key:'op-1',sourceSnapshotId:snap,payload:{
      id:'op-1',ownerHouseId:'h1',targetType:'house',targetId:'h2',
      status:'operating',missionKind:'house_recon'}};
    assert.throws(()=>projectSpyOperationalSignals([op,{...op}], 'h1',snap),
      /invalid_spy_source/);
    assert.throws(()=>projectSpyOperationalSignals([{...op,sourceSnapshotId:'b'.repeat(64)}],
      'h1',snap),/invalid_spy_source/);
    assert.throws(()=>projectSpyOperationalSignals([{...op,payload:{
      ...op.payload,status:'invented'}}],'h1',snap),/invalid_spy_source/);
  });
});
