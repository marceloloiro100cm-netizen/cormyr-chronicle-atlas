import {CAMPAIGN_LOCALE_TAG} from '@/lib/i18n/format';
/**
 * Teia de Relações — projeção do mapa focal, sem acessar Firebase.
 * Um vínculo é visível somente se ambas as pontas estiverem ativas.
 * Um registro formal pendente ou concluído não é confundido com pacto vigente.
 */
export type RelationMapRef={kind:'house'|'merchant'|'npc'|'faction'|'crown_institution';id:string};
export type RelationMapEntity=RelationMapRef&{name:string;archived?:boolean;
  parentHouseId?:string|null;formerParentHouseId?:string|null;
  hierarchyKind?:string;hierarchyNote?:string};
export type RelationMapVassalage={
  id:string;vassal:RelationMapRef;suzerain:RelationMapRef;
  hierarchyKind:string;hierarchyNote:string;formerParentHouseId:string|null;
};
export type RelationMapAttitude={
  id:string;source:RelationMapRef;target:RelationMapRef;disposition:number;
};
export type RelationMapTie={
  id:string;source:RelationMapRef;target:RelationMapRef;
  status:string;title:string;
};
export type RelationMapObligation={
  id:string;debtor:RelationMapRef;creditor:RelationMapRef;
  status:string;title:string;
};
// Kinds have no colons; IDs may, so kind:id remains a unique identity.
export const mapEntityKey=(ref:RelationMapRef)=>ref.kind+':'+ref.id;
const neighborOf=(focus:string,from:RelationMapRef,to:RelationMapRef)=>{
  const a=mapEntityKey(from),b=mapEntityKey(to);
  return a===focus?b:b===focus?a:null;
};
export function buildRelationFocusGraph({
  focus,entities,attitudes,ties,obligations,includeFormal=true,
  includeVassalage=true,limit=12,offset=0,
}:{
  focus:string;entities:RelationMapEntity[];
  attitudes:RelationMapAttitude[];ties:RelationMapTie[];
  obligations:RelationMapObligation[];
  includeFormal?:boolean;includeVassalage?:boolean;limit?:number;offset?:number;
}){
  const active=entities.filter(e=>!e.archived);
  const indexed=new Map(active.map(e=>[mapEntityKey(e),e]));
  if(!indexed.has(focus))return {
    neighborKeys:[] as string[],attitudes:[] as RelationMapAttitude[],
    ties:[] as RelationMapTie[],obligations:[] as RelationMapObligation[],
    vassalages:[] as RelationMapVassalage[],
    hidden:0,totalNeighbors:0,shownFrom:0,shownTo:0,pageOffset:0,
  };
  const valid=(a:RelationMapRef,b:RelationMapRef)=>indexed.has(mapEntityKey(a))&&
    indexed.has(mapEntityKey(b))&&mapEntityKey(a)!==mapEntityKey(b);
  const political=attitudes.filter(a=>valid(a.source,a.target)&&
    neighborOf(focus,a.source,a.target)!==null);
  const formal=includeFormal?ties.filter(t=>t.status==='active'&&
    valid(t.source,t.target)&&neighborOf(focus,t.source,t.target)!==null):[];
  const favors=includeFormal?obligations.filter(o=>o.status==='open'&&
    valid(o.debtor,o.creditor)&&neighborOf(focus,o.debtor,o.creditor)!==null):[];
  // A feudal hierarchy is documentary public catalog data. Its edges must
  // not be created as active relationsTies or political attitudes.
  const vassalages:RelationMapVassalage[]=includeVassalage?active
    .filter(e=>e.kind==='house'&&e.parentHouseId&&e.id!==e.parentHouseId&&
      indexed.has('house:'+e.parentHouseId))
    .map(e=>({id:'hierarchy:'+e.id,
      vassal:{kind:'house' as const,id:e.id},
      suzerain:{kind:'house' as const,id:e.parentHouseId!},
      hierarchyKind:e.hierarchyKind??'unknown',
      hierarchyNote:e.hierarchyNote??'',
      formerParentHouseId:e.formerParentHouseId??null}))
    .filter(edge=>neighborOf(focus,edge.vassal,edge.suzerain)!==null):[];
  const all=new Set<string>();
  for(const a of political)all.add(neighborOf(focus,a.source,a.target)!);
  for(const t of formal)all.add(neighborOf(focus,t.source,t.target)!);
  for(const o of favors)all.add(neighborOf(focus,o.debtor,o.creditor)!);
  for(const v of vassalages)all.add(neighborOf(focus,v.vassal,v.suzerain)!);
  const sorted=[...all].sort((a,b)=>{
    const labelA=indexed.get(a)?.name??a,labelB=indexed.get(b)?.name??b;
    return labelA.localeCompare(labelB,CAMPAIGN_LOCALE_TAG)||a.localeCompare(b);
  });
  const pageSize=Number.isSafeInteger(limit)?Math.max(1,Math.min(30,limit)):12;
  const lastOffset=Math.max(0,Math.ceil(sorted.length/pageSize)-1)*pageSize;
  const requested=Number.isSafeInteger(offset)?Math.max(0,offset):0;
  const pageOffset=Math.min(lastOffset,requested);
  const neighborKeys=sorted.slice(pageOffset,pageOffset+pageSize);
  const shown=new Set(neighborKeys);
  const hasNeighbor=(a:RelationMapRef,b:RelationMapRef)=>{
    const other=neighborOf(focus,a,b);
    return other!==null&&shown.has(other);
  };
  return {
    neighborKeys,
    attitudes:political.filter(a=>hasNeighbor(a.source,a.target)),
    ties:formal.filter(t=>hasNeighbor(t.source,t.target)),
    obligations:favors.filter(o=>hasNeighbor(o.debtor,o.creditor)),
    vassalages:vassalages.filter(v=>hasNeighbor(v.vassal,v.suzerain)),
    hidden:Math.max(0,sorted.length-neighborKeys.length),
    totalNeighbors:sorted.length,
    shownFrom:sorted.length?pageOffset+1:0,
    shownTo:pageOffset+neighborKeys.length,pageOffset,
  };
}
