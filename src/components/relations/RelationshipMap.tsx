import {EntitySymbol,tieSymbol} from './DiplomaticSymbol';
import {ExportDiplomaticMap} from './ExportDiplomaticMap';
import {politicalLayout} from '@/lib/relations/political-layout';
import {useEffect,useId,useRef,useState,type PointerEvent as ReactPointerEvent} from 'react';
import {vassalCrestUrl} from '@/lib/house/vassal-links';
import {heraldicCrestUrl,heraldicHouseKey} from '@/lib/house/heraldry';
import {diplomaticHouseTokenId,diplomaticHouseTokenUrl,diplomaticOrganizationTokenId,diplomaticOrganizationTokenUrl} from '@/lib/relations/house-token-artwork';
import {useMapActivation} from './useMapActivation';
import {buildRelationFocusGraph} from '@/lib/relations/map-model';
import {BASE_DIPLOMATIC_VIEW,zoomDiplomaticView,panDiplomaticView,fitDiplomaticView,viewportScale} from '@/lib/relations/viewport';
import {Entity,Attitude,Tie,isDocumentaryMarriage,Obligation,relationLabels,keyOf,titleOf,relationColor,abbreviate,actionClass,primaryClass} from './narrator-relations-model';
export function RelationCrest({entity,x,y,diameter}:{entity:Entity|undefined;x:number;y:number;diameter:number}){
  const [broken,setBroken]=useState<ReadonlySet<string>>(()=>new Set());
  const clipId='relations-crest-'+useId().replace(/[^a-zA-Z0-9_-]/g,'');
  // Guilds and the trading company use their own round token; other entities keep the symbol.
  const orgTokenId=entity&&entity.kind!=='house'?diplomaticOrganizationTokenId(entity):null;
  if(entity&&entity.kind!=='house'&&!orgTokenId)return <EntitySymbol kind={entity.kind} x={x} y={y} size={diameter}/>;
  const tokenId=entity?.kind==='house'?diplomaticHouseTokenId(entity.name):orgTokenId;
  const token=entity?.kind==='house'?diplomaticHouseTokenUrl(entity.name):
    entity?diplomaticOrganizationTokenUrl(entity):null;
  const preview=tokenId?'/api/firebase-relations-token?id='+encodeURIComponent(tokenId)+'&size=320':null;
  const local=entity?.kind==='house'?
    vassalCrestUrl(entity.crest)??heraldicCrestUrl(heraldicHouseKey(entity.name)):null;
  // Token thumbnails are visual-only and publicly shared by the Narrator.
  // Never replace canonical crests or the House's historical flag artwork.
  const localImage=local&&(local.startsWith('/cormyr/')||
    local.startsWith('/house-flags/'))&&!broken.has(local)?local:null;
  // Catalogued tokens never become flags, even if both preview requests fail.
  // Keep the SVG image node and canonical identity so export can retry at HD.
  const image=preview?(broken.has(preview)?token:preview):localImage;
  return image?<g>
    <defs><clipPath id={clipId}><circle cx={x} cy={y} r={diameter/2}/></clipPath></defs>
    <image key={image} x={x-diameter/2} y={y-diameter/2}
      width={diameter} height={diameter} href={image} clipPath={`url(#${clipId})`}
      data-export-token-id={tokenId??undefined}
      preserveAspectRatio="xMidYMid meet"
      onError={()=>setBroken(old=>old.has(image)?old:new Set(old).add(image))} aria-label={'Brasão da '+(entity?.name??'Casa')}/>
  </g>:
    <text x={x} y={y+7} textAnchor="middle" fill="#754222" fontSize={diameter*.45}>◆</text>;
}
export function RelationshipMap({
  focus,entities,attitudes,ties,obligations,onSelect,polar,includeFormal,
  includeVassalage=true,campaignDate='',
}:{
  focus:string;entities:Entity[];attitudes:Attitude[];
  ties:Tie[];obligations:Obligation[];
  onSelect:(key:string)=>void;polar:boolean;includeFormal:boolean;
  includeVassalage?:boolean;campaignDate?:string;
}){
  const selected=entities.find(e=>keyOf(e)===focus);
  const [page,setPage]=useState(0);
  const [viewport,setViewport]=useState({...BASE_DIPLOMATIC_VIEW});
  const [organize,setOrganize]=useState(false);
  const [offsets,setOffsets]=useState<Record<string,{x:number;y:number}>>({});
  const [selectedLink,setSelectedLink]=useState<{
    kind:'attitude'|'tie'|'obligation'|'vassalage';id:string}|null>(null);
  const svgRef=useRef<SVGSVGElement|null>(null);
  const mapRef=useRef<HTMLDivElement>(null);
  const {active:mapActive,activate:activateMap,deactivate:deactivateMap}=useMapActivation(mapRef);
  const pointers=useRef(new Map<number,{x:number;y:number}>());
  const gesture=useRef<{kind:'pan'|'node'|'pinch';pointerId:number;lastX:number;lastY:number;
    key?:string;distance?:number;midX?:number;midY?:number;moved:boolean}|null>(null);
  const ignoreNodeClick=useRef(false);
  useEffect(()=>{setPage(0);setViewport({...BASE_DIPLOMATIC_VIEW});
    setOffsets({});setSelectedLink(null);},[focus,polar,includeFormal,includeVassalage]);
  // The archive hierarchy is the only vassalage edge; legacy Teia vassalage
  // ties are audited in the Vassalagem tab instead of drawn twice.
  const graph=buildRelationFocusGraph({focus,entities,attitudes,
    ties:ties.filter(t=>t.tieType!=='vassalage'),obligations,
    includeFormal,includeVassalage,limit:12,offset:page*12});
  const edges=graph.attitudes;
  const neighbors=graph.neighborKeys;
  const scores=new Map(neighbors.map(key=>[key,edges.filter(a=>keyOf(a.source)===key||keyOf(a.target)===key).reduce((n,a)=>n+a.disposition,0)]));
  const points=politicalLayout(neighbors,scores,polar).map(p=>({
    ...p,x:p.x+(offsets[p.key]?.x??0),y:p.y+(offsets[p.key]?.y??0),
  }));
  useEffect(()=>{setViewport((points.length>6||polar&&points.length>3)?fitDiplomaticView([{x:450,y:264},...points]):{...BASE_DIPLOMATIC_VIEW});},[focus,polar,page,neighbors.join('|')]);
  const pointByKey=new Map(points.map(p=>[p.key,p]));
  // Graph projection owns only safe geometry fields; dossier details come
  // from the original narrator-authorized records, but only for a visible link.
  const selectedAttitude=selectedLink?.kind==='attitude'&&
    graph.attitudes.some(a=>a.id===selectedLink.id)?
    attitudes.find(a=>a.id===selectedLink.id):null;
  const selectedTie=selectedLink?.kind==='tie'&&
    graph.ties.some(t=>t.id===selectedLink.id)?
    ties.find(t=>t.id===selectedLink.id):null;
  const selectedObligation=selectedLink?.kind==='obligation'&&
    graph.obligations.some(o=>o.id===selectedLink.id)?
    obligations.find(o=>o.id===selectedLink.id):null;
  const selectedVassalage=selectedLink?.kind==='vassalage'?
    graph.vassalages.find(v=>v.id===selectedLink.id):null;
  const selectedTitle=selectedVassalage?
    titleOf(selectedVassalage.vassal,entities)+' → '+
      titleOf(selectedVassalage.suzerain,entities):
    selectedAttitude?
    titleOf(selectedAttitude.source,entities)+' → '+titleOf(selectedAttitude.target,entities):
    selectedTie?titleOf(selectedTie.source,entities)+(isDocumentaryMarriage(selectedTie.id)?' ↔ ':' → ')+titleOf(selectedTie.target,entities):
    selectedObligation?titleOf(selectedObligation.debtor,entities)+' → '+
      titleOf(selectedObligation.creditor,entities):'';
  const anchor=(clientX:number,clientY:number)=>{
    const bounds=svgRef.current?.getBoundingClientRect();
    if(!bounds||!bounds.width||!bounds.height)return {x:.5,y:.5};
    return {x:(clientX-bounds.left)/bounds.width,y:(clientY-bounds.top)/bounds.height};
  };
  // Native non-passive wheel listener ensures zoom does not scroll the whole
  // Chancelaria even on browsers where React wheel listeners are passive.
  useEffect(()=>{
    const el=svgRef.current;
    if(!el)return;
    const wheel=(ev:WheelEvent)=>{
      if(!mapActive||ev.deltaY===0)return;
      ev.preventDefault();
      const bounds=el.getBoundingClientRect();
      const x=bounds.width?(ev.clientX-bounds.left)/bounds.width:.5;
      const y=bounds.height?(ev.clientY-bounds.top)/bounds.height:.5;
      setViewport(v=>zoomDiplomaticView(v,ev.deltaY<0?1.12:1/1.12,x,y));
    };
    el.addEventListener('wheel',wheel,{passive:false});
    return()=>el.removeEventListener('wheel',wheel);
  },[selected?.id,mapActive]);
  useEffect(()=>{if(!mapActive){pointers.current.clear();gesture.current=null;}},[mapActive]);
  const onPointerDown=(ev:ReactPointerEvent<SVGSVGElement>)=>{
    if(!mapActive||ev.button!==0&&ev.pointerType==='mouse')return;
    const p={x:ev.clientX,y:ev.clientY};
    pointers.current.set(ev.pointerId,p);
    if(pointers.current.size===2){
      ev.currentTarget.setPointerCapture?.(ev.pointerId);
      const pair=[...pointers.current.values()];
      const first=pair[0],second=pair[1];
      if(!first||!second)return;
      const dx=first.x-second.x,dy=first.y-second.y;
      gesture.current={kind:'pinch',pointerId:ev.pointerId,lastX:p.x,lastY:p.y,
        distance:Math.hypot(dx,dy),midX:(first.x+second.x)/2,
        midY:(first.y+second.y)/2,moved:true};
      return;
    }
    const element=ev.target as Element;
    const node=element.closest?.('[data-relation-node]');
    const edge=element.closest?.('[data-relation-edge]');
    if(node&&organize){
      ev.currentTarget.setPointerCapture?.(ev.pointerId);
      gesture.current={kind:'node',key:node.getAttribute('data-relation-node')??'',
        pointerId:ev.pointerId,lastX:p.x,lastY:p.y,moved:false};
    }else if(!node&&!edge){
      ev.currentTarget.setPointerCapture?.(ev.pointerId);
      gesture.current={kind:'pan',pointerId:ev.pointerId,lastX:p.x,lastY:p.y,moved:false};
    }
  };
  const onPointerMove=(ev:ReactPointerEvent<SVGSVGElement>)=>{
    if(!pointers.current.has(ev.pointerId))return;
    pointers.current.set(ev.pointerId,{x:ev.clientX,y:ev.clientY});
    const g=gesture.current;
    const bounds=svgRef.current?.getBoundingClientRect();
    if(!g||!bounds||!bounds.width||!bounds.height)return;
    if(g.kind==='pinch'&&pointers.current.size>=2){
      const pair=[...pointers.current.values()];
      const first=pair[0],second=pair[1];
      if(!first||!second)return;
      const dx=first.x-second.x,dy=first.y-second.y;
      const distance=Math.max(1,Math.hypot(dx,dy));
      const midX=(first.x+second.x)/2,midY=(first.y+second.y)/2;
      const p=anchor(g.midX??midX,g.midY??midY);
      setViewport(v=>panDiplomaticView(
        zoomDiplomaticView(v,distance/Math.max(1,g.distance??distance),p.x,p.y),
        -(midX-(g.midX??midX))*v.width/bounds.width,
        -(midY-(g.midY??midY))*v.height/bounds.height));
      g.distance=distance;g.midX=midX;g.midY=midY;
      return;
    }
    if(g.pointerId!==ev.pointerId||g.kind==='pinch')return;
    const dx=ev.clientX-g.lastX,dy=ev.clientY-g.lastY;
    if(Math.abs(dx)+Math.abs(dy)<1)return;
    g.lastX=ev.clientX;g.lastY=ev.clientY;g.moved=true;
    if(g.kind==='node'&&g.key){
      ignoreNodeClick.current=true;
      const u=dx*viewport.width/bounds.width,v=dy*viewport.height/bounds.height;
      setOffsets(old=>{
        const p=old[g.key!]??{x:0,y:0};
        return {...old,[g.key!]:{x:Math.max(-300,Math.min(300,p.x+u)),
          y:Math.max(-250,Math.min(250,p.y+v))}};
      });
    }else if(g.kind==='pan')
      setViewport(v=>panDiplomaticView(v,-dx*v.width/bounds.width,-dy*v.height/bounds.height));
  };
  const onPointerEnd=(ev:ReactPointerEvent<SVGSVGElement>)=>{
    pointers.current.delete(ev.pointerId);
    if(gesture.current?.kind==='pinch'&&pointers.current.size===1){
      const single=pointers.current.entries().next().value;
      gesture.current=single?{kind:'pan',pointerId:single[0],lastX:single[1].x,
        lastY:single[1].y,moved:true}:null;
    }else gesture.current=null;
    if(ignoreNodeClick.current&&typeof window!=='undefined')
      window.setTimeout(()=>{ignoreNodeClick.current=false;},0);
    if(ev.currentTarget.hasPointerCapture?.(ev.pointerId))
      ev.currentTarget.releasePointerCapture(ev.pointerId);
  };
  if(!selected)return <p role="status" className="py-8 text-sm">Escolha uma Casa para visualizar suas relações.</p>;
  return <div ref={mapRef} className={'overflow-hidden rounded-lg border bg-[#faf5e8] '+(mapActive?'border-amber-700 ring-2 ring-amber-600/30':'border-amber-900/20')}>
    <div className="flex flex-wrap items-center justify-end gap-2 p-2"
      role="group" aria-label="Controles do mapa diplomático">
      <button type="button" className={actionClass} aria-pressed={mapActive} onClick={mapActive?deactivateMap:activateMap}>{mapActive?'Liberar rolagem':'Ativar mapa'}</button>
      <button className={actionClass} type="button" aria-label="Reduzir zoom"
        onClick={()=>setViewport(v=>zoomDiplomaticView(v,1/1.2))}>−</button>
      <button className={actionClass} type="button" aria-label="Restaurar zoom 100%"
        onClick={()=>setViewport({...BASE_DIPLOMATIC_VIEW})}>{viewportScale(viewport)}%</button>
      <button className={actionClass} type="button" aria-label="Ampliar zoom"
        onClick={()=>setViewport(v=>zoomDiplomaticView(v,1.2))}>+</button>
      <button className={actionClass} type="button" onClick={()=>setViewport(fitDiplomaticView(
        [{x:450,y:264},...points]))}>Enquadrar</button>
      <ExportDiplomaticMap svg={svgRef} title={'Teia · '+selected.name}
        caption={'RESERVADO AO NARRADOR · '+campaignDate+' · Recorte visível, página '+(page+1)}/>
      <button type="button" className={organize?primaryClass:actionClass}
        aria-pressed={organize} onClick={()=>setOrganize(v=>!v)}>Organizar nós</button>
      <button type="button" className={actionClass} onClick={()=>setOffsets({})}
        disabled={!Object.keys(offsets).length}>Restaurar posições</button>
    </div>
    <p className="px-3 text-xs text-stone-600">
      {mapActive?'Mapa ativo: arraste o fundo, use a roda ou pinça. Clique fora ou pressione Esc para liberar a rolagem.':'Clique no mapa para ativar o zoom; a rolagem da página permanece livre.'}
      “Organizar nós” permite mover brasões nesta visualização, sem gravar alterações políticas.
    </p>
    <div className={selectedAttitude||selectedTie||selectedObligation||selectedVassalage?
      'grid gap-3 lg:grid-cols-[minmax(0,1fr)_20rem]':'block'}>
    <svg ref={svgRef} viewBox={`${viewport.x} ${viewport.y} ${viewport.width} ${viewport.height}`}
      className="block h-[min(60vh,560px)] min-h-[340px] w-full" role="img" style={{touchAction:mapActive?'none':'pan-y'}}
      onClick={activateMap} onPointerDown={onPointerDown} onPointerMove={onPointerMove}
      onPointerUp={onPointerEnd} onPointerCancel={onPointerEnd}
      aria-label={'Mapa de relações registradas de '+selected.name}>
      <defs>
        <marker id="relations-arrow-positive" viewBox="0 0 10 10"
          refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto">
          <path d="M 0 0 L 10 5 L 0 10 z" fill="#327444"/>
        </marker>
        <marker id="relations-arrow-negative" viewBox="0 0 10 10"
          refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto">
          <path d="M 0 0 L 10 5 L 0 10 z" fill="#a03832"/>
        </marker>
        <marker id="relations-arrow-neutral" viewBox="0 0 10 10"
          refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto">
          <path d="M 0 0 L 10 5 L 0 10 z" fill="#967135"/>
        </marker>
        <marker id="relations-arrow-hierarchy" viewBox="0 0 10 10"
          refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto">
          <path d="M 0 0 L 10 5 L 0 10 z" fill="#73518b"/>
        </marker>
      </defs>
      {graph.vassalages.map(v=>{
        const fromKey=keyOf(v.vassal),toKey=keyOf(v.suzerain);
        const from=fromKey===focus?{x:450,y:264}:pointByKey.get(fromKey);
        const to=toKey===focus?{x:450,y:264}:pointByKey.get(toKey);
        if(!from||!to)return null;
        const d=Math.hypot(to.x-from.x,to.y-from.y);
        if(!d)return null;
        const ux=(to.x-from.x)/d,uy=(to.y-from.y)/d;
        const x1=from.x+ux*(fromKey===focus?53:37);
        const y1=from.y+uy*(fromKey===focus?53:37);
        const x2=to.x-ux*(toKey===focus?57:41);
        const y2=to.y-uy*(toKey===focus?57:41);
        const style=v.hierarchyKind==='historical'?'4 6':
          v.hierarchyKind==='regional'?'11 5':undefined;
        return <g key={v.id} data-relation-edge={v.id}
          role="button" tabIndex={0} className="cursor-pointer"
          aria-label={'Consultar vassalagem '+titleOf(v.vassal,entities)+
            ' para '+titleOf(v.suzerain,entities)}
          onClick={()=>setSelectedLink({kind:'vassalage',id:v.id})}
          onKeyDown={event=>{if(event.key==='Enter'||event.key===' '){
            event.preventDefault();setSelectedLink({kind:'vassalage',id:v.id});}}}>
          <line x1={x1} y1={y1} x2={x2} y2={y2}
            stroke="transparent" strokeWidth="18"/>
          <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#73518b"
            strokeWidth="2.6" strokeDasharray={style}
            markerEnd="url(#relations-arrow-hierarchy)"/>
          <title>Vassalagem documental: {titleOf(v.vassal,entities)}
            {' → '}{titleOf(v.suzerain,entities)}
            {' · '}{v.hierarchyKind}</title>
        </g>;
      })}
      {edges.filter(a=>pointByKey.has(
        keyOf(a.source)===focus?keyOf(a.target):keyOf(a.source))).map(a=>{
          const outgoing=keyOf(a.source)===focus;
          const other=pointByKey.get(outgoing?keyOf(a.target):keyOf(a.source))!;
          const from=outgoing?{x:450,y:264}:other;
          const to=outgoing?other:{x:450,y:264};
          const d=Math.hypot(to.x-from.x,to.y-from.y);
          const ux=(to.x-from.x)/d,uy=(to.y-from.y)/d;
          const reciprocal=edges.some(other=>other.id!==a.id&&
            keyOf(other.source)===keyOf(a.target)&&keyOf(other.target)===keyOf(a.source));
          // Reciprocal links use opposite parallel tracks so neither arrow is hidden.
          const shift=reciprocal?7:0,nx=-uy*shift,ny=ux*shift;
          return <g key={a.id} data-relation-edge={a.id} role="button" tabIndex={0}
            className="cursor-pointer" aria-label={'Consultar relação '+titleOf(a.source,entities)+
              ' para '+titleOf(a.target,entities)}
            onClick={()=>setSelectedLink({kind:'attitude',id:a.id})}
            onKeyDown={ev=>{if(ev.key==='Enter'||ev.key===' '){
              ev.preventDefault();setSelectedLink({kind:'attitude',id:a.id});}}}>
            <line x1={from.x+ux*42+nx} y1={from.y+uy*42+ny}
              x2={to.x-ux*45+nx} y2={to.y-uy*45+ny}
              stroke="transparent" strokeWidth="17"/>
            <line x1={from.x+ux*42+nx} y1={from.y+uy*42+ny}
              x2={to.x-ux*45+nx} y2={to.y-uy*45+ny}
              stroke={relationColor(a.disposition)} strokeWidth={2+Math.abs(a.disposition)*.5}
              strokeDasharray={a.disposition===0?'6 5':undefined}
              markerEnd={a.disposition>0?'url(#relations-arrow-positive)':
                a.disposition<0?'url(#relations-arrow-negative)':
                'url(#relations-arrow-neutral)'}/>
          </g>;
        })}
      {includeFormal&&[
        ...graph.ties.map(t=>({id:t.id,from:t.source,to:t.target,
          title:t.title,category:isDocumentaryMarriage(t.id)?'Casamento documental':'Tratado ativo',color:isDocumentaryMarriage(t.id)?'#a43f75':'#2d5a3d',dash:isDocumentaryMarriage(t.id)?'3 3':'9 5',symbol:'01_relacoes/'+(tieSymbol[ties.find(row=>row.id===t.id)?.tieType??'']??'rel_negociacao')+'.svg'})),
        ...graph.obligations.map(o=>({id:o.id,from:o.debtor,to:o.creditor,
          title:o.title,category:'Obrigação em aberto',color:'#905e27',dash:'2 6',symbol:obligations.find(row=>row.id===o.id)?.obligationType==='major_favor'?'02_pactos_favores/favor_maior.svg':obligations.find(row=>row.id===o.id)?.obligationType==='minor_favor'?'02_pactos_favores/favor_menor.svg':'01_relacoes/rel_negociacao.svg'})),
      ].map((edge,index)=>{
        const outgoing=keyOf(edge.from)===focus;
        const other=pointByKey.get(outgoing?keyOf(edge.to):keyOf(edge.from));
        if(!other)return null;
        const start=outgoing?{x:450,y:264}:other;
        const end=outgoing?other:{x:450,y:264};
        const dist=Math.hypot(end.x-start.x,end.y-start.y);
        if(!dist)return null;
        const dx=(end.x-start.x)/dist,dy=(end.y-start.y)/dist;
        const curve=24+(index%4)*9;
        const path=[
          'M',start.x+dx*45,start.y+dy*45,
          'Q',(start.x+end.x)/2-dy*curve,
          (start.y+end.y)/2+dx*curve,
          end.x-dx*39,end.y-dy*39,
        ].join(' ');
        const kind=edge.category==='Obrigação em aberto'?'obligation' as const:'tie' as const;
        return <g key={edge.category+edge.id} data-relation-edge={edge.id}
          role="button" tabIndex={0} className="cursor-pointer"
          aria-label={'Consultar '+edge.category+': '+edge.title}
          onClick={()=>setSelectedLink({kind,id:edge.id})}
          onKeyDown={ev=>{if(ev.key==='Enter'||ev.key===' '){
            ev.preventDefault();setSelectedLink({kind,id:edge.id});}}}>
          <path d={path} fill="none" stroke="transparent" strokeWidth="16"/>
          <path d={path} fill="none" stroke={edge.color} strokeWidth="2.4"
            strokeDasharray={edge.dash}/>
          <image href={'/assets/teia/'+edge.symbol} width={24} height={24}
            x={(start.x+end.x)/2-dy*curve/2-12} y={(start.y+end.y)/2+dx*curve/2-12}/>
          <title>{edge.category+': '+edge.title}</title>
        </g>;
      })}
      {points.map(p=>{
        const e=entities.find(row=>keyOf(row)===p.key);
        return <g key={p.key} role="button" tabIndex={0} data-relation-node={p.key}
          aria-label={'Focar '+(e?.name??p.key)}
          onClick={()=>{if(ignoreNodeClick.current){ignoreNodeClick.current=false;return;}
            if(!organize)onSelect(p.key);}}
          onKeyDown={ev=>{if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();onSelect(p.key);}}}
          className="cursor-pointer">
          <circle cx={p.x} cy={p.y} r="34" fill="#fffdf8" stroke="#ae8e61" strokeWidth="2"/>
          <RelationCrest entity={e} x={p.x} y={p.y} diameter={62}/>
          <text x={p.x} y={p.y+53} textAnchor="middle" fontSize="12"
            fontWeight="600" fill="#362516">{abbreviate(e?.name??'Desconhecido')}</text>
        </g>;
      })}
      <circle cx="450" cy="264" r="50" fill="#f4e3bb" stroke="#793f1b" strokeWidth="3"/>
      <RelationCrest entity={selected} x={450} y={264} diameter={92}/>
      <text x="450" y="324" textAnchor="middle" fill="#793f1b" fontSize="10" fontWeight="700">FOCO</text>
      <text x="450" y="346" textAnchor="middle" fill="#362516" fontSize="17"
        fontWeight="700">{abbreviate(selected.name)}</text>
    </svg>
    {(selectedAttitude||selectedTie||selectedObligation||selectedVassalage)&&<aside className="m-3 rounded border
      border-amber-900/25 bg-white p-3 lg:ml-0" aria-label="Dossiê contextual do vínculo">
      <div className="flex items-center justify-between gap-2">
        <h4 className="font-serif text-base font-bold">Dossiê do vínculo</h4>
        <button className={actionClass} type="button" onClick={()=>setSelectedLink(null)}>Fechar dossiê</button>
      </div>
      <p className="font-semibold">{selectedTitle}</p>
      {selectedVassalage&&<>
        <p className="text-sm font-semibold text-[#73518b]">Vassalagem / suserania
          {' · '}{selectedVassalage.hierarchyKind==='documented'?'Documentada':
            selectedVassalage.hierarchyKind==='regional'?'Regional':
            selectedVassalage.hierarchyKind==='historical'?'Histórica':'Não classificada'}
        </p>
        {selectedVassalage.hierarchyNote&&
          <p className="whitespace-pre-wrap text-sm">{selectedVassalage.hierarchyNote}</p>}
        {selectedVassalage.formerParentHouseId&&
          <p className="text-xs text-stone-600">Suserana anterior (somente histórico):{' '}
            {entities.find(e=>e.kind==='house'&&e.id===selectedVassalage.formerParentHouseId)?.name??
              selectedVassalage.formerParentHouseId} (vínculo histórico).</p>}
        <p className="text-xs text-stone-600">
          Vínculo do cadastro público de nobreza. Não é pacto ratificado nem
          disposição política; não altera Tesouro, Missivas ou fichas.</p>
      </>}
      {selectedAttitude&&<>
        <p>{relationLabels[selectedAttitude.disposition]} · {selectedAttitude.disposition>0?'+':''}
          {selectedAttitude.disposition}</p>
        <p className="whitespace-pre-wrap text-sm">{selectedAttitude.reason}</p>
        <p className="text-xs text-stone-600">Última atualização: {selectedAttitude.updatedAt}</p>
      </>}
      {selectedTie&&<>
        <p>{isDocumentaryMarriage(selectedTie.id)?'Casamento documental':'Tratado ativo'}: {selectedTie.title}</p>
        <p className="text-sm whitespace-pre-wrap">{selectedTie.terms}</p>
        {selectedTie.endDate&&<p className="text-xs">Vigência até {selectedTie.endDate} (Harptos)</p>}
      </>}
      {selectedObligation&&<>
        <p>Obrigação aberta: {selectedObligation.title}</p>
        <p className="text-sm whitespace-pre-wrap">{selectedObligation.details}</p>
        {selectedObligation.dueDate&&<p className="text-xs">Prazo: {selectedObligation.dueDate} (Harptos)</p>}
      </>}
      <p className="text-xs text-stone-600">
        Consulta restrita ao Narrador. Não publica informações no Conselho dos jogadores.
      </p>
    </aside>}
    </div>
    {(edges.length>0||graph.ties.length>0||graph.obligations.length>0||
      graph.vassalages.length>0)&&
      <nav className="flex flex-wrap gap-2 px-3 pb-3" aria-label="Lista acessível de vínculos do mapa">
        {graph.vassalages.map(v=><button key={v.id} type="button" className={actionClass}
          onClick={()=>setSelectedLink({kind:'vassalage',id:v.id})}>
          Vassalagem: {titleOf(v.vassal,entities)} → {titleOf(v.suzerain,entities)}
          {' · '}{v.hierarchyKind==='historical'?'Histórica':
            v.hierarchyKind==='regional'?'Regional':'Documentada'}
        </button>)}
        {edges.map(a=><button key={a.id} type="button" className={actionClass}
          onClick={()=>setSelectedLink({kind:'attitude',id:a.id})}>
          {titleOf(a.source,entities)} → {titleOf(a.target,entities)}
          {' · '}{relationLabels[a.disposition]}
        </button>)}
        {graph.ties.map(t=><button key={'tie-'+t.id} type="button" className={actionClass}
          onClick={()=>setSelectedLink({kind:'tie',id:t.id})}>{isDocumentaryMarriage(t.id)?'Casamento':'Tratado'}: {t.title}</button>)}
        {graph.obligations.map(o=><button key={'ob-'+o.id} type="button" className={actionClass}
          onClick={()=>setSelectedLink({kind:'obligation',id:o.id})}>Favor: {o.title}</button>)}
      </nav>}
    <p className="px-3 pb-2 text-xs text-[#665b4c]">
      Linhas roxas com seta: vassalo → suserano (contorno documental; pontilhadas
      quando históricas, tracejadas quando regionais).
      Linhas verdes: disposições favoráveis; vermelhas: hostis; amarelas: neutras.
      {includeFormal?' Tracejado verde: pacto ativo; rosa: casamento documental; pontilhado ocre: obrigação aberta.':''}
      {graph.totalNeighbors>0?' Exibindo '+graph.shownFrom+'–'+graph.shownTo+
        ' de '+graph.totalNeighbors+' entidades vinculadas.':''}
    </p>
    {graph.totalNeighbors>12&&<div className="flex flex-wrap items-center justify-end gap-3 px-3 pb-3">
      <button type="button" className="rounded border border-amber-900/30 px-3 py-1.5 text-xs font-semibold"
        disabled={graph.pageOffset===0} onClick={()=>setPage(value=>Math.max(0,value-1))}>
        Conexões anteriores</button>
      <span className="text-xs text-stone-600">
        {graph.shownFrom}–{graph.shownTo} / {graph.totalNeighbors}</span>
      <button type="button" className="rounded border border-amber-900/30 px-3 py-1.5 text-xs font-semibold"
        disabled={graph.shownTo>=graph.totalNeighbors} onClick={()=>setPage(value=>value+1)}>
        Próximas conexões</button>
    </div>}
  </div>;
}
