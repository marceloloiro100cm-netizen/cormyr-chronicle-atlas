import {effectiveCloudCalendar} from './cloud-operational-calendar.mjs';
import {verifyMediaReferences,MediaReferenceError} from './private-media-references.mjs';
import {runtimeApprovalEnabled} from './runtime-approval-policy.mjs';
import {actionEconomyEnabled,priorityLimits,needsActionPriority,isActionPriority} from './mail-action-priority.mjs';
import {narrationGroupIdForRegion} from './narration-groups.mjs';
/**
 * Cormyr Firebase Cloud — fail-closed transactional mail.
 *
 * No Supabase and no emulator. The 2026-11-15 migration* documents are
 * immutable; newly authored messages live in a SEPARATE Cloud runtime.
 *
 * Three independent release gates:
 *  1. trusted server feature flag (enabled:true)
 *  2. reconciled, approved runtime root in Firestore
 *  3. enabled Firebase Auth account with trusted, current House access
 *
 * Never provision runtime or enable an account from this service.
 */
import {createHash} from 'node:crypto';
import {validateHarptosDate} from './stage-temporal-emulator.mjs';
import {canAcknowledgeMail,canSetNoAction,mailReceiptId,validMailIdentity,verifiedArchivedNarratorReceipt} from './cloud-mail-receipt-core.mjs';
import {cloudReplyRoute,verifiedArchivedNarratorLetter} from './cloud-mail-reply-core.mjs';
import {readWorkspaceTable} from './workspace-import.mjs';
import {cloudMailRuntimeApproved} from './cloud-mail-runtime-approval.mjs';
import {activeSeason2HouseScopeValid} from './cloud-season2-house-scope.mjs';
import {effectiveCloudMail,deliveryOptions,deliveryPlan} from './cloud-mail-delivery-core.mjs';
import {txReadHouseDoc,operationalHousesCollection,houseDocKey,isValidOperationalHouse} from './operational-houses.mjs';
import {chooseCurrentAccountAccess,currentAccountAccess} from './operational-account-access.mjs';

const SNAPSHOT=/^[a-f0-9]{64}$/;
const SAFE_ID=/^[^/\u0000-\u001f]{1,128}$/;
const REQUEST_KEY=/^[a-zA-Z0-9_-]{8,128}$/;
const MAX_CONTENT_BYTES=20_000;
const MAX_SUBJECT_BYTES=180;
const MAX_MAIL_PER_ROUND=100;
const LETTER_HASH=/^[a-f0-9]{64}$/;
const writerOnly=actor=>{if(actor.role==='editor')deny('editor_read_only',403);};
/** NPC signature is a Narrator voice; court and unit links belong to a
 * player House order. The browser can never assign them across roles. */
function checkRoleOptions(actor,req){
  if(req.signedBy!==undefined&&actor.role!=='narrador')deny('signature_not_allowed',400);
  if((req.courtMemberId!==undefined||req.unitId!==undefined)&&
     (actor.role!=='jogador'||req.originHouseId===null))deny('links_not_allowed',400);
}
const storedOptions=req=>({
  ...(req.signedBy!==undefined?{signedBy:req.signedBy}:{}),
  ...(req.courtMemberId!==undefined?{courtMemberId:req.courtMemberId,courtAssignment:req.courtAssignment}:{}),
  ...(req.unitId!==undefined?{unitId:req.unitId}:{}),
  ...(req.actionPriority!==undefined?{actionPriority:req.actionPriority}:{}),
});

/** Edit, cancel and restore share one strict envelope: Cloud id + version. */
function lifecycleInput(input,keys){
  if(!input||typeof input!=='object'||Array.isArray(input)||
     Object.keys(input).some(k=>!keys.includes(k))||
     typeof input.letterId!=='string'||!LETTER_HASH.test(input.letterId)||
     !Number.isSafeInteger(input.expectedVersion)||input.expectedVersion<1)
    deny('invalid_mail_lifecycle_request',400);
  return input;
}

const hash=s=>createHash('sha256').update(s).digest('hex');
const validId=s=>typeof s==='string'&&SAFE_ID.test(s);
const validText=(s,limit)=>typeof s==='string'&&s.trim().length>0&&
  Buffer.byteLength(s,'utf8')<=limit;
const deny=(code,status=403)=>{throw new CloudMailError(code,status);};

export class CloudMailError extends Error {
  constructor(code,status=403){
    super(code);this.name='CloudMailError';this.code=code;this.status=status;
  }
}

function campaignDateOf(value){
  if(!Number.isInteger(value?.year)||!Number.isInteger(value?.month)||
     !Number.isInteger(value?.day)||value.year<1||value.year>9999)
    deny('calendar_unavailable',503);
  if(!validateHarptosDate(value.year,value.month,value.day,value.festival??null))
    deny('calendar_unavailable',503);
  return value.festival
    ?String(value.year).padStart(4,'0')+'-F-'+value.festival
    :String(value.year).padStart(4,'0')+'-'+
       String(value.month+1).padStart(2,'0')+'-'+
       String(value.day).padStart(2,'0');
}

const HARPTOS_FESTIVAL_MONTH={
  midwinter:0,greengrass:3,midsummer:6,shieldmeet:6,highharvestide:8,'feast-moon':10,
};
function parseHarptosDateKey(raw){
  if(typeof raw!=='string')return null;
  const m=/^(\d{4})-(?:(\d{2})-(\d{2})|F-([a-z-]+))$/.exec(raw);
  if(!m)return null;
  const year=Number(m[1]);
  if(!Number.isInteger(year)||year<1||year>9999)return null;
  if(m[4]){
    const month=HARPTOS_FESTIVAL_MONTH[m[4]];
    if(month===undefined)return null;
    return validateHarptosDate(year,month,30,m[4])
      ?{year,month,day:30,festival:m[4]}:null;
  }
  const month=Number(m[2])-1,day=Number(m[3]);
  return validateHarptosDate(year,month,day,null)
    ?{year,month,day,festival:null}:null;
}
function sameHarptosPeriod(chosenKey,canonicalKey){
  const chosen=parseHarptosDateKey(chosenKey);
  const canonical=parseHarptosDateKey(canonicalKey);
  if(!chosen||!canonical)return false;
  if(canonical.festival)
    return chosen.year===canonical.year&&chosen.festival===canonical.festival;
  return chosen.festival===null&&chosen.year===canonical.year&&
    chosen.month===canonical.month&&
    Math.floor((chosen.day-1)/10)===Math.floor((canonical.day-1)/10);
}
function resolveCampaignDate(actor,requestedDate,canonicalDate,invalidCode='invalid_mail_request'){
  if(requestedDate===undefined)return canonicalDate;
  if(!parseHarptosDateKey(requestedDate))deny(invalidCode,400);
  if(actor.role==='narrador')return requestedDate;
  if(!sameHarptosPeriod(requestedDate,canonicalDate))
    deny('campaign_date_changed',409);
  return requestedDate;
}

function accessOf(uid,v){
  if(!v||v.userId!==uid||v.active!==true||
     v.requirePasswordChange!==false)
    deny('access_denied');
  if(v.profile==='narrador'&&v.admin===true)
    return {uid,role:'narrador',playerId:null,memberHouses:[],editHouses:[]};
  // Editor-Chefe: leitura de missivas entregues e recibo da PRÓPRIA leitura.
  // Nunca recebe Casa, nunca escreve, responde, edita ou cancela.
  if(v.profile==='editor'){
    const none=x=>x===undefined||x===null||Array.isArray(x)&&x.length===0;
    if(v.admin!==false||!none(v.memberHouseIds)||!none(v.editHouseIds))
      deny('access_denied');
    return {uid,role:'editor',playerId:null,memberHouses:[],editHouses:[]};
  }
  if(v.profile!=='jogador'||v.admin!==false||!validId(v.playerId)||
     !Array.isArray(v.memberHouseIds)||!Array.isArray(v.editHouseIds)||
     v.memberHouseIds.length>250||v.editHouseIds.length>250||
     !v.memberHouseIds.every(validId)||!v.editHouseIds.every(validId)||
     v.editHouseIds.some(x=>!v.memberHouseIds.includes(x)))
    deny('access_denied');
  return {uid,role:'jogador',playerId:v.playerId,
    memberHouses:v.memberHouseIds,editHouses:v.editHouseIds};
}

const OPTION_KEYS=['draft','deliveryRound','signedBy','courtMemberId','courtAssignment','unitId','actionPriority'];
const REQUEST_KEYS=['requestKey','originHouseId','recipientKind','recipientHouseId',
  'subject','content','expectedCampaignDate',...OPTION_KEYS];
function validateRequest(v){
  if(!v||typeof v!=='object'||Array.isArray(v)||
     Object.keys(v).some(k=>!REQUEST_KEYS.includes(k))||
     typeof v.requestKey!=='string'||!REQUEST_KEY.test(v.requestKey)||
     !validText(v.subject,MAX_SUBJECT_BYTES)||
     !validText(v.content,MAX_CONTENT_BYTES)||
     (v.originHouseId!==null&&!validId(v.originHouseId))||
     !['house','narrator'].includes(v.recipientKind)||
     (v.recipientKind==='house'&&!validId(v.recipientHouseId))||
     (v.recipientKind==='narrator'&&v.recipientHouseId!==null)||
     (v.expectedCampaignDate!==undefined&&
       (typeof v.expectedCampaignDate!=='string'||!/^\d{4}-(?:\d{2}-\d{2}|F-[a-z-]+)$/.test(v.expectedCampaignDate))))
    deny('invalid_mail_request',400);
  const options=deliveryOptions(v,()=>deny('invalid_mail_request',400));
  return {
    ...options,
    requestKey:v.requestKey,
    originHouseId:v.originHouseId,
    recipientKind:v.recipientKind,
    recipientHouseId:v.recipientHouseId,
    subject:v.subject.trim(),
    content:v.content,
    ...(v.expectedCampaignDate!==undefined?
      {expectedCampaignDate:v.expectedCampaignDate}:{}),
  };
}

// Separate mail approval is mandatory: activating the general campaign runtime
// must never silently authorize sending letters from an unreconciled mailbox.
 /**
 * Immutable migration roots and separate mutable Cloud mailbox namespace.
 * Emulator variables, project mismatch and missing flags are hard failures.
 */
