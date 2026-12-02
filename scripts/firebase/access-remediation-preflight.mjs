import {HEX64 as HASH} from './validators.mjs';
/**
 * Offline-only preflight for narrator-reviewed Season 2 access corrections.
 *
 * This is NOT an authorization decision, login endpoint, import or write plan
 * executor. An editor or runner must NEVER log the returned privatePlan:
 * it contains source UIDs and House membership proposals. The summary and
 * failure codes are aggregate/static and safe for public CI.
 *
 * Historical migrationDomainStage documents are immutable. Any future
 * correction requires a separately approved operational store with an
 * authenticated narrator, source-delta validation and real cross-House E2E.
 */
import {createHash} from 'node:crypto';

const ID=/^[A-Za-z0-9_-]{1,128}$/;
const REASON=/^[^\u0000-\u001f\u007f]{15,500}$/u;
const PROFILE=new Set(['narrador','jogador','editor']);
const CONFIRM='NARRATOR_EXPLICIT_ACCOUNT_AND_HOUSE_REVIEW';
const FIELDS=new Set(['uid','profile','memberHouseIds','editHouseIds',
  'active','reviewConfirmation','houseConsentVerified','reason']);
const fail=code=>{throw Error('access_remediation_preflight_'+code);};
const validIds=v=>Array.isArray(v)&&v.length<=250&&
  v.every(x=>typeof x==='string'&&ID.test(x))&&
  new Set(v).size===v.length;
const equal=(a,b)=>a.length===b.length&&a.every((id,i)=>id===b[i]);
const pending=(v,activeHouses)=>v.active===false||
  v.requirePasswordChange===true||v.profile==null||
  v.profile==='jogador'&&v.memberHouseIds.length===0||
  v.profile==='editor'&&v.memberHouseIds.length!==0||
  v.memberHouseIds.some(id=>!activeHouses.has(id))||
  v.editHouseIds.some(id=>!v.memberHouseIds.includes(id)||
    !activeHouses.has(id));
const n=v=>Number.isSafeInteger(v)&&v>=0&&v<=250?v:'indisponível';
