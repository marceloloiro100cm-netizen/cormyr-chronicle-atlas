import {afterEach,describe,expect,it,vi} from 'vitest';
import {cleanup,fireEvent,render,screen} from '@testing-library/react';
import {buildHierarchyMap,hierarchyPointClearance,hierarchyBranchPoints,type HierarchyHouse} from '@/lib/relations/hierarchy-map';
import {layoutOverviewLabels} from '@/lib/relations/hierarchy-labels';
import {fitHierarchyCamera,resizeHierarchyCamera,zoomHierarchyCamera} from '@/lib/relations/hierarchy-camera';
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
  const houses=rows.map(h=>({...house(h[0]!,h[4]||null,h[7],h[3]!=='existente'),name:h[1]!}));
  const initial=buildHierarchyMap(houses,'phelles',new Set(['phelles']));
  expect(initial.points).toHaveLength(19);
  expect(initial.points.filter(p=>p.regional)).toHaveLength(10);
  expect(initial.reachable.size).toBe(171);
  const full=buildHierarchyMap(houses,'phelles',initial.reachable);
  expect(full.points).toHaveLength(171);
  expect(new Set(full.points.map(p=>p.id)).size).toBe(171);
  expect(full.points.find(p=>p.id==='susfridun')?.parentId).toBe('grandragon');
 });
 it('mantém todas as áreas reservadas sem colisão em 2.000 aberturas parciais e no reino completo',()=>{
  const rows=readFileSync('docs/teia-relacoes/VALIDACAO-VASSALAGEM-173.csv','utf8').trim().split(/\r?\n/).slice(1).map(l=>l.split(';'));
  const houses=rows.map(h=>({...house(h[0]!,h[4]||null,h[7],h[3]!=='existente'),name:h[1]!}));
  const init=buildHierarchyMap(houses,'phelles',new Set(['phelles']));
  const expandable=houses.filter(h=>init.children.has(h.id)&&h.id!=='phelles').map(h=>h.id);
  function check(open:ReadonlySet<string>){
   const graph=buildHierarchyMap(houses,'phelles',open),points=graph.points;
   for(let i=0;i<points.length;i++)for(let j=i+1;j<points.length;j++){
    if(hierarchyPointClearance(points[i]!,points[j]!)<-.00001)throw Error('Colisão '+points[i]!.id+' / '+points[j]!.id);
   }
   for(const ring of graph.rings){
    for(const point of points.filter(p=>p.depth===ring.depth)){
     if(Math.abs(Math.hypot(point.x,point.y)-ring.radius)>.00001)throw Error('Nível incorreto');
     const sector=graph.sectors.find(s=>s.id===point.sectorId)!;
     if(point.angle<sector.start||point.angle>sector.end)throw Error('Casa fora do setor');
    }
   }
   return graph;
  }
  const all=check(init.reachable);
  expect(all.points).toHaveLength(171);
  expect(all.rings[0]!.radius).toBeLessThan(2000);
  for(let i=0;i<2000;i++){
   const expanded=new Set(['phelles']);
   for(let j=0;j<expandable.length;j++)if(((i*1103515245+(j+1)*2654435761)>>>0)%100<((i%9)+1)*10)expanded.add(expandable[j]!);
   check(expanded);
  }
  for(const ratio of [360/400,900/525,1600/900]){
   const view=fitHierarchyCamera(all.points,ratio);
   expect(all.points.every(p=>p.x-p.halfWidth>=view.x&&p.x+p.halfWidth<=view.x+view.width&&
    p.y-p.top>=view.y&&p.y+p.bottom<=view.y+view.height)).toBe(true);
   const scale=(ratio<1?360:900)/view.width;
   const labels=layoutOverviewLabels(all.points,view,scale,'phelles');
   expect(labels.some(l=>l.id==='phelles')).toBe(true);
   const intersects=(a:{left:number;right:number;top:number;bottom:number},b:{left:number;right:number;top:number;bottom:number})=>
    a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;
   for(let i=0;i<labels.length;i++){
    const label=labels[i]!;
    expect(label.fontSize*scale).toBeCloseTo(11);
    expect(labels.slice(i+1).some(other=>intersects(label,other))).toBe(false);
    for(const point of all.points){
     const radius=point.depth===0?43:30,extra=point.children?14:2;
     expect(intersects(label,{left:point.x-radius-2,right:point.x+radius+extra,top:point.y-radius-extra,bottom:point.y+radius+2})).toBe(false);
    }
   }
   const branch=hierarchyBranchPoints(all.points,'grandragon');
   expect(branch.some(p=>p.id==='susfridun')).toBe(true);
   expect(branch.some(p=>p.id==='evenhand')).toBe(false);
   expect(fitHierarchyCamera(branch,ratio).width).toBeLessThan(view.width);
  }
 },30000);
 it('mantém câmera e enquadramento corretos em diferentes proporções',()=>{
  const graph=buildHierarchyMap(entities,'phelles',new Set(['phelles','grandragon','susfridun']));
  const camera=fitHierarchyCamera(graph.points,.9);
  const resized=resizeHierarchyCamera(camera,2);
  expect(resized.width).toBeGreaterThanOrEqual(camera.width);
  expect(resized.height).toBeGreaterThanOrEqual(camera.height-1e-7);
  const zoomed=zoomHierarchyCamera(resized,2,.5,.5);
  expect(zoomed.width).toBeLessThan(resized.width);
  expect(zoomed.width/zoomed.height).toBeCloseTo(2);
 });
 it('localiza uma Casa de ramo fechado e conserva expansão na tela cheia',()=>{
  const focus=vi.fn();
  render(<ExpandableHierarchyMap rootId="phelles" entities={entities} crest={()=>null} onFocus={focus}/>);
  fireEvent.change(screen.getByRole('combobox',{name:'Localizar Casa'}),{target:{value:'vassala'}});
  expect(screen.getByRole('button',{name:/vassala — Sem vassalos/})).toBeInTheDocument();
  expect(focus).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button',{name:'Tela cheia'}));
  expect(screen.getByRole('dialog',{name:'Árvore de vassalagens'})).toBeInTheDocument();
  expect(screen.getByRole('button',{name:/vassala — Sem vassalos/})).toBeInTheDocument();
  fireEvent.keyDown(document,{key:'Escape'});
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(screen.getByRole('button',{name:/vassala — Sem vassalos/})).toBeInTheDocument();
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
