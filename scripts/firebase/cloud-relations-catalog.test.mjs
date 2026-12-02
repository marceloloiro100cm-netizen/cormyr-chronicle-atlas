import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {
  CORMYR_HOUSES,CORMYR_ENTITIES,CORMYR_HIERARCHY_AUDIT,
  canonicalHouse,canonicalEntity,mergeDiplomaticHouses,mergeDiplomaticEntities,
} from './cloud-relations-catalog.mjs';

const raw=readFileSync('public/cormyr/data.js','utf8');
const live=JSON.parse(raw.slice(raw.indexOf('{'),raw.lastIndexOf('}')+1));
const source=live.regions.flatMap(region=>region.houses.map(h=>({
  id:h.nobleId,name:h.name,region:h.region||region.name,
  parent:h.hierarchy?.parent??null,kind:h.hierarchy?.kind??'unknown',
  formerParent:h.hierarchy?.formerParent??null,extinct:h.extinct===true,
  note:h.hierarchy?.note??null,
})));
const byName=new Map(source.map(h=>[h.name.normalize('NFD')
  .replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/^casa\s+/,'').replace(/[^a-z0-9]/g,''),h.id]));
const parentId=name=>byName.get(name.normalize('NFD').replace(/[\u0300-\u036f]/g,'')
  .toLowerCase().replace(/^casa\s+/,'').replace(/[^a-z0-9]/g,''))??null;

test('catálogo de 173 Casas confere por ID, nome, região e vínculo com o acervo público atual',()=>{
  assert.equal(CORMYR_HOUSES.length,173);
  assert.equal(source.length,173);
  assert.equal(new Set(CORMYR_HOUSES.map(h=>h.id)).size,173);
  for(const house of source){
    const out=canonicalHouse(house.id);
    assert.ok(out,'Missing: '+house.id);
    assert.equal(out.name,house.name,house.id);
    assert.equal(out.region,house.region,house.id);
    assert.equal(out.hierarchyKind,house.kind,house.id);
    assert.equal(out.hierarchyNote,house.note,house.id);
    assert.equal(out.parentId,house.parent?parentId(house.parent):null,house.id);
    assert.equal(out.formerParentId??null,house.formerParent?parentId(house.formerParent):null,house.id);
    assert.equal(out.extinct===true,house.extinct,house.id);
  }
});
test('vassalagens: 170 vínculos atuais, nenhum histórico pendente e nenhum com Casa extinta',()=>{
  assert.equal(CORMYR_HIERARCHY_AUDIT.parentLinks,170);
  assert.equal(CORMYR_HIERARCHY_AUDIT.mappedLinks,170);
  assert.equal(CORMYR_HIERARCHY_AUDIT.activeLinks,170);
  assert.equal(CORMYR_HIERARCHY_AUDIT.historicalLinks,0);
  assert.equal(CORMYR_HIERARCHY_AUDIT.confirmedConnectedExtant,171);
  assert.deepEqual([...CORMYR_HIERARCHY_AUDIT.unconfirmedCurrent].sort(),
    []);
  assert.equal(CORMYR_HIERARCHY_AUDIT.extant,171);
  assert.equal(CORMYR_HIERARCHY_AUDIT.extinct,2);
  assert.equal(CORMYR_HIERARCHY_AUDIT.connectedExtant,171);
  assert.deepEqual(CORMYR_HIERARCHY_AUDIT.unconnectedExtant,[]);
  const byId=new Map(CORMYR_HOUSES.map(h=>[h.id,h]));
  for(const h of CORMYR_HOUSES){
    if(!h.parentId)continue;
    assert.ok(byId.has(h.parentId),'Orphan parent '+h.name);
    assert.notEqual(h.id,h.parentId,'Self vassal '+h.name);
    const visited=new Set([h.id]);
    let current=h;
    while(current.parentId){
      assert.ok(!visited.has(current.parentId),'Cycle '+h.name);
      visited.add(current.parentId);current=byId.get(current.parentId);
    }
  }
  assert.deepEqual([...CORMYR_HIERARCHY_AUDIT.unassigned].sort(),
    ['Marliir','Obarskyr'].sort());
  assert.equal(CORMYR_HIERARCHY_AUDIT.counts.documented,160);
  assert.equal(CORMYR_HIERARCHY_AUDIT.counts.regional,10);
  assert.equal(CORMYR_HIERARCHY_AUDIT.counts.historical,2);
});
test('Cinco organizações e Companhia de Comércio, sem opiniões políticas inventadas',()=>{
  assert.equal(CORMYR_ENTITIES.length,6);
  assert.equal(CORMYR_ENTITIES.filter(e=>e.kind==='faction').length,5);
  assert.equal(CORMYR_ENTITIES.filter(e=>e.kind==='merchant').length,1);
  assert.ok(canonicalEntity('faction','catalog-faction-zhentarim'));
  assert.ok(canonicalEntity('merchant','catalog-merchant-companhia-comercio'));
  assert.ok(CORMYR_ENTITIES.every(e=>!('disposition' in e)&&!('status' in e)));
});
test('fonte operacional prevalece sem modificar atividade nem duplicar organizações',()=>{
  const houses=mergeDiplomaticHouses([{id:'ashkar',name:'Ashkar',
    region:'Dragon Coast',crest:null},{id:'phelles',name:'Phelles atualizado',
    region:'Crownlands',crest:null}]);
  assert.equal(houses.length,173); // Ashkar and Phelles already occur in the source archive.
  assert.equal(houses.find(h=>h.id==='phelles').name,'Phelles atualizado');
  assert.equal(houses.find(h=>h.id==='phelles').catalogOnly,false);
  assert.equal(houses.find(h=>h.id==='evenhand').catalogOnly,true);
  const organizations=mergeDiplomaticEntities([{id:'custom-id',kind:'faction',
    name:'Harpistas',region:'Cormyr',version:1}]);
  assert.equal(organizations.length,6);
  assert.equal(organizations.filter(e=>e.name==='Harpistas').length,1);
  assert.equal(organizations.find(e=>e.name==='Harpistas').id,'custom-id');
});

