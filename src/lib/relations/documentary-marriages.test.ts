import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {documentaryMarriages,documentaryMarriageTies,legacyMarriageTiesOutsideCatalog,marriagePair,marriagesForHouse} from './documentary-marriages';
import {buildRelationFocusGraph} from './map-model';
const ids=new Set(documentaryMarriages.flatMap(m=>[m.a,m.b]));
const house=(id:string)=>({kind:'house' as const,id});
describe('documentary marriages',()=>{
 it('contains unique non-self records with evidence and valid classifications',()=>{
  expect(new Set(documentaryMarriages.map(m=>marriagePair(m.a,m.b)+':'+m.personA)).size).toBe(documentaryMarriages.length);
  expect(documentaryMarriages.every(m=>m.a!==m.b&&m.note.length>10)).toBe(true);
 });
 it('validates every documentary endpoint against the canonical 173-House catalog',()=>{
  const raw=readFileSync(resolve(process.cwd(),'public/cormyr/data.js'),'utf8');
  const data=JSON.parse(raw.slice(raw.indexOf('{'),raw.lastIndexOf('}')+1)) as {regions:{houses:{nobleId:string}[]}[]};
  const canonical=new Set(data.regions.flatMap(r=>r.houses.map(h=>h.nobleId)));
  expect(canonical.size).toBe(173);
  expect(documentaryMarriages.every(m=>canonical.has(m.a)&&canonical.has(m.b))).toBe(true);
  expect(new Set(documentaryMarriages.map(m=>[m.personA,m.personB].sort().join('|'))).size).toBe(documentaryMarriages.length);
 });
 it('consolidates multiple marriages into one bilateral edge and suppresses extinct endpoints',()=>{
  const active=new Set([...ids].filter(id=>id!=='marliir'&&id!=='obarskyr'));
  const a=documentaryMarriageTies('ravenhill',[],active).filter(t=>t.id==='documentary-marriage:calantar:ravenhill');
  const b=documentaryMarriageTies('calantar',[],active).filter(t=>t.id==='documentary-marriage:calantar:ravenhill');
  expect(a).toHaveLength(1);expect(b).toEqual(a);
  expect(a[0]?.title).toContain('Meryn Ravenhill');
  expect(a[0]?.title).toContain('Lyanna Ravenhill');
  expect(a[0]?.title).toContain('Bram Ravenhill');
  expect(documentaryMarriageTies('spurbright',[],active).some(t=>t.source.id==='marliir'||t.target.id==='marliir')).toBe(false);
 });
 it('projects confirmed marriages symmetrically without duplicate edges',()=>{
  const a=documentaryMarriageTies('ashkar',[],ids),b=documentaryMarriageTies('qazir',[],ids);
  expect(a).toHaveLength(1);expect(b).toEqual(a);
  expect(a[0]?.tieType).toBe('political_marriage');
  expect(a[0]?.id).toBe('documentary-marriage:ashkar:qazir');
 });
 it('does not project disputed, historical or archived records',()=>{
  expect(marriagesForHouse('buckfast').filter(r=>r.status==='disputed')).toHaveLength(2);
  expect(documentaryMarriageTies('buckfast',[],ids).some(t=>t.target.id==='ebonhawk'||t.source.id==='ebonhawk')).toBe(false);
  expect(documentaryMarriageTies('crownsilver',[],ids)).toEqual([]);
  expect(documentaryMarriageTies('ashkar',[],new Set(['ashkar']))).toEqual([]);
 });
 it('prefers an already registered active marriage regardless of direction',()=>{
  expect(documentaryMarriageTies('ashkar',[{source:house('qazir'),target:house('ashkar'),tieType:'political_marriage',status:'active'}],ids)).toEqual([]);
  expect(documentaryMarriageTies('ashkar',[{source:house('qazir'),target:house('ashkar'),tieType:'alliance',status:'active'}],ids)).toHaveLength(1);
 });
 it('passes current documentary links to the existing map without creating political scores or hierarchy',()=>{
  const ties=documentaryMarriageTies('ashkar',[],ids);
  const graph=buildRelationFocusGraph({focus:'house:ashkar',entities:[{...house('ashkar'),name:'Ashkar'},{...house('qazir'),name:'Qazir'}],attitudes:[],ties,obligations:[],includeVassalage:false});
  expect(graph.neighborKeys).toEqual(['house:qazir']);expect(graph.ties).toHaveLength(1);expect(graph.attitudes).toEqual([]);expect(graph.vassalages).toEqual([]);
 });
 it('fonte única: pactos de casamento fora do catálogo são divergências, os do catálogo não',()=>{
  const tie=(a:string,b:string,status='active')=>({id:a+b,source:house(a),target:house(b),tieType:'political_marriage',status});
  expect(legacyMarriageTiesOutsideCatalog([tie('qazir','ashkar')])).toEqual([]);
  expect(legacyMarriageTiesOutsideCatalog([tie('ashkar','phelles')]).map(t=>t.id)).toEqual(['ashkarphelles']);
  expect(legacyMarriageTiesOutsideCatalog([tie('ashkar','phelles','ended')])).toEqual([]);
  expect(legacyMarriageTiesOutsideCatalog([{...tie('ashkar','phelles'),tieType:'alliance'}])).toEqual([]);
 });
});
