import {DiplomaticNavigation} from './DiplomaticNavigation';
import {DiplomaticSymbol,EntitySymbol,entitySymbol,tieSymbol} from './DiplomaticSymbol';
import {ExportDiplomaticMap} from './ExportDiplomaticMap';
import {politicalLayout} from '@/lib/relations/political-layout';
import {useCallback,useEffect,useId,useMemo,useRef,useState,type FormEvent,
  type PointerEvent as ReactPointerEvent} from 'react';
import {firebasePilotAuth} from '@/lib/auth/firebase-pilot-session';
import {vassalCrestUrl} from '@/lib/house/vassal-links';
import {heraldicCrestUrl,heraldicHouseKey} from '@/lib/house/heraldry';
import {diplomaticHouseTokenId,diplomaticHouseTokenUrl,
  diplomaticOrganizationTokenId,diplomaticOrganizationTokenUrl} from '@/lib/relations/house-token-artwork';
import {FirebaseNarratorConsequences} from './FirebaseNarratorConsequences';
import {FirebaseRelationsSharingDesk} from './FirebaseRelationsSharingDesk';
import {FirebaseRelationsHierarchy} from './FirebaseRelationsHierarchy';
import {FirebaseVassalageDesk} from './FirebaseVassalageDesk';
import {ExpandableHierarchyMap} from './ExpandableHierarchyMap';
import {useMapActivation} from './useMapActivation';
import {FirebaseRelationsNarratorPreview} from './FirebaseRelationsNarratorPreview';
import {documentaryMarriageTies,legacyMarriageTiesOutsideCatalog,marriagesForHouse} from '@/lib/relations/documentary-marriages';
import {buildRelationFocusGraph} from '@/lib/relations/map-model';
import {BASE_DIPLOMATIC_VIEW,zoomDiplomaticView,panDiplomaticView,
  fitDiplomaticView,viewportScale} from '@/lib/relations/viewport';
import {matchesDiplomaticPolarity,matchesDiplomaticText} from '@/lib/relations/filters';
import {focusReportSlug,formatDiplomaticFocusReport} from '@/lib/relations/focus-report';
import {buildDiplomaticDeadlineAgenda} from '@/lib/relations/deadline-model';
import {compareSpySignalSources} from '@/lib/relations/spy-source-comparison';
import {
  ArrowRight,BookOpen,Building2,Clock3,FileText,
  Handshake,History,Network,Plus,RefreshCw,Shield,ShieldAlert,
} from 'lucide-react';

/** All reads and writes are server-authorized. This component has no demo data. */
type Ref={kind:'house'|'merchant'|'npc'|'faction'|'crown_institution';id:string};
type Entity=Ref&{name:string;region?:string;role?:string;description?:string;
  crest?:string|null;version?:number;archived?:boolean;official?:boolean;
  catalogOnly?:boolean;parentHouseId?:string|null;
  formerParentHouseId?:string|null;hierarchyKind?:string;
  hierarchyNote?:string;extinct?:boolean};
type Attitude={id:string;source:Ref;target:Ref;disposition:number;version:number;
  reason:string;updatedAt:string};
type Tie={id:string;source:Ref;target:Ref;tieType:string;title:string;terms:string;
  status:string;version:number;reason:string;endDate?:string|null};
const isDocumentaryMarriage=(id:string)=>id.startsWith('documentary-marriage:');
type Obligation={id:string;debtor:Ref;creditor:Ref;title:string;obligationType:string;
  status:string;version:number;dueDate?:string|null;details:string};
type Consequence={id:string;source:Ref;target:Ref;delta:number;reason:string;
  status:'pending'|'applied'|'rejected';version:number;createdAt:string;
  evidenceModule:'manual'|'cloud_mail'|'cloud_newspaper';evidenceId:string|null;
  beforeDisposition?:number;afterDisposition?:number;reviewReason?:string;
  reviewedCampaignDate?:string};
type Audit={id:string;action:string;at:string;campaignDate:string;kind:string;
  reason:string;subjectId:string};
