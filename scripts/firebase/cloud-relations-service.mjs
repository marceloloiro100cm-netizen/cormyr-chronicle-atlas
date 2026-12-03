import {HEX64 as HASH} from './validators.mjs';
/**
 * Teia de Relações — Firebase Cloud private service.
 * Narrator-only private domain; player/editor receive only manually published
 * bulletins and a strictly scoped proposal workflow. Never expose raw domain.
 * All writes are transactional, version-checked, idempotent and audited.
 */
import {randomUUID} from 'node:crypto';
import {chooseCurrentAccountAccess} from './operational-account-access.mjs';
import {effectiveCloudCalendar} from './cloud-operational-calendar.mjs';
import {runtimeApprovalEnabled} from './runtime-approval-policy.mjs';
import {projectVassalSignals,projectSpyOperationalSignals,projectSpyArchiveSignals,canonicalHouseStateHash} from './cloud-relations-signals.mjs';
import {readWorkspaceTable} from './workspace-import.mjs';
import {CORMYR_ENTITIES,canonicalHouse,canonicalEntity,
  mergeDiplomaticHouses,mergeDiplomaticEntities,normalizeCatalogName,
} from './cloud-relations-catalog.mjs';
import {parseBulletin,parseBulletinWithdrawal,parsePlayerProposal,parseReview,
  publicBulletin,proposalForOwner,proposalForNarrator,
  parseForwardPlayerProposal,parseForwardReply,forwardForRecipient,forwardForNarrator,
} from './cloud-relations-sharing.mjs';
import {harptosKey,validateHarptosDate} from './stage-temporal-emulator.mjs';
import {
  digest,validId,validRef,validKey,validVersion,narratorAllowed,
  normalizeName,parseEntity,parseAttitude,parseTie,parseObligation,
  parseTransition,transitionAllowed,relationId,
  parseConsequenceProposal,parseConsequenceDecision,applyPoliticalDelta,
} from './cloud-relations-core.mjs';

const MAX_RETURN_BYTES=850_000;
const PAGE_SIZE=100;
const AUDIENCE_PAGE_SIZE=50;
const FOCUS_LIMIT=501;
const pageResult=snapshot=>{
  const docs=snapshot.docs.slice(0,PAGE_SIZE);
  return {rows:docs.map(view),hasMore:snapshot.docs.length>PAGE_SIZE,
    nextCursor:snapshot.docs.length>PAGE_SIZE?docs.at(-1)?.id??null:null};
};
const MUTATIONS=new Set(['createEntity','updateEntity','archiveEntity',
  'setAttitude','createTie','transitionTie','createObligation','transitionObligation',
  'proposeConsequence','applyConsequence','rejectConsequence',
  'publishBulletin','withdrawBulletin','reviewPlayerProposal',
  'forwardPlayerProposal']);
export class CloudRelationsError extends Error{
  constructor(code,status=403){super(code);this.name='CloudRelationsError';this.code=code;this.status=status;}
}
const deny=(code,status=403)=>{throw new CloudRelationsError(code,status);};
const validRuntime=(v,id)=>v?.status==='active'&&v.private===true&&
  v.applicationEnabled===true&&v.sourceSnapshotId===id&&
  v.sourceSnapshotReconciled===true;
