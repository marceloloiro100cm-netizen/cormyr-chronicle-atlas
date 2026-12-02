import {useEffect,useMemo,useRef,useState,type PointerEvent as ReactPointerEvent,type ReactNode} from 'react';
import {buildHierarchyMap,type HierarchyHouse} from '@/lib/relations/hierarchy-map';
import {useMapActivation} from './useMapActivation';
type Camera={x:number;y:number;width:number;height:number};
const ratio=900/525;
const button='rounded border border-amber-900/25 bg-white px-3 py-2 text-xs font-semibold text-amber-950 disabled:opacity-40';
const base:Camera={x:-450,y:-262.5,width:900,height:525};
function fit(points:{x:number;y:number}[]):Camera{
 if(!points.length)return base;
 const xs=points.map(p=>p.x),ys=points.map(p=>p.y);
 const loX=Math.min(...xs)-105,hiX=Math.max(...xs)+105,loY=Math.min(...ys)-105,hiY=Math.max(...ys)+105;
 const width=Math.max(480,hiX-loX,(hiY-loY)*ratio),height=width/ratio;
 return {x:(loX+hiX-width)/2,y:(loY+hiY-height)/2,width,height};
}
function zoom(v:Camera,factor:number,x=.5,y=.5):Camera{
 const width=Math.max(220,Math.min(30000,v.width/factor)),height=width/ratio;
 return {x:v.x+(v.width-width)*x,y:v.y+(v.height-height)*y,width,height};
}
export function ExpandableHierarchyMap({rootId,entities,crest,onFocus}:{rootId:string;entities:HierarchyHouse[];
 crest:(id:string,x:number,y:number,diameter:number)=>ReactNode;onFocus:(key:string)=>void}){
 const [expanded,setExpanded]=useState<Set<string>>(()=>new Set([rootId]));
 const [selected,setSelected]=useState(rootId);
 const [camera,setCamera]=useState<Camera>(base);
 const outer=useRef<HTMLElement>(null),svg=useRef<SVGSVGElement>(null);
 const {active,activate,deactivate}=useMapActivation(outer);
 const drag=useRef<{id:number;x:number;y:number;moved:boolean}|null>(null);
 const contacts=useRef(new Map<number,{x:number;y:number}>());
 const graph=useMemo(()=>buildHierarchyMap(entities,rootId,expanded),[entities,rootId,expanded]);
 const layoutKey=graph.points.map(p=>p.id+':'+p.x+':'+p.y).join('|');
 const lastLayout=useRef('');
 useEffect(()=>{if(lastLayout.current!==layoutKey){lastLayout.current=layoutKey;setCamera(fit(graph.points));}},[layoutKey,graph.points]); // fit only when visible geometry changes
 useEffect(()=>{if(!active){drag.current=null;contacts.current.clear();}},[active]);
 useEffect(()=>{
  const el=svg.current;if(!el)return;
  const wheel=(ev:WheelEvent)=>{
   if(!active||ev.deltaY===0)return;
   ev.preventDefault();
   const matrix=el.getScreenCTM?.();
   setCamera(v=>{let x=.5,y=.5;if(matrix&&typeof DOMPoint!=='undefined'){const p=new DOMPoint(ev.clientX,ev.clientY).matrixTransform(matrix.inverse());x=Math.max(0,Math.min(1,(p.x-v.x)/v.width));y=Math.max(0,Math.min(1,(p.y-v.y)/v.height));}
    return zoom(v,ev.deltaY<0?1.13:1/1.13,x,y);});
  };
  el.addEventListener('wheel',wheel,{passive:false});return()=>el.removeEventListener('wheel',wheel);
 },[active]);
 const toggle=(id:string)=>{setSelected(id);if(!graph.children.get(id)?.length)return;
  setExpanded(old=>{const next=new Set(old);if(next.has(id))next.delete(id);else next.add(id);return next;});};
 const down=(ev:ReactPointerEvent<SVGSVGElement>)=>{
  if(!active||ev.button!==0&&ev.pointerType==='mouse')return;
  contacts.current.set(ev.pointerId,{x:ev.clientX,y:ev.clientY});
  if(contacts.current.size>1||!(ev.target as Element).closest('[data-hierarchy-node]')){
   ev.currentTarget.setPointerCapture?.(ev.pointerId);drag.current={id:ev.pointerId,x:ev.clientX,y:ev.clientY,moved:false};
  }
 };
 const move=(ev:ReactPointerEvent<SVGSVGElement>)=>{
  const previous=contacts.current.get(ev.pointerId);if(!active||!previous)return;
  const before=[...contacts.current.values()];contacts.current.set(ev.pointerId,{x:ev.clientX,y:ev.clientY});
  const after=[...contacts.current.values()];
  if(before.length===2&&after.length===2){
   const [a,b]=before,[c,d]=after;if(!a||!b||!c||!d)return;
   const old=Math.hypot(a.x-b.x,a.y-b.y),next=Math.hypot(c.x-d.x,c.y-d.y);
   if(old>0&&next>0)setCamera(v=>zoom(v,next/old));
   return;
  }
  const g=drag.current;if(!g||g.id!==ev.pointerId)return;
  const rect=ev.currentTarget.getBoundingClientRect();if(!rect.width||!rect.height)return;
  const dx=ev.clientX-g.x,dy=ev.clientY-g.y;g.x=ev.clientX;g.y=ev.clientY;g.moved=true;
  setCamera(v=>{const scale=Math.min(rect.width/v.width,rect.height/v.height);return {...v,x:v.x-dx/scale,y:v.y-dy/scale};});
 };
 const end=(ev:ReactPointerEvent<SVGSVGElement>)=>{
  contacts.current.delete(ev.pointerId);drag.current=null;
  if(ev.currentTarget.hasPointerCapture?.(ev.pointerId))ev.currentTarget.releasePointerCapture(ev.pointerId);
 };
 const root=graph.active.get(rootId),selectedHouse=graph.active.get(selected);
 const positions=new Map(graph.points.map(p=>[p.id,p]));
 if(!root)return null;
 return <section ref={outer} className={'rounded-lg border bg-[#faf5e8] text-stone-900 '+(active?'border-amber-700 ring-2 ring-amber-600/30':'border-amber-900/20')} aria-label="Árvore de vassalagens">
  <div className="flex flex-wrap items-center gap-2 p-3">
   <strong className="mr-auto text-sm">{root.name} · {graph.points.length} de {graph.reachable.size} Casas do ramo</strong>
   <button type="button" className={button} onClick={active?deactivate:activate} aria-pressed={active}>{active?'Liberar rolagem':'Ativar mapa'}</button>
   <button type="button" className={button} aria-label="Reduzir zoom da árvore" onClick={()=>setCamera(v=>zoom(v,1/1.2))}>−</button>
   <button type="button" className={button} aria-label="Ampliar zoom da árvore" onClick={()=>setCamera(v=>zoom(v,1.2))}>+</button>
   <button type="button" className={button} onClick={()=>setCamera(fit(graph.points))}>Enquadrar</button>
   <button type="button" className={button} onClick={()=>setExpanded(new Set(graph.reachable))}>Abrir todos</button>
   <button type="button" className={button} onClick={()=>{setExpanded(new Set([rootId]));setSelected(rootId);}}>Recolher ramos</button>
  </div>
  <p className="px-3 text-xs text-stone-600">{active?'Mapa ativo: arraste ou use a roda/pinça. Clique fora ou pressione Esc para voltar à rolagem normal.':'Clique no mapa para ativar o zoom. Fora dele a página rola normalmente.'} Clique em uma Casa para abrir ou fechar seus vassalos.</p>
  <svg ref={svg} role="group" aria-label={'Mapa hierárquico de '+root.name} viewBox={`${camera.x} ${camera.y} ${camera.width} ${camera.height}`}
   className="block h-[min(68vh,680px)] min-h-[340px] w-full" style={{touchAction:active?'none':'pan-y',cursor:active?'grab':'default'}}
   onClick={activate} onPointerDown={down} onPointerMove={move} onPointerUp={end} onPointerCancel={end}>
   {graph.points.map(p=>{const parent=p.parentId?positions.get(p.parentId):undefined;return parent?<line key={p.id} x1={parent.x} y1={parent.y} x2={p.x} y2={p.y} stroke="#73518b" strokeWidth={2.5} strokeDasharray={p.regional?'8 5':undefined}/>:null;})}
   {graph.points.map(p=>{const h=graph.active.get(p.id)!;const open=expanded.has(p.id),radius=p.depth===0?43:30;return <g key={p.id} data-hierarchy-node={p.id} role="button" tabIndex={0}
    aria-label={h.name+(p.children?' — '+(open?'Recolher':'Abrir')+' '+p.children+' vassalos':' — Sem vassalos')}
    aria-expanded={p.children?open:undefined} className="cursor-pointer"
    onClick={()=>toggle(p.id)} onKeyDown={ev=>{if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();activate();toggle(p.id);}}}>
    <circle cx={p.x} cy={p.y} r={radius} fill={p.depth===0?'#f4e3bb':'#fffdf8'} stroke={p.id===selected?'#793f1b':p.regional?'#73518b':'#ae8e61'} strokeWidth={p.id===selected?4:2}/>
    {crest(p.id,p.x,p.y,radius*1.78)}
    <text x={p.x} y={p.y+radius+15} textAnchor="middle" fontSize={13} fontWeight="700" fill="#362516" paintOrder="stroke" stroke="#faf5e8" strokeWidth={4}>{h.name.replace(/^Casa\s+/i,'')}</text>
    {p.children>0&&<g><circle cx={p.x+radius-1} cy={p.y-radius+1} r={13} fill="#73518b"/><text x={p.x+radius-1} y={p.y-radius+5} fontSize={11} fontWeight="700" textAnchor="middle" fill="white">{open?'−':p.children}</text></g>}
    <title>{h.name}{p.regional?' · Casa Maior regional':''} · {p.children} vassalos diretos</title>
   </g>;})}
  </svg>
  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-amber-900/15 p-3 text-sm">
   <span><strong>{selectedHouse?.name??root.name}</strong> · {graph.children.get(selectedHouse?.id??rootId)?.length??0} vassalos diretos</span>
   {selectedHouse&&selectedHouse.id!==rootId&&<button type="button" className={button} onClick={()=>onFocus('house:'+selectedHouse.id)}>Usar como centro</button>}
  </div>
  <p className="px-3 pb-3 text-xs text-stone-600">Linha contínua: vassalagem documentada. Tracejada: Casa Maior regional. Casas extintas, vínculos históricos e acordos diplomáticos não fazem parte da hierarquia vigente.</p>
 </section>;
}
