import type {RelationMapEntity} from './map-model';
import {CAMPAIGN_LOCALE_TAG} from '@/lib/i18n/format';
export type HierarchyHouse=RelationMapEntity&{extinct?:boolean;region?:string};
export type HierarchyFootprint={labelWidth:number;halfWidth:number;top:number;bottom:number;envelope:number};
export type HierarchyPoint=HierarchyFootprint&{id:string;parentId:string|null;x:number;y:number;depth:number;
 children:number;regional:boolean;angle:number;ring:number;sectorId:string};
export type HierarchySector={id:string;start:number;end:number;index:number};
export type HierarchyRing={depth:number;radius:number;envelope:number};
export const HIERARCHY_GAP=12;
// Match the SVG exactly: medal, outline, expand badge and bounded textLength.
export function hierarchyFootprint(name:string,depth:number,hasChildren:boolean):HierarchyFootprint{
 const radius=depth===0?43:30;
 const labelWidth=Math.min(160,Math.max(24,Array.from(name.replace(/^Casa\s+/i,'')).length*7.5));
 const halfWidth=Math.max(radius+2,labelWidth/2+3,hasChildren?radius+14:0);
 const top=hasChildren?radius+14:radius+2,bottom=radius+24;
 return {labelWidth,halfWidth,top,bottom,envelope:Math.hypot(halfWidth,Math.max(top,bottom))};
}
export function hierarchyPointClearance(a:HierarchyPoint,b:HierarchyPoint){
 const dx=Math.abs(a.x-b.x)-a.halfWidth-b.halfWidth;
 const dy=Math.abs(a.y-b.y)-(a.y<b.y?a.bottom+b.top:a.top+b.bottom);
 return Math.max(dx,dy);
}
export function buildHierarchyMap(entities:HierarchyHouse[],rootId:string,expanded:ReadonlySet<string>){
 const active=new Map(entities.filter(e=>e.kind==='house'&&!e.archived&&!e.extinct).map(e=>[e.id,e]));
 const children=new Map<string,HierarchyHouse[]>();
 for(const e of active.values()){
  if(!e.parentHouseId||e.id===e.parentHouseId||!active.has(e.parentHouseId)||
     !['documented','regional'].includes(e.hierarchyKind??''))continue;
  const list=children.get(e.parentHouseId)??[];list.push(e);children.set(e.parentHouseId,list);
 }
 for(const list of children.values())list.sort((a,b)=>Number(b.hierarchyKind==='regional')-Number(a.hierarchyKind==='regional')||
  a.name.localeCompare(b.name,CAMPAIGN_LOCALE_TAG)||a.id.localeCompare(b.id));
 const reachable=new Set<string>();
 const walk=(id:string)=>{if(reachable.has(id)||!active.has(id))return;reachable.add(id);for(const h of children.get(id)??[])walk(h.id);};
 walk(rootId);
 const points:HierarchyPoint[]=[],sectors:HierarchySector[]=[],rings:HierarchyRing[]=[];
 if(!active.has(rootId))return {points,reachable,children,active,sectors,rings};
 type Branch={id:string;parentId:string|null;depth:number;branches:Branch[]};
 const visited=new Set<string>();
 function branch(id:string,parentId:string|null,depth:number):Branch|null{
  if(visited.has(id))return null;
  visited.add(id);
  const branches:Branch[]=expanded.has(id)?(children.get(id)??[]).map(h=>branch(h.id,id,depth+1)).filter((x):x is Branch=>x!==null):[];
  return {id,parentId,depth,branches};
 }
 const root=branch(rootId,null,0)!;
 const make=(node:Branch,angle:number,sectorId:string):HierarchyPoint=>{
  const house=active.get(node.id)!,count=(children.get(node.id)??[]).length;
  return {id:node.id,parentId:node.parentId,depth:node.depth,angle,ring:0,x:0,y:0,sectorId,
   children:count,regional:house.hierarchyKind==='regional',...hierarchyFootprint(house.name,node.depth,count>0)};
 };
 const center=make(root,0,rootId);
 // A root branch owns a contiguous sector on every level. Weight by the
 // largest visible level in that branch, not total leaves. Nodes on each
 // ring share the available sector evenly in stable depth-first order.
 const groups=root.branches.map(b=>{
  const levels=new Map<number,Branch[]>();
  const collect=(n:Branch)=>{const list=levels.get(n.depth)??[];list.push(n);levels.set(n.depth,list);n.branches.forEach(collect);};
  collect(b);
  return {id:b.id,levels,weight:Math.max(1,...Array.from(levels.values(),l=>l.length))};
 });
 // Try several bounded sector distributions and choose the most compact
 // that still meets every footprint constraint. Penalize huge inner rings.
 function candidate(minWeight:number){
  const result:HierarchyPoint[]=[center],ss:HierarchySector[]=[],rr:HierarchyRing[]=[];
  const levels=new Map<number,HierarchyPoint[]>();
  const total=groups.reduce((n,g)=>n+Math.max(minWeight,g.weight),0);
  let cursor=-Math.PI;
  groups.forEach((g,index)=>{
   const end=cursor+2*Math.PI*Math.max(minWeight,g.weight)/total;
   ss.push({id:g.id,start:cursor,end,index});
   for(const [depth,nodes] of g.levels){
    const list=levels.get(depth)??[];
    nodes.forEach((n,i)=>list.push(make(n,cursor+(end-cursor)*(i+.5)/nodes.length,g.id)));
    levels.set(depth,list);
   }
   cursor=end;
  });
  let previousOuter=center.envelope;
  for(const [depth,list] of [...levels].sort((a,b)=>a[0]-b[0])){
   const envelope=Math.max(...list.map(p=>p.envelope));
   // Different rings have disjoint bounding annuli. Within a ring,
   // the exact reserved rectangles must separate horizontally OR vertically.
   let radius=previousOuter+envelope+HIERARCHY_GAP;
   for(let i=0;i<list.length;i++)for(let j=i+1;j<list.length;j++){
    const a=list[i]!,b=list[j]!,dx=Math.cos(b.angle)-Math.cos(a.angle),dy=Math.sin(b.angle)-Math.sin(a.angle);
    const rx=(a.halfWidth+b.halfWidth+HIERARCHY_GAP)/Math.max(Math.abs(dx),1e-12);
    const ry=((dy>0?a.bottom+b.top:a.top+b.bottom)+HIERARCHY_GAP)/Math.max(Math.abs(dy),1e-12);
    radius=Math.max(radius,Math.min(rx,ry));
   }
   rr.push({depth,radius,envelope});
   for(const p of list)result.push({...p,ring:radius,x:Math.cos(p.angle)*radius,y:Math.sin(p.angle)*radius});
   previousOuter=radius+envelope;
  }
  const score=previousOuter+.45*(rr[0]?.radius??0);
  return {result,ss,rr,score};
 }
 const best=[1,2,3,4].map(candidate).reduce((a,b)=>a.score<=b.score?a:b);
 points.push(...best.result);sectors.push(...best.ss);rings.push(...best.rr);
 return {points,reachable,children,active,sectors,rings};
}
// Keep the branch connected to its immediate suzerain. Only the camera
// changes; the selected House never replaces the root automatically.
export function hierarchyBranchPoints(points:HierarchyPoint[],id:string){
 const selected=points.find(p=>p.id===id);
 if(!selected)return [];
 const keep=new Set([id]);
 for(const p of points)if(p.parentId&&keep.has(p.parentId))keep.add(p.id);
 // points are level-ordered, so every parent precedes its descendants.
 if(selected.parentId)keep.add(selected.parentId);
 return points.filter(p=>keep.has(p.id));
}
