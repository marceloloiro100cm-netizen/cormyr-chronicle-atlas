import {CAMPAIGN_LOCALE_TAG} from '@/lib/i18n/format';
/**
 * Vassalagem — fonte única e conferência das demais.
 *
 * A única fonte de "quem é vassalo de quem" entre Casas é a hierarquia do
 * acervo (`public/cormyr/data.js` → catálogo da Teia). Fichas operacionais
 * (houseEconomies.state.vassals) e pactos antigos da Teia com tieType
 * `vassalage` são apenas CONFERIDOS contra ela: nunca a substituem, nunca são
 * corrigidos automaticamente e nunca criam vínculos novos.
 */
export type VassalageRef={kind:string;id:string};
export type VassalageHouse={id:string;name:string;parentHouseId?:string|null;
  formerParentHouseId?:string|null;hierarchyKind?:string;extinct?:boolean;archived?:boolean};
export type SheetVassal={id:string;name:string;status:'proposed'|'approved'|'ended';
  loyalty:string|null;linkedHouseId:string|null};
export type SheetSuzerain={ownerHouseId:string;ownerName:string;
  status:'proposed'|'approved'|'ended';loyalty:string|null};
export type VassalageTie={id:string;source:VassalageRef;target:VassalageRef;
  tieType:string;status:string;title:string};

/** Situação de uma fonte secundária em relação ao acervo. */
export type SourceCheck=
  | 'confere'          // a fonte secundária diz o mesmo que o acervo
  | 'diverge'          // a fonte secundária aponta outro suserano/vassalo
  | 'ausente'          // fonte consultada e íntegra, mas sem o vínculo
  | 'proposta'         // a ficha só tem o vínculo como proposta
  | 'encerrada'        // a ficha registra o vínculo como encerrado
  | 'nao_consultada';  // fonte não carregada ou sem cobertura: nada se presume

export type VassalageLink={
  vassalId:string;suzerainId:string;
  /** true quando o vínculo existe no acervo (fonte única). */
  canonical:boolean;
  hierarchyKind:string|null;
  sheet:SourceCheck;
  loyalty:string|null;
  teia:'confere'|'diverge'|'nenhum';
  teiaTies:VassalageTie[];
  /** Explicação curta para o Narrador quando algo não confere. */
  note:string;
};
export type FocusVassalage={
  suzerain:VassalageLink|null;
  vassals:VassalageLink[];
  /** Vínculos que só aparecem nas fontes secundárias (divergências). */
  outside:VassalageLink[];
  minorVassals:SheetVassal[];
  divergences:number;
};

const OPEN_TIE=new Set(['proposed','active','suspended']);
const SHEET_RANK={approved:3,proposed:2,ended:1} as const;
const pairKey=(a:string,b:string)=>[a,b].sort().join('\u0000');

export function isOpenVassalageTie(t:VassalageTie){
  return t.tieType==='vassalage'&&OPEN_TIE.has(t.status)&&
    t.source.kind==='house'&&t.target.kind==='house';
}

/** Canonical current suzerain: documented, regional or crown links only. */
export function canonicalSuzerain(house:VassalageHouse|undefined,houses:ReadonlyMap<string,VassalageHouse>){
  if(!house?.parentHouseId||house.parentHouseId===house.id)return null;
  const parent=houses.get(house.parentHouseId);
  if(!parent||parent.extinct)return null;
  return ['documented','regional','crown'].includes(house.hierarchyKind??'')?parent.id:null;
}

