import {HEX64 as SHA} from './validators.mjs';
import {validateEditorialContent} from './cloud-editorial-content.mjs';
import {validateHistoricalDraft,historicalDraftId} from './cloud-newspaper-legacy-draft.mjs';
import {deletedNewspaperIds,deletedEditionDocId} from './newspaper-deleted.mjs';
import {commissionIdsOf} from './newspaper-core.mjs';
import {effectiveCloudCalendar} from './cloud-operational-calendar.mjs';
import {currentAccountAccess,chooseCurrentAccountAccess} from './operational-account-access.mjs';
import {runtimeApprovalEnabled} from './runtime-approval-policy.mjs';
/**
 * Firebase Cloud-only newspaper publishing. Preserves imported editions.
 *
 * Approval requires server flag + reconciled stage roots + a separately
 * approved mutable runtime. No user endpoint provisions an approval flag.
 */
import {createHash} from 'node:crypto';
import {validateHarptosDate,harptosKey} from './stage-temporal-emulator.mjs';

const ID=/^[^/\u0000-\u001f]{1,128}$/;
const KEY=/^[a-zA-Z0-9_-]{8,128}$/;
const validId=value=>typeof value==='string'&&ID.test(value);
const digest=s=>createHash('sha256').update(s).digest('hex');
const deny=(code,status=403)=>{throw new CloudNewspaperError(code,status);};
const number=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
const requiredText=(s,max)=>typeof s==='string'&&s.trim().length>0&&
  Buffer.byteLength(s,'utf8')<=max;
const optionalText=(s,max)=>typeof s==='string'&&
  Buffer.byteLength(s,'utf8')<=max;

export class CloudNewspaperError extends Error{
  constructor(code,status=403){super(code);this.name='CloudNewspaperError';
    this.code=code;this.status=status;}
}

function validateInput(input){
  if(!input||typeof input!=='object'||Array.isArray(input)||
     Object.keys(input).some(k=>!['action','requestKey','title','subtitle','article'].includes(k))||
     input.action!=='publish'||typeof input.requestKey!=='string'||
     !KEY.test(input.requestKey)||!requiredText(input.title,180)||
     !optionalText(input.subtitle,280)||!requiredText(input.article,12000))
    deny('invalid_newspaper_request',400);
  return {requestKey:input.requestKey,title:input.title.trim(),
    subtitle:input.subtitle.trim(),article:input.article};
}
function authorized(uid,scope){
  if(!scope||scope.userId!==uid||scope.active!==true||
     scope.requirePasswordChange!==false||
     (scope.profile!=='editor'&&scope.profile!=='narrador')||
     scope.admin!==(scope.profile==='narrador')||
     !Array.isArray(scope.memberHouseIds)||scope.memberHouseIds.length!==0||
     !Array.isArray(scope.editHouseIds)||scope.editHouseIds.length!==0)
    deny('editor_not_authorized',403);
}
function readyRoots(roots){
  if(roots.some(doc=>!doc.exists||doc.data()?.status!=='complete'||
      doc.data()?.private!==true))deny('migration_stage_not_ready',503);
}
function readyRuntime(v,snapshot,calendar){
  if(!v||v.status!=='active'||v.private!==true||
     v.sourceSnapshotId!==snapshot||v.sourceSnapshotReconciled!==true||
     v.applicationEnabled!==true||!runtimeApprovalEnabled(v,'newspaperWriteApproved')||
     v.newspaperSequenceReconciled!==true||
     !number(v.newspaperImportedMaxEditionNo,0,99999999)||
     !number(v.nextNewspaperEditionNo,1,99999999)||
     // Imported drafts may use historical numbers now issued by new Cloud
     // publications; only the issued sequence is authoritative.
     v.calendarVersion!==calendar.version)
    deny('newspaper_runtime_not_approved',503);
}
function calendarKey(calendar){
  if(!number(calendar?.version,1,2147483647)||
     !validateHarptosDate(calendar.year,calendar.month,
       calendar.day,calendar.festival??null))
    deny('calendar_unavailable',503);
  return harptosKey(calendar.year,calendar.month,calendar.day,
    calendar.festival??null);
}

