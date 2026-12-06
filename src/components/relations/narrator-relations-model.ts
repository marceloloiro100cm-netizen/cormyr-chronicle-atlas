import {firebasePilotAuth} from '@/lib/auth/firebase-pilot-session';
import {CAMPAIGN_LOCALE_TAG} from '@/lib/i18n/format';
/** Types, labels and server action shared by the narrator relations screens. */
export type Ref={kind:'house'|'merchant'|'npc'|'faction'|'crown_institution';id:string};
export type Entity=Ref&{name:string;region?:string;role?:string;description?:string;
  crest?:string|null;version?:number;archived?:boolean;official?:boolean;
  catalogOnly?:boolean;parentHouseId?:string|null;
  formerParentHouseId?:string|null;hierarchyKind?:string;
  hierarchyNote?:string;extinct?:boolean};
export type Attitude={id:string;source:Ref;target:Ref;disposition:number;version:number;
  reason:string;updatedAt:string};
export type Tie={id:string;source:Ref;target:Ref;tieType:string;title:string;terms:string;
  status:string;version:number;reason:string;endDate?:string|null};
export const isDocumentaryMarriage=(id:string)=>id.startsWith('documentary-marriage:');
export type Obligation={id:string;debtor:Ref;creditor:Ref;title:string;obligationType:string;
  status:string;version:number;dueDate?:string|null;details:string};
export type Consequence={id:string;source:Ref;target:Ref;delta:number;reason:string;
  status:'pending'|'applied'|'rejected';version:number;createdAt:string;
  evidenceModule:'manual'|'cloud_mail'|'cloud_newspaper';evidenceId:string|null;
  beforeDisposition?:number;afterDisposition?:number;reviewReason?:string;
  reviewedCampaignDate?:string};
export type Audit={id:string;action:string;at:string;campaignDate:string;kind:string;
  reason:string;subjectId:string};