type PageKind='attitudes'|'ties'|'obligations'|'consequences'|'events';
type PageInfo={hasMore:boolean;nextCursor:string|null};
type PageReply<T>={rows:T[]}&PageInfo;
type FocusRecords={focus:Ref;attitudes:Attitude[];ties:Tie[];obligations:Obligation[]};
type FocusSignals={
  focus:Ref;vassalCoverage:'operational'|'unavailable';
  spyCoverage:'operational_only'|'disabled'|'not_approved';
  vassals:{id:string;name:string;status:'proposed'|'approved'|'ended';
    loyalty:string|null;linkedHouseId:string|null}[];
  spyMissions:{id:string;role:'origin'|'target';ownerHouseId:string;
    targetHouseId:string;missionKind:string;status:string}[];
};
type SuzerainReply={
  focus:Ref;coverage:'partial_operational';scannedOperationalHouses:number;
  links:{ownerHouseId:string;ownerName:string;vassalRecordId:string;
    status:'proposed'|'approved'|'ended';loyalty:string|null}[];
};
type SpyArchiveReply={
  focus:Ref;coverage:'verified_import_snapshot';
  missions:{id:string;role:'origin'|'target';ownerHouseId:string;
    targetHouseId:string;missionKind:string;statusAtImport:string}[];
};
type Overview={
  campaignDate:string;calendarVersion:number;
  houses:Entity[];entities:Entity[];attitudes:Attitude[];ties:Tie[];
  obligations:Obligation[];consequences:Consequence[];events:Audit[];
  pagination:Record<PageKind,PageInfo>;
  totals:{entities:number;attitudes:number;activeTies:number;openObligations:number;pendingConsequences:number};
};
type Tab='mapa'|'relacoes'|'pactos'|'prazos'|'sinais'|'vassalagens'|'consequencias'|'entidades'|'historico'|'divulgacoes';
const tabs:readonly {key:Tab;label:string}[]=[
  {key:'mapa',label:'Mapa'}, {key:'relacoes',label:'Relações'},
  {key:'pactos',label:'Pactos e Favores'},
  {key:'prazos',label:'Prazos'},
  {key:'sinais',label:'Espionagem'},
  {key:'vassalagens',label:'Vassalagem'},
  {key:'consequencias',label:'Consequências'},
  {key:'entidades',label:'Entidades'}, {key:'historico',label:'Histórico'},
  {key:'divulgacoes',label:'Visão compartilhada'},
];
const relationLabels:Record<number,string>={
  [-3]:'Inimigo',[-2]:'Hostil',[-1]:'Desconfiado',[0]:'Neutro',
  [1]:'Favorável',[2]:'Aliado',[3]:'Devotado',
};
const tieTypes=[
  ['alliance','Aliança'],['treaty','Tratado'],['vassalage','Vassalagem'],
  ['truce','Trégua'],['trade_contract','Contrato comercial'],
  ['embargo','Embargo'],['rivalry','Rivalidade formal'],
  ['patronage','Patrocínio'],['political_marriage','Casamento político'],
  ['protection','Proteção'],
];
const obligationTypes=[
  ['minor_favor','Favor menor'],['major_favor','Favor maior'],
  ['debt','Dívida'],['promise','Promessa'],
];
const tieStatusLabel:Record<string,string>={
  proposed:'Proposto',active:'Ativo',suspended:'Suspenso',
  fulfilled:'Cumprido',broken:'Rompido',expired:'Expirado',rejected:'Rejeitado',
};
const obligationStatusLabel:Record<string,string>={
  open:'Em aberto',fulfilled:'Quitada',forgiven:'Perdoada',
  broken:'Descumprida',cancelled:'Cancelada',
};
/** Exactly the same transitions accepted by the server. No automatic changes. */
const tieChoices:Record<string,readonly (readonly [string,string])[]>={
  proposed:[['active','Ratificar'],['rejected','Rejeitar']],
  active:[['suspended','Suspender'],['fulfilled','Registrar cumprimento'],
    ['broken','Registrar rompimento'],['expired','Encerrar por prazo']],
  suspended:[['active','Retomar'],['broken','Registrar rompimento'],
    ['expired','Encerrar por prazo']],
};
const obligationChoices:Record<string,readonly (readonly [string,string])[]>={
  open:[['fulfilled','Registrar quitação'],['forgiven','Perdoar'],
    ['broken','Registrar descumprimento'],['cancelled','Cancelar']],
};
function keyOf(ref:{kind:string;id:string}){return ref.kind+':'+ref.id;}
function refFromKey(value:string):Ref|null{
  const idx=value.indexOf(':');
  if(idx<1)return null;
  const kind=value.slice(0,idx),id=value.slice(idx+1);
  if(!['house','merchant','npc','faction','crown_institution'].includes(kind)||!id)return null;
  return {kind:kind as Ref['kind'],id};
}
// The existing diplomatic model stores guilds and organizations as merchant/faction.
const FOCUS_GUILDS='guilds';
const FOCUS_OTHER='other';
function isSpyFocusEntry(entity:Entity){
  const normalize=(value:string|undefined)=>value?.trim().normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  return [entity.name,entity.region,entity.id].some(value=>['espiao','espia','espioes'].includes(normalize(value)??''));
}
function focusGroup(entity:Entity){
  if(entity.kind==='house')return entity.region?.trim()?'region:'+entity.region.trim():'';
  return entity.kind==='merchant'||entity.kind==='faction'?FOCUS_GUILDS:FOCUS_OTHER;
}
function focusChoices(entities:Entity[],group:string){
  return entities.filter(e=>!e.archived&&!isSpyFocusEntry(e)&&(!group||focusGroup(e)===group))
    .sort((a,b)=>a.name.localeCompare(b.name,'pt-BR'));
}
function titleOf(ref:Ref,entities:Entity[]){
  return entities.find(e=>e.kind===ref.kind&&e.id===ref.id)?.name??'Entidade não localizada';
}
async function action<T>(payload:Record<string,unknown>):Promise<T>{
  const auth=firebasePilotAuth();
  const uid=auth?.current()?.uid;
  if(!auth||!uid)throw Error('Sessão indisponível.');
  const token=await auth.getToken();
  if(!token||auth.current()?.uid!==uid)throw Error('Sessão alterada. Entre novamente.');
  const response=await fetch('/api/firebase-cloud-relations',{
    method:'POST',cache:'no-store',credentials:'omit',redirect:'error',
    headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
    body:JSON.stringify(payload),
  });
  if(auth.current()?.uid!==uid)throw Error('Sessão alterada durante a operação.');
  if(!response.ok){
    if(response.status===403||response.status===401)
      throw Error('Esta conta não tem acesso a esta consulta da Teia de Relações.');
    if(response.status===503)
      throw Error('A Teia de Relações ainda não foi habilitada neste ambiente.');
    if(response.status===409)
      throw Error('Este registro foi alterado ou já existe. Atualize e confira a versão.');
    if(response.status===400)
      throw Error('Confira os dados e a justificativa antes de salvar.');
    throw Error('Não foi possível concluir a operação.');
  }
  const data:unknown=await response.json();
  if(!data||typeof data!=='object'||!('result' in data))
    throw Error('Resposta inválida do serviço.');
  return (data as {result:T}).result;
}
function relationColor(n:number){return n>0?'#327444':n<0?'#a03832':'#967135';}
function abbreviate(s:string){return s.replace(/^Casa\s+/i,'').slice(0,19);}
function RelationCrest({entity,x,y,diameter}:{entity:Entity|undefined;x:number;y:number;diameter:number}){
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
const formClass='w-full rounded-lg border border-amber-900/25 bg-white p-2 text-sm text-stone-900';
const actionClass='rounded-lg border border-amber-900/30 bg-amber-50 px-3 py-2 text-sm font-semibold text-amber-950 hover:bg-amber-100 disabled:opacity-50';
const primaryClass='rounded-lg bg-[#7c2d12] px-3 py-2 text-sm font-semibold text-white hover:bg-[#9a3412] disabled:opacity-50';

const compactActionClass='inline-flex min-h-9 items-center justify-center rounded-md border border-amber-900/30 bg-amber-50 px-2.5 py-1.5 text-xs font-semibold text-amber-950 hover:bg-amber-100 disabled:opacity-50';
const compactPrimaryClass='inline-flex min-h-9 items-center justify-center rounded-md bg-[#7c2d12] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#9a3412] disabled:opacity-50';

/** Abas que dependem de ações exclusivas do Narrador (espionagem, consequências, divulgação). */
const NARRATOR_ONLY_TABS:readonly Tab[]=['sinais','consequencias','divulgacoes'];
/**
 * readOnly: consulta da Redação (Editor-Chefe). Esconde toda escrita e as abas
 * exclusivas do Narrador; o servidor recusa qualquer escrita desse perfil.
 */
export function FirebaseNarratorRelations({readOnly=false}:{readOnly?:boolean}={}){
  const visibleTabs=readOnly?tabs.filter(t=>!NARRATOR_ONLY_TABS.includes(t.key)):tabs;
  const [data,setData]=useState<Overview|null>(null);
  const [error,setError]=useState('');
  const [success,setSuccess]=useState('');
  const [busy,setBusy]=useState(false);
  const [paging,setPaging]=useState<PageKind|null>(null);
  const [focal,setFocal]=useState<FocusRecords|null>(null);
  const [focalBusy,setFocalBusy]=useState(false);
  const [focalError,setFocalError]=useState('');
  const [signals,setSignals]=useState<FocusSignals|null>(null);
  const [signalsBusy,setSignalsBusy]=useState(false);
  const [signalsError,setSignalsError]=useState('');
  const [spyArchive,setSpyArchive]=useState<SpyArchiveReply|null>(null);
  const [spyArchiveBusy,setSpyArchiveBusy]=useState(false);
  const [spyArchiveError,setSpyArchiveError]=useState('');
  const spyArchiveRequest=useRef(0);
  const [suzerains,setSuzerains]=useState<SuzerainReply|null>(null);
  const [suzerainBusy,setSuzerainBusy]=useState(false);
  const [suzerainError,setSuzerainError]=useState('');
  const suzerainRequest=useRef(0);
  const [tab,setTab]=useState<Tab>('mapa');
  const [focus,setFocus]=useState('');
  const [focusRegion,setFocusRegion]=useState('');
  const [search,setSearch]=useState('');
  const [regionFilter,setRegionFilter]=useState('');
  const [entityTypeFilter,setEntityTypeFilter]=useState<'all'|Ref['kind']>('all');
  const [polarityFilter,setPolarityFilter]=useState<'all'|'positive'|'neutral'|'negative'|'formal'>('all');
  const [relationSearch,setRelationSearch]=useState('');
  const [polar,setPolar]=useState(false);
  const [mapMode,setMapMode]=useState<'hierarchy'|'political'|'marriages'>('hierarchy');
  const [includeFormal,setIncludeFormal]=useState(true);
  const [showSharedPreview,setShowSharedPreview]=useState(false);
  const [form,setForm]=useState<'relation'|'entity'|'tie'|'obligation'|null>(null);
  const [from,setFrom]=useState('');
  const [to,setTo]=useState('');
  const [score,setScore]=useState(1);
  const [editing,setEditing]=useState<Attitude|null>(null);
  const [editingEntity,setEditingEntity]=useState<Entity|null>(null);
  const [why,setWhy]=useState('');
  const [entityKind,setEntityKind]=useState<Ref['kind']>('npc');
  const [name,setName]=useState('');
  const [region,setRegion]=useState('');
  const [role,setRole]=useState('');
  const [details,setDetails]=useState('');
  const [title,setTitle]=useState('');
  const [tieType,setTieType]=useState('treaty');
  const [obligationType,setObligationType]=useState('minor_favor');
  const [tieStatus,setTieStatus]=useState('proposed');
  const [deadline,setDeadline]=useState('');
  const pending=useRef<{signature:string;requestKey:string}|null>(null);
  const keyed=(payload:Record<string,unknown>)=>{
    const signature=JSON.stringify(payload);
    if(pending.current?.signature!==signature)
      pending.current={signature,requestKey:crypto.randomUUID()};
    return {...payload,requestKey:pending.current.requestKey};
  };
  const load=useCallback(async()=>{
    setBusy(true);setError('');
    try{
      const next=await action<Overview>({action:'overview'});
      setData(next);
      setFocus(old=>old||(next.houses.some(h=>h.id==='phelles'&&!h.extinct)?'house:phelles':
        next.houses[0]?keyOf(next.houses[0]):next.attitudes[0]?keyOf(next.attitudes[0].source):''));
    }catch(e){setData(null);setError(e instanceof Error?e.message:'Erro na consulta.');}
    finally{setBusy(false);}
  },[]);
  useEffect(()=>{
    void load();
    const auth=firebasePilotAuth();
    const initial=auth?.current()?.uid??null;
    const off=auth?.subscribe(next=>{
      if(next?.uid!==initial){spyArchiveRequest.current++;suzerainRequest.current++;setSuzerains(null);setSpyArchive(null);setData(null);setForm(null);
        setError('A sessão mudou. Confirme novamente o acesso do Narrador.');}
    });
    return ()=>{off?.();};
  },[load]);
  useEffect(()=>{
    const ref=refFromKey(focus);
    if(!data||!ref){setFocal(null);setFocalBusy(false);setFocalError('');return;}
    let active=true;
    setFocal(null);setFocalBusy(true);setFocalError('');
    void action<FocusRecords>({action:'focusRecords',focus:ref})
      .then(next=>{if(active)setFocal(next);})
      .catch(()=>{if(active)setFocalError('Não foi possível consultar todas as relações desta Casa. Atualize a Teia.');})
      .finally(()=>{if(active)setFocalBusy(false);});
    return ()=>{active=false;};
  },[data?.houses,data?.entities,focus]);
  useEffect(()=>{
    const ref=refFromKey(focus);
    setSignals(null);setSignalsError('');
    if((tab!=='sinais'&&tab!=='vassalagens')||!data||!ref||ref.kind!=='house'||
      data.houses.some(h=>h.id===ref.id&&h.catalogOnly)){
      setSignalsBusy(false);return;
    }
    let active=true;
    setSignalsBusy(true);
    void action<FocusSignals>({action:'focusSignals',focus:ref})
      .then(next=>{if(active)setSignals(next);})
      .catch(()=>{if(active)setSignalsError(
        'As fontes oficiais não puderam ser verificadas. Nenhuma informação parcial foi exibida.');})
      .finally(()=>{if(active)setSignalsBusy(false);});
    return ()=>{active=false;};
  },[tab,focus,data?.houses,data?.calendarVersion]);
  useEffect(()=>{
    spyArchiveRequest.current++;
    setSpyArchive(null);
    setSpyArchiveBusy(false);
    setSpyArchiveError('');
    suzerainRequest.current++;
    setSuzerains(null);
    setSuzerainBusy(false);
    setSuzerainError('');
  },[focus,data?.calendarVersion]);
  async function readHistoricalSpies(){
    const current=refFromKey(focus);
    if(!current||current.kind!=='house'||spyArchiveBusy)return;
    const request=++spyArchiveRequest.current;
    setSpyArchive(null);setSpyArchiveBusy(true);setSpyArchiveError('');
    try{
      const reply=await action<SpyArchiveReply>({action:'focusSpyArchive',focus:current});
      if(spyArchiveRequest.current===request&&keyOf(reply.focus)===keyOf(current))
        setSpyArchive(reply);
    }catch{
      if(spyArchiveRequest.current===request)setSpyArchiveError(
        'Acervo histórico não disponível ou não íntegro. Nenhuma informação parcial foi exibida.');
    }finally{
      if(spyArchiveRequest.current===request)setSpyArchiveBusy(false);
    }
  }
  async function readSuzerains(){
    const current=refFromKey(focus);
    if(!current||current.kind!=='house'||suzerainBusy)return;
    const request=++suzerainRequest.current;
    setSuzerains(null);setSuzerainBusy(true);setSuzerainError('');
    try{
      const reply=await action<SuzerainReply>({action:'focusSuzerains',focus:current});
      if(suzerainRequest.current===request&&keyOf(reply.focus)===keyOf(current))
        setSuzerains(reply);
    }catch{
      if(suzerainRequest.current===request)setSuzerainError(
        'A consulta inversa não pôde verificar todas as fontes selecionadas. Nenhuma suserania foi presumida.');
    }finally{
      if(suzerainRequest.current===request)setSuzerainBusy(false);
    }
  }
  const entities=useMemo(()=>[...(data?.houses??[]),...(data?.entities??[])], [data]);
  // Legacy vassalage ties from the general pages and the full focal query,
  // deduplicated by ID, only to be audited against the archive.
  const vassalageTies=useMemo(()=>{
    const all=new Map<string,Tie>();
    for(const t of [...(data?.ties??[]),...(focal?.ties??[])])
      if(t.tieType==='vassalage')all.set(t.id,t);
    return [...all.values()];
  },[data?.ties,focal?.ties]);
  const active=entities.filter(e=>!e.archived);
  const regions=[...new Set(active.map(e=>e.region?.trim()).filter((r):r is string=>Boolean(r)))]
    .sort((a,b)=>a.localeCompare(b,'pt-BR'));
  const filtered=active.filter(e=>(!regionFilter||e.region?.trim()===regionFilter)&&
    (entityTypeFilter==='all'||e.kind===entityTypeFilter)&&
    e.name.toLocaleLowerCase('pt-BR').includes(search.toLocaleLowerCase('pt-BR'))).slice(0,250);
  const focusRegions=[...new Set(active.filter(e=>e.kind==='house'&&!isSpyFocusEntry(e))
    .map(e=>e.region?.trim()).filter((r):r is string=>Boolean(r)))]
    .sort((a,b)=>a.localeCompare(b,'pt-BR'));
  const focusOptions=focusChoices(active,focusRegion);
  const focusLabel=focusRegion===FOCUS_GUILDS?'Guilda':focusRegion===FOCUS_OTHER?'Entidade':
    focusRegion?'Casa':'Casa ou entidade';
  function changeFocusRegion(group:string){
    const options=focusChoices(active,group);
    setFocusRegion(group);
    if(!options.some(e=>keyOf(e)===focus))setFocus(options[0]?keyOf(options[0]):'');
  }
  function selectFocus(value:string){
    const entity=active.find(e=>keyOf(e)===value);
    // Map navigation may cross regional boundaries; keep the selectors in sync.
    if(focusRegion&&entity&&focusGroup(entity)!==focusRegion)setFocusRegion(isSpyFocusEntry(entity)?'':focusGroup(entity));
    setFocus(value);
  }
  const targetRef=refFromKey(focus);
  const selected=entities.find(e=>keyOf(e)===focus);
  const focused=focal&&keyOf(focal.focus)===focus?focal:null;
  const related=focused?.attitudes??[];
  const activeTies=(focused?.ties??[]).filter(t=>t.status==='active');
  const openObligations=(focused?.obligations??[]).filter(o=>o.status==='open');
  const matchesRelation=(...parts:string[])=>matchesDiplomaticText(relationSearch,...parts);
  const matchesPolarity=(a:Attitude)=>matchesDiplomaticPolarity(a.disposition,polarityFilter);
  const filteredRelated=related.filter(a=>matchesPolarity(a)&&
    matchesRelation(titleOf(a.source,entities),titleOf(a.target,entities),a.reason));
  const filteredList=(data?.attitudes??[]).filter(a=>matchesPolarity(a)&&
    matchesRelation(titleOf(a.source,entities),titleOf(a.target,entities),a.reason));
  // Casamento entre Casas tem fonte única no catálogo documental: pactos
  // antigos de casamento não viram aresta; aparecem como divergência no painel.
  const filteredTies=activeTies.filter(t=>t.tieType!=='political_marriage'&&matchesRelation(
    titleOf(t.source,entities),titleOf(t.target,entities),t.title));
  const marriageRecords=selected?.kind==='house'?marriagesForHouse(selected.id):[];
  const legacyMarriages=focused?legacyMarriageTiesOutsideCatalog(focused.ties):[];
  const currentMarriageIds=useMemo(()=>new Set((data?.houses??[]).filter(h=>!h.archived&&!h.extinct).map(h=>h.id)),[data?.houses]);
  const marriagePairCount=useMemo(()=>{
    const pairs=new Set<string>();
    for(const id of currentMarriageIds)for(const tie of documentaryMarriageTies(id,[],currentMarriageIds))pairs.add(tie.id);
    return pairs.size;
  },[currentMarriageIds]);
  const houseMarriageTies=selected?.kind==='house'?documentaryMarriageTies(selected.id,[],currentMarriageIds):[];
  const documentaryTies=houseMarriageTies.filter(t=>matchesRelation(titleOf(t.source,entities),titleOf(t.target,entities),t.title));
  const marriageMode=mapMode==='marriages'&&selected?.kind==='house';
  const mapTies=[...filteredTies,...documentaryTies];
  const filteredObligations=openObligations.filter(o=>matchesRelation(
    titleOf(o.debtor,entities),titleOf(o.creditor,entities),o.title));
  const filteredMapFormal=polarityFilter==='formal'||polarityFilter==='all'&&includeFormal;
  const deadlineAgenda=useMemo(()=>{
    if(!focused||!data?.campaignDate)return null;
    try{return buildDiplomaticDeadlineAgenda({
      campaignDate:data.campaignDate,ties:focused.ties,obligations:focused.obligations,
    });}catch{return null;}
  },[focused,data?.campaignDate]);
  const spyComparison=useMemo(()=>{
    if(!signals||signals.spyCoverage!=='operational_only'||!spyArchive||
      keyOf(signals.focus)!==focus||keyOf(spyArchive.focus)!==focus)return null;
    try{return compareSpySignalSources({
      operational:signals.spyMissions,archive:spyArchive.missions,
    });}catch{return 'conflict' as const;}
  },[signals,spyArchive,focus]);
  function exportFocusReport(){
    if(!focused||!selected||focalBusy||focalError)return;
    const content=formatDiplomaticFocusReport({
      focus:focused.focus,entities,attitudes:focused.attitudes,
      ties:focused.ties,obligations:focused.obligations,
    });
    const url=URL.createObjectURL(new Blob([content],{type:'text/plain;charset=utf-8'}));
    const link=document.createElement('a');
    link.href=url;
    link.download='teia-relacoes-'+focusReportSlug(selected.name)+'.txt';
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(()=>URL.revokeObjectURL(url),0);
  }
  async function loadNextPage(collection:PageKind){
    const current=data?.pagination?.[collection];
    if(!current?.hasMore||!current.nextCursor||paging||busy)return;
    setPaging(collection);setError('');
    try{
      const reply=await action<PageReply<Attitude|Tie|Obligation|Consequence|Audit>>({
        action:'listPage',collection,cursor:current.nextCursor});
      setData(old=>{
        if(!old||old.pagination[collection].nextCursor!==current.nextCursor)return old;
        return {...old,
          attitudes:collection==='attitudes'?
            [...old.attitudes,...reply.rows as Attitude[]]:old.attitudes,
          ties:collection==='ties'?[...old.ties,...reply.rows as Tie[]]:old.ties,
          obligations:collection==='obligations'?
            [...old.obligations,...reply.rows as Obligation[]]:old.obligations,
          consequences:collection==='consequences'?
            [...old.consequences,...reply.rows as Consequence[]]:old.consequences,
          events:collection==='events'?
            [...old.events,...reply.rows as Audit[]]:old.events,
          pagination:{...old.pagination,
            [collection]:{hasMore:reply.hasMore,nextCursor:reply.nextCursor}},
        };
      });
    }catch(e){
      setError(e instanceof Error?e.message:'Não foi possível carregar a próxima página.');
    }finally{setPaging(null);}
  }
  const startForm=(type:typeof form,record?:Attitude)=>{
    setForm(type);setSuccess('');setError('');pending.current=null;
    setEditing(record??null);setEditingEntity(null);
    setFrom(record?keyOf(record.source):focus);
    setTo(record?keyOf(record.target):'');
    setScore(record?.disposition??1);setWhy('');
    setTitle('');setName('');setRegion('');setRole('');setDetails('');setDeadline('');
  };
  const startEntityForm=(record?:Entity)=>{
    startForm('entity');
    setEditingEntity(record??null);
    setEntityKind(record?.kind??'npc');
    setName(record?.name??'');
    setRegion(record?.region??'');
    setRole(record?.role??'');
    setDetails(record?.description??'');
    setTab('entidades');
  };
  async function submit(e:FormEvent<HTMLFormElement>){
    e.preventDefault();
    if(!form||busy)return;
    const source=refFromKey(from),target=refFromKey(to);
    let payload:Record<string,unknown>;
    if(form==='entity')payload={action:editingEntity?'updateEntity':'createEntity',
      ...(editingEntity?{id:editingEntity.id}:{}),kind:entityKind,name,
      region,role,description:details,expectedVersion:editingEntity?.version??0};
    else if(!source||!target){setError('Selecione as duas entidades.');return;}
    else if(form==='relation')payload={action:'setAttitude',source,target,
      disposition:score,reason:why,expectedVersion:editing?.version??0};
    else if(form==='tie')payload={action:'createTie',source,target,
      tieType,title,terms:details,status:tieStatus,
      endDate:deadline.trim()||null,reason:why,expectedVersion:0};
    else payload={action:'createObligation',debtor:source,creditor:target,
      obligationType,title,details,dueDate:deadline.trim()||null,
      reason:why,expectedVersion:0};
    setBusy(true);setError('');setSuccess('');
    try{
      await action(keyed(payload));
      pending.current=null;
      setForm(null);setEditingEntity(null);
      try{
        const result=await action<Overview>({action:'overview'});
        setData(result);
        setSuccess('Registro salvo com histórico e data oficial do HUB.');
      }catch{
        setSuccess('O registro foi salvo. Não foi possível atualizar a lista; pressione Atualizar para consultar o resultado.');
      }
    }catch(err){setError(err instanceof Error?err.message:'Falha ao salvar.');}
    finally{setBusy(false);}
  }
  async function transition(kind:'tie'|'obligation',id:string,version:number,status:string){
    if(busy)return;
    const isFinal=['fulfilled','broken','expired','rejected','forgiven','cancelled'].includes(status);
    if(isFinal&&!window.confirm(
      'Confirmar esta decisão definitiva? O histórico será preservado e a situação não poderá ser revertida automaticamente.'))return;
    const reason=window.prompt('Justificativa do Narrador para esta decisão (mínimo 10 caracteres):');
    if(reason===null)return;
    if(reason.trim().length<10){setError('Informe pelo menos 10 caracteres.');return;}
    setBusy(true);setError('');setSuccess('');
    try{
      await action(keyed({action:kind==='tie'?'transitionTie':'transitionObligation',
        id,status,reason,expectedVersion:version}));
      pending.current=null;
      try{
        setData(await action<Overview>({action:'overview'}));
        setSuccess('Estado atualizado e registrado no histórico.');
      }catch{
        setSuccess('A mudança foi registrada. Pressione Atualizar para consultar o resultado.');
      }
    }catch(err){setError(err instanceof Error?err.message:'Erro ao atualizar.');}
    finally{setBusy(false);}
  }
  async function archiveEntity(record:Entity){
    if(busy||record.kind==='house'||!record.version)return;
    const reason=window.prompt('Motivo para arquivar esta entidade (mínimo 10 caracteres):');
    if(reason===null)return;
    if(reason.trim().length<10){setError('Informe uma justificativa com pelo menos 10 caracteres.');return;}
    if(!window.confirm('Arquivar '+record.name+'? O histórico será preservado, mas a entidade deixará de receber novos vínculos.'))return;
    setBusy(true);setError('');setSuccess('');
    try{
      await action(keyed({action:'archiveEntity',id:record.id,expectedVersion:record.version,reason}));
      pending.current=null;
      setSuccess('Entidade arquivada. Os vínculos históricos foram preservados.');
      try{setData(await action<Overview>({action:'overview'}));}
      catch{setSuccess('Entidade arquivada. Atualize a lista para consultar o resultado.');}
    }catch(e){setError(e instanceof Error?e.message:'Não foi possível arquivar a entidade.');}
    finally{setBusy(false);}
  }
  return <section aria-label="Teia de Relações do Narrador"
    className="mx-auto w-full max-w-[1920px] space-y-5 px-4 py-5 sm:px-6 lg:px-8">
    <header className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-900/20 bg-[#fffdf8] p-4">
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest text-amber-900"><DiplomaticSymbol file="04_visoes_perfis/perfil_narrador.svg"/> {readOnly?'Chancelaria · Consulta da Redação':'Chancelaria · Narrador'}</p>
        <h2 className="font-serif text-2xl font-bold text-stone-900">Teia de Relações</h2>
        <p className="text-sm text-stone-600">{readOnly?
          'Registros políticos e compromissos de Cormyr, somente para consulta. Alterações ficam com o Narrador.':
          'Registros políticos e compromissos de Cormyr. Consulta reservada.'}</p>
      </div>
      <button type="button" className={actionClass} disabled={busy} onClick={()=>void load()}>
        <RefreshCw className="mr-2 inline size-4" aria-hidden="true"/>Atualizar
      </button>
    </header>
    <div className="grid grid-cols-2 gap-2 lg:grid-cols-7" aria-label="Indicadores diplomáticos">
      {[
        ['Vassalagens documentais',data?data.houses.filter(h=>
          h.parentHouseId&&data.houses.some(p=>p.id===h.parentHouseId)).length:'—'],
        ['Casamentos · vínculos vigentes',data?marriagePairCount:'—'],
        ['Relações carregadas',data?String(data.attitudes.length)+(data.pagination.attitudes.hasMore?'+':''):'—'],
        ['Pactos ativos carregados',data?String(data.ties.filter(t=>t.status==='active').length)+(data.pagination.ties.hasMore?'+':''):'—'],
        ['Obrigações abertas carregadas',data?String(data.obligations.filter(o=>o.status==='open').length)+(data.pagination.obligations.hasMore?'+':''):'—'],
        ['Entidades disponíveis',data?.totals.entities??'—'],
        ['Consequências pendentes carregadas',data?String(data.consequences.filter(c=>c.status==='pending').length)+(data.pagination.consequences.hasMore?'+':''):'—'],
      ].map(([label,value])=><div key={label} className="rounded-lg border border-amber-900/20 bg-[#fffdf8] p-3">
        <p className="text-xs text-stone-600">{label}</p>
        <p className="font-mono text-2xl font-bold text-stone-900">{value}</p>
      </div>)}
    </div>
    {error&&<div role="alert" className="rounded border border-red-600/40 bg-red-50 p-3 text-sm text-red-900">{error}</div>}
    {success&&<div role="status" className="rounded border border-green-700/30 bg-green-50 p-3 text-sm text-green-900">{success}</div>}
    {busy&&!data&&<p role="status">Conferindo acesso e carregando registros…</p>}
    {data&&<>
      <DiplomaticNavigation tab={tab} tabs={visibleTabs} onChange={next=>{
        setTab(next);setForm(null);
        if(next==='relacoes'&&polarityFilter==='formal')setPolarityFilter('all');
      }}/>
      <div className="rounded-lg border border-amber-900/20 bg-[#fffdf8] p-2"
        style={{display:'flex',flexWrap:'wrap',alignItems:'flex-end',gap:8}}>
        <div style={{display:'grid',gridTemplateColumns:'minmax(0, 1fr) minmax(0, 1.15fr)',gap:8,flex:'0 1 400px',minWidth:0,maxWidth:'100%'}}>
          <div style={{display:'flex',flexDirection:'column',gap:4,minWidth:0}}>
          <label className="text-xs font-semibold" htmlFor="teia-focus-region">Região</label>
          <select id="teia-focus-region" className="rounded-md border border-amber-900/25 bg-white px-2 text-sm text-stone-900"
            style={{width:"100%",minWidth:0,maxWidth:"100%",height:36,minHeight:36,padding:"0 8px",boxSizing:"border-box"}}
            value={focusRegion} onChange={e=>changeFocusRegion(e.target.value)}>
            <option value="">Todas as regiões</option>
            {focusRegions.map(r=><option key={r} value={'region:'+r}>{r}</option>)}
            <option value={FOCUS_GUILDS}>Guildas</option>
            {active.some(e=>focusGroup(e)===FOCUS_OTHER)&&<option value={FOCUS_OTHER}>Outras entidades</option>}
          </select>
          </div>
          <div style={{display:"flex",flexDirection:"column",gap:4,minWidth:0}}>
          <label className="text-xs font-semibold" htmlFor="teia-focus">{focusLabel}</label>
          <select id="teia-focus" className="rounded-md border border-amber-900/25 bg-white px-2 text-sm text-stone-900"
            style={{width:"100%",minWidth:0,maxWidth:"100%",height:36,minHeight:36,padding:"0 8px",boxSizing:"border-box"}}
            value={focusOptions.some(e=>keyOf(e)===focus)?focus:''} onChange={e=>selectFocus(e.target.value)}
            disabled={!focusOptions.length}>
            {!focusOptions.some(e=>keyOf(e)===focus)&&<option value="" disabled>{focusOptions.length?'Selecione':'Nenhum registro'}</option>}
            {focusOptions.map(e=><option key={keyOf(e)} value={keyOf(e)}>{e.name}</option>)}
          </select>
          </div>
        </div>
        {!readOnly&&<div style={{display:"flex",flexWrap:"wrap",alignItems:"center",gap:8,minWidth:0,maxWidth:"100%"}}>
        <button type="button" className={compactPrimaryClass} onClick={()=>startForm('relation')}>
          <Plus className="mr-1 inline size-4" aria-hidden="true"/>Nova relação
        </button>
        <button type="button" className={compactActionClass} onClick={()=>startForm('tie')}>Novo pacto</button>
        <button type="button" className={compactActionClass} onClick={()=>startForm('obligation')}>Novo favor</button>
        <button type="button" className={compactActionClass} onClick={()=>startEntityForm()}>Nova entidade</button>
        </div>}
      </div>
      {form&&!readOnly&&<form onSubmit={e=>void submit(e)} className="space-y-3 rounded-lg border-2 border-amber-900/30 bg-[#fffdf8] p-4">
        <h3 className="font-serif text-lg font-bold">
          {form==='relation'?'Registrar disposição política':
            form==='entity'?(editingEntity?'Editar entidade':'Cadastrar entidade'):
            form==='tie'?'Registrar pacto':'Registrar obrigação'}
        </h3>
        {form==='entity'?<div className="grid gap-3 sm:grid-cols-2">
          <label className="text-sm">Tipo
            <select className={formClass} value={entityKind} disabled={Boolean(editingEntity)}
              onChange={e=>setEntityKind(e.target.value as Ref['kind'])}>
              <option value="npc">NPC ou personalidade</option>
              <option value="merchant">Casa mercantil</option>
              <option value="faction">Facção ou ordem</option>
              <option value="crown_institution">Instituição da Coroa</option>
            </select></label>
          <label className="text-sm">Nome oficial
            <input required className={formClass} value={name} onChange={e=>setName(e.target.value)}/></label>
          <label className="text-sm">Sede ou região
            <input required className={formClass} value={region} onChange={e=>setRegion(e.target.value)}/></label>
          <label className="text-sm">Cargo ou ramo
            <input required className={formClass} value={role} onChange={e=>setRole(e.target.value)}/></label>
        </div>:<div className="grid gap-3 sm:grid-cols-2">
          <label className="text-sm">{form==='obligation'?'Devedor':'Origem'}
            <select required className={formClass} value={from} onChange={e=>setFrom(e.target.value)}>
              <option value="">Selecionar…</option>
              {active.map(row=><option key={keyOf(row)} value={keyOf(row)}>{row.name}</option>)}
            </select></label>
          <label className="text-sm">{form==='obligation'?'Credor':'Destino'}
            <select required className={formClass} value={to} onChange={e=>setTo(e.target.value)}>
              <option value="">Selecionar…</option>
              {active.map(row=><option key={keyOf(row)} value={keyOf(row)}>{row.name}</option>)}
            </select></label>
          {form==='relation'?<label className="text-sm sm:col-span-2">Disposição política: {score>0?'+':''}{score} · {relationLabels[score]}
            <input type="range" min="-3" max="3" step="1" className="block w-full"
              value={score} onChange={e=>setScore(Number(e.target.value))}/></label>:
            <>
              <label className="text-sm">{form==='tie'?'Natureza do pacto':'Tipo de obrigação'}
                <select className={formClass} value={form==='tie'?tieType:obligationType}
                  onChange={e=>form==='tie'?setTieType(e.target.value):setObligationType(e.target.value)}>
                  {(form==='tie'?tieTypes.filter(([id])=>id!=='vassalage'&&id!=='political_marriage'):obligationTypes).map(([id,label])=>
                    <option key={id} value={id}>{label}</option>)}
                </select></label>
              {form==='tie'&&<label className="text-sm">Situação inicial
                <select className={formClass} value={tieStatus} onChange={e=>setTieStatus(e.target.value)}>
                  <option value="proposed">Proposto</option><option value="active">Ativo</option>
                </select></label>}
              <label className="text-sm sm:col-span-2">Título do registro
                <input required className={formClass} value={title} onChange={e=>setTitle(e.target.value)}/></label>
              <label className="text-sm sm:col-span-2">
                {form==='tie'?'Fim de vigência no calendário de Harptos (opcional)':'Prazo de cumprimento no calendário de Harptos (opcional)'}
                <input className={formClass} type="text" value={deadline} maxLength={32}
                  onChange={e=>setDeadline(e.target.value)} placeholder="1522-10-21 ou 1524-F-shieldmeet"/>
                <span className="mt-1 block text-xs text-stone-600">
                  Use ano-mês-dia de Harptos (meses 01–12, dias 01–30) ou uma festividade válida.
                  O servidor confirma o calendário oficial antes de registrar.
                </span>
              </label>
            </>}
        </div>}
        {form!=='relation'&&<label className="block text-sm">Descrição e cláusulas (opcional)
          <textarea className={formClass} rows={2} value={details} onChange={e=>setDetails(e.target.value)}/></label>}
        {form!=='entity'&&<label className="block text-sm">Justificativa do Narrador (mínimo 10 caracteres)
          <textarea required minLength={10} className={formClass} rows={2}
            value={why} onChange={e=>setWhy(e.target.value)}/></label>}
        <div className="flex flex-wrap gap-2">
          <button className={primaryClass} type="submit" disabled={busy}>
            {busy?'Salvando…':'Salvar registro'}</button>
          <button className={actionClass} type="button" onClick={()=>setForm(null)}>Cancelar</button>
        </div>
      </form>}
      {tab==='vassalagens'&&<div className="space-y-6">
        <FirebaseVassalageDesk houses={data.houses}
          focusId={selected?.kind==='house'?selected.id:''}
          ties={vassalageTies}
          sheetVassals={signals&&keyOf(signals.focus)===focus?signals.vassals:null}
          sheetCoverage={selected?.kind!=='house'?null:selected.catalogOnly?'catalog_only':
            signals&&keyOf(signals.focus)===focus?signals.vassalCoverage:null}
          sheetBusy={signalsBusy} sheetError={signalsError}
          suzerains={suzerains&&keyOf(suzerains.focus)===focus?suzerains.links:null}
          suzerainBusy={suzerainBusy} suzerainError={suzerainError}
          onReadSuzerains={()=>void readSuzerains()}
          onFocus={id=>selectFocus('house:'+id)}
          onOpenPacts={()=>setTab('pactos')}
          onOpenMap={id=>{selectFocus('house:'+id);setMapMode('hierarchy');setTab('mapa');}}/>
        <FirebaseRelationsHierarchy
          houses={data.houses} focus={selected?.kind==='house'?selected.id:''}
          onFocus={id=>selectFocus('house:'+id)}/>
      </div>}
      {tab==='mapa'&&<div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-serif text-lg font-bold">{mapMode==='hierarchy'&&selected?.kind==='house'?'Mapa de vassalagens':marriageMode?'Mapa de casamentos':'Mapa de relações políticas'}</h3>
          <div className="flex flex-wrap items-center gap-2">
            {selected?.kind==='house'&&<><button className={mapMode==='hierarchy'?compactPrimaryClass:compactActionClass} type="button" aria-pressed={mapMode==='hierarchy'} onClick={()=>setMapMode('hierarchy')}>Hierarquia do reino</button>
            <button className={mapMode==='political'?compactPrimaryClass:compactActionClass} type="button" aria-pressed={mapMode==='political'} onClick={()=>{setMapMode('political');setIncludeFormal(true);setPolarityFilter('all');setRelationSearch('');}}>Relações políticas</button>
            <button className={marriageMode?compactPrimaryClass:compactActionClass} type="button" aria-pressed={marriageMode} onClick={()=>{setMapMode('marriages');setRelationSearch('');}}>Casamentos ({houseMarriageTies.length})</button>
            <button className={compactActionClass} type="button" onClick={()=>{selectFocus('house:phelles');setMapMode('hierarchy');}} disabled={!data.houses.some(h=>h.id==='phelles')}>Centralizar Phelles</button></>}
            {(mapMode==='political'||selected?.kind!=='house')&&<><button className={compactActionClass} type="button" onClick={()=>setPolar(s=>!s)}>
              {polar?'Visualização distribuída':'Visualização polarizada'}</button>
            <button className={compactActionClass} type="button" aria-pressed={includeFormal}
              onClick={()=>setIncludeFormal(s=>!s)}>
              {includeFormal?'Ocultar pactos, casamentos e favores':'Mostrar pactos, casamentos e favores'}</button></>}
            {!readOnly&&selected?.kind==='house'&&<button type="button" className={compactActionClass}
              aria-expanded={showSharedPreview}
              onClick={()=>setShowSharedPreview(value=>!value)}>
              {showSharedPreview?'Fechar prévia pública':'Prévia publicada para esta Casa'}
            </button>}
            <button className={compactActionClass} type="button" disabled={!focused||focalBusy||Boolean(focalError)}
              onClick={exportFocusReport} aria-label="Exportar relatório diplomático da entidade selecionada">
              <FileText className="mr-1 inline size-4" aria-hidden="true"/>Exportar relatório</button>
          </div>
        </div>
        {selected?.kind==='house'&&<div className="flex flex-wrap items-center justify-between gap-3
          rounded-lg border border-amber-900/20 bg-[#fffdf8] p-3 text-sm" aria-label="Suserania documental da Casa">
          <p><strong>Hierarquia nobre:</strong>{' '}
            {selected.parentHouseId?
              'Suserano indicado: '+(data.houses.find(h=>h.id===selected.parentHouseId)?.name??'Não localizado'):
              selected.hierarchyKind==='crown'?'Casa da Coroa':
                'Suserano não definido no acervo'}
            {' · '}Natureza: {selected.hierarchyKind??'Não informada'}
            {selected.catalogOnly?' · Casa do catálogo público, sem ficha operacional conciliada':''}
          </p>
          <button type="button" className={actionClass} onClick={()=>setTab('vassalagens')}>
            Conferir vassalagens</button>
        </div>}
        {(mapMode==='political'||selected?.kind!=='house')&&<div className="flex flex-wrap items-end gap-2" role="group" aria-label="Filtros diplomáticos do mapa">
          {([['all','Todos'],['positive','Favoráveis'],['neutral','Neutras'],
            ['negative','Hostis'],['formal','Pactos e Favores']] as const).map(([value,label])=>
            <button key={value} type="button"
              aria-pressed={polarityFilter===value}
              className={polarityFilter===value?primaryClass:actionClass}
              onClick={()=>setPolarityFilter(value)}>{label}</button>)}
          <label className="min-w-[180px] flex-1 text-sm">Buscar vínculo ou Casa
            <input className={formClass} value={relationSearch}
              onChange={e=>setRelationSearch(e.target.value)}
              placeholder="Nome, motivo ou compromisso…"/>
          </label>
        </div>}
        {!readOnly&&showSharedPreview&&selected?.kind==='house'&&
          <FirebaseRelationsNarratorPreview key={selected.id}
            playerName={selected.name}
            houses={[{id:selected.id,name:selected.name}]}
            onReturn={()=>setShowSharedPreview(false)}/>}
        {marriageMode&&<p className="rounded-lg border border-amber-900/20 bg-[#fffdf8] p-2 text-sm">
          <strong>{selected?.name} · {houseMarriageTies.length} vínculo(s) matrimonial(is) vigente(s).</strong>{' '}
          Linhas rosas representam casamentos documentados, não alianças políticas. Clique em outra Casa para consultar seus vínculos.
          {!houseMarriageTies.length&&' Nenhuma conexão vigente entre Casas foi documentada para esta Casa.'}
        </p>}
        {marriageMode?<RelationshipMap key="marriages" focus={focus} entities={active}
          attitudes={[]} ties={houseMarriageTies} obligations={[]} onSelect={selectFocus}
          polar={false} includeFormal={true} includeVassalage={false} campaignDate={data.campaignDate}/>:
          mapMode==='hierarchy'&&selected?.kind==='house'?<ExpandableHierarchyMap key={selected.id} rootId={selected.id} entities={data.houses} campaignDate={data.campaignDate}
          crest={(id,x,y,diameter)=><RelationCrest entity={data.houses.find(h=>h.id===id)} x={x} y={y} diameter={diameter}/>}
          onFocus={selectFocus}/>:focalBusy?<p role="status" className="text-sm">Consultando vínculos diplomáticos desta Casa…</p>:
          focalError?<p role="alert" className="text-sm text-red-800">{focalError}</p>:
          focused?<RelationshipMap focus={focus} entities={active}
            attitudes={filteredRelated} ties={mapTies} obligations={filteredObligations}
            onSelect={selectFocus} polar={polar} includeFormal={filteredMapFormal} campaignDate={data.campaignDate}/>:
            <p className="text-sm">Selecione uma entidade para consultar seus vínculos.</p>}
        {selected?.kind==='house'&&<section className="space-y-2 rounded-lg border border-amber-900/20 bg-[#fffdf8] p-3" aria-label="Vínculos matrimoniais documentais">
           <div className="flex flex-wrap items-center justify-between gap-2">
             <h3 className="font-semibold">Casamentos e vínculos familiares</h3>
             <button type="button" className={actionClass} onClick={()=>{setMapMode('marriages');setRelationSearch('');}}>Ver no mapa de casamentos</button>
           </div>
           <p className="text-xs text-stone-600">Auditoria documental das 173 Casas · 1522 CV. Casamentos não implicam aliança, pontuação ou obrigação política. Histórico, divergências e Casas extintas não formam arestas vigentes.</p>
           {!marriageRecords.length?<p className="text-sm">Nenhum vínculo matrimonial entre Casas do catálogo registrado. Isso não significa ausência de casamento.</p>:
             <div className="grid gap-2 md:grid-cols-2">{marriageRecords.map(m=>{
               const other=m.a===selected.id?m.b:m.a;
               const target=entities.find(e=>e.kind==='house'&&e.id===other);
               return <article className="rounded-lg border border-amber-900/20 p-3 text-sm" key={m.a+':'+m.b+':'+m.personA}>
                 <p className="font-semibold">{m.personA} × {m.personB}</p>
                 <p className="text-xs">{m.status==='current'?'Vigente · documental':m.status==='historical'?'Histórico · sem vínculo vigente':'Divergência · a confirmar'}</p>
                 <p className="mt-1 text-xs text-stone-600">{m.note}</p>
                 {target&&!target.archived&&<button type="button" className="mt-2 text-xs font-semibold underline" onClick={()=>selectFocus('house:'+other)}>Consultar Casa {target.name}</button>}
               </article>;
             })}</div>}
           {legacyMarriages.length>0&&<div className="rounded border border-red-900/30 bg-red-50 p-2 text-sm" role="note">
             <p className="font-semibold">Pactos de casamento antigos fora do catálogo — precisam de decisão</p>
             <p className="text-xs text-stone-700">O catálogo documental é a única fonte de casamento entre Casas. Estes pactos da Teia não aparecem no mapa: para mantê-los, registre a união em src/lib/relations/documentary-marriages.ts; senão, encerre o pacto.</p>
             <ul className="mt-1 list-disc pl-5">{legacyMarriages.map(t=><li key={t.id}>
               {titleOf(t.source,entities)} × {titleOf(t.target,entities)} · {t.title} ({t.status})</li>)}</ul>
           </div>}
         </section>}
         {!marriageMode&&focused&&!focalBusy&&!focalError&&<>
        <h3 className="font-semibold">Relações da entidade selecionada</h3>
        {filteredRelated.length===0?<p className="text-sm text-stone-600">
          {related.length===0?'Nenhuma disposição política registrada para esta entidade.':
            'Nenhuma disposição política corresponde aos filtros atuais.'}
          Disposição desconhecida não significa neutralidade.
        </p>:
          <div className="grid gap-2 md:grid-cols-2">
            {filteredRelated.map(a=><div className="rounded-lg border border-amber-900/20 bg-[#fffdf8] p-3" key={a.id}>
              <p className="text-sm font-medium">{titleOf(a.source,entities)} → {titleOf(a.target,entities)}</p>
              <p className="text-sm" style={{color:relationColor(a.disposition)}}>
                {a.disposition>0?'+':''}{a.disposition} · {relationLabels[a.disposition]}</p>
              <p className="text-xs text-stone-600">{a.reason}</p>
              {!readOnly&&<button className="mt-2 text-xs font-semibold underline" type="button"
                onClick={()=>startForm('relation',a)}>Revisar disposição</button>}
            </div>)}
          </div>}
        {filteredMapFormal&&(filteredTies.length>0||filteredObligations.length>0)&&
          <section className="space-y-2" aria-label="Compromissos vigentes da entidade">
            <h3 className="font-semibold">Pactos e favores vigentes</h3>
            <div className="grid gap-2 md:grid-cols-2">
              {filteredTies.map(t=><article key={t.id}
                className="rounded-lg border border-sky-900/20 bg-[#fffdf8] p-3">
                <p className="text-sm font-semibold text-sky-900">Pacto ativo · {t.title}</p>
                <p className="text-xs">{titleOf(t.source,entities)} → {titleOf(t.target,entities)}</p>
              </article>)}
              {filteredObligations.map(o=><article key={o.id}
                className="rounded-lg border border-amber-900/20 bg-[#fffdf8] p-3">
                <p className="text-sm font-semibold text-amber-900">Obrigação aberta · {o.title}</p>
                <p className="text-xs">{titleOf(o.debtor,entities)} deve a {titleOf(o.creditor,entities)}</p>
              </article>)}
            </div>
            <button type="button" className={actionClass} onClick={()=>setTab('pactos')}>
              Consultar todos os compromissos</button>
          </section>}
        </>}
      </div>}
      {tab==='relacoes'&&<div className="space-y-2">
        <h3 className="font-serif text-lg font-bold">Disposições registradas</h3>
        <div className="flex flex-wrap items-end gap-2" role="group" aria-label="Filtros das relações">
          {([['all','Todas'],['positive','Favoráveis'],['neutral','Neutras'],
            ['negative','Hostis']] as const).map(([value,label])=>
            <button type="button" key={value} aria-pressed={polarityFilter===value}
              className={polarityFilter===value?primaryClass:actionClass}
              onClick={()=>setPolarityFilter(value)}>{label}</button>)}
          <label className="min-w-[180px] flex-1 text-sm">Buscar Casa ou justificativa
            <input className={formClass} value={relationSearch}
              onChange={e=>setRelationSearch(e.target.value)}/>
          </label>
        </div>
        <p className="text-xs text-stone-600">
          Exibindo {data.attitudes.length} registro(s). Use “Carregar mais” para percorrer todo o arquivo, sem perder vínculos antigos.
        </p>
        {filteredList.length===0?<p className="text-sm">Nenhuma disposição encontrada entre os registros carregados. Relação ausente não equivale a neutra.</p>:
          filteredList.map(a=><article key={a.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-900/20 p-3">
            <div><p className="font-medium">{titleOf(a.source,entities)} <ArrowRight className="inline size-4"/> {titleOf(a.target,entities)}</p>
              <p className="text-sm">{relationLabels[a.disposition]} · {a.disposition>0?'+':''}{a.disposition} · v{a.version}</p>
              <p className="text-xs text-stone-600">{a.reason}</p></div>
            {!readOnly&&<button className={actionClass} type="button" onClick={()=>startForm('relation',a)}>Editar</button>}
          </article>)}
        {data.pagination.attitudes.hasMore&&<p className="text-xs text-amber-900">Há relações em outras páginas ainda não carregadas; o filtro atual não equivale a uma busca global.</p>}
        {data.pagination.attitudes.hasMore&&<button type="button" className={actionClass}
          disabled={busy||paging!==null} onClick={()=>void loadNextPage('attitudes')}>
          {paging==='attitudes'?'Carregando…':'Carregar mais 100 relações'}</button>}
      </div>}
      {tab==='pactos'&&<div className="space-y-4">
        <section><h3 className="mb-2 font-serif text-lg font-bold"><Handshake className="mr-2 inline size-5"/>Pactos e tratados</h3>
          {data.ties.length===0?<p className="text-sm">Nenhum pacto registrado.</p>:
            data.ties.map(t=><article className="mb-2 rounded-lg border p-3" key={t.id}>
              <p className="font-semibold">{t.title}</p>
              <p className="text-sm">{titleOf(t.source,entities)} → {titleOf(t.target,entities)} · {tieTypes.find(v=>v[0]===t.tieType)?.[1]??t.tieType} · {tieStatusLabel[t.status]??t.status}</p>
              {t.terms&&<p className="text-sm text-stone-600">{t.terms}</p>}
              {t.endDate&&<p className="text-xs text-stone-600">Fim de vigência: {t.endDate} (Harptos)</p>}
              {!readOnly&&(tieChoices[t.status]??[]).length>0&&<div className="mt-2 flex flex-wrap gap-2">
                {(tieChoices[t.status]??[]).map(([status,label])=>
                  <button key={status} className={actionClass} disabled={busy||paging!==null}
                    type="button" onClick={()=>void transition('tie',t.id,t.version,status)}>
                    {label}</button>)}
              </div>}
            </article>)}
          {data.pagination.ties.hasMore&&<button type="button" className={actionClass}
            disabled={busy||paging!==null} onClick={()=>void loadNextPage('ties')}>
            {paging==='ties'?'Carregando…':'Carregar mais 100 pactos'}</button>}
        </section>
        <section><h3 className="mb-2 font-serif text-lg font-bold"><Handshake className="mr-2 inline size-5"/>Favores e obrigações</h3>
          {data.obligations.length===0?<p className="text-sm">Nenhuma obrigação registrada.</p>:
            data.obligations.map(o=><article className="mb-2 rounded-lg border p-3" key={o.id}>
              <p className="font-semibold">{o.title} · {obligationStatusLabel[o.status]??o.status}</p>
              <p className="text-sm">{titleOf(o.debtor,entities)} deve a {titleOf(o.creditor,entities)}</p>
              <p className="text-xs text-stone-600">{o.details}</p>
              {o.dueDate&&<p className="text-xs text-stone-600">Prazo: {o.dueDate} (Harptos)</p>}
              {!readOnly&&(obligationChoices[o.status]??[]).length>0&&<div className="mt-2 flex flex-wrap gap-2">
                {(obligationChoices[o.status]??[]).map(([status,label])=>
                  <button key={status} className={actionClass} disabled={busy||paging!==null}
                    type="button" onClick={()=>void transition('obligation',o.id,o.version,status)}>
                    {label}</button>)}
              </div>}
            </article>)}
          {data.pagination.obligations.hasMore&&<button type="button" className={actionClass}
            disabled={busy||paging!==null} onClick={()=>void loadNextPage('obligations')}>
            {paging==='obligations'?'Carregando…':'Carregar mais 100 obrigações'}</button>}
        </section>
      </div>}
      {tab==='prazos'&&<section className="space-y-3" aria-label="Agenda de prazos diplomáticos">
         <h3 className="font-serif text-lg font-bold"><Clock3 className="mr-2 inline size-5" aria-hidden="true"/>Agenda diplomática</h3>
         <p className="text-sm text-stone-700">Casa ou entidade: <strong>{selected?.name??'Selecione uma entidade'}</strong>
           {' · '}Data oficial do HUB: <strong>{data.campaignDate}</strong> (Harptos, versão {data.calendarVersion}).</p>
         <p className="text-xs text-stone-600">
           Esta agenda consulta todos os compromissos da entidade selecionada, não apenas os primeiros 100 registros.
           Vencimentos são alertas informativos: nenhum pacto expira e nenhuma dívida é cobrada automaticamente.
           O Narrador decide e registra o desfecho em Pactos e Favores.
         </p>
         {focalBusy?<p role="status">Consultando prazos diplomáticos…</p>:
           focalError?<p role="alert" className="text-sm text-red-800">{focalError}</p>:
           !focused?<p role="status">Selecione uma entidade para consultar seus prazos.</p>:
           deadlineAgenda===null?<p role="alert" className="text-sm text-red-800">
             A data oficial ou um prazo registrado não pôde ser interpretado. Nenhum prazo foi ocultado como concluído.
           </p>:
           deadlineAgenda.length===0?<p className="rounded-lg border border-amber-900/20 p-3 text-sm">
             Nenhum prazo definido em pactos ativos ou obrigações em aberto desta entidade.
           </p>:
           <div className="space-y-2">
             <p className="text-xs text-stone-600">{deadlineAgenda.length} compromisso(s) com prazo.</p>
             {deadlineAgenda.map(item=><article key={item.kind+':'+item.id}
               className="rounded-lg border border-amber-900/20 bg-[#fffdf8] p-3">
               <div className="flex flex-wrap items-center justify-between gap-2">
                 <div>
                   <p className="font-semibold">{item.title}</p>
                   <p className="text-xs text-stone-600">{item.kind==='tie'?'Pacto ativo':'Obrigação em aberto'}
                     {' · '}Prazo: {item.dueDate} (Harptos)</p>
                 </div>
                 <span className={item.state==='overdue'?'text-sm font-bold text-red-800':
                   item.state==='today'?'text-sm font-bold text-amber-900':
                   'text-sm font-semibold text-stone-700'}>
                   {item.state==='overdue'?'Prazo ultrapassado há '+(-item.daysRemaining)+' dia(s)':
                     item.state==='today'?'Vence na data atual':
                     item.state==='soon'?'Vence em '+item.daysRemaining+' dia(s)':
                     'Previsto em '+item.daysRemaining+' dia(s)'}
                 </span>
               </div>
             </article>)}
             <button className={actionClass} type="button" onClick={()=>setTab('pactos')}>
               Consultar Pactos e Favores</button>
           </div>}
       </section>}
       {tab==='sinais'&&!readOnly&&<section className="space-y-4" aria-label="Fontes oficiais consultivas">
         <h3 className="font-serif text-lg font-bold">Espionagem — {selected?.name??'Casa não selecionada'}</h3>
         <p className="text-sm text-stone-700">
           Consulta privada do Narrador. Os registros não criam alianças,
           vassalagem diplomática, efeitos automáticos ou alterações na Espionagem.
         </p>
         {selected?.kind!=='house'?<p className="text-sm text-stone-600">
           Selecione uma Casa oficial para consultar os registros operacionais.
         </p>:selected.catalogOnly?<p className="rounded border border-amber-900/20 p-3 text-sm">
           Esta Casa está no acervo público, mas não possui ficha operacional
           reconciliada na Teia. Consulte Vassalagem para a hierarquia do acervo;
           nenhuma lealdade ou espionagem operacional foi presumida.
         </p>:signalsBusy?<p role="status">Verificando fontes operacionais…</p>:
         signalsError?<p role="alert" className="text-red-800">{signalsError}</p>:
         !signals||keyOf(signals.focus)!==focus?<p role="status">Consulta indisponível.</p>:
         <>
           <p className="rounded border border-amber-900/20 bg-[#fffdf8] p-3 text-sm">
             Vassalos e suseranos das fichas agora são conferidos contra o acervo em{' '}
             <button type="button" className="font-semibold underline" onClick={()=>setTab('vassalagens')}>
               Mesa diplomática → Vassalagem</button>.
           </p>
           <section className="space-y-2 rounded-lg border border-amber-900/20 bg-[#fffdf8] p-3">
             <h4 className="font-semibold">Espionagem — operações no Atlas</h4>
             {signals.spyCoverage==='disabled'?
               <p className="text-sm">Integração operacional de Espionagem desabilitada.
                 Consulte o módulo original de Espionagem para o acervo.</p>:
               signals.spyCoverage==='not_approved'?
               <p className="text-sm">A consulta operacional ainda não foi aprovada.
                 Nenhum dado de agentes foi carregado.</p>:
               <>
                 <p className="text-xs text-stone-600">
                   Apenas operações adicionais da camada operacional aprovada.
                   Não representa o acervo importado completo de Espionagem.
                 </p>
                 {signals.spyMissions.length===0?
                   <p className="text-sm">Nenhuma operação adicional vinculada a esta Casa no overlay consultado.</p>:
                   <div className="space-y-2">
                     {signals.spyMissions.map(m=><article key={m.id}
                       className="rounded border border-amber-900/20 p-3">
                       <p className="text-sm font-semibold">
                         {m.role==='origin'?'Casa de origem':'Casa investigada'} · {m.status}
                       </p>
                       <p className="text-xs text-stone-600">Operação: {m.missionKind} · ID: {m.id}</p>
                       <p className="text-xs text-stone-600">
                         Origem: {titleOf({kind:'house',id:m.ownerHouseId},entities)}
                         {' → '}Destino: {titleOf({kind:'house',id:m.targetHouseId},entities)}
                       </p>
                     </article>)}
                   </div>}
               </>}
             <p className="text-xs text-stone-600">
               Esta tela não resolve missões, não revela dossiês e não modifica a situação dos espiões.
             </p>
           </section>
           <section className="space-y-2 rounded-lg border border-amber-900/20 bg-[#fffdf8] p-3">
             <h4 className="font-semibold">Arquivo histórico de Espionagem</h4>
             <p className="text-xs text-stone-600">
               Consulta opcional do acervo importado. Os estados correspondem
               ao momento da importação e podem ter sido alterados no módulo de Espionagem.
               Nenhuma operação histórica é tratada como missão ativa atual.
             </p>
             <button className={actionClass} type="button"
               onClick={()=>void readHistoricalSpies()} disabled={spyArchiveBusy}
               aria-label="Consultar arquivo histórico de espionagem da Casa selecionada">
               {spyArchiveBusy?'Consultando arquivo…':'Consultar arquivo histórico'}
             </button>
             {spyArchiveError&&<p role="alert" className="text-sm text-red-800">{spyArchiveError}</p>}
             {spyArchive&&keyOf(spyArchive.focus)===focus&&(
               spyArchive.missions.length===0?
                 <p className="text-sm">Nenhuma missão desta Casa no acervo importado verificado.
                   Isso não exclui operações posteriores.</p>:
                 <div className="space-y-2">
                   <p className="text-xs text-stone-600">
                     {spyArchive.missions.length} registro(s) histórico(s) para esta Casa.
                   </p>
                   {spyArchive.missions.map(m=><article key={m.id}
                     className="rounded border border-amber-900/20 p-3">
                     <p className="text-sm font-semibold">
                       {m.role==='origin'?'Casa de origem':'Casa investigada'}
                       {' · '}Estado na importação: {m.statusAtImport}
                     </p>
                     <p className="text-xs text-stone-600">
                       {m.missionKind} · Registro: {m.id}
                     </p>
                     <p className="text-xs text-stone-600">
                       Origem: {titleOf({kind:'house',id:m.ownerHouseId},entities)}
                       {' → '}Destino: {titleOf({kind:'house',id:m.targetHouseId},entities)}
                     </p>
                   </article>)}
                 </div>)}
           </section>
           {spyComparison==='conflict'?<p role="alert"
             className="rounded border border-red-700/30 bg-red-50 p-3 text-sm text-red-900">
             Os registros históricos e operacionais não conferem na identidade de uma operação.
             Não é possível conciliá-los nesta tela. Verifique a Espionagem antes de tomar decisões.
           </p>:spyComparison&&<section className="space-y-2 rounded-lg border border-amber-900/20 p-3"
             aria-label="Conciliação consultiva entre fontes de Espionagem">
             <h4 className="font-semibold">Conciliação histórica × operacional</h4>
             <p className="text-xs text-stone-600">
               Comparação de identificadores da mesma operação, sem fundir as duas fontes.
               Um registro sem correspondência não comprova situação atual nem encerramento.
             </p>
             <div className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
               <p><strong>{spyComparison.changedCount}</strong> alterada(s) desde a importação</p>
               <p><strong>{spyComparison.unchangedCount}</strong> mesmo estado nas duas fontes</p>
               <p><strong>{spyComparison.archivedOnly}</strong> só no arquivo importado</p>
               <p><strong>{spyComparison.operationalOnly}</strong> só na camada operacional</p>
             </div>
             {spyComparison.matched.filter(item=>item.changed).map(item=>
               <p key={item.id} className="border-t border-amber-900/10 pt-2 text-sm">
                 Operação {item.id}: <strong>{item.statusAtImport}</strong>
                 {' → '}<strong>{item.operationalStatus}</strong>
               </p>)}
             <p className="text-xs text-stone-600">
               Leitura de conferência, sem atualizar agentes, dossiês, disposição política ou HUB.
             </p>
           </section>}
         </>}
       </section>}
       {tab==='consequencias'&&!readOnly&&<div className="space-y-3"><FirebaseNarratorConsequences
        entities={active} attitudes={data.attitudes} consequences={data.consequences}
        busy={busy} onMutation={payload=>action(payload)}
        onRefresh={load} />
        {data.pagination.consequences.hasMore&&<button type="button" className={actionClass}
          disabled={busy||paging!==null} onClick={()=>void loadNextPage('consequences')}>
          {paging==='consequences'?'Carregando…':'Carregar mais 100 consequências'}</button>}
      </div>}
      {tab==='entidades'&&<section className="space-y-3">
        <h3 className="font-serif text-lg font-bold">Banco de entidades</h3>
        <div className="flex flex-wrap gap-3">
          <label className="block min-w-[220px] flex-1 text-sm">Pesquisar entre Casas e entidades
            <input value={search} className={formClass}
              onChange={e=>setSearch(e.target.value)} placeholder="Nome da Casa, mercador, facção…"/></label>
          <label className="block min-w-[200px] flex-1 text-sm">Região
            <select className={formClass} value={regionFilter} onChange={e=>setRegionFilter(e.target.value)}>
              <option value="">Todas as regiões</option>
              {regions.map(region=><option key={region} value={region}>{region}</option>)}
            </select>
          </label>
          <label className="block min-w-[200px] flex-1 text-sm">Tipo de entidade
            <select className={formClass} value={entityTypeFilter}
              onChange={e=>setEntityTypeFilter(e.target.value as 'all'|Ref['kind'])}>
              <option value="all">Todos os tipos</option>
              <option value="house">Casa Nobre</option>
              <option value="merchant">Casa Mercantil</option>
              <option value="npc">NPC</option>
              <option value="faction">Facção ou ordem</option>
              <option value="crown_institution">Instituição da Coroa</option>
            </select>
          </label>
        </div>
        <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map(row=><div key={keyOf(row)}
            className="flex flex-wrap items-center gap-2 rounded-lg border border-amber-900/20 bg-white p-3">
            <button type="button" className="flex min-w-0 flex-1 items-center gap-2 text-left hover:underline"
              onClick={()=>{selectFocus(keyOf(row));setTab('mapa');}}>
              <DiplomaticSymbol file={entitySymbol[row.kind]!}/>
              <span className="min-w-0"><span className="block truncate text-sm font-semibold">{row.name}</span>
                <span className="block truncate text-xs text-stone-600">{row.region||row.kind}</span></span>
            </button>
            {!readOnly&&row.kind!=='house'&&!row.catalogOnly&&<div className="flex flex-wrap gap-1">
              <button type="button" className={actionClass} disabled={busy}
                aria-label={'Editar entidade '+row.name}
                onClick={()=>startEntityForm(row)}>Editar</button>
              <button type="button" className={actionClass} disabled={busy}
                aria-label={'Arquivar entidade '+row.name}
                onClick={()=>void archiveEntity(row)}>Arquivar</button>
            </div>}
          </div>)}
        </div>
        {filtered.length===250&&<p className="text-xs">Refine a busca para localizar outras entidades.</p>}
      </section>}
      {tab==='divulgacoes'&&!readOnly&&<FirebaseRelationsSharingDesk
        onOpenVassalage={id=>{selectFocus('house:'+id);setTab('vassalagens');}}
        onDraftTie={draft=>{
          // Pre-fills the private form only. The Narrator still reviews,
          // justifies and saves; status starts as "Proposto".
          startForm('tie');
          setFrom('house:'+draft.sourceHouseId);setTo('house:'+draft.targetHouseId);
          setTieType(draft.tieType);setTieStatus('proposed');
          setTitle(draft.title.slice(0,140));setDetails(draft.terms.slice(0,3000));setWhy(draft.reason);
          setTab('pactos');
          window.scrollTo?.({top:0,behavior:'smooth'});
        }}/>}
      {tab==='historico'&&<section className="space-y-2">
        <h3 className="font-serif text-lg font-bold"><History className="mr-2 inline size-5"/>Últimos acontecimentos</h3>
        {data.events.length===0?<p className="text-sm">Nenhum acontecimento registrado.</p>:
          data.events.map(e=><article key={e.id} className="rounded-lg border p-3">
            <p className="text-sm font-semibold">{e.action} · {e.kind}</p>
            <p className="text-xs text-stone-600"><Clock3 className="mr-1 inline size-3"/>
              {e.campaignDate} · {e.at}</p>
            <p className="text-sm">{e.reason}</p>
            <p className="text-xs text-stone-600">Registro: {e.subjectId}</p>
          </article>)}
        {data.pagination.events.hasMore&&<button type="button" className={actionClass}
          disabled={busy||paging!==null} onClick={()=>void loadNextPage('events')}>
          {paging==='events'?'Carregando…':'Carregar mais 100 acontecimentos'}</button>}
      </section>}
    </>}
  </section>;
}
