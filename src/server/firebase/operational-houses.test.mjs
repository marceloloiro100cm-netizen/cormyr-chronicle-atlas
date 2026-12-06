import test from 'node:test';
import assert from 'node:assert/strict';
import {
  houseDocKey,isValidOperationalHouse,readHouseDoc,txReadHouseDoc,
  listOperationalHouses,toCampaignHouseRow,toHouseCatalogRow,
} from './operational-houses.mjs';

const SNAP='a'.repeat(64);
const validHouse=(id='susfridun')=>({
  sourceId:id,name:'Susfridun',region:'Dragon Coast',narrationGroup:'1',
  lordName:'Lorde Davi',castle:'Bastião Dracônico',motto:'Our Fist Is Your Instrument',
  crest:'data:image/png;base64,iVBORw0KGgo=',classification:'Casa de Jogador',
  narrativeText:'Casa costeira de Dragon Coast.',details:'',active:true,season:2,
  publicReviewed:true,createdAt:'2026-11-30T21:00:00Z',createdBy:'gm-uid',
  sourceSnapshotId:SNAP,version:1,
});

function fakeDb(records){
  const getDoc=path=>({exists:records.has(path),id:path.split('/').at(-1),data:()=>records.get(path)});
  const makeCol=prefix=>({
    doc:id=>({
      _path:`${prefix}/${id}`,
      get:async()=>getDoc(`${prefix}/${id}`),
      collection:sub=>makeCol(`${prefix}/${id}/${sub}`),
    }),
    limit:()=>({
      get:async()=>({
        docs:[...records.entries()]
          .filter(([k])=>k.startsWith(prefix+'/')&&!k.slice(prefix.length+1).includes('/'))
          .map(([k,v])=>({id:k.split('/').at(-1),data:()=>v})),
      }),
    }),
  });
  return {collection:name=>makeCol(name)};
}

test('operationalHouses validates documents and merges with imported houses',async()=>{
  const records=new Map();
  const h=validHouse('susfridun');
  assert.equal(isValidOperationalHouse(h,'susfridun',SNAP),true);
  assert.equal(isValidOperationalHouse({...h,season:1},'susfridun',SNAP),false);
  assert.equal(isValidOperationalHouse({...h,crest:'javascript:alert(1)'},'susfridun',SNAP),false);

  records.set(`campaignCloudRuntime/${SNAP}/operationalHouses/${houseDocKey('susfridun')}`,h);
  records.set(`migrationDomainStage/${SNAP}/houses/${houseDocKey('ashkar')}`,{sourceId:'ashkar',active:true,season:2,name:'Ashkar'});
  const db=fakeDb(records);

  const opDoc=await readHouseDoc(db,SNAP,'susfridun');
  assert.equal(opDoc.exists,true);
  assert.equal(opDoc.data().name,'Susfridun');

  const impDoc=await readHouseDoc(db,SNAP,'ashkar');
  assert.equal(impDoc.exists,true);
  assert.equal(impDoc.data().name,'Ashkar');

  const tx={get:async ref=>ref.get()};
  const txOp=await txReadHouseDoc(tx,db,SNAP,'susfridun');
  assert.equal(txOp.exists,true);
  assert.equal(txOp.data().sourceId,'susfridun');

  const listed=await listOperationalHouses(db,SNAP);
  assert.equal(listed.length,1);
  assert.equal(listed[0].sourceId,'susfridun');

  const row=toCampaignHouseRow(h);
  assert.equal(row.id,'susfridun');
  assert.equal(row.lord_name,'Lorde Davi');
  const cat=toHouseCatalogRow(h);
  assert.equal(cat.id,'susfridun');
  assert.equal(cat.public_reviewed,true);
});
