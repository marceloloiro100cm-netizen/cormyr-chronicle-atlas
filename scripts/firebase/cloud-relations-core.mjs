/**
 * Teia de Relações — regras puras do serviço Firebase.
 * Nenhum dado de protótipo entra aqui. "Sem registro" difere de neutralidade.
 */
import {createHash} from 'node:crypto';
import {validateHarptosDate} from './stage-temporal-emulator.mjs';
const ID=/^[^/\u0000-\u001f\u007f]{1,128}$/;
const EXTRA=['merchant','npc','faction','crown_institution'];
const KINDS=['house',...EXTRA];
const TIE_TYPES=['alliance','treaty','vassalage','truce','trade_contract',
  'embargo','rivalry','patronage','political_marriage','protection'];
const STATES={
  proposed:['active','rejected'], active:['suspended','fulfilled','broken','expired'],
  suspended:['active','broken','expired'], fulfilled:[],broken:[],expired:[],rejected:[],
};
const OBLIGATION_TYPES=['minor_favor','major_favor','debt','promise'];
const OBLIGATION_STATES={
  open:['fulfilled','forgiven','broken','cancelled'],
  fulfilled:[],forgiven:[],broken:[],cancelled:[],
};
export const validId=x=>typeof x==='string'&&x!=='.'&&x!=='..'&&ID.test(x);
export const validRef=x=>x&&typeof x==='object'&&!Array.isArray(x)&&
  Object.keys(x).length===2&&KINDS.includes(x.kind)&&validId(x.id);
export const relationId=(source,target)=>{
  if(!validRef(source)||!validRef(target))throw Error('invalid_entity_ref');
  if(source.kind===target.kind&&source.id===target.id)throw Error('self_relation');
  // Length-prefixed JSON avoids delimiter-collision between untrusted IDs.
  return digest(JSON.stringify(['attitude',source.kind,source.id,target.kind,target.id]));
};
export const digest=s=>createHash('sha256').update(s).digest('hex');
export const validVersion=x=>Number.isSafeInteger(x)&&x>=0&&x<=2147483646;
export const validKey=x=>typeof x==='string'&&/^[a-zA-Z0-9_-]{8,128}$/.test(x);
export const validText=(s,min,max)=>typeof s==='string'&&
  s.trim().length>=min&&Buffer.byteLength(s.trim(),'utf8')<=max;
export const normalizeName=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'')
  .trim().replace(/\s+/g,' ').toLowerCase();
