import {ExportDiplomaticMap} from './ExportDiplomaticMap';
import {useEffect,useMemo,useRef,useState,type PointerEvent as ReactPointerEvent,type ReactNode} from 'react';
import {createPortal} from 'react-dom';
import {buildHierarchyMap,hierarchyBranchPoints,type HierarchyHouse,type HierarchyPoint} from '@/lib/relations/hierarchy-map';
import {fitHierarchyCamera,resizeHierarchyCamera,zoomHierarchyCamera,type HierarchyCamera} from '@/lib/relations/hierarchy-camera';
import {layoutOverviewLabels} from '@/lib/relations/hierarchy-labels';
import {useMapActivation} from './useMapActivation';
import {CAMPAIGN_LOCALE_TAG} from '@/lib/i18n/format';
const button='rounded border border-amber-900/25 bg-white px-3 py-2 text-xs font-semibold text-amber-950 disabled:opacity-40';
const base:HierarchyCamera={x:-450,y:-262.5,width:900,height:525};
const palette=['#826a45','#6f587f','#52776a','#94645e','#476e8a','#8b7846'];
const polar=(radius:number,angle:number)=>({x:Math.cos(angle)*radius,y:Math.sin(angle)*radius});
function sectorPath(start:number,end:number,inner:number,outer:number){
 // Avoid the coincident endpoints of a 360 degree SVG arc.
 const stop=Math.min(end,start+Math.PI*2-1e-5),a=polar(outer,start),b=polar(outer,stop),c=polar(inner,stop),d=polar(inner,start);
 const large=stop-start>Math.PI?1:0;
 return `M ${a.x} ${a.y} A ${outer} ${outer} 0 ${large} 1 ${b.x} ${b.y} L ${c.x} ${c.y} A ${inner} ${inner} 0 ${large} 0 ${d.x} ${d.y} Z`;
}
function focusPoints(points:HierarchyPoint[],id:string){
 const branch=hierarchyBranchPoints(points,id),selected=points.find(p=>p.id===id);
 if(!selected)return [];
 // A distant parent stays connected in the graph, but must not force the
 // branch camera to zoom out over hundreds of empty logical units.
 return branch.filter(p=>p.id!==selected.parentId||Math.hypot(p.x-selected.x,p.y-selected.y)<=450);
}
export function ExpandableHierarchyMap({rootId,entities,crest,onFocus,campaignDate=''}:{rootId:string;entities:HierarchyHouse[];campaignDate?:string;
 crest:(id:string,x:number,y:number,diameter:number)=>ReactNode;onFocus:(key:string)=>void}){
 const [expanded,setExpanded]=useState<Set<string>>(()=>new Set([rootId]));
 const [selected,setSelected]=useState(rootId);
 const [camera,setCamera]=useState<HierarchyCamera>(base);
 const [fullscreen,setFullscreen]=useState(false);
 const [autoFocus,setAutoFocus]=useState(true);
 const [size,setSize]=useState({width:900,height:525});
 const ratio=size.width/size.height;
 const cameraRequest=useRef<{kind:'overview'|'branch'|'single'|'keep';id?:string;previous?:{x:number;y:number}}>({kind:'overview'});
 const fullscreenButton=useRef<HTMLButtonElement>(null);
 const restoreFocus=useRef(false);
 const outer=useRef<HTMLElement>(null),svg=useRef<SVGSVGElement>(null);
 const {active,activate,deactivate}=useMapActivation(outer);
 const drag=useRef<{id:number;x:number;y:number;moved:boolean}|null>(null);
 const contacts=useRef(new Map<number,{x:number;y:number}>());
 const graph=useMemo(()=>buildHierarchyMap(entities,rootId,expanded),[entities,rootId,expanded]);
 const layoutKey=graph.points.map(p=>p.id+':'+p.x+':'+p.y).join('|');
 const lastLayout=useRef('');
 const fitAll=()=>{cameraRequest.current={kind:'overview'};setCamera(fitHierarchyCamera(graph.points,ratio));};
 const zoomBranch=(id:string)=>{cameraRequest.current={kind:'branch',id};setCamera(fitHierarchyCamera(focusPoints(graph.points,id),ratio));};
 const zoomSingle=(id:string)=>{cameraRequest.current={kind:'single',id};setCamera(fitHierarchyCamera(graph.points.filter(p=>p.id===id),ratio));};
 useEffect(()=>{
  const el=svg.current;if(!el)return;
  const measure=()=>{const rect=el.getBoundingClientRect();if(rect.width>0&&rect.height>0)setSize(old=>
   old.width===rect.width&&old.height===rect.height?old:{width:rect.width,height:rect.height});};
  measure();
  const observer=typeof ResizeObserver!=='undefined'?new ResizeObserver(measure):null;
  observer?.observe(el);window.addEventListener('resize',measure);
  return()=>{observer?.disconnect();window.removeEventListener('resize',measure);};
 },[fullscreen]);
 useEffect(()=>{setCamera(v=>resizeHierarchyCamera(v,ratio));},[ratio]);
 useEffect(()=>{
  if(lastLayout.current===layoutKey)return;
  lastLayout.current=layoutKey;
  const request=cameraRequest.current;
  if(request.kind==='keep'){
   const moved=graph.points.find(p=>p.id===request.id);
   if(moved&&request.previous){const dx=moved.x-request.previous.x,dy=moved.y-request.previous.y;setCamera(v=>({...v,x:v.x+dx,y:v.y+dy}));cameraRequest.current={kind:'keep',id:moved.id,previous:{x:moved.x,y:moved.y}};}
   return;
  }
  const points=request.kind==='branch'&&request.id?focusPoints(graph.points,request.id):
   request.kind==='single'?graph.points.filter(p=>p.id===request.id):graph.points;
  if(points.length)setCamera(fitHierarchyCamera(points,ratio));
 },[layoutKey,graph.points,ratio]);
 useEffect(()=>{
  if(!fullscreen){if(restoreFocus.current){restoreFocus.current=false;fullscreenButton.current?.focus();}return;}
  restoreFocus.current=true;fullscreenButton.current?.focus();
  const previousOverflow=document.body.style.overflow;document.body.style.overflow='hidden';
  function keyboard(ev:KeyboardEvent){
   if(ev.key==='Escape'){ev.preventDefault();setFullscreen(false);}
   if(ev.key==='Tab'){
    const nodes=Array.from(outer.current?.querySelectorAll<HTMLElement>('[tabindex="0"],button:not(:disabled),select:not(:disabled),input:not(:disabled)')??[]);
    const first=nodes[0],last=nodes[nodes.length-1];
    if(first&&last&&ev.shiftKey&&document.activeElement===first){ev.preventDefault();last.focus();}
    else if(first&&last&&!ev.shiftKey&&document.activeElement===last){ev.preventDefault();first.focus();}
   }
  }
  document.addEventListener('keydown',keyboard);
  return()=>{document.body.style.overflow=previousOverflow;document.removeEventListener('keydown',keyboard);};
 },[fullscreen]);
 useEffect(()=>{if(!active){drag.current=null;contacts.current.clear();}},[active]);
 useEffect(()=>{
  const el=svg.current;if(!el)return;
  const wheel=(ev:WheelEvent)=>{
   if(!active||ev.deltaY===0)return;
   ev.preventDefault();
   const matrix=el.getScreenCTM?.();
   setCamera(v=>{let x=.5,y=.5;if(matrix&&typeof DOMPoint!=='undefined'){const p=new DOMPoint(ev.clientX,ev.clientY).matrixTransform(matrix.inverse());x=Math.max(0,Math.min(1,(p.x-v.x)/v.width));y=Math.max(0,Math.min(1,(p.y-v.y)/v.height));}
    return zoomHierarchyCamera(v,ev.deltaY<0?1.13:1/1.13,x,y);});
  };
  el.addEventListener('wheel',wheel,{passive:false});return()=>el.removeEventListener('wheel',wheel);
 },[active,fullscreen]);
 const toggle=(id:string)=>{setSelected(id);if(!graph.children.get(id)?.length)return;
  const point=graph.points.find(p=>p.id===id);
  cameraRequest.current=!autoFocus&&point?{kind:'keep',id,previous:{x:point.x,y:point.y}}:id!==rootId?{kind:'branch',id}:{kind:'overview'};
  setExpanded(old=>{const next=new Set(old);if(next.has(id))next.delete(id);else next.add(id);return next;});};
 const locate=(id:string)=>{
  if(!graph.reachable.has(id))return;
  setSelected(id);cameraRequest.current={kind:'single',id};
  if(graph.points.some(p=>p.id===id)){zoomSingle(id);return;}
  setExpanded(old=>{const next=new Set(old),seen=new Set<string>();let current=graph.active.get(id)?.parentHouseId;
   while(current&&!seen.has(current)&&graph.reachable.has(current)){seen.add(current);next.add(current);if(current===rootId)break;current=graph.active.get(current)?.parentHouseId;}
   return next;});
 };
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
   if(old>0&&next>0)setCamera(v=>zoomHierarchyCamera(v,next/old));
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
 const overview=fitHierarchyCamera(graph.points,ratio);
 const scale=Math.min(size.width/camera.width,size.height/camera.height);
 const namesReadable=13*scale>=9;
 const overviewLabels=namesReadable?[]:layoutOverviewLabels(graph.points,camera,scale,selected);
 const overviewById=new Map(overviewLabels.map(l=>[l.id,l]));
 const sectorById=new Map(graph.sectors.map(s=>[s.id,s]));
 const outerRadius=Math.max(...graph.rings.map(r=>r.radius+r.envelope),100)+12;
 const innerRadius=Math.max(85,(graph.rings[0]?.radius??100)-(graph.rings[0]?.envelope??0)-6);
 const panel=<section ref={outer} className={'rounded-lg border bg-[#faf5e8] text-stone-900 '+(active?'border-amber-700 ring-2 ring-amber-600/30':'border-amber-900/20')+(fullscreen?' fixed inset-0 z-[9999] flex flex-col overflow-auto overscroll-contain rounded-none':'')} role={fullscreen?'dialog':undefined} aria-modal={fullscreen||undefined} aria-label="Árvore de vassalagens">
  <div className="flex flex-wrap items-center gap-2 p-3">
   <strong className="mr-auto text-sm">{root.name} · {graph.points.length} de {graph.reachable.size} Casas do ramo</strong>
   <button type="button" className={button} onClick={active?deactivate:activate} aria-pressed={active}>{active?'Liberar rolagem':'Ativar mapa'}</button>
   <button type="button" className={button} aria-label="Reduzir zoom da árvore" onClick={()=>setCamera(v=>zoomHierarchyCamera(v,1/1.2,.5,.5,overview.width*3))}>−</button>
   <button type="button" className={button} aria-label="Ampliar zoom da árvore" onClick={()=>setCamera(v=>zoomHierarchyCamera(v,1.2))}>+</button>
   <button type="button" className={button} onClick={fitAll}>Enquadrar</button>
   <ExportDiplomaticMap svg={svg} title={'Hierarquia · '+root.name} caption={campaignDate+' · Vassalagens documentais · Recorte visível'}/>
   <button type="button" className={button} onClick={()=>{cameraRequest.current={kind:'overview'};setExpanded(new Set(graph.reachable));if(graph.points.length===graph.reachable.size)fitAll();}}>Abrir todos</button>
   <button type="button" className={button} onClick={()=>{cameraRequest.current={kind:'overview'};setExpanded(new Set([rootId]));setSelected(rootId);if(graph.points.length===1+(graph.children.get(rootId)?.length??0))fitAll();}}>Recolher ramos</button>
   <button ref={fullscreenButton} type="button" className={button} onClick={()=>setFullscreen(v=>!v)} aria-pressed={fullscreen}>{fullscreen?'Sair da tela cheia':'Tela cheia'}</button>
   <button type="button" className={button} aria-pressed={autoFocus} onClick={()=>setAutoFocus(v=>!v)}>Zoom inteligente: {autoFocus?'ligado':'desligado'}</button>
   <label className="flex items-center gap-2 text-xs font-semibold">Localizar Casa
    <select aria-label="Localizar Casa" className="max-w-[14rem] rounded border border-amber-900/25 bg-white px-2 py-1.5" value="" onChange={ev=>{if(ev.target.value)locate(ev.target.value);}}>
     <option value="">Selecionar…</option>{[...graph.reachable].map(id=>graph.active.get(id)!).sort((a,b)=>a.name.localeCompare(b.name,CAMPAIGN_LOCALE_TAG)).map(h=><option key={h.id} value={h.id}>{h.name}</option>)}
    </select></label>
  </div>
  <p className="px-3 text-xs text-stone-600">{active?'Mapa ativo: arraste ou use a roda/pinça. Clique fora ou pressione Esc para voltar à rolagem normal.':'Clique no mapa para ativar o zoom. Fora dele a página rola normalmente.'} Clique em uma Casa para abrir ou fechar seus vassalos.</p>
  {!namesReadable&&<p className="px-3 text-xs text-stone-600">Visão geral: nomes prioritários aparecem onde há espaço. Aproxime um ramo ou localize uma Casa para ver os demais.</p>}
  <svg ref={svg} role="group" aria-label={'Mapa hierárquico de '+root.name} viewBox={`${camera.x} ${camera.y} ${camera.width} ${camera.height}`}
   className={fullscreen?"block min-h-[240px] w-full flex-1":"block h-[min(68vh,680px)] min-h-[340px] w-full"} style={{touchAction:active?'none':'pan-y',cursor:active?'grab':'default'}}
   onClick={activate} onPointerDown={down} onPointerMove={move} onPointerUp={end} onPointerCancel={end}>
   {graph.rings.length>1&&graph.sectors.map(s=><path key={'sector:'+s.id} d={sectorPath(s.start,s.end,innerRadius,outerRadius)} fill={palette[s.index%palette.length]} fillOpacity={.055} stroke="#9e8d76" strokeOpacity={.22} strokeWidth={1} pointerEvents="none"/>)}
   {graph.rings.map(r=><circle key={r.depth} cx={0} cy={0} r={r.radius} fill="none" stroke="#b8a68b" strokeWidth={1} strokeDasharray="4 7" opacity={.48} pointerEvents="none"/>)}
   {graph.points.map(p=>{
    const parent=p.parentId?positions.get(p.parentId):undefined;if(!parent)return null;
    const sector=sectorById.get(p.sectorId),color=palette[(sector?.index??0)%palette.length];
    // Separate levels with a clear routing annulus. Root edges are radial.
    const parentRing=graph.rings.find(r=>r.depth===parent.depth),childRing=graph.rings.find(r=>r.depth===p.depth);
    const middle=parentRing&&childRing?(parentRing.radius+parentRing.envelope+childRing.radius-childRing.envelope)/2:0;
    const a=polar(middle,parent.angle),b=polar(middle,p.angle),delta=p.angle-parent.angle;
    const d=middle>0&&Math.abs(delta)>1e-5?
     `M ${parent.x} ${parent.y} L ${a.x} ${a.y} A ${middle} ${middle} 0 ${Math.abs(delta)>Math.PI?1:0} ${delta>0?1:0} ${b.x} ${b.y} L ${p.x} ${p.y}`:
     `M ${parent.x} ${parent.y} L ${p.x} ${p.y}`;
    return <path key={p.id} d={d} fill="none" stroke={color} strokeWidth={2.5} strokeDasharray={p.regional?'8 5':undefined} pointerEvents="none"/>;
   })}
   {graph.points.map(p=>{const h=graph.active.get(p.id)!;const open=expanded.has(p.id),radius=p.depth===0?43:30;return <g key={p.id} data-hierarchy-node={p.id} role="button" tabIndex={0}
    aria-label={h.name+(p.children?' — '+(open?'Recolher':'Abrir')+' '+p.children+' vassalos':' — Sem vassalos')}
    aria-expanded={p.children?open:undefined} className="cursor-pointer"
    onClick={()=>toggle(p.id)} onKeyDown={ev=>{if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();activate();toggle(p.id);}}}>
    <circle cx={p.x} cy={p.y} r={radius} fill={p.depth===0?'#f4e3bb':'#fffdf8'} stroke={p.id===selected?'#793f1b':p.regional?'#73518b':'#ae8e61'} strokeWidth={p.id===selected?4:2}/>
    {crest(p.id,p.x,p.y,radius*1.78)}
    {namesReadable&&<text x={p.x} y={p.y+radius+15} textAnchor="middle" fontSize={13} fontWeight="700" textLength={p.labelWidth} lengthAdjust="spacingAndGlyphs" fill="#362516" paintOrder="stroke" stroke="#faf5e8" strokeWidth={4}>{h.name.replace(/^Casa\s+/i,'')}</text>}
    {!namesReadable&&overviewById.has(p.id)&&(()=>{const l=overviewById.get(p.id)!;return <text x={l.x} y={l.y} textAnchor="middle" fontSize={l.fontSize} fontWeight="700" textLength={l.width} lengthAdjust="spacingAndGlyphs" fill="#362516" paintOrder="stroke" stroke="#faf5e8" strokeWidth={3/scale}>{h.name.replace(/^Casa\s+/i,'')}</text>;})()}
    {p.children>0&&<g><circle cx={p.x+radius-1} cy={p.y-radius+1} r={13} fill="#73518b"/><text x={p.x+radius-1} y={p.y-radius+5} fontSize={11} fontWeight="700" textAnchor="middle" fill="white">{open?'−':p.children}</text></g>}
    <title>{h.name}{p.regional?' · Casa Maior regional':''} · {p.children} vassalos diretos</title>
   </g>;})}
  </svg>
  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-amber-900/15 p-3 text-sm">
   <span><strong>{selectedHouse?.name??root.name}</strong> · {graph.children.get(selectedHouse?.id??rootId)?.length??0} vassalos diretos</span>
   <div className="flex flex-wrap gap-2">
    <button type="button" className={button} onClick={()=>zoomSingle(selectedHouse?.id??rootId)}>Aproximar Casa</button>
    <button type="button" className={button} onClick={()=>zoomBranch(selectedHouse?.id??rootId)}>Enquadrar ramo</button>
    {selectedHouse&&selectedHouse.id!==rootId&&<button type="button" className={button} onClick={()=>onFocus('house:'+selectedHouse.id)}>Usar como centro</button>}
   </div>
  </div>
  <p className="px-3 pb-3 text-xs text-stone-600">Anéis: níveis hierárquicos. Cores: ramos da Casa central. Linha contínua: vassalagem documentada. Tracejada: Casa Maior regional. Casas extintas, vínculos históricos e acordos diplomáticos não fazem parte da hierarquia vigente.</p>
 </section>;
 return fullscreen?createPortal(panel,document.body):panel;
}
