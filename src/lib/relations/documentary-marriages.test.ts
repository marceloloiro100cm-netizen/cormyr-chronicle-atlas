import {describe,it,expect} from 'vitest';
import {documentaryMarriages,documentaryMarriageTies,marriagePair,marriagesForHouse} from './documentary-marriages';
import {buildRelationFocusGraph} from './map-model';
const ids=new Set(documentaryMarriages.flatMap(m=>[m.a,m.b]));
const house=(id:string)=>({kind:'house' as const,id});
describe('documentary marriages',()=>{
 it('contains unique non-self records with evidence and valid classifications',()=>{
  expect(new Set(documentaryMarriages.map(m=>marriagePair(m.a,m.b)+':'+m.personA)).size).toBe(documentaryMarriages.length);
  expect(documentaryMarriages.every(m=>m.a!==m.b&&m.note.length>10)).toBe(true);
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
});