export const validDisposition=x=>Number.isInteger(x)&&x>=-3&&x<=3;
/** Verify pact and debt deadlines against the real 12-month Harptos calendar. */
export function validHarptosKey(value){
  if(typeof value!=='string')return false;
  const day=value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if(day)return validateHarptosDate(Number(day[1]),Number(day[2])-1,
    Number(day[3]),null);
  const festival=value.match(/^(\d{4})-F-(midwinter|greengrass|midsummer|shieldmeet|highharvestide|feast-moon)$/);
  if(!festival)return false;
  // Festival months are determined by the official Harptos validator.
  const months={midwinter:0,greengrass:3,midsummer:6,
    shieldmeet:6,highharvestide:8,'feast-moon':10};
  return validateHarptosDate(Number(festival[1]),months[festival[2]],30,festival[2]);
}
export function requireShape(value,keys){
  if(!value||typeof value!=='object'||Array.isArray(value)||
    Object.keys(value).some(k=>!keys.includes(k)))
    throw Error('invalid_request');
}
export function parseEntity(input){
  requireShape(input,['action','id','kind','name','region','role','description','requestKey','expectedVersion']);
  if(!EXTRA.includes(input.kind)||!validText(input.name,2,140)||
    !validText(input.region,1,140)||!validText(input.role,1,140)||
    !validText(input.description??'',0,1600)||
    !validVersion(input.expectedVersion)||!validKey(input.requestKey))
    throw Error('invalid_entity');
  if(input.id!==undefined&&!validId(input.id))throw Error('invalid_entity');
  return {kind:input.kind,name:input.name.trim(),region:input.region.trim(),
    role:input.role.trim(),description:(input.description??'').trim()};
}
export function parseAttitude(input){
  requireShape(input,['action','source','target','disposition','reason','requestKey','expectedVersion']);
  relationId(input.source,input.target);
  if(!validDisposition(input.disposition)||!validText(input.reason,10,2000)||
    !validKey(input.requestKey)||!validVersion(input.expectedVersion))
    throw Error('invalid_attitude');
  return {source:input.source,target:input.target,disposition:input.disposition,
    reason:input.reason.trim()};
}
export function parseTie(input){
  requireShape(input,['action','source','target','tieType','title','terms','status','reason','endDate','requestKey','expectedVersion']);
  relationId(input.source,input.target);
  // Vassalage has ONE source: the hierarchy in public/cormyr/data.js.
  // Older Teia vassalage ties stay readable/transitionable, but no new
  // parallel record may be created here.
  if(input.tieType==='vassalage')throw Error('vassalage_uses_catalog');
  // Casamento entre Casas também tem UMA fonte: o catálogo documental
  // (src/lib/relations/documentary-marriages.ts). Pactos antigos seguem legíveis.
  if(input.tieType==='political_marriage')throw Error('marriage_uses_catalog');
  if(!TIE_TYPES.includes(input.tieType)||!validText(input.title,3,140)||
    !validText(input.terms??'',0,3000)||!validText(input.reason,10,2000)||
    !['proposed','active'].includes(input.status)||
    !(input.endDate===null||input.endDate===undefined||
      validHarptosKey(input.endDate))||
    !validKey(input.requestKey)||input.expectedVersion!==0)throw Error('invalid_tie');
  return {source:input.source,target:input.target,tieType:input.tieType,
    title:input.title.trim(),terms:(input.terms??'').trim(),status:input.status,
    endDate:input.endDate??null,reason:input.reason.trim()};
}
export function parseObligation(input){
  requireShape(input,['action','debtor','creditor','obligationType','title','details','dueDate','reason','requestKey','expectedVersion']);
  relationId(input.debtor,input.creditor);
  if(!OBLIGATION_TYPES.includes(input.obligationType)||!validText(input.title,3,140)||
    !validText(input.details??'',0,3000)||!validText(input.reason,10,2000)||
    !(input.dueDate===null||input.dueDate===undefined||
      validHarptosKey(input.dueDate))||
    !validKey(input.requestKey)||input.expectedVersion!==0)throw Error('invalid_obligation');
  return {debtor:input.debtor,creditor:input.creditor,
    obligationType:input.obligationType,title:input.title.trim(),
    details:(input.details??'').trim(),dueDate:input.dueDate??null,
    reason:input.reason.trim()};
}
export function parseTransition(input,kind){
  requireShape(input,['action','id','status','reason','requestKey','expectedVersion']);
  const transitions=kind==='tie'?STATES:OBLIGATION_STATES;
  if(!validId(input.id)||!Object.keys(transitions).includes(input.status)||
    !validText(input.reason,10,2000)||!validKey(input.requestKey)||
    !validVersion(input.expectedVersion)||input.expectedVersion===0)
    throw Error('invalid_transition');
  return {id:input.id,status:input.status,reason:input.reason.trim()};
}
export const transitionAllowed=(kind,from,to)=>{
  const states=kind==='tie'?STATES:OBLIGATION_STATES;
  return (states[from]??[]).includes(to);
};
export const narratorAllowed=(uid,scope)=>Boolean(scope&&scope.userId===uid&&
  scope.active===true&&scope.requirePasswordChange===false&&
  scope.profile==='narrador'&&scope.admin===true);

/**
 * Effects are narrator-reviewed and only change the political attitude
 * inside Teia. They cannot write Missivas, Espionagem, Newspaper or economy.
 */
const EVIDENCE_MODULES=['manual','cloud_mail','cloud_newspaper'];
export function parseConsequenceProposal(input){
  requireShape(input,['action','source','target','delta','reason',
    'evidenceModule','evidenceId','requestKey','expectedVersion']);
  relationId(input.source,input.target);
  if(!Number.isInteger(input.delta)||input.delta===0||
      Math.abs(input.delta)>2||!validText(input.reason,10,2000)||
      !EVIDENCE_MODULES.includes(input.evidenceModule)||
      !validKey(input.requestKey)||input.expectedVersion!==0)
    throw Error('invalid_consequence');
  const evidenceId=input.evidenceId??null;
  if(input.evidenceModule==='manual'?evidenceId!==null:
    !validId(evidenceId))throw Error('invalid_consequence_source');
  return {source:input.source,target:input.target,delta:input.delta,
    reason:input.reason.trim(),evidenceModule:input.evidenceModule,
    evidenceId};
}
export function parseConsequenceDecision(input){
  requireShape(input,['action','id','reason','expectedVersion',
    'expectedAttitudeVersion','requestKey']);
  if(!validId(input.id)||!validText(input.reason,10,2000)||
      !validVersion(input.expectedVersion)||input.expectedVersion<1||
      !validKey(input.requestKey)||
      (input.action==='applyConsequence'?
        !validVersion(input.expectedAttitudeVersion)||
        input.expectedAttitudeVersion<1:
        input.expectedAttitudeVersion!==undefined))
    throw Error('invalid_consequence_decision');
  return {id:input.id,reason:input.reason.trim(),
    ...(input.action==='applyConsequence'?
      {expectedAttitudeVersion:input.expectedAttitudeVersion}:{})};
}
export function applyPoliticalDelta(current,delta){
  if(!validDisposition(current)||!Number.isInteger(delta)||
      delta===0||Math.abs(delta)>2)throw Error('invalid_consequence_delta');
  return Math.max(-3,Math.min(3,current+delta));
}