export function createFirebaseCloudNewspaper({
  db,auth,snapshotId,projectId,enabled=false,env=process.env,
  clock=()=>new Date().toISOString(),
}){
  if(enabled!==true||projectId!=='cormyr'||!SHA.test(snapshotId??'')||
     env.FIRESTORE_EMULATOR_HOST||env.FIREBASE_AUTH_EMULATOR_HOST||
     typeof db?.runTransaction!=='function'||
     typeof auth?.verifyIdToken!=='function'||typeof auth?.getUser!=='function')
    deny('cloud_newspaper_disabled',503);
  const domain=db.collection('migrationDomainStage').doc(snapshotId);
  const roots=[
    domain,db.collection('migrationAuthStage').doc(snapshotId),
    db.collection('migrationTimeEngineStage').doc(snapshotId),
    db.collection('migrationNewspaperRuntimeStage').doc(snapshotId),
  ];
  const calendar=roots[2].collection('calendar').doc('current');
  const runtime=db.collection('campaignCloudRuntime').doc(snapshotId);
  const editions=runtime.collection('publishedNewspapers');
  const historicalDrafts=runtime.collection('newspaperHistoricalDrafts');
  const historicalSource=roots[3].collection('editions');
  const audits=runtime.collection('newspaperAudits');
  const readReceipts=runtime.collection('newspaperReadReceipts');
  async function actorId(token){
    if(typeof token!=='string'||token.length<10||token.length>10000)
      deny('authentication_required',401);
    let identity,user;
    try{
      identity=await auth.verifyIdToken(token,true);
      if(typeof identity?.uid!=='string'||!ID.test(identity.uid))
        deny('authentication_required',401);
      user=await auth.getUser(identity.uid);
    }catch{deny('authentication_required',401);}
    if(user?.uid!==identity.uid||user.disabled===true)
      deny('authentication_required',401);
    return identity.uid;
  }
  /** Hub Temporal V2.1: com "uma edição por semana" ligado no Hub, só uma
   * edição nova por semana aberta; desligado, só registra a semana. */
  const roundOf=config=>Number.isSafeInteger(config?.openRound)&&config.openRound>0?config.openRound:null;
  function weeklyEditionGate(config){
    const round=roundOf(config);
    if(config?.newspaperOneEditionPerWeek===true&&round!==null&&
       config.newspaperLastPublishedRound===round)deny('weekly_edition_limit',409);
  }
  const publishedRoundOf=config=>roundOf(config)===null?{}:{publishedRound:roundOf(config)};
  const lastPublishedRoundOf=config=>roundOf(config)===null?{}:{newspaperLastPublishedRound:roundOf(config)};
  /**
   * The official sequence counts issued publications, never drafts or deleted
   * drafts. Rebuild from both immutable imported issues and operational issues
   * in the SAME Firestore transaction as publication. This also reconciles a
   * stale nextNewspaperEditionNo inflated by earlier draft creation.
   */
  async function nextOfficialEditionNo(tx,config){
    const [imported,operational]=await Promise.all([
      tx.get(historicalSource.limit(501)),tx.get(editions.limit(501)),
    ]);
    if(imported.docs.length>500||operational.docs.length>500)
      deny('edition_sequence_requires_pagination',503);
    if(imported.docs.length===0&&config.newspaperImportedMaxEditionNo>0)
      deny('edition_archive_unavailable',503);
    let last=0;
    for(const [docs,source] of [[imported.docs,true],[operational.docs,false]]){
      for(const entry of docs){
        const v=entry.data();
        if(!v||!number(v.editionNo,1,99999998)||
           (source?typeof v.id!=='string':
             (v.source!=='firebase-cloud'||v.sourceSnapshotId!==snapshotId)))
          deny('edition_sequence_unverified',503);
        if(typeof v.publishedAt==='string'||
           ['published','archived'].includes(v.state))
          last=Math.max(last,v.editionNo);
      }
    }
    return last+1;
  }
  async function readApproval(uid,tx){
    const docs=await Promise.all([
      ...roots.map(ref=>tx.get(ref)),tx.get(calendar),
      tx.get(domain.collection('access').doc(uid)),
       tx.get(runtime.collection('accountAccess').doc(uid)),tx.get(runtime),
    ]);
    readyRoots(docs.slice(0,4));
    const cal=effectiveCloudCalendar(docs[4]?.data(),docs[7]?.data(),snapshotId);
    const date=calendarKey(cal);
    authorized(uid,chooseCurrentAccountAccess(uid,docs[5]?.data(),
       docs[6].exists?docs[6].data():null,docs[7]?.data()));
    readyRuntime(docs[7]?.data(),snapshotId,cal);
    return {calendarDate:date,config:docs[7].data()};
  }
  const receiptId=(uid,editionId)=>digest('newspaper-read:'+uid+':'+editionId);
  function readerScope(uid,scope){
    if(!scope||scope.userId!==uid||scope.active!==true||
       scope.requirePasswordChange!==false||
       !['jogador','narrador','editor'].includes(scope.profile)||
       scope.admin!==(scope.profile==='narrador')||
       !Array.isArray(scope.memberHouseIds)||
       !Array.isArray(scope.editHouseIds)||
       scope.memberHouseIds.some(x=>!validId(x))||
       scope.editHouseIds.some(x=>!validId(x))||
       (scope.profile==='jogador'&&
        (!validId(scope.playerId)||scope.memberHouseIds.length===0))||
       (scope.profile==='editor'&&
        (scope.memberHouseIds.length!==0||scope.editHouseIds.length!==0)))
      deny('reader_not_authorized',403);
  }
  function verifiedPaper(row,id,cloudId){
    if(!row||row.id!==id||
       !['published','archived'].includes(row.state)||
       typeof row.publishedAt!=='string'||row.cancelledAt!=null||
       (cloudId&&(row.source!=='firebase-cloud'||
         row.sourceSnapshotId!==snapshotId)))
      deny('edition_unavailable',404);
    const version=cloudId?row.version:row.publicationRevision;
    if(!number(version,0,2147483646))
      deny('edition_integrity_unverified',503);
    return version;
  }
  async function readerTransaction(tx,uid,id,receiptRef){
    const cloudId=id.startsWith('cloud-');
    const target=cloudId?editions.doc(id):
      roots[3].collection('editions').doc(id);
    const [stageDocs,cal,scope,overlay,live,paper,receipt]=await Promise.all([
      Promise.all(roots.map(ref=>tx.get(ref))),tx.get(calendar),
      tx.get(domain.collection('access').doc(uid)),
      tx.get(runtime.collection('accountAccess').doc(uid)),tx.get(runtime),
      tx.get(target),tx.get(receiptRef),
    ]);
    readyRoots(stageDocs);
    readerScope(uid,chooseCurrentAccountAccess(uid,scope.data(),
       overlay.exists?overlay.data():null,live.data()));
    const effective=effectiveCloudCalendar(cal.data(),live.data(),snapshotId);
    calendarKey(effective);
    readyRuntime(live.data(),snapshotId,effective);
    if(!paper.exists)deny('edition_unavailable',404);
    return {version:verifiedPaper(paper.data(),id,cloudId),receipt};
  }
  const editorialView=v=>({
    id:v.id,editionNo:v.editionNo,title:v.title,subtitle:v.subtitle??'',
    blocks:v.blocks,pdfPath:v.pdfPath??null,publishOn:v.publishOn??null,version:v.version,state:v.state,
    ...(v.template?{template:v.template}:{}),
    ...(v.font_style?{font_style:v.font_style}:{}),
    campaignDate:v.campaignDate,publishedAt:v.publishedAt,
    // Lets the editor reopen the draft actually worked on last after a reload.
    updatedAt:typeof v.updatedAt==='string'?v.updatedAt:null,
  });
  return {
    async listReaderReceipts(token){
      const uid=await actorId(token);
      const [scope,...rootDocs]=await Promise.all([
        currentAccountAccess(db,snapshotId,uid),
        ...roots.map(ref=>ref.get()),calendar.get(),runtime.get(),
      ]);
      readerScope(uid,scope);
      readyRoots(rootDocs.slice(0,4));
      const effective=effectiveCloudCalendar(rootDocs[4].data(),
        rootDocs[5].data(),snapshotId);
      calendarKey(effective);
      readyRuntime(rootDocs[5].data(),snapshotId,effective);
      const result=await readReceipts.where('viewerUid','==',uid).limit(501).get();
      if(!Array.isArray(result.docs)||result.docs.length>500)
        deny('newspaper_receipts_too_large',503);
      return {items:result.docs.map(d=>{
        const v=d.data();
        if(!v||v.viewerUid!==uid||!validId(v.editionId)||
           d.id!==receiptId(uid,v.editionId)||
           !number(v.readVersion,0,2147483646)||
           typeof v.readAt!=='string'||!Number.isFinite(Date.parse(v.readAt)))
          deny('newspaper_receipt_unverified',503);
        return {newspaper_id:v.editionId,user_id:uid,
          read_version:v.readVersion,read_at:v.readAt};
      })};
    },
    async markReader(token,input){
      const uid=await actorId(token);
      if(!input||typeof input!=='object'||Array.isArray(input)||
         Object.keys(input).some(k=>!['action','id'].includes(k))||
         !['markRead','markUnread'].includes(input.action)||
         !validId(input.id))
        deny('invalid_receipt_request',400);
      const id=input.id;
      const receiptRef=readReceipts.doc(receiptId(uid,id));
      return db.runTransaction(async tx=>{
        const {version,receipt}=await readerTransaction(tx,uid,id,receiptRef);
        const old=receipt.data();
        if(receipt.exists&&
           (old?.viewerUid!==uid||old.editionId!==id||
            !number(old.readVersion,0,2147483646)))
          deny('invalid_existing_receipt',409);
        if(input.action==='markUnread'){
          if(receipt.exists)tx.delete(receiptRef);
          return {recorded:false,alreadyRecorded:!receipt.exists};
        }
        if(receipt.exists&&old.readVersion>=version)
          return {recorded:true,alreadyRecorded:true};
        const now=clock();
        if(typeof now!=='string'||!Number.isFinite(Date.parse(now)))
          deny('invalid_server_clock',503);
        const next={viewerUid:uid,editionId:id,readVersion:version,readAt:now};
        if(receipt.exists)tx.update(receiptRef,next);
        else tx.create(receiptRef,next);
        return {recorded:true,alreadyRecorded:false};
      });
    },

    /**
     * Operational edits of legacy draft editions. These do not change the
     * immutable import, publication status, edition number or public reader.
     */
    async listHistoricalDrafts(token){
      const uid=await actorId(token);
      return db.runTransaction(async tx=>{
        await readApproval(uid,tx);
        const snap=await tx.get(historicalDrafts.limit(101));
        if(snap.docs.length>100)deny('historical_drafts_too_many',503);
        const items=snap.docs.map(d=>d.data());
        if(items.some(v=>!v||v.sourceSnapshotId!==snapshotId||
          !historicalDraftId(v.id)||v.state!=='draft'||
          !number(v.version,1,2147483646)||!number(v.sourceVersion,1,2147483646)||
          !number(v.editionNo,1,99999999)||!Array.isArray(v.blocks)))
          deny('historical_draft_corrupt',503);
        return {items:items.map(v=>({id:v.id,editionNo:v.editionNo,
          title:v.title,subtitle:v.subtitle,template:v.template,
          font_style:v.font_style,blocks:v.blocks,version:v.version,
          sourceVersion:v.sourceVersion,state:'draft',
          campaignDate:v.campaignDate,
          updatedAt:typeof v.updatedAt==='string'?v.updatedAt:null}))};
      });
    },
    async saveHistoricalDraft(token,input){
      const uid=await actorId(token);
      if(!input||typeof input!=='object'||Array.isArray(input)||
         Object.keys(input).some(k=>!['action','id','requestKey','expectedVersion','content'].includes(k))||
         input.action!=='saveHistoricalDraft'||!historicalDraftId(input.id)||
         typeof input.requestKey!=='string'||!KEY.test(input.requestKey)||
         !number(input.expectedVersion,1,2147483646))
        deny('invalid_historical_draft_request',400);
      const id=input.id,ref=historicalDrafts.doc(id),
        stage=historicalSource.doc(id),
        audit=audits.doc('historical-'+digest(uid+':'+input.requestKey));
      const fingerprint=digest(JSON.stringify(input));
      return db.runTransaction(async tx=>{
        await readApproval(uid,tx);
        const [sourceDoc,oldDoc,auditDoc]=await Promise.all([
          tx.get(stage),tx.get(ref),tx.get(audit),
        ]);
        const source=sourceDoc.data();
        if(!sourceDoc.exists||source?.id!==id||source.state!=='draft')
          deny('historical_draft_unavailable',409);
        let content;
        try{content=validateHistoricalDraft(source,input.content);}
        catch{deny('invalid_historical_draft_content',400);}
        if(auditDoc.exists){
          const prior=auditDoc.data();
          if(prior?.actorUid!==uid||prior.fingerprint!==fingerprint)
            deny('historical_request_key_conflict',409);
          return {...prior.after,duplicate:true};
        }
        const old=oldDoc.data();
        if(oldDoc.exists&&(
          old?.sourceSnapshotId!==snapshotId||old.id!==id||
          old.sourceVersion!==source.version||old.editionNo!==source.editionNo||
          old.state!=='draft'))deny('historical_draft_conflict',409);
        if((oldDoc.exists?old.version:source.version)!==input.expectedVersion)
          deny('historical_draft_version_conflict',409);
        const now=clock();
        if(typeof now!=='string'||!Number.isFinite(Date.parse(now)))
          deny('invalid_server_clock',503);
        const after={...content,id,sourceSnapshotId:snapshotId,
          sourceVersion:source.version,editionNo:source.editionNo,
          state:'draft',version:input.expectedVersion+1,
          publishedAt:null,updatedBy:uid,updatedAt:now};
        if(oldDoc.exists)tx.update(ref,after);else tx.create(ref,after);
        tx.create(audit,{action:'save_historical_draft',actorUid:uid,
          occurredAt:now,editionId:id,fingerprint,
          before:old??null,after});
        return {...after,duplicate:false};
      });
    },

    async listEditorial(token){
      const uid=await actorId(token);
      return db.runTransaction(async tx=>{
        const {config}=await readApproval(uid,tx);
        const [docs,nextOfficial]=await Promise.all([
          tx.get(editions.limit(101)),nextOfficialEditionNo(tx,config),
        ]);
        if(docs.docs.length>100)deny('editorial_response_too_large',503);
        const removed=await deletedNewspaperIds(db,snapshotId);
        return {nextOfficialEditionNo:nextOfficial,items:docs.docs.map(d=>d.data()).filter(v=>
          v?.source==='firebase-cloud'&&v.sourceSnapshotId===snapshotId&&!removed.has(v.id))
          .sort((a,b)=>b.editionNo-a.editionNo)
          .map(v=>({id:v.id,editionNo:v.editionNo,title:v.title,state:v.state,version:v.version}))};
      });
    },
    async getEditorial(token,input){
      const uid=await actorId(token);
      if(!input||Object.keys(input).some(k=>!['action','id'].includes(k))||
         input.action!=='getEditorial'||typeof input.id!=='string'||
         !/^cloud-[a-f0-9]{64}$/.test(input.id))deny('invalid_editorial_request',400);
      return db.runTransaction(async tx=>{
        await readApproval(uid,tx);
        const doc=await tx.get(editions.doc(input.id)),v=doc.data();
        if(!doc.exists||v?.source!=='firebase-cloud'||v.sourceSnapshotId!==snapshotId)
          deny('edition_unavailable',404);
        return editorialView(v);
      });
    },
    /**
     * Publish a reviewed historical working copy as a NEW Cloud edition.
     * The imported numbered source, files and audit trail remain immutable.
     * Concurrent retries of the same source may not create multiple issues.
     */
    async publishHistoricalDraft(token,input){
      const uid=await actorId(token);
      if(!input||typeof input!=='object'||Array.isArray(input)||
         Object.keys(input).some(k=>!['action','id','requestKey','expectedVersion','content'].includes(k))||
         input.action!=='publishHistoricalDraft'||!historicalDraftId(input.id)||
         typeof input.requestKey!=='string'||!KEY.test(input.requestKey)||
         !number(input.expectedVersion,1,2147483646))
       deny('invalid_historical_publish_request',400);
      const sourceRef=historicalSource.doc(input.id);
      const workingRef=historicalDrafts.doc(input.id);
      const id='cloud-'+digest('publish-historical:'+snapshotId+':'+input.id);
      const ref=editions.doc(id);
      const audit=audits.doc('historical-publish-'+digest(input.id));
      return db.runTransaction(async tx=>{
       const {calendarDate,config}=await readApproval(uid,tx);
       const tombstone=runtime.collection('newspaperDeletedEditions').doc(deletedEditionDocId(input.id));
       const [sourceDoc,draftDoc,publishedDoc,auditDoc,deletedDoc]=await Promise.all([
        tx.get(sourceRef),tx.get(workingRef),tx.get(ref),tx.get(audit),tx.get(tombstone),
       ]);
       const source=sourceDoc.data(),draft=draftDoc.exists?draftDoc.data():source;
       if(deletedDoc.exists&&deletedDoc.data()?.deleted===true)
        deny('historical_draft_deleted',409);
       if(!sourceDoc.exists||source?.id!==input.id||source.state!=='draft'||
          !Array.isArray(source.blocks)||!draft||draft.id!==input.id||
          draft.state!=='draft'||!Array.isArray(draft.blocks)||
          (draftDoc.exists&&(draft.sourceSnapshotId!==snapshotId||
            draft.sourceVersion!==source.version))||
          draft.version!==input.expectedVersion)
        deny('historical_draft_conflict',409);
       if(publishedDoc.exists){
        const existing=publishedDoc.data();
        if(existing?.sourceHistoricId!==input.id||
           existing.sourceSnapshotId!==snapshotId)deny('historical_publish_conflict',409);
        return {...editorialView(existing),duplicate:true};
       }
       if(auditDoc.exists)deny('historical_publish_conflict',409);
       // The draft was validated against imported source on its last save;
       // recheck its exact image provenance before public circulation.
       // The current editor canvas may be newer than the last autosave.
       // Validate its exact content inside this same publishing transaction,
       // without modifying the imported historical record or staging state.
       const requestedContent=Object.hasOwn(input,'content')?input.content:{
        title:draft.title,subtitle:draft.subtitle,
        template:draft.template,font_style:draft.font_style,
        blocks:draft.blocks,campaignDate:draft.campaignDate,
       };
       let approved;
       try{approved=validateHistoricalDraft(source,requestedContent);}
       catch{deny('historical_draft_invalid',400);}
       if(!approved.blocks.some(b=>b.type==='article'||b.type==='headline'||b.imagePath||b.imageSrc))
        deny('historical_draft_incomplete',400);
       if(commissionIdsOf(approved.blocks).length)
        deny('historical_commissions_require_reconciliation',409);
       if(draft.pdfPath&&draft.pdfPath!==source.pdfPath)
        deny('historical_pdf_requires_reconciliation',409);
       if(approved.blocks.some(b=>b.type==='image'&&!b.imagePath&&!b.imageSrc))
        deny('historical_image_missing',409);
       weeklyEditionGate(config);
       const officialNo=await nextOfficialEditionNo(tx,config);
       const now=clock();
       if(typeof now!=='string'||!Number.isFinite(Date.parse(now)))
        deny('invalid_server_clock',503);
       const next={
        ...approved,
        ...(source.pdfPath?{pdfPath:source.pdfPath}:{}),
        id,editionNo:officialNo,
        source:'firebase-cloud',sourceHistoricId:input.id,
        sourceSnapshotId:snapshotId,sourceHistoricVersion:source.version,
        state:'published',version:1,campaignDate:calendarDate,
        publishedAt:now,cancelledAt:null,createdBy:uid,
        updatedBy:uid,updatedAt:now,...publishedRoundOf(config),
       };
       tx.create(ref,next);
       tx.create(audit,{action:'publish_historical_draft',editionId:id,
        historicalEditionId:input.id,actorUid:uid,occurredAt:now,
        before:null,after:next});
       tx.update(runtime,{nextNewspaperEditionNo:officialNo+1,
        ...lastPublishedRoundOf(config)});
       return {...editorialView(next),duplicate:false};
      });
    },
    /** Revision history is projected from write audits, never a mutable import. */
    async listRevisions(token,input){
      const uid=await actorId(token);
      if(!input||Object.keys(input).some(k=>!['action','id'].includes(k))||
         input.action!=='listRevisions'||typeof input.id!=='string'||
         !validId(input.id))deny('invalid_revision_request',400);
      return db.runTransaction(async tx=>{
        await readApproval(uid,tx);
        const snap=await tx.get(audits.where('editionId','==',input.id).limit(201));
        if(snap.docs.length>200)deny('revision_history_too_large',503);
        const items=snap.docs.map(d=>({id:d.id,...d.data()}))
         .filter(v=>v&&['save_edition','save_historical_draft'].includes(v.action)&&
             v.editionId===input.id&&v.before&&typeof v.before==='object'&&
             !Array.isArray(v.before)&&number(v.before.version,1,2147483646))
         .sort((a,b)=>b.before.version-a.before.version||
              String(b.occurredAt).localeCompare(String(a.occurredAt)))
         .slice(0,40).map(v=>({
           id:v.id,newspaper_id:input.id,previous_version:v.before.version,
           changed_at:v.occurredAt,
           snapshot:{
            title:v.before.title,subtitle:v.before.subtitle,
            blocks:v.before.blocks,template:v.before.template,
            font_style:v.before.font_style,
            campaign_date:v.before.campaignDate??v.before.campaign_date,
            pdf_path:v.before.pdfPath??v.before.pdf_path??null,
            publish_on:v.before.publishOn??null,
           },
         }));
        return {items};
      });
    },
    async saveEdition(token,input){
      const uid=await actorId(token);
      if(!input||Object.keys(input).some(k=>!['action','requestKey','id','expectedVersion','state','content'].includes(k))||
         input.action!=='saveEdition'||typeof input.requestKey!=='string'||!KEY.test(input.requestKey)||
         !number(input.expectedVersion,0,2147483646)||
         !['draft','published','archived','cancelled'].includes(input.state)||
         (input.id!==null&&(typeof input.id!=='string'||!/^cloud-[a-f0-9]{64}$/.test(input.id))))
        deny('invalid_editorial_request',400);
      let content;
      try{content=validateEditorialContent(input.content,{allowEmptyImages:input.state==='draft'||input.state==='cancelled',allowIncompleteDraft:input.state==='draft'});}
      catch{deny('invalid_editorial_content',400);}
      const id=input.id??'cloud-'+digest('editorial:'+uid+':'+input.requestKey);
      const ref=editions.doc(id),audit=audits.doc('edit-'+digest(uid+':'+input.requestKey));
      const fingerprint=digest(JSON.stringify({...input,content}));
      return db.runTransaction(async tx=>{
        const {calendarDate,config}=await readApproval(uid,tx);
        if(content.publishOn&&input.state!=='draft')
          deny('schedule_requires_draft',400);
        if(content.publishOn&&content.publishOn<=calendarDate)
          deny('schedule_date_not_future',400);
        const commissionIds=commissionIdsOf(content.blocks);
        if(commissionIds.length>20)deny('edition_commissions_too_many',400);
        if(commissionIds.length&&(
           env.CORMYR_FIREBASE_NEWSPAPER_COMMISSIONS_ENABLED!=='true'||
           !runtimeApprovalEnabled(config,'newspaperCommissionsReadApproved',env)||
           !runtimeApprovalEnabled(config,'newspaperCommissionsWriteApproved',env)))
          deny('edition_commissions_not_approved',503);
        const commissionRefs=commissionIds.map(cid=>
          runtime.collection('newspaperCommissions').doc(cid));
        const imagePaths=[...new Set(content.blocks.map(b=>b.imagePath).filter(Boolean))];
        const paths=[...imagePaths,...(content.pdfPath?[content.pdfPath]:[])];
        const mediaRefs=paths.map(path=>runtime.collection('newspaperMedia')
         .doc(digest('newspaper-media:'+path)));
        const tombstone=runtime.collection('newspaperDeletedEditions').doc(deletedEditionDocId(id));
        const [oldDoc,auditDoc,commissionDocs,mediaDocs,officialNo,deletedDoc]=await Promise.all([
         tx.get(ref),tx.get(audit),
         Promise.all(commissionRefs.map(doc=>tx.get(doc))),
         Promise.all(mediaRefs.map(doc=>tx.get(doc))),
         nextOfficialEditionNo(tx,config),tx.get(tombstone),
        ]);
        for(let i=0;i<paths.length;i++){
         const entry=mediaDocs[i].data(),path=paths[i];
         if(!mediaDocs[i].exists||entry?.state!=='ready'||
            entry.path!==path||entry.sourceSnapshotId!==snapshotId||
            entry.editionId!==id||
            entry.kind!==(path===content.pdfPath?'editionPdf':'editionImage')||
            !number(entry.bytes,1,15*1024*1024)||
            typeof entry.sha256!=='string'||!/^[a-f0-9]{64}$/.test(entry.sha256))
           deny('unverified_editorial_media',409);
        }
        if(deletedDoc.exists&&deletedDoc.data()?.deleted===true)
          deny('editorial_draft_deleted',409);
        if(auditDoc.exists){
          const prior=auditDoc.data();
          if(prior.actorUid!==uid||prior.requestFingerprint!==fingerprint)
            deny('request_key_conflict',409);
          return {...editorialView(prior.after),duplicate:true};
        }
        const old=oldDoc.data();
        const previousIds=commissionIdsOf(old?.blocks);
        if(old?.publishedAt&&previousIds.some(cid=>!commissionIds.includes(cid)))
          deny('published_commission_immutable',409);
        for(let i=0;i<commissionDocs.length;i++){
          const item=commissionDocs[i].data();
          if(!commissionDocs[i].exists||!item||
             item.id!==commissionIds[i]||item.sourceSnapshotId!==snapshotId||
             !['pending','published'].includes(item.state)||
             item.state==='published'&&item.newspaperId!==id)
            deny('edition_commission_invalid',409);
        }
        if((oldDoc.exists&&(old?.source!=='firebase-cloud'||
             old.sourceSnapshotId!==snapshotId||old.id!==id))||
           (oldDoc.exists?old.version:0)!==input.expectedVersion||
           (input.id!==null&&!oldDoc.exists))
          deny('edition_version_conflict',409);
        if(old?.publishedAt&&!['published','archived'].includes(input.state))
          deny('published_edition_immutable',409);
        if(['archived','cancelled'].includes(input.state)&&!old?.publishedAt)
          deny('edition_not_published',409);
        const now=clock();
        if(typeof now!=='string'||!Number.isFinite(Date.parse(now)))
          deny('invalid_server_clock',503);
        const published=input.state==='published';
        const firstPublication=published&&!old?.publishedAt;
        if(firstPublication)weeklyEditionGate(config);
        const next={...(old??{}),...content,
          publishOn:input.state==='draft'?content.publishOn:null,
          id,source:'firebase-cloud',
          ...(firstPublication?publishedRoundOf(config):{}),
          sourceSnapshotId:snapshotId,editionNo:old?.publishedAt?old.editionNo:officialNo,
          state:input.state,version:input.expectedVersion+1,
          campaignDate:published&&!old?.publishedAt?calendarDate:old?.campaignDate??calendarDate,
          publishedAt:published?old?.publishedAt??now:old?.publishedAt??null,
          cancelledAt:input.state==='cancelled'?now:null,
          createdBy:old?.createdBy??uid,updatedBy:uid,updatedAt:now};
        // A encomenda é liquidada SOMENTE quando a edição publicada contém
        // a matéria ligada, em transação idempotente com o próprio Jornal.
        if(published)for(let i=0;i<commissionDocs.length;i++){
          const item=commissionDocs[i].data();
          if(item.state!=='pending')continue;
          tx.update(commissionRefs[i],{state:'published',newspaperId:id,
            publishedAt:now,seenAt:null});
          tx.create(runtime.collection('newspaperCommissionAudits')
            .doc(digest('published:'+id+':'+item.id)),{
             action:'newspaper_commission_published',
             commissionId:item.id,houseId:item.houseId,editionId:id,
             actorUid:uid,occurredAt:now,sourceSnapshotId:snapshotId,
            });
        }
        if(oldDoc.exists)tx.update(ref,next);else tx.create(ref,next);
        tx.create(audit,{action:'save_edition',actorUid:uid,occurredAt:now,
          editionId:id,requestFingerprint:fingerprint,before:old??null,after:next});
        const runtimeChanges={
          ...(firstPublication?{nextNewspaperEditionNo:officialNo+1}:{}),
          ...(firstPublication?lastPublishedRoundOf(config):{})};
        if(Object.keys(runtimeChanges).length)tx.update(runtime,runtimeChanges);
        return {...editorialView(next),duplicate:false};
      });
    },
    async status(token){
      const uid=await actorId(token);
      // Status is read-only. Do not leak private stage details, UID or
      // write approval settings to an unauthenticated caller.
      const [scope,...documents]=await Promise.all([
        currentAccountAccess(db,snapshotId,uid),
        ...roots.map(ref=>ref.get()),calendar.get(),runtime.get(),
      ]);
      authorized(uid,scope);
      const rootsOk=documents.slice(0,4).every(d=>
        d.exists&&d.data()?.status==='complete'&&d.data()?.private===true);
      let available=false;
      if(rootsOk){
        try{
          const cal=effectiveCloudCalendar(documents[4].data(),documents[5].data(),snapshotId);
          calendarKey(cal);
          readyRuntime(documents[5].data(),snapshotId,cal);
          available=true;
        }catch(e){if(!(e instanceof CloudNewspaperError))throw e;}
      }
      return {enabled:available,canPublish:available,readOnly:!available};
    },
    async publish(token,input){
      const uid=await actorId(token);
      const data=validateInput(input);
      const fingerprint=digest(JSON.stringify(data));
      const id='cloud-'+digest('newspaper:'+uid+':'+data.requestKey);
      const ref=editions.doc(id),audit=audits.doc(id);
      return db.runTransaction(async tx=>{
        const {calendarDate,config}=await readApproval(uid,tx);
        // All Firestore reads must precede writes in this transaction.
        const prev=await tx.get(ref);
        if(prev.exists){
          const p=prev.data();
          if(p?.createdBy!==uid||p.requestFingerprint!==fingerprint||
             p?.id!==id||p?.state!=='published')
            deny('request_key_conflict',409);
          return {id,editionNo:p.editionNo,duplicate:true,state:'published'};
        }
        const now=clock();
        if(typeof now!=='string'||!Number.isFinite(Date.parse(now)))
          deny('invalid_server_clock',503);
        const no=await nextOfficialEditionNo(tx,config);
        weeklyEditionGate(config);
        const doc={
          id,source:'firebase-cloud',sourceSnapshotId:snapshotId,
          editionNo:no,title:data.title,subtitle:data.subtitle,
          state:'published',blocks:[{id:'article-1',type:'article',text:data.article}],
          publishedAt:now,campaignDate:calendarDate,cancelledAt:null,
          ...publishedRoundOf(config),
          createdBy:uid,requestFingerprint:fingerprint,version:1,
        };
        tx.create(ref,doc);
        tx.create(audit,{action:'publish',editionId:id,actorUid:uid,
          requestFingerprint:fingerprint,occurredAt:now,editionNo:no});
        tx.update(runtime,{nextNewspaperEditionNo:no+1,...lastPublishedRoundOf(config)});
        return {id,editionNo:no,duplicate:false,state:'published'};
      });
    },
  };
}