export function createFirebaseCloudMail({
  db,auth,snapshotId,projectId,enabled=false,env=process.env,
  clock=()=>new Date().toISOString(),
}){
  if(enabled!==true||projectId!=='cormyr'||!SNAPSHOT.test(snapshotId??'')||
     env.FIRESTORE_EMULATOR_HOST||env.FIREBASE_AUTH_EMULATOR_HOST||
     typeof db?.runTransaction!=='function'||
     typeof auth?.verifyIdToken!=='function'||typeof auth?.getUser!=='function')
    deny('cloud_mail_disabled',503);

  const stage=db.collection('migrationDomainStage').doc(snapshotId);
  const authStage=db.collection('migrationAuthStage').doc(snapshotId);
  const timeStage=db.collection('migrationTimeEngineStage').doc(snapshotId);
  const runtime=db.collection('campaignCloudRuntime').doc(snapshotId);
  const mailRuntime=db.collection('campaignMailRuntime').doc(snapshotId);
  const access=stage.collection('access');
  const letters=runtime.collection('letters');
  const audits=runtime.collection('mailAudits');
  const limits=runtime.collection('mailSenderRoundCounts');
  const priorityCounters=runtime.collection('mailPriorityRoundCounts');
  const priorityReservations=runtime.collection('mailPriorityReservations');
  const actionDecisions=runtime.collection('mailActionDecisions');
  const readReceipts=runtime.collection('mailReadReceipts');
  const versions=runtime.collection('letterVersions');
  const importedModeration=runtime.collection('legacyMailModeration');
  const importedReplies=db.collection('migrationMailHistoryStage').doc(snapshotId);

  /** Only Cloud-authored, delivered runtime letters have a lifecycle. */
  function cloudLetterOf(doc,letterId,round){
    const raw=doc.exists?doc.data():null;
    const v=raw?effectiveCloudMail(raw,round):null;
    if(!v||v.id!==letterId||v.source!=='firebase-cloud'||
       v.sourceSnapshotId!==snapshotId||
       !['delivered','scheduled','draft'].includes(v.publicationState)||
       !Number.isSafeInteger(v.version)||v.version<1||
       !(Number.isSafeInteger(v.deliveryRound)||
         v.publicationState==='draft'&&v.deliveryRound===null))
      deny('letter_not_found',404);
    return v;
  }
  /** Draft or still-scheduled: the author (under current authority) may
   * change it at any time, because nobody has received it yet. */
  function authorOfPending(actor,uid,v,round){
    if(v.senderUid!==uid||!['draft','scheduled'].includes(v.publicationState))return false;
    // Undelivered drafts remain editable across weeks; scheduled mail retains its existing week guard.
    if(v.publicationState==='scheduled'&&v.creationRound!==round)return false;
    if(actor.role==='jogador')return actor.editHouses.includes(v.originHouseId);
    return actor.role==='narrador'&&v.originHouseId===null;
  }
  /**
   * The author may change or withdraw a message only while its delivery week
   * is still the open round, and only under CURRENT authority over the same
   * origin (a House lost since sending is no longer an authorization).
   */
  function authorInOpenWeek(actor,uid,v,round){
    if(authorOfPending(actor,uid,v,round))return true;
    if(v.senderUid!==uid||v.publicationState!=='delivered')return false;
    if(actor.role==='jogador'&&!actor.editHouses.includes(v.originHouseId))
      return false;
    if(actor.role==='narrador'&&v.originHouseId!==null)return false;
    return v.deliveryRound===round;
  }
  const checkVersion=(v,expected)=>{
    if(v.version!==expected)deny('letter_version_conflict',409);
  };
  const serverTime=()=>{
    const timestamp=clock();
    if(typeof timestamp!=='string'||!Number.isFinite(Date.parse(timestamp)))
      deny('invalid_server_clock',503);
    return timestamp;
  };

  async function uidFromToken(idToken){
    if(typeof idToken!=='string'||idToken.length<10||idToken.length>10000)
      deny('authentication_required',401);
    let decoded,user;
    try{
      decoded=await auth.verifyIdToken(idToken,true);
      if(!validId(decoded?.uid))deny('authentication_required',401);
      user=await auth.getUser(decoded.uid);
    }catch{deny('authentication_required',401);}
    if(user?.uid!==decoded.uid||user.disabled===true)
      deny('authentication_required',401);
    return decoded.uid;
  }
  async function verifyMemberHouses(actor,txOrRead){
    if(actor.role!=='jogador')return;
    const tx=typeof txOrRead==='function'?{get:txOrRead}:txOrRead;
    const documents=await Promise.all(actor.memberHouses.map(id=>
      txReadHouseDoc(tx,db,snapshotId,id)));
    if(!activeSeason2HouseScopeValid({
      memberHouseIds:actor.memberHouses,
      editHouseIds:actor.editHouses,
      houseDocuments:documents,
    }))deny('access_denied',403);
  }
  async function readyTransaction(tx,uid){
    const [domain,authRoot,temporal,scopeDoc,overlayDoc,calendar,live,mailGate]=await Promise.all([
      tx.get(stage),tx.get(authStage),tx.get(timeStage),
      tx.get(access.doc(uid)),
      tx.get(runtime.collection('accountAccess').doc(uid)),
      tx.get(timeStage.collection('calendar').doc('current')),tx.get(runtime),
      tx.get(mailRuntime),
    ]);
    for(const doc of [domain,authRoot,temporal])
      if(!doc.exists||doc.data()?.status!=='complete'||
         doc.data()?.private!==true)
        deny('migration_stage_not_ready',503);
    if(!calendar.exists||!Number.isInteger(calendar.data()?.version))
      deny('calendar_unavailable',503);
    const campaignDate=campaignDateOf(effectiveCloudCalendar(calendar.data(),live.data(),snapshotId));
    const actor=accessOf(uid,chooseCurrentAccountAccess(uid,scopeDoc.data(),
       overlayDoc.exists?overlayDoc.data():null,live.data()));
    // Every active player membership is verified against its exact House
    // document INSIDE the same transaction as mail authorization.
    await verifyMemberHouses(actor,tx);
    if(!cloudMailRuntimeApproved(live.data(),mailGate.data(),
      calendar.data(),snapshotId))deny('mail_runtime_not_approved',503);
    return {actor,date:campaignDate,round:live.data().openRound,
      actionEconomy:actionEconomyEnabled(live.data()),actionLimits:priorityLimits(live.data())};
  }


  /** Resolves the immutable imported root inside the SAME transaction used
   * to authorize the Cloud reply. No destination is taken from the browser.
   * A historical reply ID must belong to the root and target this actor.
   */
  async function resolveReply(tx,actor,input,round){
    if(LETTER_HASH.test(input.letterId)){
      const existing=await tx.get(letters.doc(input.letterId));
      if(existing.exists){
        if(existing.data()?.source!=='firebase-cloud'||
           existing.data()?.sourceSnapshotId!==snapshotId)
          deny('reply_not_authorized',403);
        if(input.replyId!==undefined)deny('invalid_reply_request',400);
        const parent=effectiveCloudMail(existing.data(),round);
        const route=cloudReplyRoute(actor,parent,snapshotId);
        if(!route||parent.id!==input.letterId)deny('reply_not_authorized',403);
        return {parent,route,replyToId:parent.id,
          threadRootId:parent.threadRootId??parent.replyToId??parent.id};
      }
    }
    const [source,moderated]=await Promise.all([
      tx.get(stage.collection('letters').doc(hash('letter:'+input.letterId))),
      tx.get(importedModeration.doc(hash('legacy-mail:'+input.letterId))),
    ]);
    const staged=source.exists?effectiveCloudMail(source.data(),round):null;
    // Never bypass a cancellation, deleted original, foreign source identity
    // or still-scheduled message, even if an old archive copy looks valid.
    if(moderated.exists&&moderated.data()?.deletedAt!==null||
       staged&&(staged.sourceId!==undefined&&staged.sourceId!==input.letterId||
         staged.deletedAt!==null&&staged.deletedAt!==undefined||
         staged.publicationState!==undefined&&staged.publicationState!=='delivered'))
      deny('reply_not_authorized',403);
    let root=staged;
    // The Chancelaria reads the immutable workspace archive. A second
    // historical projection (typed domain stage) can omit or misclassify
    // its direct House -> Narrator address. Only the authenticated Narrator
    // may reconcile this precise case with the original COPY row. This
    // never applies to House, individual or historical-reply destinations.
    if(actor.role==='narrador'&&input.replyId===undefined&&
       (!root||!cloudReplyRoute(actor,{...root,
         id:input.letterId,source:'imported'},snapshotId))){
      let archive;
      try{archive=await readWorkspaceTable(db,snapshotId,'campaign_letters');}
      catch{deny('mail_history_not_ready',503);}
      root=verifiedArchivedNarratorLetter(archive,input.letterId,actor);
    }
    if(!root||root.sourceId!==input.letterId||
       root.publicationState!=='delivered'||root.deletedAt!==null)
      deny('reply_not_authorized',403);
    let recipientPersonHouseId=null;
    if(root.recipientKind==='player'){
      if(!validId(root.recipientPlayerId))deny('reply_not_authorized',403);
      const person=await tx.get(stage.collection('players')
        .doc(hash('player:'+root.recipientPlayerId)));
      if(!person.exists||person.data()?.id!==root.recipientPlayerId||
         !validId(person.data()?.rosterHouseId))
        deny('reply_not_authorized',403);
      recipientPersonHouseId=person.data().rosterHouseId;
    }
    let parent={
      ...root,id:input.letterId,source:'imported',
    };
    let replyToId=input.letterId;
    if(input.replyId!==undefined){
      const historyRoot=await tx.get(importedReplies);
      if(!historyRoot.exists||historyRoot.data()?.status!=='complete'||
         historyRoot.data()?.private!==true)
        deny('mail_history_not_ready',503);
      const response=await tx.get(importedReplies.collection('replies')
        .doc(hash('reply:'+input.replyId)));
      const old=response.exists?response.data():null;
      if(!old||old.sourceId!==input.replyId||
         old.letterId!==hash('letter:'+input.letterId)||
         old.publicationState!=='delivered'||old.deletedAt!==null||
         !validId(old.authorUid)||old.authorUid===actor.uid||
         !validId(old.recipientUid)||typeof old.content!=='string')
        deny('reply_not_authorized',403);
      // Historic narrator UIDs can differ from the newly authenticated GM
      // after account reconciliation. Only accept that legacy address when
      // it is the original, verified narrator who authored this root.
      const sender=old.recipientUid===root.senderUid&&
        root.originHouseId===null&&actor.role==='narrador'
        ?await tx.get(stage.collection('access').doc(root.senderUid)):null;
      const addressedToNarrator=actor.role==='narrador'&&
        old.recipientUid===root.senderUid&&
        sender?.exists&&sender.data()?.profile==='narrador'&&
        sender.data()?.admin===true;
      if(old.recipientUid!==actor.uid&&!addressedToNarrator)
        deny('reply_not_authorized',403);
      const fromOriginal=old.authorUid===root.senderUid;
      let receivingHouse=root.recipientKind==='player'
        ?recipientPersonHouseId:root.recipientHouseId;
      // A historical general broadcast was not addressed to one House.
      // For a player's reply to that broadcast, derive exactly one House
      // from the imported account scope, NEVER from the browser request.
      if(!fromOriginal&&root.originHouseId===null&&
         root.recipientKind==='narrator'&&root.letterKind==='geral'){
        const author=await tx.get(stage.collection('access').doc(old.authorUid));
        const scope=author.data(),houseIds=scope?.editHouseIds;
        if(!author.exists||scope.userId!==old.authorUid||
           scope.profile!=='jogador'||!Array.isArray(houseIds)||
           houseIds.length!==1||!validId(houseIds[0])||
           !Array.isArray(scope.memberHouseIds)||
           !scope.memberHouseIds.includes(houseIds[0]))
          deny('reply_house_unverified',409);
        receivingHouse=houseIds[0];
      }
      if(!fromOriginal&&
         (root.recipientKind!=='narrator'&&!validId(receivingHouse)||
          root.originHouseId!==null&&!validId(root.originHouseId)||
          root.originHouseId===null&&!validId(receivingHouse)))
        deny('reply_not_authorized',403);
      parent={
        ...parent,senderUid:old.authorUid,
        originHouseId:fromOriginal?root.originHouseId:receivingHouse,
        recipientKind:fromOriginal?root.recipientKind:
          root.originHouseId===null?'narrator':'house',
        recipientHouseId:fromOriginal?root.recipientHouseId:root.originHouseId,
        recipientPlayerId:fromOriginal?root.recipientPlayerId:null,
        subject:root.subject,content:old.content,
      };
      if(!fromOriginal)recipientPersonHouseId=null;
      replyToId=input.replyId;
    }
    const route=cloudReplyRoute(actor,parent,snapshotId,{recipientPersonHouseId});
    if(!route)deny('reply_not_authorized',403);
    return {parent,route,replyToId,threadRootId:input.letterId};
  }


  // Priorities are per player, group and open round. Author cancellation in
  // the same round returns the action atomically; restoring spends it again.
  const reservationId=(uid,round,replyToId)=>hash('mail-priority-reservation:'+uid+':'+round+':'+replyToId);
  const reservationRef=(uid,round,replyToId)=>priorityReservations.doc(reservationId(uid,round,replyToId));
  const decisionRef=(uid,root)=>actionDecisions.doc(hash('mail-decision:'+uid+':'+root));
  async function prepareDecision(tx,{uid,root,round,target,houseId,state,replyId=null,cancelReplyId=null}){
    if(!root||!target)return null;
    const ref=decisionRef(uid,root),old=await tx.get(ref);
    const previous=old.data()??{};
    const key=String(round)+':'+target;
    const prior=previous.byTarget?.[key]??(previous.history?.[String(round)]?.target===target?previous.history[String(round)]:null);
    const activeReplies=new Set(prior?.activeReplies??(prior?.replyId?[prior.replyId]:[]));
    if(cancelReplyId)activeReplies.delete(cancelReplyId);
    if(replyId)activeReplies.add(replyId);
    if(state==='negligenciada'&&activeReplies.size)deny('priority_already_executed',409);
    if(state==='prioritaria'&&!replyId&&activeReplies.size)deny('priority_already_executed',409);
    const item={round,target,houseId,state:activeReplies.size?'prioritaria':state,replyId:[...activeReplies].at(-1)??null,activeReplies:[...activeReplies],at:clock()};
    const history={...(previous.history??{}),[String(round)]:item};
    const byTarget={...(previous.byTarget??{}),[key]:item};
    // Executed letters are independently immutable records (with cancellation markers).
    return {ref,exists:old.exists,data:{uid,root,history,byTarget}};
  }
  function commitDecision(tx,d){if(!d)return;if(d.exists)tx.update(d.ref,d.data);else tx.create(d.ref,d.data);}
  // O saldo usa a região atual de campaign_houses. O documento de acesso
  // importado pode omitir a região. Nunca inferir o grupo pelo destinatário,
  // pelo texto da carta ou por outra Casa do jogador.
  async function priorityGroup(tx,house){
    const id=house?.sourceId;
    if(!validId(id)||house.active!==true||house.season!==2)return null;
    const override=await tx.get(operationalHousesCollection(db,snapshotId).doc(houseDocKey(id)));
    if(override.exists&&isValidOperationalHouse(override.data(),id,snapshotId))
      return narrationGroupIdForRegion(override.data().region);
    if(typeof house.region==='string'&&house.region.trim())return narrationGroupIdForRegion(house.region);
    // O arquivo é imutável. A autorização continua sendo conferida na transação.
    let rows;
    try{rows=await readWorkspaceTable(db,snapshotId,'campaign_houses');}
    catch{deny('workspace_unavailable',503);}
    const matches=rows.filter(h=>h?.id===id&&h.active===true&&h.season===2);
    return matches.length===1?narrationGroupIdForRegion(matches[0].region):null;
  }

  async function preparePriorityCharge(tx,{uid,actor,round,req,actionEconomy,actionLimits,house,replyToId=null,reserve=false,resolvedGroup=null}){
    if(!needsActionPriority(actionEconomy,actor.role,req.recipientKind,req.draft))return null;
    // Outgoing actions are ALWAYS priority, regardless of client-supplied legacy labels.
    const group=resolvedGroup??await priorityGroup(tx,house);
    if(!group)deny('mail_priority_group_unassigned',409);
    const ref=priorityCounters.doc(hash('mail-priority:'+uid+':'+round+':'+group));
    const counter=await tx.get(ref);
    const used=counter.exists?counter.data()?.count:0;
    const reservedCount=counter.data()?.reserved??0;
    if(!Number.isSafeInteger(used)||used<0||!Number.isSafeInteger(reservedCount)||reservedCount<0||reservedCount>used)deny('invalid_priority_counter',503);
    if(replyToId){
      const reservation=reservationRef(uid,round,replyToId);
      const reserved=await tx.get(reservation);
      if(reserved.exists&&reserved.data()?.used===false&&reserved.data()?.refunded!==true&&reserved.data()?.group===group)
        return {reservation,reservationId:reservationId(uid,round,replyToId),group,round,uid,ref,reservedCount};
    }
    const limit=actionLimits?.[group]??null;
    if(limit!==null&&used>=limit)deny('mail_priority_limit',429);
    return {ref,exists:counter.exists,group,round,uid,data:{count:used+1,reserved:reservedCount+(reserve?1:0),round,actorUid:uid,group}};
  }
  function commitPriorityCharge(tx,charge){
    if(!charge)return;
    if(charge.reservation){tx.update(charge.reservation,{used:true});tx.update(charge.ref,{reserved:Math.max(0,charge.reservedCount-1)});return;}
    if(charge.exists)tx.update(charge.ref,charge.data);
    else tx.create(charge.ref,charge.data);
  }

  const chargeFields=charge=>charge?{priorityChargeRound:charge.round,priorityChargeGroup:charge.group,priorityRefunded:false,priorityReservationId:charge.reservationId??null}:{};
  async function adjustCancelledPriority(tx,v,round,restore,actionLimits){
    if(v.priorityChargeRound!==round||!['1','2'].includes(v.priorityChargeGroup)||
       (restore?v.priorityRefunded!==true:v.priorityRefunded===true))return {};
    const group=v.priorityChargeGroup,uid=v.senderUid;
    const ref=priorityCounters.doc(hash('mail-priority:'+uid+':'+round+':'+group));
    const counter=await tx.get(ref),used=counter.data()?.count;
    if(!Number.isSafeInteger(used)||used<0||!restore&&used<1)deny('invalid_priority_counter',503);
    const limit=actionLimits?.[group]??null;
    if(restore&&limit!==null&&used>=limit)deny('mail_priority_limit',429);
    const reservation=v.priorityReservationId?priorityReservations.doc(v.priorityReservationId):null;
    const reserved=reservation?await tx.get(reservation):null;
    // A cancelled reply releases its reservation; a re-prioritization may have
    // already created a fresh reservation, so restoration must not steal it.
    if(restore&&reserved?.exists&&reserved.data()?.refunded!==true)deny('priority_reservation_active',409);
    tx.update(ref,{count:used+(restore?1:-1)});
    if(reserved?.exists)tx.update(reservation,{refunded:!restore,used:true});
    return {priorityRefunded:!restore};
  }

  // All Cloud writes use the same atomic idempotency, House validation,
  // rate limit and immutable migration-source safeguards.
  async function persist(tx,{uid,actor,date,round,req,replyToId=null,threadRootId=null,realActorUid=null,sessionNonce=null,actionEconomy=false,actionLimits={}}){
    // Author date must be a valid Harptos date. Players stay inside the open
    // HUB désdia (preventing week rollover misdating while allowing day 21, 22, 24...);
    // Narrator may pick any valid Harptos date.
    const effectiveDate=resolveCampaignDate(actor,req.expectedCampaignDate,date);
    writerOnly(actor);
    if(actor.role==='narrador'){
      if(req.originHouseId!==null||req.recipientKind!=='house')
        deny('recipient_not_allowed');
    }else if(!actor.editHouses.includes(req.originHouseId)){
      deny('origin_house_not_authorized');
    }
    checkRoleOptions(actor,req);
    // Somente ordens dos jogadores ao Narrador entram na economia.
    const requiresPriority=needsActionPriority(actionEconomy,actor.role,req.recipientKind,req.draft);
    const plan=deliveryPlan(actor.role,req,round);
    if(plan.error)deny(plan.error,400);
    // Actions spend the allowance of their actual delivery week. No advance orders.
    if(requiresPriority&&plan.state==='scheduled')deny('priority_requires_current_round',409);
    const fingerprint=hash(JSON.stringify(replyToId?{...req,replyToId,threadRootId}:req));
    const id=hash('cloud-mail:'+uid+':'+req.requestKey);
    const ref=letters.doc(id);
    const audit=audits.doc(id);
        const houseIds=[req.originHouseId,req.recipientKind==='house'
          ?req.recipientHouseId:null].filter(Boolean);
        const uniqueHouseIds=[...new Set(houseIds)];
        const found=await Promise.all(uniqueHouseIds.map(x=>txReadHouseDoc(tx,db,snapshotId,x)));
        if(found.some((d,i)=>!d.exists||d.data()?.active!==true||
           d.data()?.season!==2||
           d.data()?.sourceId!==uniqueHouseIds[i]))
          deny('house_unavailable',404);

        const limitRef=limits.doc(hash('mail-count:'+uid+':'+round));
        const [previous,counter]=await Promise.all([
          tx.get(ref),tx.get(limitRef),
        ]);
        if(previous.exists){
          if(previous.data()?.senderUid!==uid||
             previous.data()?.requestFingerprint!==fingerprint)
            deny('request_key_conflict',409);
          return {id,duplicate:true,state:previous.data().publicationState,
            deliveryRound:previous.data().deliveryRound};
        }
        try{await verifyMediaReferences({tx,root:runtime,snapshotId,uid,
          content:req.content});}
        catch(e){if(e instanceof MediaReferenceError)
          deny(e.code,e.status);throw e;}
        const charge=await preparePriorityCharge(tx,{uid,actor,round,req,actionEconomy,actionLimits,house:found[uniqueHouseIds.indexOf(req.originHouseId)]?.data(),replyToId});
        const decision=charge&&replyToId?await prepareDecision(tx,{uid,root:threadRootId??replyToId,round,target:replyToId,houseId:req.originHouseId,state:'prioritaria',replyId:id}):null;
        const n=counter.exists?counter.data()?.count:0;
        if(!Number.isInteger(n)||n<0||n>=MAX_MAIL_PER_ROUND)
          deny('mail_round_limit',429);
        const timestamp=clock();
        if(typeof timestamp!=='string'||!Number.isFinite(Date.parse(timestamp)))
          deny('invalid_server_clock',503);
        tx.create(ref,{
          id,source:'firebase-cloud',sourceSnapshotId:snapshotId,
          requestKey:req.requestKey,requestFingerprint:fingerprint,
          senderUid:uid,senderPlayerId:actor.playerId,
          ...(realActorUid?{administrativeActorUid:realActorUid}:{}),
          senderName:actor.role==='narrador'?'Narrador':'Jogador',
          originHouseId:req.originHouseId,
          recipientKind:req.recipientKind,
          recipientHouseId:req.recipientKind==='house'?req.recipientHouseId:null,
          recipientPlayerId:null,
          ...(replyToId?{replyToId,threadRootId:threadRootId??replyToId}:{}),
          ...storedOptions(requiresPriority?{...req,actionPriority:'alta'}:{...req,actionPriority:undefined}),
          ...chargeFields(charge),
          subject:req.subject,content:req.content,
          createdAt:timestamp,deliveredAt:plan.state==='delivered'?timestamp:null,
          campaignDate:effectiveDate,creationRound:round,deliveryRound:plan.deliveryRound,
          publicationState:plan.state,deletedAt:null,version:1,
        });
        tx.create(audit,{action:replyToId?'reply':'send',actorUid:realActorUid??uid,
          ...(realActorUid?{representedUid:uid,sessionNonce}:{}),letterId:id,
          ...(replyToId?{replyToId}:{}),
          requestFingerprint:fingerprint,occurredAt:timestamp});
        if(realActorUid)tx.create(runtime.collection('representationAudits')
          .doc(hash('representation-mail:'+uid+':'+req.requestKey)),{
           action:'representation_'+(replyToId?'reply':'send'),
           realActorUid,representedUid:uid,playerId:actor.playerId,
           letterId:id,sessionNonce,sourceSnapshotId:snapshotId,
           occurredAt:timestamp,
          });
        commitPriorityCharge(tx,charge);
        commitDecision(tx,decision);
        if(counter.exists)tx.update(limitRef,{count:n+1});
        else tx.create(limitRef,{count:1,round,actorUid:uid});
        return {id,duplicate:false,state:plan.state,deliveryRound:plan.deliveryRound};

  }


  // O JWT continua pertencendo ao Narrador. O alvo e as permissões são
  // validados novamente dentro da própria transação de envio.
  async function represented(tx,realUid){
    if(env.CORMYR_FIREBASE_REPRESENTATION_ENABLED!=='true')
      deny('representation_disabled',501);
    const actual=await readyTransaction(tx,realUid);
    const root=await tx.get(runtime);
    if(!runtimeApprovalEnabled(root.data(),'representationReadApproved')||
       !runtimeApprovalEnabled(root.data(),'representationWriteApproved'))
      deny('representation_write_not_approved',503);
    if(actual.actor.role!=='narrador')deny('representation_denied',403);
    const ref=runtime.collection('representationSessions').doc(realUid);
    const doc=await tx.get(ref),session=doc.data();
    if(!doc.exists||session?.actorUid!==realUid||
       session?.sourceSnapshotId!==snapshotId||
       !validId(session?.representedUid)||session.representedUid===realUid||
       typeof session?.nonce!=='string'||
       !Number.isFinite(Date.parse(session?.expiresAt))||
       Date.parse(session.expiresAt)<=Date.now())
      deny('representation_expired',403);
    const target=await readyTransaction(tx,session.representedUid);
    if(target.actor.role!=='jogador'||target.actor.playerId!==session.playerId)
      deny('representation_denied',403);
    return {...target,uid:session.representedUid,realActorUid:realUid,
      sessionNonce:session.nonce};
  }

  function validateRepresentedReply(input){
    if(!input||typeof input!=='object'||Array.isArray(input)||
      Object.keys(input).some(k=>!['requestKey','letterId','replyId','content','expectedCampaignDate','draft','actionPriority'].includes(k))||
      (input.expectedCampaignDate!==undefined&&
       (typeof input.expectedCampaignDate!=='string'||
        !/^\d{4}-(?:\d{2}-\d{2}|F-[a-z-]+)$/.test(input.expectedCampaignDate)))||
      !validId(input.letterId)||
      (input.replyId!==undefined&&!validId(input.replyId))||
      typeof input.requestKey!=='string'||!REQUEST_KEY.test(input.requestKey)||
      !validText(input.content,MAX_CONTENT_BYTES)||
      (input.draft!==undefined&&typeof input.draft!=='boolean'))
      deny('invalid_reply_request',400);
    return input;
  }

  /**
   * Authorize a receipt change without trusting the mailbox UI to write.
   * Legacy letters have two immutable representations: the original workspace
   * import used by the Chancelaria and a typed migration stage. The latter may
   * omit a historical letter or its sender. Reconcile only for the Narrator,
   * using the original archive, without changing any migration documents.
   */
  async function authorizeReceipt(tx,actor,round,source,letterId,policy,replyId){
    const target=source==='imported'
      ?stage.collection('letters').doc(hash('letter:'+letterId))
      :letters.doc(letterId);
    const mail=await tx.get(target);
    const current=mail.exists?effectiveCloudMail(mail.data(),round):null;
    if(source==='imported'){
      const moderation=await tx.get(importedModeration.doc(hash('legacy-mail:'+letterId)));
      if(moderation.exists&&moderation.data()?.deletedAt!==null)
        deny('access_denied',403);
      // A removed, undelivered or conflicting typed record is never revived
      // by a valid-looking older source row.
      if(current&&(current.sourceId!==undefined&&current.sourceId!==letterId||
        current.deletedAt!==undefined&&current.deletedAt!==null||
        current.publicationState!==undefined&&current.publicationState!=='delivered'))
        deny('access_denied',403);
    }
    if(current&&policy(actor,current,source,letterId))return;
    // A historical incoming reply may belong to a root originally sent by this player.
    if(source==='imported'&&actor.role==='jogador'&&current?.sourceId===letterId&&current.senderUid===actor.uid&&validId(replyId)){
      const history=await tx.get(importedReplies);
      const row=await tx.get(importedReplies.collection('replies').doc(hash('reply:'+replyId)));
      const v=row.data();
      if(history.exists&&history.data()?.status==='complete'&&history.data()?.private===true&&row.exists&&v?.sourceId===replyId&&v.letterId===hash('letter:'+letterId)&&v.recipientUid===actor.uid&&v.authorUid!==actor.uid&&v.publicationState==='delivered'&&v.deletedAt===null)return;
    }
    if(source!=='imported'||actor.role!=='narrador')
      deny('access_denied',403);
    let archived;
    try{archived=await readWorkspaceTable(db,snapshotId,'campaign_letters');}
    catch{deny('mail_history_not_ready',503);}
    const original=verifiedArchivedNarratorReceipt(archived,letterId,actor,round);
    if(!original||!policy(actor,original,source,letterId))
      deny('access_denied',403);
  }

  return {

    async sendRepresented(idToken,input){
      const realUid=await uidFromToken(idToken),req=validateRequest(input);
      if(req.recipientKind==='narrator'&&req.originHouseId===null)
        deny('invalid_origin_house',400);
      return db.runTransaction(async tx=>{
        const ctx=await represented(tx,realUid);
        return persist(tx,{...ctx,req});
      });
    },
    async replyRepresented(idToken,raw){
      const realUid=await uidFromToken(idToken);
      const input=validateRepresentedReply(raw);
      return db.runTransaction(async tx=>{
        const {actor,uid,date,round,realActorUid,sessionNonce,actionEconomy,actionLimits}=await represented(tx,realUid);
        const effectiveDate=resolveCampaignDate(actor,input.expectedCampaignDate,date,'invalid_reply_request');
        const {parent,route,replyToId,threadRootId}=
          await resolveReply(tx,actor,input,round);
        const prefix=/^Re:\s/i.test(parent.subject)?'':'Re: ';
        const chars=Array.from(parent.subject);
        while(chars.length&&Buffer.byteLength(prefix+chars.join(''),'utf8')>
              MAX_SUBJECT_BYTES)chars.pop();
        const req=validateRequest({
          requestKey:input.requestKey,...route,
          subject:prefix+chars.join(''),content:input.content,
          ...(input.draft===true?{draft:true}:{}),
          ...(input.actionPriority!==undefined?{actionPriority:input.actionPriority}:{}),
          expectedCampaignDate:effectiveDate,
        });
        return persist(tx,{uid,actor,date,round,req,replyToId,threadRootId,
          realActorUid,sessionNonce,actionEconomy,actionLimits});
      });
    },
    async cancelRepresented(idToken,input){
      const realUid=await uidFromToken(idToken);
      const {letterId,expectedVersion}=lifecycleInput(input,
        ['letterId','expectedVersion']);
      return db.runTransaction(async tx=>{
        const {actor,uid,round,sessionNonce,actionLimits}=await represented(tx,realUid);
        const v=cloudLetterOf(await tx.get(letters.doc(letterId)),letterId,round);
        if(v.senderUid!==uid||!actor.editHouses.includes(v.originHouseId))
          deny('cancel_not_allowed',403);
        if(v.deletedAt!==null)return {removed:true,alreadyRemoved:true,version:v.version};
        checkVersion(v,expectedVersion);
        if(!authorInOpenWeek(actor,uid,v,round))
          deny('cancel_not_allowed',403);
        const decision=v.priorityChargeRound===round&&v.replyToId?await prepareDecision(tx,{uid,root:v.threadRootId??v.replyToId,round,target:v.replyToId,houseId:v.originHouseId,state:'pendente',cancelReplyId:v.id}):null;
        const refund=await adjustCancelledPriority(tx,v,round,false,actionLimits);
        commitDecision(tx,decision);
        const at=serverTime(),version=v.version+1;
        tx.update(letters.doc(letterId),{...refund,deletedAt:at,deletedByUid:uid,
          removalKind:'cancelada',version,updatedAt:at,
          administrativeActorUid:realUid});
        tx.create(audits.doc(hash('mail-remove:'+letterId+':'+version)),{
          action:'cancel',actorUid:realUid,representedUid:uid,
          sessionNonce,letterId,version,occurredAt:at,
        });
        tx.create(runtime.collection('representationAudits')
          .doc(hash('representation-mail-cancel:'+letterId+':'+version)),{
            action:'representation_delete',realActorUid:realUid,
            representedUid:uid,playerId:actor.playerId,
            letterId,sessionNonce,occurredAt:at,sourceSnapshotId:snapshotId,
          });
        return {removed:true,alreadyRemoved:false,version};
      });
    },
    async status(idToken){
      const uid=await uidFromToken(idToken);
      const [effective,domain,authRoot,temporal,cal,live,mailGate]=await Promise.all([
        currentAccountAccess(db,snapshotId,uid),stage.get(),authStage.get(),timeStage.get(),
        timeStage.collection('calendar').doc('current').get(),runtime.get(),
        mailRuntime.get(),
      ]);
      const actor=accessOf(uid,effective);
      await verifyMemberHouses(actor,ref=>ref.get());
      // No snapshot metadata, UIDs or incomplete sources go to the caller.
      const rootsReady=[domain,authRoot,temporal].every(d=>
        d.exists&&d.data()?.status==='complete'&&d.data()?.private===true);
      const dateValid=cal.exists&&Number.isInteger(cal.data()?.version)&&
        Number.isInteger(cal.data()?.year)&&
        Number.isInteger(cal.data()?.month)&&
        Number.isInteger(cal.data()?.day)&&
        validateHarptosDate(cal.data().year,cal.data().month,
          cal.data().day,cal.data().festival??null);
      const writable=rootsReady&&dateValid&&live.exists&&mailGate.exists&&
        cloudMailRuntimeApproved(live.data(),mailGate.data(),
          cal.data(),snapshotId);
      return {enabled:Boolean(writable),
        canSend:Boolean(writable&&(actor.role==='narrador'||actor.editHouses.length>0)),
        originHouseIds:actor.editHouses,
        readOnly:!writable};
    },

    /**
     * Withdraw a delivered Cloud message. Author: only during the open week
     * ("cancelada"). Narrator: moderation at any time ("excluida").
     * Nothing is erased: the row keeps its text, gains deletedAt and an
     * immutable audit entry, and appears in the Lixeira for restoration.
     */
    async cancel(idToken,input){
      const uid=await uidFromToken(idToken);
      const {letterId,expectedVersion}=lifecycleInput(input,['letterId','expectedVersion']);
      const ref=letters.doc(letterId);
      return db.runTransaction(async tx=>{
        const {actor,round,actionLimits}=await readyTransaction(tx,uid);
        writerOnly(actor);
        const v=cloudLetterOf(await tx.get(ref),letterId,round);
        if(v.deletedAt!==null)
          return {removed:true,alreadyRemoved:true,version:v.version,
            removalKind:v.removalKind??null};
        checkVersion(v,expectedVersion);
        const own=authorInOpenWeek(actor,uid,v,round);
        if(!own&&actor.role!=='narrador')
          deny(v.senderUid===uid?'mail_week_closed':'cancel_not_allowed',
            v.senderUid===uid?409:403);
        const removalKind=own?'cancelada':'excluida';
        const decision=own&&v.priorityChargeRound===round&&v.replyToId?await prepareDecision(tx,{uid,root:v.threadRootId??v.replyToId,round,target:v.replyToId,houseId:v.originHouseId,state:'pendente',cancelReplyId:v.id}):null;
        const refund=own?await adjustCancelledPriority(tx,v,round,false,actionLimits):{};
        commitDecision(tx,decision);
        const at=serverTime(),version=v.version+1;
        tx.update(ref,{...refund,deletedAt:at,deletedByUid:uid,removalKind,version,updatedAt:at});
        tx.create(audits.doc(hash('mail-remove:'+letterId+':'+version)),{
          action:own?'cancel':'remove',actorUid:uid,letterId,version,occurredAt:at});
        return {removed:true,alreadyRemoved:false,version,removalKind};
      });
    },


    /**
     * Narrator's separate operational removal marker for delivered legacy
     * mail. Archive bytes and immutable migration snapshots never change.
     * A restore changes only the marker and records an audit.
     */
    async moderateImported(idToken,input){
      const uid=await uidFromToken(idToken);
      if(!input||typeof input!=='object'||Array.isArray(input)||
         Object.keys(input).some(k=>!['letterId','action'].includes(k))||
         !validId(input.letterId)||!['remove','restore'].includes(input.action))
        deny('invalid_mail_lifecycle_request',400);
      return db.runTransaction(async tx=>{
        const {actor}=await readyTransaction(tx,uid);
        if(actor.role!=='narrador')deny('moderation_not_allowed',403);
        const original=await tx.get(stage.collection('letters')
          .doc(hash('letter:'+input.letterId)));
        const source=original.exists?original.data():null;
        if(!source||source.sourceId!==input.letterId||
           source.publicationState!=='delivered'||source.deletedAt!==null)
          deny('letter_not_found',404);
        const ref=importedModeration.doc(hash('legacy-mail:'+input.letterId));
        const existing=await tx.get(ref),marker=existing.exists?existing.data():null;
        if(marker&&(marker.letterId!==input.letterId||
          marker.sourceSnapshotId!==snapshotId||
          !Number.isSafeInteger(marker.version)||marker.version<1))
          deny('invalid_legacy_moderation',409);
        if(input.action==='remove'&&marker?.deletedAt)
          return {removed:true,alreadyRemoved:true,version:marker.version};
        if(input.action==='restore'&&!marker?.deletedAt)
          return {restored:true,alreadyActive:true,version:marker?.version??0};
        const version=(marker?.version??0)+1,at=serverTime();
        const next={letterId:input.letterId,sourceSnapshotId:snapshotId,
          version,deletedAt:input.action==='remove'?at:null,
          removalKind:input.action==='remove'?'excluida':null,
          changedAt:at,actorUid:uid};
        if(existing.exists)tx.update(ref,next);
        else tx.create(ref,next);
        tx.create(audits.doc(hash('legacy-mail-'+input.action+':'+input.letterId+':'+version)),{
          action:input.action==='remove'?'legacy_remove':'legacy_restore',
          actorUid:uid,source:'imported',letterId:input.letterId,
          version,occurredAt:at});
        return input.action==='remove'
          ?{removed:true,alreadyRemoved:false,version,removalKind:'excluida'}
          :{restored:true,alreadyActive:false,version};
      });
    },

    /** Narrator restores anything; an author restores own cancellation
     * while the delivery week is still open. */
    async restore(idToken,input){
      const uid=await uidFromToken(idToken);
      const {letterId,expectedVersion}=lifecycleInput(input,['letterId','expectedVersion']);
      const ref=letters.doc(letterId);
      return db.runTransaction(async tx=>{
        const {actor,round,actionLimits}=await readyTransaction(tx,uid);
        writerOnly(actor);
        const v=cloudLetterOf(await tx.get(ref),letterId,round);
        if(v.deletedAt===null)
          return {restored:true,alreadyActive:true,version:v.version};
        checkVersion(v,expectedVersion);
        const ownCancel=v.removalKind==='cancelada'&&v.deletedByUid===uid&&
          authorInOpenWeek(actor,uid,v,round);
        if(actor.role!=='narrador'&&!ownCancel){
          const closedOwn=v.removalKind==='cancelada'&&v.deletedByUid===uid;
          deny(closedOwn?'mail_week_closed':'restore_not_allowed',closedOwn?409:403);
        }
        const decision=v.priorityRefunded===true&&v.priorityChargeRound===round&&v.replyToId?await prepareDecision(tx,{uid:v.senderUid,root:v.threadRootId??v.replyToId,round,target:v.replyToId,houseId:v.originHouseId,state:'prioritaria',replyId:v.id}):null;
        const charge=await adjustCancelledPriority(tx,v,round,true,actionLimits);
        commitDecision(tx,decision);
        const at=serverTime(),version=v.version+1;
        tx.update(ref,{...charge,deletedAt:null,deletedByUid:null,removalKind:null,
          restoredAt:at,restoredByUid:uid,version,updatedAt:at});
        tx.create(audits.doc(hash('mail-restore:'+letterId+':'+version)),{
          action:'restore',actorUid:uid,letterId,version,occurredAt:at});
        return {restored:true,alreadyActive:false,version};
      });
    },

    /**
     * Author edits a delivered message during its open week. The replaced
     * text is kept as an immutable version; optimistic version prevents
     * overwriting a concurrent change. Reply subjects stay derived.
     */
    async edit(idToken,input){
      const uid=await uidFromToken(idToken);
      const req=lifecycleInput(input,['letterId','expectedVersion','subject','content',
        'campaignDate','courtMemberId','courtAssignment','unitId']);
      const links=deliveryOptions({courtMemberId:req.courtMemberId,
        courtAssignment:req.courtAssignment,unitId:req.unitId},
        ()=>deny('invalid_mail_lifecycle_request',400));
      const linkEdit=['courtMemberId','courtAssignment','unitId'].some(k=>k in req);
      if(!validText(req.subject,MAX_SUBJECT_BYTES)||
         !validText(req.content,MAX_CONTENT_BYTES)||
         (req.campaignDate!==undefined&&!parseHarptosDateKey(req.campaignDate)))
        deny('invalid_mail_lifecycle_request',400);
      const subject=req.subject.trim();
      const ref=letters.doc(req.letterId);
      return db.runTransaction(async tx=>{
        const {actor,date,round}=await readyTransaction(tx,uid);
        writerOnly(actor);
        const v=cloudLetterOf(await tx.get(ref),req.letterId,round);
        if(v.deletedAt!==null)deny('letter_removed',409);
        checkVersion(v,req.expectedVersion);
        if(!authorInOpenWeek(actor,uid,v,round))
          deny(v.senderUid===uid?'mail_week_closed':'edit_not_allowed',
            v.senderUid===uid?409:403);
        if(v.replyToId!==undefined&&subject!==v.subject)
          deny('reply_subject_fixed',400);
        // Court and unit links are part of the order: only while a draft.
        if(linkEdit&&(v.publicationState!=='draft'||actor.role!=='jogador'))
          deny('links_not_allowed',400);
        const nextDate=req.campaignDate===undefined||req.campaignDate===v.campaignDate
          ?v.campaignDate
          :resolveCampaignDate(actor,req.campaignDate,date,'invalid_mail_lifecycle_request');
        const linksChanged=linkEdit&&(links.courtMemberId!==v.courtMemberId||
          links.courtAssignment!==v.courtAssignment||links.unitId!==v.unitId);
        const dateChanged=nextDate!==v.campaignDate;
        if(subject===v.subject&&req.content===v.content&&!linksChanged&&!dateChanged)
          return {edited:false,unchanged:true,version:v.version};
        if(req.content!==v.content){
          try{await verifyMediaReferences({tx,root:runtime,snapshotId,uid,
            content:req.content});}
          catch(e){if(e instanceof MediaReferenceError)
            deny(e.code,e.status);throw e;}
        }
        const at=serverTime(),version=v.version+1;
        tx.create(versions.doc(hash('mail-version:'+req.letterId+':'+v.version)),{
          letterId:req.letterId,version:v.version,subject:v.subject,
          content:v.content,campaignDate:v.campaignDate??null,
          replacedAt:at,actorUid:uid,schemaVersion:1});
        tx.update(ref,{subject,content:req.content,version,editedAt:at,updatedAt:at,
          ...(dateChanged?{campaignDate:nextDate}:{}),
          ...(linkEdit?{courtMemberId:links.courtMemberId??null,
            courtAssignment:links.courtAssignment??null,unitId:links.unitId??null}:{})});
        tx.create(audits.doc(hash('mail-edit:'+req.letterId+':'+version)),{
          action:'edit',actorUid:uid,letterId:req.letterId,version,
          contentFingerprint:hash(JSON.stringify({subject,content:req.content,campaignDate:nextDate})),
          occurredAt:at});
        return {edited:true,unchanged:false,version};
      });
    },

    /**
     * Author releases a draft: now (open round) or scheduled for a later
     * round within the same limits as a new message.
     */
    async releasePriority(idToken,input){
      const uid=await uidFromToken(idToken);
      if(!input||typeof input!=='object'||Array.isArray(input)||Object.keys(input).some(k=>!['root','target'].includes(k))||!validId(input.root)||!validId(input.target))deny('invalid_receipt_request',400);
      return db.runTransaction(async tx=>{
        const {actor,round}=await readyTransaction(tx,uid);
        if(actor.role!=='jogador')deny('access_denied',403);
        const ref=decisionRef(uid,input.root),snap=await tx.get(ref),d=snap.data();
        const prior=d?.byTarget?.[String(round)+':'+input.target]??(d?.history?.[String(round)]?.target===input.target?d.history[String(round)]:null);
        if(!snap.exists||d.uid!==uid||d.root!==input.root||!prior||prior.round!==round)deny('priority_reservation_not_found',404);
        const reservation=reservationRef(uid,round,input.target),rs=await tx.get(reservation),v=rs.data();
        if(!rs.exists||v.actorUid!==uid||v.round!==round||v.replyToId!==input.target||!['1','2'].includes(v.group))deny('priority_reservation_not_found',404);
        if(v.refunded===true)return {released:false,alreadyReleased:true};
        if(v.used!==false||prior.state!=='prioritaria'||prior.replyId||prior.activeReplies?.length)deny('priority_already_executed',409);
        const counter=priorityCounters.doc(hash('mail-priority:'+uid+':'+round+':'+v.group)),cs=await tx.get(counter),count=cs.data()?.count,reserved=cs.data()?.reserved??0;
        if(!Number.isSafeInteger(count)||count<1||!Number.isSafeInteger(reserved)||reserved<0||reserved>count)deny('invalid_priority_counter',503);
        const decision=await prepareDecision(tx,{uid,root:input.root,round,target:input.target,houseId:prior.houseId,state:'pendente'});
        tx.update(counter,{count:count-1,reserved:Math.max(0,reserved-1)});
        tx.update(reservation,{refunded:true});commitDecision(tx,decision);
        return {released:true,alreadyReleased:false};
      });
    },

    async schedule(idToken,input){
      const uid=await uidFromToken(idToken);
      const req=lifecycleInput(input,['letterId','expectedVersion','deliveryRound','actionPriority']);
      if(req.actionPriority!==undefined&&req.actionPriority!==null&&!isActionPriority(req.actionPriority))deny('invalid_mail_lifecycle_request',400);
      if(req.deliveryRound!==null&&req.deliveryRound!==undefined&&
         (!Number.isSafeInteger(req.deliveryRound)||req.deliveryRound<1))
        deny('invalid_mail_lifecycle_request',400);
      const ref=letters.doc(req.letterId);
      return db.runTransaction(async tx=>{
        const {actor,date,round,actionEconomy,actionLimits}=await readyTransaction(tx,uid);
        writerOnly(actor);
        const v=cloudLetterOf(await tx.get(ref),req.letterId,round);
        if(v.deletedAt!==null)deny('letter_removed',409);
        if(v.publicationState!=='draft')deny('not_a_draft',409);
        checkVersion(v,req.expectedVersion);
        if(!authorOfPending(actor,uid,v,round))deny('schedule_not_allowed',403);
        const planned=req.deliveryRound??v.deliveryRound??null;
        const plan=deliveryPlan(actor.role,{deliveryRound:actor.role==='jogador'&&planned!==null&&planned<round?round:planned},round);
        if(plan.error)deny(plan.error,400);
        const required=needsActionPriority(actionEconomy,actor.role,v.recipientKind);
        if(actor.role==='jogador'&&(!v.campaignDate||!sameHarptosPeriod(v.campaignDate,date)))deny('campaign_date_changed',409);
        if(required&&plan.state==='scheduled')deny('priority_requires_current_round',409);
        const origin=required?await txReadHouseDoc(tx,db,snapshotId,v.originHouseId):null;
        const charge=await preparePriorityCharge(tx,{uid,actor,round,req:{...v,draft:false,actionPriority:req.actionPriority},actionEconomy,actionLimits,house:origin?.data(),replyToId:v.replyToId??null});
        const decision=charge&&v.replyToId?await prepareDecision(tx,{uid,root:v.threadRootId??v.replyToId,round,target:v.replyToId,houseId:v.originHouseId,state:'prioritaria',replyId:v.id}):null;
        const at=serverTime(),version=v.version+1;
        commitPriorityCharge(tx,charge);
        commitDecision(tx,decision);
        tx.update(ref,{...(required?{actionPriority:'alta'}:{}),...chargeFields(charge),publicationState:plan.state,deliveryRound:plan.deliveryRound,
          deliveredAt:plan.state==='delivered'?at:null,scheduledAt:at,version,updatedAt:at});
        tx.create(audits.doc(hash('mail-schedule:'+req.letterId+':'+version)),{
          action:'schedule',actorUid:uid,letterId:req.letterId,version,
          state:plan.state,deliveryRound:plan.deliveryRound,occurredAt:at});
        return {state:plan.state,deliveryRound:plan.deliveryRound,version};
      });
    },

    /**
     * Narrator-only atomic release of scheduled letters into the currently open
     * round (e.g., move all letters scheduled for Week 4 to Week 3 immediately).
     */
    async deliverScheduled(idToken,input){
      const uid=await uidFromToken(idToken);
      if(!input||typeof input!=='object'||Array.isArray(input)||
         Object.keys(input).some(k=>k!=='letterIds')||
         !Array.isArray(input.letterIds)||input.letterIds.length===0||input.letterIds.length>100||
         input.letterIds.some(id=>typeof id!=='string'||!LETTER_HASH.test(id)))
        deny('invalid_mail_lifecycle_request',400);
      const uniqueIds=[...new Set(input.letterIds)];
      const refs=uniqueIds.map(id=>letters.doc(id));
      return db.runTransaction(async tx=>{
        const {actor,round}=await readyTransaction(tx,uid);
        if(actor.role!=='narrador')deny('access_denied',403);
        const snaps=await Promise.all(refs.map(ref=>tx.get(ref)));
        const at=serverTime();
        const deliveredIds=[];
        for(let i=0;i<uniqueIds.length;i++){
          const id=uniqueIds[i];
          const v=cloudLetterOf(snaps[i],id,round);
          if(v.deletedAt!==null||v.publicationState!=='scheduled')continue;
          const version=v.version+1;
          tx.update(refs[i],{
            publicationState:'delivered',
            deliveryRound:round,
            deliveredAt:at,
            version,
            updatedAt:at,
          });
          tx.create(audits.doc(hash('mail-deliver-scheduled:'+id+':'+version)),{
            action:'deliver_scheduled',actorUid:uid,letterId:id,version,
            fromRound:v.deliveryRound,deliveryRound:round,occurredAt:at,
          });
          deliveredIds.push(id);
        }
        return {deliveredIds,deliveryRound:round};
      });
    },

    /** Removes only the caller's own receipt: reading counts only when marked. */
    async markUnread(idToken,input){
      const uid=await uidFromToken(idToken);
      const source=input?.source;
      const letterId=input?.letterId;
      if(!input||typeof input!=='object'||Array.isArray(input)||
         Object.keys(input).some(k=>!['source','letterId','replyId'].includes(k))||
         (input.replyId!==undefined&&(source!=='imported'||!validId(input.replyId)))||!validMailIdentity(source,letterId))
        deny('invalid_receipt_request',400);
      const receipt=readReceipts.doc(mailReceiptId(uid,source,letterId));
      return db.runTransaction(async tx=>{
        const {actor,round}=await readyTransaction(tx,uid);
        await authorizeReceipt(tx,actor,round,source,letterId,canAcknowledgeMail,input.replyId);
        const previous=await tx.get(receipt);
        if(!previous.exists)return {recorded:false,alreadyUnread:true};
        const row=previous.data();
        if(row?.viewerUid!==uid||row?.source!==source||row?.letterId!==letterId)
          deny('invalid_existing_receipt',409);
        tx.delete(receipt);
        return {recorded:false,alreadyUnread:false};
      });
    },

    async markRead(idToken,input){
      const uid=await uidFromToken(idToken);
      const source=input?.source;
      const letterId=input?.letterId;
      if(!input||typeof input!=='object'||Array.isArray(input)||
         Object.keys(input).some(k=>!['source','letterId','replyId'].includes(k))||
         (input.replyId!==undefined&&(source!=='imported'||!validId(input.replyId)))||!validMailIdentity(source,letterId))
        deny('invalid_receipt_request',400);
      const receiptId=mailReceiptId(uid,source,letterId);
      const receipt=readReceipts.doc(receiptId);
      return db.runTransaction(async tx=>{
        const {actor,round}=await readyTransaction(tx,uid);
        await authorizeReceipt(tx,actor,round,source,letterId,canAcknowledgeMail,input.replyId);
        const previous=await tx.get(receipt);
        const readAt=clock();
        if(typeof readAt!=='string'||!Number.isFinite(Date.parse(readAt)))
          deny('invalid_server_clock',503);
        if(previous.exists){
          const row=previous.data();
          if(row?.viewerUid!==uid||row?.source!==source||
             row?.letterId!==letterId||typeof row?.readAt!=='string')
            deny('invalid_existing_receipt',409);
          // Fios históricos compartilham o ID da carta raiz: se chegou resposta
          // mais nova depois da leitura anterior, atualiza o horário da confirmação.
          if(source==='imported'&&readAt>row.readAt){
            tx.update(receipt,{readAt});
            return {recorded:true,alreadyRecorded:true,readAt};
          }
          return {recorded:true,alreadyRecorded:true,readAt:row.readAt};
        }
        tx.create(receipt,{
          source,letterId,viewerUid:uid,readAt,
          schemaVersion:1,
        });
        return {recorded:true,alreadyRecorded:false,readAt};
      });
    },

    async setNoAction(idToken,input){
      const uid=await uidFromToken(idToken);
      const source=input?.source;
      const letterId=input?.letterId;
      const noAction=input?.noAction;
      if(!input||typeof input!=='object'||Array.isArray(input)||
         Object.keys(input).some(k=>!['source','letterId','noAction','priorityTarget','priorityReplyId'].includes(k))||
         !validMailIdentity(source,letterId)||typeof noAction!=='boolean'||
         (input.priorityTarget!==undefined&&!validId(input.priorityTarget))||
         (input.priorityReplyId!==undefined&&(!input.priorityTarget||!validId(input.priorityReplyId))))
        deny('invalid_receipt_request',400);
      const receiptId=mailReceiptId(uid,source,letterId);
      const receipt=readReceipts.doc(receiptId);
      return db.runTransaction(async tx=>{
        const {actor,round,actionEconomy,actionLimits}=await readyTransaction(tx,uid);
        writerOnly(actor);
        await authorizeReceipt(tx,actor,round,source,letterId,canSetNoAction);
        const previous=await tx.get(receipt);
        let priorityFields={},decision=null;
        if(input.priorityTarget!==undefined){
          if(!actionEconomy||actor.role!=='jogador')deny('access_denied',403);
          const resolved=await resolveReply(tx,actor,{letterId:input.priorityTarget,replyId:input.priorityReplyId},round);
          if(resolved.threadRootId!==letterId||resolved.route.recipientKind!=='narrator')deny('reply_not_authorized',403);
          const house=await txReadHouseDoc(tx,db,snapshotId,resolved.route.originHouseId);
          const group=await priorityGroup(tx,house.data());
          if(!group)deny('mail_priority_group_unassigned',409);
          const reservation=reservationRef(uid,round,resolved.replyToId);
          const existing=await tx.get(reservation);
          decision=await prepareDecision(tx,{uid,root:letterId,round,target:resolved.replyToId,houseId:resolved.route.originHouseId,state:noAction?'negligenciada':'prioritaria'});
          if(noAction){
            if(existing.exists&&existing.data()?.used===true&&existing.data()?.refunded!==true)deny('priority_already_executed',409);
            if(existing.exists&&existing.data()?.used===false&&existing.data()?.refunded!==true){
              const ref=priorityCounters.doc(hash('mail-priority:'+uid+':'+round+':'+group));
              const counter=await tx.get(ref),used=counter.data()?.count;
              if(!Number.isSafeInteger(used)||used<1)deny('invalid_priority_counter',503);
              tx.update(ref,{count:used-1,reserved:Math.max(0,(counter.data()?.reserved??0)-1)});tx.update(reservation,{refunded:true});
            }
            priorityFields={priorityRound:null,priorityTarget:null};
          }else{
            if(!existing.exists||existing.data()?.refunded===true){
              const charge=await preparePriorityCharge(tx,{uid,actor,round,req:resolved.route,actionEconomy,actionLimits,resolvedGroup:group,reserve:true});
              commitPriorityCharge(tx,charge);
              const data={actorUid:uid,round,group,replyToId:resolved.replyToId,used:false,refunded:false};
              if(existing.exists)tx.update(reservation,data);else tx.create(reservation,data);
            }
            priorityFields={priorityRound:round,priorityTarget:resolved.replyToId};
          }
          commitDecision(tx,decision);
        }
        const now=clock();
        if(typeof now!=='string'||!Number.isFinite(Date.parse(now)))
          deny('invalid_server_clock',503);
        const noActionAt=noAction?now:null;
        if(actor.role==='jogador'&&input.priorityTarget!==undefined)priorityFields={...priorityFields,noActionRound:noAction?round:null};
        if(previous.exists){
          const row=previous.data();
          if(row?.viewerUid!==uid||row?.source!==source||
             row?.letterId!==letterId||typeof row?.readAt!=='string')
            deny('invalid_existing_receipt',409);
          const readAt=noAction&&now>row.readAt?now:row.readAt;
          tx.update(receipt,{readAt,noActionAt,...priorityFields});
          return {noAction,noActionAt,readAt};
        }
        tx.create(receipt,{
          source,letterId,viewerUid:uid,readAt:now,noActionAt,...priorityFields,
          schemaVersion:1,
        });
        return {noAction,noActionAt,readAt:now};
      });
    },

    /**
     * Full multi-recipient atomic delivery. Auth, every target House, each
     * idempotency document and the per-round quota are read before any write.
     * Retrying an already-complete batch never duplicates a recipient.
     */
    async sendBatch(idToken,input){
      const uid=await uidFromToken(idToken);
      if(!Array.isArray(input)||input.length<2||input.length>20)
        deny('invalid_mail_batch',400);
      const requests=input.map(validateRequest);
      const first=requests[0];
      const targets=new Set(),keys=new Set();
      for(const req of requests){
        const target=req.recipientKind+':'+(req.recipientHouseId??'narrator');
        const sameOptions=OPTION_KEYS.every(k=>req[k]===first[k]);
        if(keys.has(req.requestKey)||targets.has(target)||!sameOptions||
           req.originHouseId!==first.originHouseId||
           req.subject!==first.subject||req.content!==first.content||
           req.expectedCampaignDate!==first.expectedCampaignDate)
          deny('invalid_mail_batch',400);
        keys.add(req.requestKey);targets.add(target);
      }
      return db.runTransaction(async tx=>{
        const {actor,date,round}=await readyTransaction(tx,uid);
        const effectiveDate=resolveCampaignDate(actor,first.expectedCampaignDate,date);
        writerOnly(actor);
        if(actor.role==='narrador'){
          if(first.originHouseId!==null||
             requests.some(req=>req.recipientKind!=='house'))
            deny('recipient_not_allowed');
        }else if(!actor.editHouses.includes(first.originHouseId)){
          deny('origin_house_not_authorized');
        }
        checkRoleOptions(actor,first);
        if(requests.some(req=>req.recipientKind!=='house'))deny('invalid_mail_batch',400);
        const plan=deliveryPlan(actor.role,first,round);
        if(plan.error)deny(plan.error,400);
        const houseIds=[...new Set(requests.flatMap(req=>[
          req.originHouseId,req.recipientKind==='house'?req.recipientHouseId:null,
        ]).filter(Boolean))];
        const ids=requests.map(req=>hash('cloud-mail:'+uid+':'+req.requestKey));
        const mailRefs=ids.map(id=>letters.doc(id));
        const limitRef=limits.doc(hash('mail-count:'+uid+':'+round));
        const [houses,existing,counter]=await Promise.all([
          Promise.all(houseIds.map(h=>txReadHouseDoc(tx,db,snapshotId,h))),
          Promise.all(mailRefs.map(ref=>tx.get(ref))),
          tx.get(limitRef),
        ]);
        if(houses.some((doc,i)=>!doc.exists||doc.data()?.active!==true||
           doc.data()?.season!==2||doc.data()?.sourceId!==houseIds[i]))
          deny('house_unavailable',404);
        const fingerprints=requests.map(req=>hash(JSON.stringify(req)));
        const countExisting=existing.filter(d=>d.exists).length;
        if(countExisting!==0&&countExisting!==requests.length)
          deny('batch_partial_exists',409);
        if(countExisting===requests.length){
          if(existing.some((doc,i)=>doc.data()?.id!==ids[i]||
             doc.data()?.senderUid!==uid||
             doc.data()?.requestFingerprint!==fingerprints[i]))
            deny('request_key_conflict',409);
          return {ids,duplicate:true,state:existing[0].data().publicationState,
            deliveryRound:existing[0].data().deliveryRound};
        }
        for(const req of requests){
          try{await verifyMediaReferences({tx,root:runtime,snapshotId,uid,
            content:req.content});}
          catch(e){if(e instanceof MediaReferenceError)
            deny(e.code,e.status);throw e;}
        }
        const count=counter.exists?counter.data()?.count:0;
        if(!Number.isSafeInteger(count)||count<0||
           count+requests.length>MAX_MAIL_PER_ROUND)
          deny('mail_round_limit',429);
        const timestamp=clock();
        if(typeof timestamp!=='string'||!Number.isFinite(Date.parse(timestamp)))
          deny('invalid_server_clock',503);
        // All Firestore reads above; only writes below.
        requests.forEach((req,i)=>{
          const id=ids[i],requestFingerprint=fingerprints[i];
          tx.create(mailRefs[i],{
            id,source:'firebase-cloud',sourceSnapshotId:snapshotId,
            requestKey:req.requestKey,requestFingerprint,
            senderUid:uid,senderPlayerId:actor.playerId,
            senderName:actor.role==='narrador'?'Narrador':'Jogador',
            originHouseId:req.originHouseId,recipientKind:req.recipientKind,
            recipientHouseId:req.recipientKind==='house'?req.recipientHouseId:null,
            recipientPlayerId:null,subject:req.subject,content:req.content,
            ...storedOptions({...req,actionPriority:undefined}),
            createdAt:timestamp,deliveredAt:plan.state==='delivered'?timestamp:null,
            campaignDate:effectiveDate,creationRound:round,deliveryRound:plan.deliveryRound,
            publicationState:plan.state,deletedAt:null,version:1,
            batchKey:first.requestKey,
          });
          tx.create(audits.doc(id),{
            action:'send',actorUid:uid,letterId:id,requestFingerprint,
            occurredAt:timestamp,batchKey:first.requestKey,
          });
        });
        if(counter.exists)tx.update(limitRef,{count:count+requests.length});
        else tx.create(limitRef,{count:requests.length,round,actorUid:uid});
        return {ids,duplicate:false,state:plan.state,deliveryRound:plan.deliveryRound};
      });
    },

    // Only the workspace server may supply approved source rows. No browser
    // text, audience, or round is trusted. Copies are independent roots.
    async backfillGeneral(idToken,{houseId,sources}){
      const uid=await uidFromToken(idToken);
      if(!validId(houseId)||!Array.isArray(sources)||!sources.length||sources.length>40)
        deny('invalid_mail_request',400);
      return db.runTransaction(async tx=>{
        const {actor,round}=await readyTransaction(tx,uid);
        if(actor.role!=='narrador')deny('access_denied',403);
        const house=await txReadHouseDoc(tx,db,snapshotId,houseId);
        if(!house.exists||house.data()?.active!==true||house.data()?.season!==2||house.data()?.sourceId!==houseId)
          deny('house_unavailable',404);
        const norm=s=>s.normalize('NFC').trim().toLocaleLowerCase('pt-BR').replace(/\s+/g,' ');
        const prepared=[],seen=new Set();
        for(const {row,week,date} of sources){
          if(!row||!validId(row.id)||row.letter_kind!=='geral'||row.origin_house_id!==null||
             row.recipient_player_id!==null||row.deleted_at!==null||row.publication_state!=='delivered'||
             row.reply_to_id||!validText(row.subject,MAX_SUBJECT_BYTES)||!validText(row.content,MAX_CONTENT_BYTES)||
             !Number.isSafeInteger(week)||week<1||week>round||
             week!==(row.delivery_week??row.letter_number)||!parseHarptosDateKey(date))
            deny('invalid_mail_request',400);
          if(row.source==='firebase-cloud'){
            const source=await tx.get(letters.doc(row.id));
            const v=source.exists?effectiveCloudMail(source.data(),round):null;
            if(!v||v.sourceSnapshotId!==snapshotId||v.deletedAt!==null||v.publicationState!=='delivered'||
               v.originHouseId!==null||!v.batchKey||v.replyToId||v.subject!==row.subject||
               v.content!==row.content||v.deliveryRound!==week||v.version!==(row.version??1))
              deny('letter_version_conflict',409);
          }else{
            const mod=await tx.get(importedModeration.doc(hash('legacy-mail:'+row.id)));
            if(mod.exists&&mod.data()?.deletedAt!==null)deny('letter_version_conflict',409);
          }
          const key=hash(JSON.stringify(['general-backfill',houseId,norm(row.subject),week]));
          if(seen.has(key))deny('invalid_mail_request',400);
          seen.add(key);
          const ref=letters.doc(key),old=await tx.get(ref);
          if(old.exists){
            const v=old.data();
            if(v.recipientHouseId!==houseId||v.deliveryRound!==week||norm(v.subject)!==norm(row.subject)||
               v.deletedAt!==null)deny('request_key_conflict',409);
            continue;
          }
          try{await verifyMediaReferences({tx,root:runtime,snapshotId,uid,content:row.content});}
          catch(e){if(e instanceof MediaReferenceError)deny(e.code,e.status);throw e;}
          prepared.push({row,week,date,key,ref});
        }
        const at=serverTime();
        for(const {row,week,date,key,ref} of prepared){
          const signature=typeof row.sender_name==='string'&&row.sender_name.trim()&&
             Buffer.byteLength(row.sender_name,'utf8')<=120?{signedBy:row.sender_name.trim()}:{};
          tx.create(ref,{id:key,source:'firebase-cloud',sourceSnapshotId:snapshotId,
            requestKey:key,requestFingerprint:key,batchKey:key,senderUid:uid,senderPlayerId:null,
            senderName:'Narrador',...signature,originHouseId:null,recipientKind:'house',
            recipientHouseId:houseId,recipientPlayerId:null,subject:row.subject,content:row.content,
            createdAt:at,deliveredAt:at,campaignDate:date,creationRound:week,deliveryRound:week,
            publicationState:'delivered',deletedAt:null,version:1,backfillSourceId:row.id});
          tx.create(audits.doc(key),{action:'general_backfill',actorUid:uid,letterId:key,
            sourceLetterId:row.id,recipientHouseId:houseId,deliveryRound:week,campaignDate:date,occurredAt:at});
        }
        return {sent:prepared.length,already:sources.length-prepared.length,ids:prepared.map(p=>p.key)};
      });
    },

    async send(idToken,input){
      const uid=await uidFromToken(idToken);
      const req=validateRequest(input);
      if(req.recipientKind==='narrator'&&req.originHouseId===null)
        deny('invalid_origin_house',400);
      return db.runTransaction(async tx=>{
        const {actor,date,round,actionEconomy,actionLimits}=await readyTransaction(tx,uid);
        return persist(tx,{uid,actor,date,round,req,actionEconomy,actionLimits});
      });
    },

    async reply(idToken,input){
      const uid=await uidFromToken(idToken);
      if(!input||typeof input!=='object'||Array.isArray(input)||
         Object.keys(input).some(k=>!['requestKey','letterId','replyId','content','expectedCampaignDate','draft','signedBy','deliveryRound','actionPriority'].includes(k))||
         (input.expectedCampaignDate!==undefined&&
          (typeof input.expectedCampaignDate!=='string'||
           !/^\d{4}-(?:\d{2}-\d{2}|F-[a-z-]+)$/.test(input.expectedCampaignDate)))||
         (input.deliveryRound!==undefined&&
          (!Number.isSafeInteger(input.deliveryRound)||input.deliveryRound<1))||
         !validId(input.letterId)||
      (input.replyId!==undefined&&!validId(input.replyId))||
         typeof input.requestKey!=='string'||!REQUEST_KEY.test(input.requestKey)||
         !validText(input.content,MAX_CONTENT_BYTES))
        deny('invalid_reply_request',400);
      return db.runTransaction(async tx=>{
        const {actor,date,round,actionEconomy,actionLimits}=await readyTransaction(tx,uid);
        writerOnly(actor);
        const effectiveDate=resolveCampaignDate(actor,input.expectedCampaignDate,date,'invalid_reply_request');
        const {parent,route,replyToId,threadRootId}=
          await resolveReply(tx,actor,input,round);
        // Subject and delivery address come solely from the original letter.
        const base=parent.subject;
        const prefix=/^Re:\s/i.test(base)?'':'Re: ';
        const chars=Array.from(base);
        while(chars.length&&Buffer.byteLength(prefix+chars.join(''),'utf8')>
              MAX_SUBJECT_BYTES)chars.pop();
        const req=validateRequest({
          requestKey:input.requestKey,...route,
          subject:prefix+chars.join(''),content:input.content,
          ...(input.draft!==undefined?{draft:input.draft}:{}),
          ...(input.signedBy!==undefined?{signedBy:input.signedBy}:{}),
          ...(input.deliveryRound!==undefined?{deliveryRound:input.deliveryRound}:{}),
          ...(input.actionPriority!==undefined?{actionPriority:input.actionPriority}:{}),
          expectedCampaignDate:effectiveDate,
        });
        return persist(tx,{uid,actor,date,round,req,replyToId,threadRootId,actionEconomy,actionLimits});
      });
    },
  };
}

