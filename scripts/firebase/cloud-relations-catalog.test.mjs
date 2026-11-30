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
})));
const byName=new Map(source.map(h=>[h.name.normalize('NFD')
  .replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/^casa\s+/,'').replace(/[^a-z0-9]/g,''),h.id]));
const parentId=name=>byName.get(name.normalize('NFD').replace(/[\u0300-\u036f]/g,'')
  .toLowerCase().replace(/^casa\s+/,'').replace(/[^a-z0-9]/g,''))??null;

test('catálogo de 172 Casas confere por ID, nome, região e vínculo com o acervo público atual',()=>{
  assert.equal(CORMYR_HOUSES.length,172);
  assert.equal(source.length,172);
  assert.equal(new Set(CORMYR_HOUSES.map(h=>h.id)).size,172);
  for(const house of source){
    const out=canonicalHouse(house.id);
    assert.ok(out,'Missing: '+house.id);
    assert.equal(out.name,house.name,house.id);
    assert.equal(out.region,house.region,house.id);
    assert.equal(out.hierarchyKind,house.kind,house.id);
    assert.equal(out.parentId,house.parent?parentId(house.parent):null,house.id);
  }
});
test('vassalagens: 165 referências resolvidas, sem autorrelação, órfãos ou ciclos',()=>{
  assert.equal(CORMYR_HIERARCHY_AUDIT.parentLinks,165);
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
    ['Von der Harten','Erdusking','Marliir','Obarskyr','Montgomery','Drauthglas'].sort());
  assert.equal(CORMYR_HIERARCHY_AUDIT.counts.documented,141);
  assert.equal(CORMYR_HIERARCHY_AUDIT.counts.regional,10);
  assert.equal(CORMYR_HIERARCHY_AUDIT.counts.historical,16);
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
  assert.equal(houses.length,172); // Ashkar and Phelles already occur in the source archive.
  assert.equal(houses.find(h=>h.id==='phelles').name,'Phelles atualizado');
  assert.equal(houses.find(h=>h.id==='phelles').catalogOnly,false);
  assert.equal(houses.find(h=>h.id==='evenhand').catalogOnly,true);
  const organizations=mergeDiplomaticEntities([{id:'custom-id',kind:'faction',
    name:'Harpistas',region:'Cormyr',version:1}]);
  assert.equal(organizations.length,6);
  assert.equal(organizations.filter(e=>e.name==='Harpistas').length,1);
  assert.equal(organizations.find(e=>e.name==='Harpistas').id,'custom-id');
});

test('cobertura mínima: 170 Casas conectadas, Obarskyr e Montgomery sem fonte comprovada',()=>{
  const degrees=new Map(CORMYR_HOUSES.map(h=>[h.id,0]));
  for(const house of CORMYR_HOUSES){
    if(!house.parentId)continue;
    assert.ok(degrees.has(house.parentId),'Suserano não existe: '+house.name);
    degrees.set(house.id,degrees.get(house.id)+1);
    degrees.set(house.parentId,degrees.get(house.parentId)+1);
  }
  assert.equal([...degrees.values()].filter(n=>n>0).length,170);
  assert.deepEqual(CORMYR_HOUSES.filter(h=>!degrees.get(h.id)).map(h=>h.name).sort(),
    ['Obarskyr','Montgomery'].sort());
});
