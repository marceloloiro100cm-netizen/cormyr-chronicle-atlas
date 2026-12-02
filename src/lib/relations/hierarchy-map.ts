import type {RelationMapEntity} from './map-model';
export type HierarchyHouse=RelationMapEntity&{extinct?:boolean;region?:string};
export type HierarchyPoint={id:string;parentId:string|null;x:number;y:number;depth:number;children:number;regional:boolean};
export function buildHierarchyMap(entities:HierarchyHouse[],rootId:string,expanded:ReadonlySet<string>){
 const active=new Map(entities.filter(e=>e.kind==='house'&&!e.archived&&!e.extinct).map(e=>[e.id,e]));
 const children=new Map<string,HierarchyHouse[]>();
 for(const e of active.values()){
  if(!e.parentHouseId||e.id===e.parentHouseId||!active.has(e.parentHouseId)||
     !['documented','regional'].includes(e.hierarchyKind??''))continue;
  const list=children.get(e.parentHouseId)??[];list.push(e);children.set(e.parentHouseId,list);
 }
 for(const list of children.values())list.sort((a,b)=>Number(b.hierarchyKind==='regional')-Number(a.hierarchyKind==='regional')||
  a.name.localeCompare(b.name,'pt-BR')||a.id.localeCompare(b.id));
 const reachable=new Set<string>();
 const walk=(id:string)=>{if(reachable.has(id)||!active.has(id))return;reachable.add(id);for(const h of children.get(id)??[])walk(h.id);};
 walk(rootId);
 const points:HierarchyPoint[]=[];
 if(!active.has(rootId))return {points,reachable,children,active};
 type Branch={id:string;parentId:string|null;depth:number;weight:number;branches:Branch[]};
 const visited=new Set<string>();
 function branch(id:string,parentId:string|null,depth:number):Branch|null{
  if(visited.has(id))return null;
  visited.add(id);
  const branches:Branch[]=expanded.has(id)?(children.get(id)??[]).map(h=>branch(h.id,id,depth+1)).filter((x):x is Branch=>x!==null):[];
  return {id,parentId,depth,weight:Math.max(1,branches.reduce((n,h)=>n+h.weight,0)),branches};
 }
 const root=branch(rootId,null,0)!;
 // Sector-weighted radial tree: each visible leaf owns one angular slot.
 // Use a bigger first ring as necessary; no artificial 12-neighbour cap.
 const ring=Math.max(190,root.weight*128/(2*Math.PI));
 function place(node:Branch,start:number,end:number){
  const angle=(start+end)/2,r=node.depth?ring+(node.depth-1)*180:0;
  points.push({id:node.id,parentId:node.parentId,depth:node.depth,x:Math.cos(angle)*r,y:Math.sin(angle)*r,
   children:(children.get(node.id)??[]).length,regional:active.get(node.id)?.hierarchyKind==='regional'});
  let cursor=start;const total=node.branches.reduce((n,h)=>n+h.weight,0);
  for(const child of node.branches){const next=cursor+(end-start)*child.weight/total;place(child,cursor,next);cursor=next;}
 }
 place(root,-Math.PI,Math.PI);
 return {points,reachable,children,active};
}