test('171 das 171 Casas existentes conectadas; suseranias confirmadas',()=>{
  const extant=CORMYR_HOUSES.filter(h=>!h.extinct);
  const ids=new Set(extant.map(h=>h.id));
  const degrees=new Map(extant.map(h=>[h.id,0]));
  for(const house of extant){
    if(!house.parentId)continue;
    assert.ok(ids.has(house.parentId),'Suserana extinta ou ausente: '+house.name);
    degrees.set(house.id,degrees.get(house.id)+1);
    degrees.set(house.parentId,degrees.get(house.parentId)+1);
  }
  assert.equal([...degrees.values()].filter(n=>n>0).length,171);
  assert.deepEqual([...degrees.entries()].filter(([,n])=>!n),[]);
  assert.deepEqual(CORMYR_HOUSES.filter(h=>h.extinct).map(h=>h.name).sort(),
    ['Marliir','Obarskyr']);
  const moved=extant.filter(h=>h.formerParentId==='marliir');
  assert.equal(moved.length,10);
  assert.ok(moved.every(h=>h.parentId==='evenhand'&&h.hierarchyKind==='documented'));
  assert.deepEqual([...moved.map(h=>h.name)].sort(),[
    'Aunkspear','Axehand','Darendaal','Darstan','Dracohorn',
    'Emmarask','Huntingdown','Longbrooke','Redbow','Skatterhawk'].sort());
  assert.equal(canonicalHouse('montgomery').parentId,'iverson');
  assert.equal(canonicalHouse('drauthglas').parentId,'vaylan');
  for(const id of ['arcantlet','haldoneir','melliholli','tathcrown']){
    const house=canonicalHouse(id);assert.equal(house.parentId,'vaylan');assert.equal(house.formerParentId,'drauthglas');assert.equal(house.hierarchyKind,'documented');
  }
  assert.equal(canonicalHouse('erdusking').parentId,'evenhand');
  assert.equal(canonicalHouse('susfridun').parentId,'grandragon');
  assert.equal(canonicalHouse('von-der-harten').parentId,'phelles');
  assert.equal(canonicalHouse('susfridun').extinct===true,false);
  const merged=mergeDiplomaticHouses([]);
  assert.ok(merged.find(h=>h.id==='marliir').archived);
  assert.ok(merged.find(h=>h.id==='obarskyr').archived);
  assert.equal(merged.find(h=>h.id==='aunkspear').formerParentHouseId,'marliir');
});
