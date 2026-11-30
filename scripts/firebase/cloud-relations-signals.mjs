/**
 * Read-only, narrator-only advisory projection for Teia de Relações.
 * Does not create relationship edges, change dispositions, or write spy/House data.
 *
 * Sources:
 * - current, reconciled House economy (vassal commitments)
 * - operational spy overlay only (not the imported spy archive)
 */
import {createHash} from 'node:crypto';

/** Same stable JSON ordering used by canonical House operation hashes. */
export function canonicalHouseStateHash(value){
  const normalize=v=>{
    if(v===null||typeof v==='string'||typeof v==='boolean')return v;
    if(typeof v==='number'&&Number.isFinite(v))return v;
    if(Array.isArray(v))return v.map(normalize);
    if(v&&typeof v==='object'&&!Array.isArray(v)){
      const result={};
      for(const k of Object.keys(v).sort())result[k]=normalize(v[k]);
      return result;
    }
    throw Error('invalid_house_state_hash');
  };
  return createHash('sha256').update(JSON.stringify(normalize(value))).digest('hex');
}

const MAX_VASSALS=200;
const MAX_SIGNALS=100;
const STATES=new Set(['proposed','approved','ended']);
const SPY_STATES=new Set(['draft','planned','traveling','operating',
  'pending_narrator_review','returning','completed','cancelled']);
const ID=/^[^/\u0000-\u001f\u007f]{1,128}$/;
const safeId=x=>typeof x==='string'&&x!=='.'&&x!=='..'&&ID.test(x);
const safeTitle=x=>typeof x==='string'&&x.trim()&&
  Buffer.byteLength(x.trim(),'utf8')<=160;
const safeObject=x=>x&&typeof x==='object'&&!Array.isArray(x);

export function projectVassalSignals(state,ownerId,knownHouses){
  if(!safeObject(state)||state.houseId!==ownerId||
    !Array.isArray(state.vassals)&&state.vassals!==undefined||
    !safeObject(knownHouses)||Array.isArray(knownHouses))
    throw Error('invalid_vassal_source');
  const rows=state.vassals??[];
  if(rows.length>MAX_VASSALS)throw Error('invalid_vassal_source');
  const used=new Set();
  return rows.map(v=>{
    if(!safeObject(v)||!safeId(v.id)||used.has(v.id)||
      !safeTitle(v.name)||!STATES.has(v.status)||
      !safeId(v.houseId)||!['loyal','neutral','rebellious','broken',null,undefined].includes(v.loyalty))
      throw Error('invalid_vassal_source');
    used.add(v.id);
    // A vassal's House ID is only linked when the canonical House catalog
    // agrees. An unrecognized ID is *not* a diplomatic entity by inference.
    const linkedHouseId=Object.hasOwn(knownHouses,v.houseId)?v.houseId:null;
    return {id:v.id,name:v.name.trim(),status:v.status,
      loyalty:v.loyalty??null,linkedHouseId};
  });
}

export function projectSpyOperationalSignals(rows,houseId,snapshotId){
  if(!Array.isArray(rows)||rows.length>1000||!safeId(houseId)||
    !/^[a-f0-9]{64}$/.test(snapshotId))throw Error('invalid_spy_source');
  const seen=new Set(),projected=[];
  for(const row of rows){
    if(!safeObject(row)||!safeObject(row.payload)||
      row.sourceSnapshotId!==snapshotId||
      !safeId(row.key)||row.key!==row.payload.id||
      !safeId(row.payload.ownerHouseId)||!safeId(row.payload.targetId)||
      !SPY_STATES.has(row.payload.status)||
      !safeTitle(row.payload.targetType)||
      typeof row.payload.missionKind!=='string'||
      !safeTitle(row.payload.missionKind)||
      seen.has(row.key))
      throw Error('invalid_spy_source');
    seen.add(row.key);
    if(row.payload.targetType!=='house')continue;
    const focusOrigin=row.payload.ownerHouseId===houseId;
    const focusTarget=row.payload.targetId===houseId;
    if(!focusOrigin&&!focusTarget)continue;
    if(projected.length>=MAX_SIGNALS)throw Error('spy_focus_too_large');
    projected.push({id:row.key,
      role:focusOrigin?'origin':'target',
      ownerHouseId:row.payload.ownerHouseId,
      targetHouseId:row.payload.targetId,
      missionKind:row.payload.missionKind,
      status:row.payload.status});
  }
  return projected.sort((a,b)=>a.id.localeCompare(b.id));
}

/**
 * Source snapshot only, never the current operational state. The imported
 * archive is independently validated and does not provide agent identities,
 * requested fields, notes, rolls or intelligence findings.
 */
export function projectSpyArchiveSignals(rows,houseId){
  if(!Array.isArray(rows)||rows.length>1000||!safeId(houseId))
    throw Error('invalid_spy_archive');
  const seen=new Set(),result=[];
  for(const row of rows){
    if(!safeObject(row)||!safeId(row.id)||seen.has(row.id)||
      !safeId(row.asset_id)||!safeId(row.owner_house_id)||
      !safeId(row.target_id)||!safeTitle(row.target_type)||
      !safeTitle(row.mission_kind)||!SPY_STATES.has(row.status))
      throw Error('invalid_spy_archive');
    seen.add(row.id);
    if(row.target_type!=='house')continue;
    const origin=row.owner_house_id===houseId,target=row.target_id===houseId;
    if(!origin&&!target)continue;
    if(result.length>=MAX_SIGNALS)throw Error('spy_archive_focus_too_large');
    result.push({id:row.id,role:origin?'origin':'target',
      ownerHouseId:row.owner_house_id,targetHouseId:row.target_id,
      missionKind:row.mission_kind,statusAtImport:row.status});
  }
  return result.sort((a,b)=>a.id.localeCompare(b.id));
}