export function reconcileFocusVassalage({focusId,houses,sheetVassals,sheetSuzerains,ties}:{
  focusId:string;houses:readonly VassalageHouse[];
  /** null = ficha da Casa focal não consultada ou não conciliada. */
  sheetVassals:readonly SheetVassal[]|null;
  /** null = consulta inversa não executada. */
  sheetSuzerains:readonly SheetSuzerain[]|null;
  ties:readonly VassalageTie[];
}):FocusVassalage{
  const index=new Map(houses.filter(h=>!h.archived).map(h=>[h.id,h]));
  const focus=index.get(focusId);
  if(!focus)return {suzerain:null,vassals:[],outside:[],minorVassals:[],divergences:0};
  const nameOf=(id:string)=>index.get(id)?.name??id;
  const parentOf=(id:string)=>canonicalSuzerain(index.get(id),index);
  const openTies=ties.filter(isOpenVassalageTie);
  const tiesFor=(a:string,b:string)=>openTies.filter(t=>pairKey(t.source.id,t.target.id)===pairKey(a,b));
  const isCanonicalPair=(a:string,b:string)=>parentOf(a)===b||parentOf(b)===a;

  const build=(vassalId:string,suzerainId:string,canonical:boolean,
    sheet:SourceCheck,loyalty:string|null):VassalageLink=>{
    const own=tiesFor(vassalId,suzerainId);
    const notes:string[]=[];
    if(!canonical){
      const real=parentOf(vassalId);
      notes.push(real?`No acervo, ${nameOf(vassalId)} é vassala de ${nameOf(real)}.`:
        `No acervo, ${nameOf(vassalId)} não tem suserano atual.`);
    }
    if(canonical&&sheet==='ausente')notes.push('A ficha operacional não registra este vínculo.');
    if(canonical&&sheet==='proposta')notes.push('Na ficha, o vínculo ainda está como proposta.');
    if(canonical&&sheet==='encerrada')notes.push('Na ficha, o vínculo consta como encerrado.');
    return {vassalId,suzerainId,canonical,
      hierarchyKind:canonical?index.get(vassalId)?.hierarchyKind??null:null,
      sheet,loyalty,teia:own.length===0?'nenhum':canonical?'confere':'diverge',
      teiaTies:own,note:notes.join(' ')};
  };
  const outside:VassalageLink[]=[];
  const seenOutside=new Set<string>();
  const addOutside=(link:VassalageLink)=>{
    const key=pairKey(link.vassalId,link.suzerainId);
    if(seenOutside.has(key))return;
    seenOutside.add(key);outside.push(link);
  };

  // Suserano da Casa focal
  const parent=parentOf(focusId);
  let suzerain:VassalageLink|null=null;
  if(parent){
    const link=sheetSuzerains?.find(l=>l.ownerHouseId===parent);
    const sheet:SourceCheck=sheetSuzerains===null?'nao_consultada':
      !link?'ausente':link.status==='approved'?'confere':
      link.status==='proposed'?'proposta':'encerrada';
    suzerain=build(focusId,parent,true,sheet,link?.loyalty??null);
  }
  for(const owner of sheetSuzerains??[]){
    if(owner.status!=='approved'||owner.ownerHouseId===parent||!index.has(owner.ownerHouseId))continue;
    addOutside(build(focusId,owner.ownerHouseId,false,'diverge',owner.loyalty));
  }

  // Vassalos da Casa focal
  const sheetByHouse=new Map<string,SheetVassal>();
  for(const v of sheetVassals??[]){
    if(!v.linkedHouseId)continue;
    const old=sheetByHouse.get(v.linkedHouseId);
    if(!old||SHEET_RANK[v.status]>SHEET_RANK[old.status])sheetByHouse.set(v.linkedHouseId,v);
  }
  const vassals=[...index.values()].filter(h=>parentOf(h.id)===focusId)
    .sort((a,b)=>a.name.localeCompare(b.name,CAMPAIGN_LOCALE_TAG)).map(h=>{
      const row=sheetByHouse.get(h.id);
      const sheet:SourceCheck=sheetVassals===null?'nao_consultada':
        !row?'ausente':row.status==='approved'?'confere':
        row.status==='proposed'?'proposta':'encerrada';
      return build(h.id,focusId,true,sheet,row?.loyalty??null);
    });
  for(const [houseId,row] of sheetByHouse){
    if(row.status!=='approved'||parentOf(houseId)===focusId||!index.has(houseId))continue;
    addOutside(build(houseId,focusId,false,'diverge',row.loyalty));
  }

  // Pactos antigos da Teia que contradizem o acervo
  for(const t of openTies){
    const a=t.source.id,b=t.target.id;
    if((a!==focusId&&b!==focusId)||isCanonicalPair(a,b))continue;
    // The legacy form never enforced a direction: read target as the vassal.
    addOutside(build(b,a,false,'nao_consultada',null));
  }

  const minorVassals=(sheetVassals??[]).filter(v=>!v.linkedHouseId)
    .sort((a,b)=>a.name.localeCompare(b.name,CAMPAIGN_LOCALE_TAG));
  const rows=[...(suzerain?[suzerain]:[]),...vassals];
  const divergences=outside.length+rows.filter(r=>
    r.sheet==='ausente'||r.sheet==='proposta'||r.sheet==='encerrada').length;
  return {suzerain,vassals,outside,minorVassals,divergences};
}

/** Realm-wide: open legacy Teia vassalage ties and whether the archive agrees. */
export function auditVassalageTies(houses:readonly VassalageHouse[],ties:readonly VassalageTie[]){
  const index=new Map(houses.filter(h=>!h.archived).map(h=>[h.id,h]));
  return ties.filter(isOpenVassalageTie).map(tie=>{
    const a=tie.source.id,b=tie.target.id;
    const matches=canonicalSuzerain(index.get(a),index)===b||canonicalSuzerain(index.get(b),index)===a;
    return {tie,matches};
  });
}
