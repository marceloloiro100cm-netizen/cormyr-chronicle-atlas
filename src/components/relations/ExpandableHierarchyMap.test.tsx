import {afterEach,describe,expect,it,vi} from 'vitest';
import {cleanup,fireEvent,render,screen} from '@testing-library/react';
import {buildHierarchyMap,type HierarchyHouse} from '@/lib/relations/hierarchy-map';
import {ExpandableHierarchyMap} from './ExpandableHierarchyMap';
import {readFileSync} from 'node:fs';
const house=(id:string,parentHouseId:string|null,hierarchyKind='documented',extinct=false):HierarchyHouse=>
 ({kind:'house',id,name:id,parentHouseId,hierarchyKind,extinct});
const entities=[house('phelles',null,'crown'),house('grandragon','phelles','regional'),
 house('susfridun','grandragon'),house('vassala','susfridun'),house('marliir','phelles','historical',true),
 house('indefinida','phelles','unknown'),house('passada','phelles','historical')];
afterEach(cleanup);
describe('Teia de vassalagem expansível',()=>{
 it('valida o cadastro de 173 Casas e os 18 vínculos diretos da Coroa',()=>{
  const csv=readFileSync('docs/teia-relacoes/VALIDACAO-VASSALAGEM-173.csv','utf8');
  const rows=csv.trim().split(/\r?\n/).slice(1).map(l=>l.split(';'));
  const houses=rows.map(h=>house(h[0]!,h[4]||null,h[7],h[3]!=='existente'));
  const initial=buildHierarchyMap(houses,'phelles',new Set(['phelles']));
  expect(initial.points).toHaveLength(19);
  expect(initial.points.filter(p=>p.regional)).toHaveLength(10);
  expect(initial.reachable.size).toBe(171);
  const full=buildHierarchyMap(houses,'phelles',initial.reachable);
  expect(full.points).toHaveLength(171);
  expect(new Set(full.points.map(p=>p.id)).size).toBe(171);
  expect(full.points.find(p=>p.id==='susfridun')?.parentId).toBe('grandragon');
 });
 it('expande e recolhe ramos sem mudar a Casa central, excluindo vínculos históricos e indefinidos',()=>{
  const focus=vi.fn();
  const {container}=render(<ExpandableHierarchyMap rootId="phelles" entities={entities} crest={()=>null} onFocus={focus}/>);
  expect(container.querySelectorAll('[data-hierarchy-node]')).toHaveLength(2);
  fireEvent.click(screen.getByRole('button',{name:/grandragon — Abrir/}));
  expect(container.querySelectorAll('[data-hierarchy-node]')).toHaveLength(3);
  fireEvent.click(screen.getByRole('button',{name:/susfridun — Abrir/}));
  expect(container.querySelectorAll('[data-hierarchy-node]')).toHaveLength(4);
  fireEvent.click(screen.getByRole('button',{name:/grandragon — Recolher/}));
  expect(container.querySelectorAll('[data-hierarchy-node]')).toHaveLength(2);
  expect(focus).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button',{name:'Abrir todos'}));
  expect(container.querySelectorAll('[data-hierarchy-node]')).toHaveLength(4);
  fireEvent.click(screen.getByRole('button',{name:'Recolher ramos'}));
  expect(container.querySelectorAll('[data-hierarchy-node]')).toHaveLength(2);
 });
 it('não recursa infinitamente em ciclo e não inclui Casas extintas',()=>{
  const result=buildHierarchyMap([house('a','b'),house('b','a'),house('c','a','documented',true)],'a',new Set(['a','b','c']));
  expect(result.points.map(p=>p.id)).toEqual(['a','b']);
 });
 it('roda livre antes de clicar e depois de clicar fora',()=>{
  render(<ExpandableHierarchyMap rootId="phelles" entities={entities} crest={()=>null} onFocus={()=>{}}/>);
  const svg=screen.getByRole('group',{name:'Mapa hierárquico de phelles'});
  const wheel=()=>{const ev=new WheelEvent('wheel',{deltaY:-100,bubbles:true,cancelable:true});fireEvent(svg,ev);return ev.defaultPrevented;};
  expect(wheel()).toBe(false);fireEvent.click(svg);expect(wheel()).toBe(true);
  fireEvent.pointerDown(document.body);expect(wheel()).toBe(false);
 });
});