const rootReady=s=>s?.exists===true&&s.data()?.status==='complete'&&s.data()?.private===true;
function dateOf(archived,live,snapshotId){
  const value=effectiveCloudCalendar(archived,live,snapshotId);
  if(!value||!Number.isSafeInteger(value.version)||value.version<1||
    !validateHarptosDate(value.year,value.month,value.day,value.festival??null))
    deny('calendar_unavailable',503);
  return {campaignDate:harptosKey(value.year,value.month,value.day,
    value.festival??null),calendarVersion:value.version};
}
const docData=s=>s?.exists?s.data():null;
const view=s=>({id:s.id,...s.data()});
const normalizeError=e=>{
  if(e instanceof CloudRelationsError)return e;
  if(typeof e?.message==='string'&&/^(invalid_|self_relation)/.test(e.message))
    return new CloudRelationsError(e.message,400);
  return e;
};
export function createFirebaseCloudRelations({db,auth,snapshotId,projectId,
  enabled=false,env=process.env,clock=()=>new Date().toISOString()}={}){
  if(enabled!==true||projectId!=='cormyr'||!HASH.test(snapshotId??'')||
    env.FIRESTORE_EMULATOR_HOST||env.FIREBASE_AUTH_EMULATOR_HOST||
    typeof db?.runTransaction!=='function'||typeof auth?.verifyIdToken!=='function'||
    typeof auth?.getUser!=='function')deny('cloud_relations_disabled',503);
  const domain=db.collection('migrationDomainStage').doc(snapshotId);
  const authRoot=db.collection('migrationAuthStage').doc(snapshotId);
  const temporal=db.collection('migrationTimeEngineStage').doc(snapshotId);
  const runtime=db.collection('campaignCloudRuntime').doc(snapshotId);
  const calendar=temporal.collection('calendar').doc('current');
  const access=domain.collection('access');
  const overlay=runtime.collection('accountAccess');
  const houses=domain.collection('houses');
  const nobleStage=db.collection('migrationNobleHouseStage').doc(snapshotId);
  const houseEconomies=runtime.collection('houseEconomies');
  const spyOperations=runtime.collection('spyOperations');
  const entities=runtime.collection('relationsEntities');
  const names=runtime.collection('relationsEntityNames');
  const attitudes=runtime.collection('relationsAttitudes');
  const ties=runtime.collection('relationsTies');
  const obligations=runtime.collection('relationsObligations');
  const consequences=runtime.collection('relationsConsequences');
  const cloudLetters=runtime.collection('letters');
  const publishedNewspapers=runtime.collection('publishedNewspapers');
  const events=runtime.collection('relationsEvents');
  const keys=runtime.collection('relationsRequestKeys');
  const bulletins=runtime.collection('relationsBulletins');
  const requests=runtime.collection('relationsPlayerRequests');
  const forwarded=runtime.collection('relationsForwardedProposals');

  async function actorId(token){
    if(typeof token!=='string'||token.length<10||token.length>10000)
      deny('authentication_required',401);
    let decoded,user;
    try{
      decoded=await auth.verifyIdToken(token,true);
      if(!validId(decoded?.uid))deny('authentication_required',401);
      user=await auth.getUser(decoded.uid);
    }catch{deny('authentication_required',401);}
    if(user?.uid!==decoded.uid||user.disabled===true)
      deny('authentication_required',401);
    return decoded.uid;
  }

  async function approved(tx,uid){
    const [d,a,t,c,scope,scopeOverlay,live]=await Promise.all([
      tx.get(domain),tx.get(authRoot),tx.get(temporal),tx.get(calendar),
      tx.get(access.doc(uid)),tx.get(overlay.doc(uid)),tx.get(runtime),
    ]);
    if(![d,a,t].every(rootReady))deny('migration_stage_not_ready',503);
    if(!validRuntime(docData(live),snapshotId))deny('cloud_relations_not_ready',503);
    let effectiveScope;
    try{effectiveScope=chooseCurrentAccountAccess(uid,docData(scope),
      docData(scopeOverlay),docData(live));}catch{deny('access_denied',403);}
    if(!narratorAllowed(uid,effectiveScope))deny('access_denied',403);
    return dateOf(docData(c),docData(live),snapshotId);
  }

  /**
   * Consultation of the Narrator's Teia: the Narrator, or the Editor-Chefe in
   * read-only mode. Used ONLY by the read actions listed in READER_ACTIONS;
   * every mutation, the evidence catalog and the espionage archive keep
   * approved() (Narrator only). The editor identity must be active,
   * non-admin and bound to no House.
   */
  async function approvedReader(tx,uid){
    const [d,a,t,c,scope,scopeOverlay,live]=await Promise.all([
      tx.get(domain),tx.get(authRoot),tx.get(temporal),tx.get(calendar),
      tx.get(access.doc(uid)),tx.get(overlay.doc(uid)),tx.get(runtime),
    ]);
    if(![d,a,t].every(rootReady))deny('migration_stage_not_ready',503);
    if(!validRuntime(docData(live),snapshotId))deny('cloud_relations_not_ready',503);
    let v;
    try{v=chooseCurrentAccountAccess(uid,docData(scope),
      docData(scopeOverlay),docData(live));}catch{deny('access_denied',403);}
    const date=dateOf(docData(c),docData(live),snapshotId);
    if(narratorAllowed(uid,v))return {...date,viewer:{profile:'narrador'}};
    const noHouses=value=>value===undefined||Array.isArray(value)&&value.length===0;
    if(v?.userId!==uid||v?.active!==true||v?.requirePasswordChange!==false||
      v?.profile!=='editor'||v.admin!==false||
      !noHouses(v.memberHouseIds)||!noHouses(v.editHouseIds))
      deny('access_denied',403);
    return {...date,viewer:{profile:'editor'}};
  }

  /**
   * Distinct audience authorization; not a weakening of approved(Narrator).
   * A role from the browser never grants access: actual Firebase Auth and
   * current reconciled Firestore identity are required for every operation.
   */
  async function approvedViewer(tx,uid){
    const [d,a,t,c,scope,scopeOverlay,live]=await Promise.all([
      tx.get(domain),tx.get(authRoot),tx.get(temporal),tx.get(calendar),
      tx.get(access.doc(uid)),tx.get(overlay.doc(uid)),tx.get(runtime),
    ]);
    if(![d,a,t].every(rootReady))deny('migration_stage_not_ready',503);
    if(!validRuntime(docData(live),snapshotId))deny('cloud_relations_not_ready',503);
    let v;
    try{v=chooseCurrentAccountAccess(uid,docData(scope),
      docData(scopeOverlay),docData(live));}catch{deny('access_denied',403);}
    if(v?.userId!==uid||v?.active!==true||v?.requirePasswordChange!==false)
      deny('access_denied',403);
    if(v.profile==='narrador'){
      if(!narratorAllowed(uid,v))deny('access_denied',403);
    }else if(!['jogador','editor'].includes(v.profile)||v.admin!==false||
      !Array.isArray(v.memberHouseIds)||!Array.isArray(v.editHouseIds)||
      v.memberHouseIds.length>250||v.editHouseIds.length>250||
      !v.memberHouseIds.every(validId)||!v.editHouseIds.every(id=>
        validId(id)&&v.memberHouseIds.includes(id))||
      v.profile==='editor'&&(v.memberHouseIds.length>0||
        v.editHouseIds.length>0))
      deny('access_denied',403);
    return {viewer:{
      profile:v.profile,memberHouseIds:v.memberHouseIds??[],
      editHouseIds:v.editHouseIds??[],
    },...dateOf(docData(c),docData(live),snapshotId)};
  }

  async function audienceRead(uid,query,token){
    const before=await db.runTransaction(tx=>approvedViewer(tx,uid));
    const result=await query(before);
    const after=await db.runTransaction(tx=>approvedViewer(tx,uid));
    if(JSON.stringify(before)!==JSON.stringify(after))
      deny('relations_scope_changed',409);
    if(await actorId(token)!==uid)deny('authentication_required',401);
    if(Buffer.byteLength(JSON.stringify(result),'utf8')>MAX_RETURN_BYTES)
      deny('relations_response_too_large',503);
    return result;
  }

  const publicPage=async cursor=>{
    let q=bulletins.where('state','==','published').orderBy('__name__');
    if(cursor){
      const anchor=await bulletins.doc(cursor).get();
      if(!anchor.exists||anchor.data()?.state!=='published')
        deny('public_bulletin_cursor_unavailable',409);
      q=q.startAfter(anchor);
    }
    const page=await q.limit(PAGE_SIZE+1).get();
    const rows=page.docs.slice(0,PAGE_SIZE).map(doc=>{
      const row=doc.data();
      if(row.id!==doc.id)deny('invalid_public_bulletin_source',503);
      try{return publicBulletin(row);}
      catch{deny('invalid_public_bulletin_source',503);}
    });
    return {rows,hasMore:page.docs.length>PAGE_SIZE,
      nextCursor:page.docs.length>PAGE_SIZE?page.docs[PAGE_SIZE-1].id:null};
  };

  /**
   * A player's old diplomatic proposal is NOT authority to see a former House.
   * Scope changes hide those records but must not break the public bulletin view.
   * The raw query is scoped by UID; only already-owned, currently-authorized
   * House proposals survive the allowlisted projection.
   */
  async function ownerProposalPage(uid,context,cursor=null){
    let query=requests.where('createdBy','==',uid).orderBy('__name__');
    if(cursor){
      const anchor=await requests.doc(cursor).get();
      if(!anchor.exists||anchor.data()?.createdBy!==uid)
        deny('relations_proposal_cursor_unavailable',409);
      query=query.startAfter(anchor);
    }
    const result=await query.limit(AUDIENCE_PAGE_SIZE+1).get();
    const docs=result.docs.slice(0,AUDIENCE_PAGE_SIZE);
    const rows=docs.flatMap(doc=>{
      const row=doc.data();
      if(row?.id!==doc.id||row?.createdBy!==uid)
        deny('invalid_diplomatic_proposal_source',503);
      if(!context.viewer.memberHouseIds.includes(row.houseId))return [];
      try{return [proposalForOwner(row,uid)];}
      catch{deny('invalid_diplomatic_proposal_source',503);}
    });
    return {rows,hasMore:result.docs.length>AUDIENCE_PAGE_SIZE,
      nextCursor:result.docs.length>AUDIENCE_PAGE_SIZE?docs.at(-1)?.id??null:null};
  }

  async function narratorSharingPage(source,type,cursor=null,status='all'){
    let query=type==='requests'&&status==='pending'
      ?source.where('status','==','pending').orderBy('__name__')
      :source.orderBy('__name__');
    if(cursor){
      const anchor=await source.doc(cursor).get();
      if(!anchor.exists||type==='requests'&&status==='pending'&&
        anchor.data()?.status!=='pending')
        deny('relations_sharing_cursor_unavailable',409);
      query=query.startAfter(anchor);
    }
    const result=await query.limit(AUDIENCE_PAGE_SIZE+1).get();
    const docs=result.docs.slice(0,AUDIENCE_PAGE_SIZE);
    const rows=docs.map(doc=>{
      const record=doc.data();
      if(record.id!==doc.id)deny('invalid_diplomatic_source',503);
      if(type==='forwarded'){
        try{return forwardForNarrator(record);}
        catch{deny('invalid_diplomatic_forward_source',503);}
      }
      if(type==='bulletins'){
        if(!['published','withdrawn'].includes(record.state))
          deny('invalid_public_bulletin_source',503);
        return {id:record.id,title:record.title,summary:record.summary,
          state:record.state,version:record.version,
          sourceHouseId:record.sourceHouseId,targetHouseId:record.targetHouseId,
          type:record.type,createdAt:record.createdAt,publishedAt:record.publishedAt,
          withdrawnAt:record.state==='withdrawn'?record.withdrawnAt??null:null};
      }
      try{return proposalForNarrator(record);}
      catch{deny('invalid_diplomatic_proposal_source',503);}
    });
    return {rows,hasMore:result.docs.length>AUDIENCE_PAGE_SIZE,
      nextCursor:result.docs.length>AUDIENCE_PAGE_SIZE?docs.at(-1)?.id??null:null};
  }

  async function audienceOverview(uid,input,token){
    if(Object.keys(input).length!==1)deny('invalid_request',400);
    return audienceRead(uid,async context=>{
      const [official,noticePage]=await Promise.all([
        houses.limit(251).get(),publicPage(null),
      ]);
      if(official.size>250)deny('relations_entity_catalog_too_large',503);
      const safeHouses=mergeDiplomaticHouses(official.docs.map(doc=>doc.data())
        .filter(row=>row?.active===true&&validId(row.sourceId)&&
          typeof row.name==='string'&&row.name.length>0)
        .map(row=>({id:row.sourceId,name:row.name,region:row.region??'',
          crest:row.crest??null})));
      const houseIds=new Set(safeHouses.map(row=>row.id));
      if(noticePage.rows.some(row=>!houseIds.has(row.sourceHouseId)||
        row.targetHouseId!==null&&!houseIds.has(row.targetHouseId)))
        deny('invalid_public_bulletin_source',503);
      const isPlayer=context.viewer.profile==='jogador';
      const own=isPlayer?await ownerProposalPage(uid,context):{
        rows:[],hasMore:false,nextCursor:null,
      };
      return {
        audience:context.viewer.profile,
        campaignDate:context.campaignDate,calendarVersion:context.calendarVersion,
        houses:safeHouses,notices:noticePage.rows,
        pagination:{notices:{hasMore:noticePage.hasMore,
          nextCursor:noticePage.nextCursor},
          proposals:{hasMore:own.hasMore,nextCursor:own.nextCursor}},
        editableHouseIds:isPlayer?context.viewer.editHouseIds:[],
        proposals:own.rows,
      };
    },token);
  }

  async function audiencePage(uid,input,token){
    if(Object.keys(input).some(k=>!['action','cursor'].includes(k))||
      !validId(input.cursor))deny('invalid_public_bulletin_page',400);
    return audienceRead(uid,async()=>publicPage(input.cursor),token);
  }

  async function audienceProposalsPage(uid,input,token){
    if(Object.keys(input).some(k=>!['action','cursor'].includes(k))||
      !validId(input.cursor))deny('invalid_player_proposal_page',400);
    return audienceRead(uid,async context=>{
      if(context.viewer.profile!=='jogador')deny('access_denied',403);
      return ownerProposalPage(uid,context,input.cursor);
    },token);
  }

  async function listNarratorBulletins(uid,input,token){
    if(Object.keys(input).some(k=>!['action','cursor'].includes(k))||
      !(input.cursor===undefined||validId(input.cursor)))
      deny('invalid_request',400);
    return authorizedRead(uid,()=>narratorSharingPage(
      bulletins,'bulletins',input.cursor??null),token);
  }
  async function listNarratorRequests(uid,input,token){
    if(Object.keys(input).some(k=>!['action','cursor','status'].includes(k))||
      !(input.cursor===undefined||validId(input.cursor))||
      !(input.status===undefined||['pending','all'].includes(input.status)))
      deny('invalid_request',400);
    return authorizedRead(uid,()=>narratorSharingPage(
      requests,'requests',input.cursor??null,input.status??'all'),token);
  }

  /** Narrator-only archive of explicitly forwarded proposals. */
  async function listNarratorForwarded(uid,input,token){
    if(Object.keys(input).some(k=>!['action','cursor'].includes(k))||
      !(input.cursor===undefined||validId(input.cursor)))
      deny('invalid_request',400);
    return authorizedRead(uid,()=>narratorSharingPage(
      forwarded,'forwarded',input.cursor??null),token);
  }

  /** Only a current member of the target House can view the Narrator's text. */
  async function listIncomingForwarded(uid,input,token){
    if(Object.keys(input).some(k=>!['action','houseId','cursor'].includes(k))||
      !validId(input.houseId)||
      !(input.cursor===undefined||validId(input.cursor)))
      deny('invalid_diplomatic_incoming_request',400);
    return audienceRead(uid,async context=>{
      if(context.viewer.profile!=='jogador'||
        !context.viewer.memberHouseIds.includes(input.houseId))
        deny('access_denied',403);
      let query=forwarded.where('targetHouseId','==',input.houseId)
        .orderBy('__name__');
      if(input.cursor){
        const anchor=await forwarded.doc(input.cursor).get();
        if(!anchor.exists||anchor.data()?.targetHouseId!==input.houseId)
          deny('diplomatic_incoming_cursor_unavailable',409);
        query=query.startAfter(anchor);
      }
      const result=await query.limit(AUDIENCE_PAGE_SIZE+1).get();
      const docs=result.docs.slice(0,AUDIENCE_PAGE_SIZE);
      const rows=docs.map(doc=>{
        const record=doc.data();
        if(record.id!==doc.id)deny('invalid_diplomatic_forward_source',503);
        try{return forwardForRecipient(record,input.houseId);}
        catch{deny('invalid_diplomatic_forward_source',503);}
      });
      return {rows,hasMore:result.docs.length>AUDIENCE_PAGE_SIZE,
        nextCursor:result.docs.length>AUDIENCE_PAGE_SIZE?
          docs.at(-1)?.id??null:null};
    },token);
  }

  async function respondForwarded(uid,input){
    let payload;
    try{payload=parseForwardReply(input);}catch(e){throw normalizeError(e);}
    const fingerprint=digest(JSON.stringify(input));
    const keyRef=keys.doc(digest('teia-forward-reply:'+uid+':'+input.requestKey));
    return db.runTransaction(async tx=>{
      const context=await approvedViewer(tx,uid);
      if(context.viewer.profile!=='jogador')deny('access_denied',403);
      const target=forwarded.doc(payload.id);
      const original=docData(await tx.get(target));
      // Revalidate current House edit scope even on an idempotent replay.
      // Revoked players must never recover a prior result through the key cache.
      if(!original||!context.viewer.editHouseIds.includes(original.targetHouseId))
        deny('access_denied',403);
      const old=await tx.get(keyRef);
      if(old.exists){
        if(old.data()?.fingerprint!==fingerprint)
          deny('request_key_conflict',409);
        return {...old.data().result,duplicate:true};
      }
      if(original.status!=='awaiting'||original.version!==input.expectedVersion)
        deny('diplomatic_forward_version_conflict',409);
      const at=clock();
      const next={...original,status:'answered',version:original.version+1,
        reply:payload.reply,answeredAt:at,answeredCampaignDate:context.campaignDate,
        answeredBy:uid};
      const result={id:payload.id,status:'answered',version:next.version};
      tx.update(target,next);
      tx.create(keyRef,{fingerprint,result,actorUid:uid,createdAt:at});
      return {...result,duplicate:false};
    });
  }

  async function submitPlayerProposal(uid,input){
    let payload;
    try{payload=parsePlayerProposal(input);}catch(e){throw normalizeError(e);}
    const keyId=digest('teia-player:'+uid+':'+input.requestKey);
    const fingerprint=digest(JSON.stringify(input));
    return db.runTransaction(async tx=>{
      const context=await approvedViewer(tx,uid);
      if(context.viewer.profile!=='jogador'||
        !context.viewer.editHouseIds.includes(payload.houseId))
        deny('access_denied',403);
      if(canonicalHouse(payload.targetHouseId)?.extinct)
        deny('house_extinct',409);
      const [origin,target]=await Promise.all([
        tx.get(houses.doc(digest('house:'+payload.houseId))),
        tx.get(houses.doc(digest('house:'+payload.targetHouseId))),
      ]);
      if(origin.data()?.sourceId!==payload.houseId||origin.data()?.active!==true||
        !canonicalHouse(payload.targetHouseId)&&
          (target.data()?.sourceId!==payload.targetHouseId||target.data()?.active!==true))
        deny('house_unavailable',404);
      const keyRef=keys.doc(keyId);
      const prior=await tx.get(keyRef);
      if(prior.exists){
        if(prior.data()?.fingerprint!==fingerprint)
          deny('request_key_conflict',409);
        return {...prior.data().result,duplicate:true};
      }
      const id='proposal-'+randomUUID();
      const time=clock();
      tx.create(requests.doc(id),{id,...payload,createdBy:uid,
        status:'pending',version:1,schemaVersion:1,createdAt:time,
        campaignDate:context.campaignDate,reply:null});
      const result={id,status:'pending',version:1};
      tx.create(keyRef,{fingerprint,result,actorUid:uid,createdAt:time});
      return {...result,duplicate:false};
    });
  }

  /** Verify parties inside the same transaction as the write. */
  async function requireEntity(tx,ref){
    if(!validRef(ref))deny('invalid_entity_ref',400);
    if(ref.kind==='house'){
      const h=await tx.get(houses.doc(digest('house:'+ref.id)));
      // Extinct Houses remain in the historical catalog, never in new treaties.
      if(canonicalHouse(ref.id)?.extinct)deny('house_extinct',409);
      // Historical Houses not operating in the Firebase migration still exist
      // in the public noble catalog and may be referenced in diplomatic records.
      if(!canonicalHouse(ref.id)&&
        (!h.exists||h.data()?.sourceId!==ref.id||h.data()?.active!==true))
        deny('house_unavailable',404);
      return;
    }
    if(canonicalEntity(ref.kind,ref.id))return;
    const e=await tx.get(entities.doc(ref.id));
    if(!e.exists||e.data()?.kind!==ref.kind||e.data()?.archived===true)
      deny('entity_unavailable',404);
  }

  async function verifyEvidence(tx,payload){
    if(payload.evidenceModule==='manual')return;
    const ref=payload.evidenceModule==='cloud_mail'
      ?cloudLetters.doc(payload.evidenceId)
      :publishedNewspapers.doc(payload.evidenceId);
    const doc=await tx.get(ref),source=docData(doc);
    if(!doc.exists||source?.id!==payload.evidenceId||
        source.source!=='firebase-cloud'||
        source.sourceSnapshotId!==snapshotId)
      deny('consequence_evidence_unavailable',404);
    if(payload.evidenceModule==='cloud_mail'){
      if(source.deletedAt!=null||source.publicationState!=='delivered'||
          typeof source.deliveredAt!=='string')
        deny('consequence_evidence_not_final',409);
    }else if(!['published','archived'].includes(source.state)||
      typeof source.publishedAt!=='string'||source.cancelledAt!=null)
      deny('consequence_evidence_not_final',409);
  }

  async function authorizedRead(uid,query,token,{reader=false}={}){
    // First authorization before any private data is fetched, then revalidate
    // immediately before returning. Never return a partial result on revocation.
    // reader=true also admits the Editor-Chefe (read-only); default: Narrator.
    const check=reader?approvedReader:approved;
    const before=await db.runTransaction(tx=>check(tx,uid));
    const result=await query(before);
    const after=await db.runTransaction(tx=>check(tx,uid));
    if(before.calendarVersion!==after.calendarVersion||
      before.campaignDate!==after.campaignDate)
      deny('relations_calendar_changed',409);
    if(before.viewer?.profile!==after.viewer?.profile)deny('access_denied',403);
    // An already-issued token can be revoked or the Auth account disabled
    // while a large query is running. Do not return a previously read result.
    if(await actorId(token)!==uid)deny('authentication_required',401);
    if(Buffer.byteLength(JSON.stringify(result),'utf8')>MAX_RETURN_BYTES)
      deny('relations_response_too_large',503);
    return result;
  }

  async function listAll(uid,token){
    return authorizedRead(uid,async context=>{
      const [extra,h,rel,pact,debts,effects,history]=await Promise.all([
        entities.limit(301).get(),houses.limit(251).get(),
        attitudes.orderBy('__name__').limit(PAGE_SIZE+1).get(),
        ties.orderBy('__name__').limit(PAGE_SIZE+1).get(),
        obligations.orderBy('__name__').limit(PAGE_SIZE+1).get(),
        consequences.orderBy('__name__').limit(PAGE_SIZE+1).get(),
        events.orderBy('at','desc').limit(PAGE_SIZE+1).get(),
      ]);
      if(extra.size>300||h.size>250)
        deny('relations_entity_catalog_too_large',503);
      // Import the 172 public archival Houses as an independent, immutable
      // diplomatic catalog. Never alter migrationDomainStage or House status.
      const official=mergeDiplomaticHouses(h.docs.map(d=>d.data()).filter(v=>
        v?.active===true&&validId(v.sourceId)&&typeof v.name==='string')
        .map(v=>({id:v.sourceId,kind:'house',name:v.name,
          region:v.region??'',crest:v.crest??null,official:true})));
      const add=mergeDiplomaticEntities(extra.docs.map(view));
      const relationsPage=pageResult(rel),tiesPage=pageResult(pact),
        obligationsPage=pageResult(debts),consequencesPage=pageResult(effects),
        historyPage=pageResult(history);
      const relations=relationsPage.rows;
      const formal=tiesPage.rows;
      const obligationsList=obligationsPage.rows;
      return {
        campaignDate:context.campaignDate,calendarVersion:context.calendarVersion,
        houses:official,entities:add,attitudes:relations,ties:formal,
        obligations:obligationsList,consequences:consequencesPage.rows,
        events:historyPage.rows,
        pagination:{
          events:{hasMore:historyPage.hasMore,nextCursor:historyPage.nextCursor},
          attitudes:{hasMore:relationsPage.hasMore,nextCursor:relationsPage.nextCursor},
          ties:{hasMore:tiesPage.hasMore,nextCursor:tiesPage.nextCursor},
          obligations:{hasMore:obligationsPage.hasMore,nextCursor:obligationsPage.nextCursor},
          consequences:{hasMore:consequencesPage.hasMore,nextCursor:consequencesPage.nextCursor},
        },
        totals:{
          entities:official.filter(h=>!h.archived).length+
            add.filter(e=>!e.archived).length,
          attitudes:relations.length,
          activeTies:formal.filter(t=>t.status==='active').length,
          openObligations:obligationsList.filter(o=>o.status==='open').length,
          pendingConsequences:consequencesPage.rows.filter(d=>d.status==='pending').length,
        },
      };
    },token,{reader:true});
  }

  /** Stable, bounded Firestore cursor pages. Never read a whole 172-house graph. */
  async function listPage(uid,input,token){
    if(Object.keys(input).some(k=>!['action','collection','cursor'].includes(k))||
      !['attitudes','ties','obligations','consequences','events'].includes(input.collection)||
      !(input.cursor===null||input.cursor===undefined||
        validId(input.cursor)&&!['.','..'].includes(input.cursor)))
      deny('invalid_relations_page',400);
    const collection={attitudes,ties,obligations,consequences,events}[input.collection];
    return authorizedRead(uid,async()=>{
      let query=input.collection==='events'?
        collection.orderBy('at','desc'):collection.orderBy('__name__');
      if(input.cursor){
        const anchor=await collection.doc(input.cursor).get();
        if(!anchor.exists)deny('relations_cursor_unavailable',409);
        query=query.startAfter(anchor);
      }
      return pageResult(await query.limit(PAGE_SIZE+1).get());
    },token,{reader:true});
  }

  /**
   * Narrator-only consultative view. No vassalage is silently inserted into
   * relationsTies; no spy information becomes a political disposition.
   * Espionage is explicitly limited to CURRENT OPERATIONAL overlays.
   * The archival material remains available in the dedicated Spy module.
   */
  async function focusSignals(uid,input,token){
    if(Object.keys(input).some(k=>!['action','focus'].includes(k))||
      !validRef(input.focus)||input.focus.kind!=='house')
      deny('invalid_signal_focus',400);
    const houseId=input.focus.id;
    return authorizedRead(uid,async context=>{
      const [house,official,operational,source]=await Promise.all([
        houses.doc(digest('house:'+houseId)).get(),
        houses.limit(251).get(),
        houseEconomies.doc(digest('house:'+houseId)).get(),
        nobleStage.collection('sheets').doc(digest('noble-sheet:'+houseId)).get(),
      ]);
      if(!house.exists||house.data()?.sourceId!==houseId||
        house.data()?.active!==true)deny('house_unavailable',404);
      if(official.size>250)deny('relations_entity_catalog_too_large',503);
      const knownHouses=Object.create(null);
      for(const doc of official.docs){
        const row=doc.data();
        if(row?.active===true&&validId(row.sourceId)&&
          typeof row.name==='string'&&row.name.length>0)
          knownHouses[row.sourceId]=row.name;
      }
      let vassals=[],vassalCoverage='unavailable';
      const o=docData(operational),s=docData(source);
      if(o&&s&&o.houseId===houseId&&o.private===true&&
        o.status==='active'&&o.sourceSnapshotId===snapshotId&&
        o.sourceReconciled===true&&o.seedVerified===true&&
        s.houseId===houseId&&s.state?.houseId===houseId&&
        Number.isSafeInteger(s.version)&&s.version>=0&&
        o.sourceSheetVersion===s.version&&
        o.state?.houseId===houseId&&
        /^[a-f0-9]{64}$/.test(o.stateHash??'')&&
        /^[a-f0-9]{64}$/.test(o.sourceStateHash??'')){
        try{
          if(canonicalHouseStateHash(s.state)!==o.sourceStateHash||
            canonicalHouseStateHash(o.state)!==o.stateHash)
            deny('relations_vassal_hash_mismatch',503);
          vassals=projectVassalSignals(o.state,houseId,knownHouses);
        }catch{deny('relations_vassal_source_invalid',503);}
        vassalCoverage='operational';
      }
      let spyCoverage='disabled',spyMissions=[];
      // The Editor-Chefe consults the Teia without any espionage material.
      if(context.viewer?.profile==='editor')spyCoverage='restricted';
      else if(env.CORMYR_FIREBASE_SPY_ENABLED==='true'){
        const root=await runtime.get();
        if(!validRuntime(docData(root),snapshotId))
          deny('cloud_relations_not_ready',503);
        if(runtimeApprovalEnabled(root.data(),'spyReadApproved',env)){
          const docs=await spyOperations.limit(1001).get();
          if(docs.size>1000)deny('relations_spy_catalog_too_large',503);
          const rows=docs.docs.map(doc=>{
            const raw=doc.data();
            if(!validKey(raw?.key)||doc.id!==digest('operation:'+raw.key))
              deny('relations_spy_source_invalid',503);
            return raw;
          });
          try{
            spyMissions=projectSpyOperationalSignals(rows,houseId,snapshotId);
          }catch{deny('relations_spy_source_invalid',503);}
          const liveAgain=await runtime.get();
          if(!validRuntime(docData(liveAgain),snapshotId)||
            !runtimeApprovalEnabled(liveAgain.data(),'spyReadApproved',env))
            deny('relations_spy_read_revoked',403);
          spyCoverage='operational_only';
        }else spyCoverage='not_approved';
      }
      return {focus:input.focus,vassals,vassalCoverage,
        spyMissions,spyCoverage};
    },token,{reader:true});
  }

  /**
   * Explicit opt-in archive lookup. Never merges imported spy status with the
   * operational overlay; the archived state can be stale since import.
   * No dossier, agent or intelligence contents are returned to the client.
   */
  async function focusSpyArchive(uid,input,token){
    if(Object.keys(input).some(k=>!['action','focus'].includes(k))||
      !validRef(input.focus)||input.focus.kind!=='house')
      deny('invalid_spy_archive_focus',400);
    return authorizedRead(uid,async()=>{
      const house=await houses.doc(digest('house:'+input.focus.id)).get();
      if(!house.exists||house.data()?.sourceId!==input.focus.id||
        house.data()?.active!==true)deny('house_unavailable',404);
      let source;
      try{
        source=await readWorkspaceTable(db,snapshotId,'spy_operations');
      }catch{deny('relations_spy_archive_unavailable',503);}
      let missions;
      try{missions=projectSpyArchiveSignals(source,input.focus.id);}
      catch{deny('relations_spy_archive_invalid',503);}
      return {focus:input.focus,coverage:'verified_import_snapshot',
        missions};
    },token);
  }

  /**
   * Reverse vassalage is intentionally a separate, bounded on-demand query.
   * Firestore cannot query a field in an array of structured vassal objects
   * by sub-field, so we project only houseId and state.vassals across a capped
   * number of operational House documents. Every matching candidate is then
   * independently reconciled against its canonical source sheet and hashes.
   * Coverage always remains partial: non-operational Houses may be absent.
   */
  async function focusSuzerains(uid,input,token){
    if(Object.keys(input).some(k=>!['action','focus'].includes(k))||
      !validRef(input.focus)||input.focus.kind!=='house')
      deny('invalid_suzerain_focus',400);
    const focusId=input.focus.id;
    return authorizedRead(uid,async()=>{
      const [focusDoc,catalog,scanned]=await Promise.all([
        houses.doc(digest('house:'+focusId)).get(),
        houses.limit(251).get(),
        houseEconomies.limit(251).select('houseId','state.houseId','state.vassals').get(),
      ]);
      if(!focusDoc.exists||focusDoc.data()?.sourceId!==focusId||
        focusDoc.data()?.active!==true)deny('house_unavailable',404);
      if(catalog.size>250||scanned.size>250)
        deny('relations_suzerain_catalog_too_large',503);
      const known=Object.create(null);
      for(const doc of catalog.docs){
        const row=doc.data();
        if(row?.active===true&&validId(row.sourceId)&&
          typeof row.name==='string'&&row.name.trim())
          known[row.sourceId]=row.name;
      }
      const possible=scanned.docs.filter(doc=>{
        const v=doc.data();
        return typeof v?.houseId==='string'&&v.houseId!==focusId&&
          Object.hasOwn(known,v.houseId)&&
          Array.isArray(v.state?.vassals)&&
          v.state.vassals.some(row=>row?.houseId===focusId);
      });
      if(possible.length>50)deny('relations_suzerain_focus_too_large',503);
      const approved=[];
      // Bound fan-out to at most eight Houses (16 point reads) per batch,
      // avoiding 50 serial network round trips and unbounded concurrency.
      for(let offset=0;offset<possible.length;offset+=8){
        const batch=possible.slice(offset,offset+8);
        const groups=await Promise.all(batch.map(async candidate=>{
          const ownerId=candidate.data().houseId;
          if(candidate.id!==digest('house:'+ownerId))
            deny('relations_suzerain_identity_invalid',503);
          const [operational,source]=await Promise.all([
            houseEconomies.doc(candidate.id).get(),
            nobleStage.collection('sheets').doc(digest('noble-sheet:'+ownerId)).get(),
          ]);
          const o=docData(operational),src=docData(source);
          if(!o||!src||o.houseId!==ownerId||o.private!==true||
            o.status!=='active'||o.sourceSnapshotId!==snapshotId||
            o.sourceReconciled!==true||o.seedVerified!==true||
            src.houseId!==ownerId||src.state?.houseId!==ownerId||
            !Number.isSafeInteger(src.version)||src.version<0||
            o.sourceSheetVersion!==src.version||o.state?.houseId!==ownerId)
            deny('relations_suzerain_unverified',503);
          let links;
          try{
            if(canonicalHouseStateHash(src.state)!==o.sourceStateHash||
              canonicalHouseStateHash(o.state)!==o.stateHash)
              deny('relations_suzerain_hash_mismatch',503);
            links=projectVassalSignals(o.state,ownerId,known)
              .filter(row=>row.linkedHouseId===focusId);
          }catch{deny('relations_suzerain_unverified',503);}
          return links.map(link=>({
            ownerHouseId:ownerId,ownerName:known[ownerId],
            vassalRecordId:link.id,status:link.status,loyalty:link.loyalty,
          }));
        }));
        for(const group of groups){
          if(approved.length+group.length>100)
            deny('relations_suzerain_focus_too_large',503);
          approved.push(...group);
        }
      }
      approved.sort((a,b)=>a.ownerName.localeCompare(b.ownerName,'pt-BR')||
        a.vassalRecordId.localeCompare(b.vassalRecordId));
      return {focus:input.focus,coverage:'partial_operational',
        scannedOperationalHouses:scanned.size,links:approved};
    },token,{reader:true});
  }

  /** Read one precise relation for consequence approval, even off a list page. */
  async function getAttitude(uid,input,token){
    if(Object.keys(input).some(k=>!['action','source','target'].includes(k))||
      !validRef(input.source)||!validRef(input.target))
      deny('invalid_relation_ref',400);
    let id;
    try{id=relationId(input.source,input.target);}
    catch{deny('invalid_relation_ref',400);}
    return authorizedRead(uid,async()=>{
      const doc=await attitudes.doc(id).get();
      return doc.exists?view(doc):null;
    },token,{reader:true});
  }

  /**
   * Graph data for a single active focal entity. Only single-field equality
   * indexes are required; equality by ID is rechecked against the full kind.
   * Hard caps fail closed instead of silently hiding diplomatic connections.
   */
  async function focusRecords(uid,input,token){
    if(Object.keys(input).some(k=>!['action','focus'].includes(k))||
      !validRef(input.focus))deny('invalid_relation_ref',400);
    const focus=input.focus;
    const match=(value)=>value?.kind===focus.kind&&value.id===focus.id;
    return authorizedRead(uid,async()=>{
      const queries=[
        attitudes.where('source.id','==',focus.id).limit(FOCUS_LIMIT),
        attitudes.where('target.id','==',focus.id).limit(FOCUS_LIMIT),
        ties.where('source.id','==',focus.id).limit(FOCUS_LIMIT),
        ties.where('target.id','==',focus.id).limit(FOCUS_LIMIT),
        obligations.where('debtor.id','==',focus.id).limit(FOCUS_LIMIT),
        obligations.where('creditor.id','==',focus.id).limit(FOCUS_LIMIT),
      ];
      const results=await Promise.all(queries.map(query=>query.get()));
      if(results.some(result=>result.size>=FOCUS_LIMIT))
        deny('relations_focus_requires_pagination',503);
      const select=(left,right,fields)=>[...new Map(
        [...left.docs,...right.docs]
        .filter(doc=>match(doc.data()?.[fields[0]])||
          match(doc.data()?.[fields[1]]))
        .map(doc=>[doc.id,view(doc)])).values()];
      return {focus,attitudes:select(results[0],results[1],['source','target']),
        ties:select(results[2],results[3],['source','target']),
        obligations:select(results[4],results[5],['debtor','creditor'])};
    },token,{reader:true});
  }

  /** Only minimal, final-source metadata is returned. Never return correspondence bodies. */
  async function listEvidence(uid,token){
    return authorizedRead(uid,async()=>{
      const [letters,editions]=await Promise.all([
        cloudLetters.orderBy('createdAt','desc').limit(151).get(),
        publishedNewspapers.orderBy('publishedAt','desc').limit(101).get(),
      ]);
      const mail=letters.docs.filter(doc=>{
        const v=doc.data();
        return v?.id===doc.id&&v.source==='firebase-cloud'&&
          v.sourceSnapshotId===snapshotId&&v.publicationState==='delivered'&&
          typeof v.deliveredAt==='string'&&v.deletedAt==null;
      }).slice(0,100).map(doc=>({id:doc.id,
        title:typeof doc.data().subject==='string'?doc.data().subject.slice(0,140):'Missiva entregue',
        campaignDate:doc.data().campaignDate??null,
        // Only the Narrator receives these house references; do not project
        // content, player IDs, sender UID, or correspondence participants.
        originHouseId:validId(doc.data().originHouseId)?doc.data().originHouseId:null,
        targetHouseId:validId(doc.data().recipientHouseId)?doc.data().recipientHouseId:null}));
      const newspaper=editions.docs.filter(doc=>{
        const v=doc.data();
        return v?.id===doc.id&&v.source==='firebase-cloud'&&
          v.sourceSnapshotId===snapshotId&&
          ['published','archived'].includes(v.state)&&
          typeof v.publishedAt==='string'&&v.cancelledAt==null;
      }).slice(0,100).map(doc=>({id:doc.id,
        title:typeof doc.data().title==='string'?doc.data().title.slice(0,140):'Edição publicada',
        campaignDate:doc.data().campaignDate??null}));
      return {mail,newspaper};
    },token);
  }

  async function mutate(uid,input){
    if(!input||typeof input!=='object'||Array.isArray(input)||
      !MUTATIONS.has(input.action)||!validKey(input.requestKey))
      deny('invalid_request',400);
    // Parse before transaction and before writes, but only after authentication.
    let payload;
    try{
      if(['createEntity','updateEntity'].includes(input.action))payload=parseEntity(input);
      else if(input.action==='setAttitude')payload=parseAttitude(input);
      else if(input.action==='publishBulletin')payload=parseBulletin(input);
      else if(input.action==='withdrawBulletin')payload=parseBulletinWithdrawal(input);
      else if(input.action==='reviewPlayerProposal')payload=parseReview(input);
      else if(input.action==='forwardPlayerProposal')
        payload=parseForwardPlayerProposal(input);
      else if(input.action==='createTie')payload=parseTie(input);
      else if(input.action==='createObligation')payload=parseObligation(input);
      else if(input.action==='transitionTie')payload=parseTransition(input,'tie');
      else if(input.action==='transitionObligation')payload=parseTransition(input,'obligation');
      else if(input.action==='proposeConsequence')payload=parseConsequenceProposal(input);
      else if(input.action==='applyConsequence'||input.action==='rejectConsequence')
        payload=parseConsequenceDecision(input);
      else if(input.action==='archiveEntity'){
        const allowed=['action','id','reason','requestKey','expectedVersion'];
        if(Object.keys(input).some(k=>!allowed.includes(k))||
          !validId(input.id)||typeof input.reason!=='string'||
          input.reason.trim().length<10||input.reason.length>2000||
          !validVersion(input.expectedVersion)||input.expectedVersion===0)
          deny('invalid_request',400);
        payload={id:input.id,reason:input.reason.trim()};
      }
    }catch(e){throw normalizeError(e);}
    const fingerprint=digest(JSON.stringify(input));
    const keyId=digest('teia:'+uid+':'+input.requestKey);
    const operationId=randomUUID();
    const at=clock();
    return db.runTransaction(async tx=>{
      const context=await approved(tx,uid);
      const keyRef=keys.doc(keyId),old=await tx.get(keyRef);
      if(old.exists){
        const cached=old.data();
        if(cached?.fingerprint!==fingerprint)deny('request_key_conflict',409);
        return {...cached.result,duplicate:true};
      }
      let target,previous=null,next,kind;
      const action=input.action;
      if(action==='forwardPlayerProposal'){
        const original=docData(await tx.get(requests.doc(payload.proposalId)));
        if(!original||original.status!=='pending'||
          original.version!==input.expectedVersion)
          deny('diplomatic_proposal_version_conflict',409);
        await requireEntity(tx,{kind:'house',id:original.houseId});
        await requireEntity(tx,{kind:'house',id:original.targetHouseId});
        target=forwarded.doc('forward-'+digest('proposal:'+payload.proposalId));
        if((await tx.get(target)).exists)
          deny('diplomatic_proposal_already_forwarded',409);
        kind='forwarded_proposal';
        next={id:target.id,sourceProposalId:payload.proposalId,
          sourceHouseId:original.houseId,targetHouseId:original.targetHouseId,
          title:payload.title,summary:payload.summary,status:'awaiting',
          version:1,schemaVersion:1,forwardedBy:uid,
          createdAt:at,campaignDate:context.campaignDate,reply:null};
        tx.create(target,next);
      }else if(action==='publishBulletin'){
        for(const id of [payload.sourceHouseId,payload.targetHouseId].filter(Boolean)){
          await requireEntity(tx,{kind:'house',id});
        }
        target=bulletins.doc('bulletin-'+operationId);kind='public_bulletin';
        next={...payload,id:target.id,state:'published',version:1,schemaVersion:1,
          createdBy:uid,createdAt:at,publishedAt:at,
          campaignDate:context.campaignDate};
        tx.create(target,next);
      }else if(action==='withdrawBulletin'){
        target=bulletins.doc(payload.id);kind='public_bulletin';
        const doc=await tx.get(target);
        previous=docData(doc);
        if(!previous||previous.state!=='published'||
           previous.version!==input.expectedVersion)
          deny('public_bulletin_version_conflict',409);
        next={...previous,state:'withdrawn',version:previous.version+1,
          withdrawnAt:at,withdrawnBy:uid,withdrawReason:payload.reason};
        tx.update(target,next);
      }else if(action==='reviewPlayerProposal'){
        target=requests.doc(payload.id);kind='player_proposal';
        const doc=await tx.get(target);
        previous=docData(doc);
        if(!previous||previous.status!=='pending'||
          previous.version!==input.expectedVersion)
          deny('diplomatic_proposal_version_conflict',409);
        next={...previous,status:payload.decision,reply:payload.reply,
          version:previous.version+1,reviewedAt:at,reviewedBy:uid,
          reviewedCampaignDate:context.campaignDate};
        tx.update(target,next);
      }else if(action==='createEntity'){
        if(input.expectedVersion!==0||input.id!==undefined)deny('invalid_request',400);
        if(CORMYR_ENTITIES.some(row=>row.kind===payload.kind&&
          normalizeCatalogName(row.name)===normalizeCatalogName(payload.name)))
          deny('duplicate_entity_name',409);
        const nameRef=names.doc(digest(payload.kind+':'+normalizeName(payload.name)));
        const oldName=await tx.get(nameRef);
        if(oldName.exists)deny('duplicate_entity_name',409);
        const id='ent-'+operationId;
        target=entities.doc(id);kind='entity';
        next={...payload,id,version:1,archived:false,schemaVersion:1,
          createdBy:uid,createdAt:at,updatedAt:at};
        tx.create(target,next);
        tx.create(nameRef,{id,kind:payload.kind,nameKey:normalizeName(payload.name)});
      }else if(action==='updateEntity'||action==='archiveEntity'){
        const id=input.id;
        if(!validId(id)||input.expectedVersion===0)deny('invalid_request',400);
        target=entities.doc(id);kind='entity';
        const doc=await tx.get(target);
        if(!doc.exists)deny('entity_unavailable',404);
        previous=doc.data();
        if(previous.archived===true||previous.version!==input.expectedVersion)
          deny('entity_version_conflict',409);
        if(action==='updateEntity'){
          if(previous.kind!==payload.kind)deny('entity_kind_immutable',409);
          const was=normalizeName(previous.name),now=normalizeName(payload.name);
          if(was!==now){
            if(CORMYR_ENTITIES.some(row=>row.kind===payload.kind&&
              normalizeCatalogName(row.name)===normalizeCatalogName(payload.name)))
              deny('duplicate_entity_name',409);
            const newName=names.doc(digest(payload.kind+':'+now));
            if((await tx.get(newName)).exists)deny('duplicate_entity_name',409);
            tx.delete(names.doc(digest(payload.kind+':'+was)));
            tx.create(newName,{id,kind:payload.kind,nameKey:now});
          }
          next={...previous,...payload,updatedBy:uid,updatedAt:at,
            version:previous.version+1};
        }else next={...previous,archived:true,updatedBy:uid,updatedAt:at,
          version:previous.version+1};
        tx.update(target,next);
      }else if(action==='proposeConsequence'){
        // A proposed effect does NOT modify an attitude. The Narrator can
        // inspect a linked Cloud mail/publication before any political change.
        await requireEntity(tx,payload.source);
        await requireEntity(tx,payload.target);
        await verifyEvidence(tx,payload);
        target=consequences.doc('effect-'+operationId);kind='consequence';
        next={...payload,id:target.id,status:'pending',version:1,
          schemaVersion:1,createdAt:at,updatedAt:at,createdBy:uid,
          proposedCampaignDate:context.campaignDate};
        tx.create(target,next);
      }else if(action==='applyConsequence'||action==='rejectConsequence'){
        target=consequences.doc(payload.id);kind='consequence';
        const existing=await tx.get(target);
        if(!existing.exists)deny('consequence_unavailable',404);
        previous=existing.data();
        if(previous.version!==input.expectedVersion||previous.status!=='pending')
          deny('consequence_state_conflict',409);
        if(action==='applyConsequence'){
          const attitudeRef=attitudes.doc(relationId(previous.source,previous.target));
          const attitudeDoc=await tx.get(attitudeRef);
          const before=docData(attitudeDoc);
          if(!before||before.version!==payload.expectedAttitudeVersion)
            deny('consequence_attitude_conflict',409);
          await requireEntity(tx,previous.source);
          await requireEntity(tx,previous.target);
          // A cited letter/newspaper issue can be removed after proposal.
          // The linked source must still be final at the exact commit time.
          await verifyEvidence(tx,previous);
          const after={...before,disposition:applyPoliticalDelta(
            before.disposition,previous.delta),version:before.version+1,
            updatedAt:at,updatedBy:uid,
            reason:payload.reason};
          next={...previous,status:'applied',version:previous.version+1,
            reviewedBy:uid,reviewReason:payload.reason,reviewedAt:at,
            reviewedCampaignDate:context.campaignDate,
            beforeDisposition:before.disposition,afterDisposition:after.disposition,
            affectedAttitudeId:attitudeRef.id,affectedAttitudeVersion:after.version,
            updatedAt:at};
          tx.update(attitudeRef,after);
          tx.create(events.doc(digest('consequence-attitude:'+keyId)),{
            action:'consequence_attitude_applied',kind:'attitude',
            subjectId:attitudeRef.id,before,after,reason:payload.reason,
            sourceConsequenceId:target.id,actorUid:uid,at,
            campaignDate:context.campaignDate,
            calendarVersion:context.calendarVersion,
            requestKey:input.requestKey,schemaVersion:1});
        }else next={...previous,status:'rejected',version:previous.version+1,
          reviewedBy:uid,reviewReason:payload.reason,reviewedAt:at,
          reviewedCampaignDate:context.campaignDate,updatedAt:at};
        tx.update(target,next);
      }else if(action==='setAttitude'){
        target=attitudes.doc(relationId(payload.source,payload.target));
        kind='attitude';
        const doc=await tx.get(target);
        previous=docData(doc);
        if((previous?.version??0)!==input.expectedVersion)
          deny('relation_version_conflict',409);
        await requireEntity(tx,payload.source);
        await requireEntity(tx,payload.target);
        next={...payload,id:target.id,version:(previous?.version??0)+1,
          schemaVersion:1,createdAt:previous?.createdAt??at,
          createdBy:previous?.createdBy??uid,updatedAt:at,updatedBy:uid};
        tx.set(target,next);
      }else if(action==='createTie'||action==='createObligation'){
        if(action==='createTie'){
          target=ties.doc('tie-'+operationId);kind='tie';
          await requireEntity(tx,payload.source);
          await requireEntity(tx,payload.target);
        }else{
          target=obligations.doc('obl-'+operationId);kind='obligation';
          await requireEntity(tx,payload.debtor);
          await requireEntity(tx,payload.creditor);
        }
        next={...payload,...(action==='createObligation'?{status:'open'}:{}),
          id:target.id,version:1,schemaVersion:1,
          createdAt:at,updatedAt:at,createdBy:uid};
        tx.create(target,next);
      }else{
        target=(action==='transitionTie'?ties:obligations).doc(payload.id);
        kind=action==='transitionTie'?'tie':'obligation';
        const doc=await tx.get(target);
        if(!doc.exists)deny('record_unavailable',404);
        previous=doc.data();
        if(previous.version!==input.expectedVersion)
          deny('record_version_conflict',409);
        if(!transitionAllowed(kind,previous.status,payload.status))
          deny('invalid_transition',409);
        next={...previous,status:payload.status,version:previous.version+1,
          updatedAt:at,updatedBy:uid};
        tx.update(target,next);
      }
      const result={id:target.id,version:next.version,kind,
        status:next.status??null,archived:next.archived??false};
      tx.create(events.doc(keyId),{id:keyId,action,kind,subjectId:target.id,
        before:previous,after:next,reason:payload.reason??'Cadastro de entidade',
        actorUid:uid,at,campaignDate:context.campaignDate,
        calendarVersion:context.calendarVersion,requestKey:input.requestKey,
        schemaVersion:1});
      tx.create(keyRef,{fingerprint,result,actorUid:uid,createdAt:at});
      return {...result,duplicate:false};
    });
  }

  return {
    async execute(token,input){
      const uid=await actorId(token);
      if(!input||typeof input!=='object'||Array.isArray(input)||
        typeof input.action!=='string')
        deny('invalid_request',400);
      if(input.action==='overview'||input.action==='listEvidence'){
        if(Object.keys(input).length!==1)deny('invalid_request',400);
        return input.action==='overview'?listAll(uid,token):listEvidence(uid,token);
      }
      if(input.action==='audienceOverview')return audienceOverview(uid,input,token);
      if(input.action==='audiencePage')return audiencePage(uid,input,token);
      if(input.action==='audienceProposalsPage')
        return audienceProposalsPage(uid,input,token);
      if(input.action==='submitPlayerProposal')return submitPlayerProposal(uid,input);
      if(input.action==='listNarratorBulletins')
        return listNarratorBulletins(uid,input,token);
      if(input.action==='listNarratorRequests')
        return listNarratorRequests(uid,input,token);
      if(input.action==='listNarratorForwarded')
        return listNarratorForwarded(uid,input,token);
      if(input.action==='listIncomingForwarded')
        return listIncomingForwarded(uid,input,token);
      if(input.action==='respondForwarded')
        return respondForwarded(uid,input);
      if(input.action==='listPage')return listPage(uid,input,token);
      if(input.action==='focusRecords')return focusRecords(uid,input,token);
      if(input.action==='focusSignals')return focusSignals(uid,input,token);
      if(input.action==='focusSpyArchive')return focusSpyArchive(uid,input,token);
      if(input.action==='focusSuzerains')return focusSuzerains(uid,input,token);
      if(input.action==='getAttitude')return getAttitude(uid,input,token);
      if(!MUTATIONS.has(input.action))deny('invalid_action',400);
      return mutate(uid,input);
    },
  };
}