export type PageKind='attitudes'|'ties'|'obligations'|'consequences'|'events';
export type PageInfo={hasMore:boolean;nextCursor:string|null};
export type PageReply<T>={rows:T[]}&PageInfo;
export type FocusRecords={focus:Ref;attitudes:Attitude[];ties:Tie[];obligations:Obligation[]};
export type FocusSignals={
  focus:Ref;vassalCoverage:'operational'|'unavailable';
  spyCoverage:'operational_only'|'disabled'|'not_approved';
  vassals:{id:string;name:string;status:'proposed'|'approved'|'ended';
    loyalty:string|null;linkedHouseId:string|null}[];
  spyMissions:{id:string;role:'origin'|'target';ownerHouseId:string;
    targetHouseId:string;missionKind:string;status:string}[];
};
export type SuzerainReply={
  focus:Ref;coverage:'partial_operational';scannedOperationalHouses:number;
  links:{ownerHouseId:string;ownerName:string;vassalRecordId:string;
    status:'proposed'|'approved'|'ended';loyalty:string|null}[];
};
export type SpyArchiveReply={
  focus:Ref;coverage:'verified_import_snapshot';
  missions:{id:string;role:'origin'|'target';ownerHouseId:string;
    targetHouseId:string;missionKind:string;statusAtImport:string}[];
};
export type Overview={
  campaignDate:string;calendarVersion:number;
  houses:Entity[];entities:Entity[];attitudes:Attitude[];ties:Tie[];
  obligations:Obligation[];consequences:Consequence[];events:Audit[];
  pagination:Record<PageKind,PageInfo>;
  totals:{entities:number;attitudes:number;activeTies:number;openObligations:number;pendingConsequences:number};
};
export type Tab='mapa'|'relacoes'|'pactos'|'prazos'|'sinais'|'vassalagens'|'consequencias'|'entidades'|'historico'|'divulgacoes';
export const tabs:readonly {key:Tab;label:string}[]=[
  {key:'mapa',label:'Mapa'}, {key:'relacoes',label:'Relações'},
  {key:'pactos',label:'Pactos e Favores'},
  {key:'prazos',label:'Prazos'},
  {key:'sinais',label:'Espionagem'},
  {key:'vassalagens',label:'Vassalagem'},
  {key:'consequencias',label:'Consequências'},
  {key:'entidades',label:'Entidades'}, {key:'historico',label:'Histórico'},
  {key:'divulgacoes',label:'Visão compartilhada'},
];
export const relationLabels:Record<number,string>={
  [-3]:'Inimigo',[-2]:'Hostil',[-1]:'Desconfiado',[0]:'Neutro',
  [1]:'Favorável',[2]:'Aliado',[3]:'Devotado',
};
export const tieTypes=[
  ['alliance','Aliança'],['treaty','Tratado'],['vassalage','Vassalagem'],
  ['truce','Trégua'],['trade_contract','Contrato comercial'],
  ['embargo','Embargo'],['rivalry','Rivalidade formal'],
  ['patronage','Patrocínio'],['political_marriage','Casamento político'],
  ['protection','Proteção'],
];
export const obligationTypes=[
  ['minor_favor','Favor menor'],['major_favor','Favor maior'],
  ['debt','Dívida'],['promise','Promessa'],
];
export const tieStatusLabel:Record<string,string>={
  proposed:'Proposto',active:'Ativo',suspended:'Suspenso',
  fulfilled:'Cumprido',broken:'Rompido',expired:'Expirado',rejected:'Rejeitado',
};
export const obligationStatusLabel:Record<string,string>={
  open:'Em aberto',fulfilled:'Quitada',forgiven:'Perdoada',
  broken:'Descumprida',cancelled:'Cancelada',
};
/** Exactly the same transitions accepted by the server. No automatic changes. */
export const tieChoices:Record<string,readonly (readonly [string,string])[]>={
  proposed:[['active','Ratificar'],['rejected','Rejeitar']],
  active:[['suspended','Suspender'],['fulfilled','Registrar cumprimento'],
    ['broken','Registrar rompimento'],['expired','Encerrar por prazo']],
  suspended:[['active','Retomar'],['broken','Registrar rompimento'],
    ['expired','Encerrar por prazo']],
};
export const obligationChoices:Record<string,readonly (readonly [string,string])[]>={
  open:[['fulfilled','Registrar quitação'],['forgiven','Perdoar'],
    ['broken','Registrar descumprimento'],['cancelled','Cancelar']],
};
export function keyOf(ref:{kind:string;id:string}){return ref.kind+':'+ref.id;}
export function refFromKey(value:string):Ref|null{
  const idx=value.indexOf(':');
  if(idx<1)return null;
  const kind=value.slice(0,idx),id=value.slice(idx+1);
  if(!['house','merchant','npc','faction','crown_institution'].includes(kind)||!id)return null;
  return {kind:kind as Ref['kind'],id};
}
// The existing diplomatic model stores guilds and organizations as merchant/faction.
export const FOCUS_GUILDS='guilds';
export const FOCUS_OTHER='other';
export function isSpyFocusEntry(entity:Entity){
  const normalize=(value:string|undefined)=>value?.trim().normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  return [entity.name,entity.region,entity.id].some(value=>['espiao','espia','espioes'].includes(normalize(value)??''));
}
export function focusGroup(entity:Entity){
  if(entity.kind==='house')return entity.region?.trim()?'region:'+entity.region.trim():'';
  return entity.kind==='merchant'||entity.kind==='faction'?FOCUS_GUILDS:FOCUS_OTHER;
}
export function focusChoices(entities:Entity[],group:string){
  return entities.filter(e=>!e.archived&&!isSpyFocusEntry(e)&&(!group||focusGroup(e)===group))
    .sort((a,b)=>a.name.localeCompare(b.name,CAMPAIGN_LOCALE_TAG));
}
export function titleOf(ref:Ref,entities:Entity[]){
  return entities.find(e=>e.kind===ref.kind&&e.id===ref.id)?.name??'Entidade não localizada';
}
export async function action<T>(payload:Record<string,unknown>):Promise<T>{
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
export function relationColor(n:number){return n>0?'#327444':n<0?'#a03832':'#967135';}
export function abbreviate(s:string){return s.replace(/^Casa\s+/i,'').slice(0,19);}
export const formClass='w-full rounded-lg border border-amber-900/25 bg-white p-2 text-sm text-stone-900';
export const actionClass='rounded-lg border border-amber-900/30 bg-amber-50 px-3 py-2 text-sm font-semibold text-amber-950 hover:bg-amber-100 disabled:opacity-50';
export const primaryClass='rounded-lg bg-[#7c2d12] px-3 py-2 text-sm font-semibold text-white hover:bg-[#9a3412] disabled:opacity-50';

export const compactActionClass='inline-flex min-h-9 items-center justify-center rounded-md border border-amber-900/30 bg-amber-50 px-2.5 py-1.5 text-xs font-semibold text-amber-950 hover:bg-amber-100 disabled:opacity-50';
export const compactPrimaryClass='inline-flex min-h-9 items-center justify-center rounded-md bg-[#7c2d12] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#9a3412] disabled:opacity-50';

/** Abas que dependem de ações exclusivas do Narrador (espionagem, consequências, divulgação). */
