import {UUID} from './validators.mjs';
/**
 * Pure Drive sync rules (port of src/lib/drive-sync.ts and SQL 0003/0004/0005).
 * Canonical form and digests are byte-compatible with the files already in the
 * campaign Drive. No I/O.
 */
import {createHash} from 'node:crypto';

export class DriveError extends Error {
  constructor(code,message){super(message);this.name='DriveError';this.code=code;}
}
const fail=(code,m)=>{throw new DriveError(code,m);};
const KEYS=['schema','entityType','id','houseId','playerId','visibility','version','baseVersion','title','content',
  'kind','letterId','createdAt','updatedAt','authorName','mailLinks','mutationId','origin'];
const REQUIRED=['schema','entityType','id','houseId','playerId','visibility','version','baseVersion','title','content',
  'createdAt','updatedAt','mutationId','origin'];
const LINK_KEYS=['originHouseId','courtMemberId','courtAssignment','militaryUnitId','sheetVersion','deliveryWeek'];
const isInt=v=>Number.isInteger(v);
const nullableStr=v=>v===null||typeof v==='string';

/** Strict envelope validation (zod envelopeSchema equivalent). Throws on any deviation. */
export function validateEnvelope(e){
  const bad=()=>fail('invalid','Envelope inválido');
  if(!e||typeof e!=='object'||Array.isArray(e))bad();
  for(const k of Object.keys(e))if(!KEYS.includes(k))bad();
  for(const k of REQUIRED)if(!(k in e))bad();
  if(e.schema!=='cormyr-record-v1'||!['record','letter','reply'].includes(e.entityType)||!UUID.test(e.id)||
     !nullableStr(e.houseId)||!(e.playerId===null||(typeof e.playerId==='string'&&UUID.test(e.playerId)))||
     !['house','player','master'].includes(e.visibility)||!isInt(e.version)||e.version<1||
     !isInt(e.baseVersion)||e.baseVersion<0||typeof e.title!=='string'||e.title.length>500||
     typeof e.content!=='string'||e.content.length>2_000_000||typeof e.createdAt!=='string'||
     typeof e.updatedAt!=='string'||!UUID.test(e.mutationId)||!['site','drive'].includes(e.origin))bad();
  if('kind' in e&&!['document','character','details'].includes(e.kind))bad();
  if('letterId' in e&&!UUID.test(e.letterId))bad();
  if('authorName' in e&&(typeof e.authorName!=='string'||e.authorName.length>160))bad();
  if('mailLinks' in e){
    const m=e.mailLinks;
    if(!m||typeof m!=='object'||Object.keys(m).some(k=>!LINK_KEYS.includes(k))||LINK_KEYS.some(k=>!(k in m)))bad();
    if(!nullableStr(m.originHouseId)||!nullableStr(m.courtMemberId)||
       !(m.courtAssignment===null||['executor','order_recipient'].includes(m.courtAssignment))||
       !nullableStr(m.militaryUnitId)||!(m.sheetVersion===null||isInt(m.sheetVersion))||
       !(m.deliveryWeek===null||isInt(m.deliveryWeek)))bad();
  }
  return e;
}

export function allowed(b,e){
  if(!b.enabled||!b.privacyReviewed||!b.runtimeAuthorized)return false;
  if(e.entityType==='record'&&e.visibility==='master')return false;
  return b.scope==='house'?e.visibility==='house'&&e.houseId===b.houseId&&e.playerId===null:
    b.scope==='player'?e.visibility==='player'&&e.playerId===b.playerId:e.visibility==='master';
}
export function canonical(e){
  const base=[e.schema,e.entityType,e.id,e.houseId,e.playerId,e.visibility,e.version,e.title,e.content,
    e.kind??null,e.letterId??null,e.createdAt,e.updatedAt,e.authorName??null];
  const m=e.mailLinks;
  return JSON.stringify(m?[...base,[m.originHouseId,m.courtMemberId,m.courtAssignment,m.militaryUnitId,m.sheetVersion,m.deliveryWeek]]:base);
}
export const digest=e=>createHash('sha256').update(canonical(e),'utf8').digest('hex');
export function decide(base,site,remote){
  const a=canonical(base),s=canonical(site),r=canonical(remote);
  if(s===r)return 'noop';
  if(r===a)return 'export';
  if(s===a&&remote.baseVersion===base.version&&remote.version===base.version+1)return 'import';
  return 'conflict';
}
export const retryDelay=attempt=>Math.min(3_600_000,30_000*2**Math.min(Math.max(attempt-1,0),7));
export const filename=e=>'cormyr-'+e.entityType+'-'+e.id+'.json';
/** Timestamp text for an envelope: the preserved original while it still denotes the same instant. */
export const stamp=(text,iso)=>
  typeof text==='string'&&typeof iso==='string'&&Date.parse(text)===Date.parse(iso)?text:iso;
