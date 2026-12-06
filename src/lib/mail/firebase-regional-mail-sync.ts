/* eslint-disable @typescript-eslint/no-explicit-any -- Firestore Admin boundary. */
import {createHash} from 'node:crypto';
import {readWorkspaceTable} from '../../server/firebase/workspace-import.mjs';
import {cloudMailRuntimeApproved} from '../../server/firebase/cloud-mail-runtime-approval.mjs';
import {chooseCurrentAccountAccess,listCurrentAccountAccess} from '../../server/firebase/operational-account-access.mjs';
import {listOperationalHouses,toCampaignHouseRow} from '../../server/firebase/operational-houses.mjs';
import {NARRATION_GROUPS,narrationGroupIdForRegion} from '../mail-groups';
import {projectCloudLetters} from './firebase-operational-mail';
import {readAllPaged} from '../firebase-workspace/paged-read';
import type {Row} from '../firebase-workspace/query';
import {campaignMediaParts,contentParts} from '../campaign-content';
import {CAMPAIGN_LOCALE_TAG} from '@/lib/i18n/format';

const SNAPSHOT=/^[a-f0-9]{64}$/;
const SAFE_ID=/^[^/\u0000-\u001f\u007f]{1,128}$/;
const VALID_BATCH_KEY=/^[a-zA-Z0-9_-]{1,128}$/;
const MAIL_LETTERS_MAX=10_000;
const PROJECT_CLOUD_LETTERS_LIMIT=500;
const MAX_SUBJECT_CHARS=180;
const MAX_CONTENT_CHARS=20_000;

const sha256=(s:string)=>createHash('sha256').update(s).digest('hex');
const normalizeSubject=(s:string)=>s.trim().replace(/\s+/g,' ').toLocaleLowerCase(CAMPAIGN_LOCALE_TAG);
const normalizeContent=(s:string)=>s.replace(/\r\n/g,'\n').trim();
const contentDigest=(s:string)=>sha256(normalizeContent(s));
const validDate=(v:unknown):v is string=>typeof v==='string'&&v.length<=48&&Number.isFinite(Date.parse(v));

export class RegionalMailSyncError extends Error {
  constructor(readonly code:string, readonly status=403){
    super(code);
    this.name='RegionalMailSyncError';
  }
}

function fail(code:string,status=403):never{throw new RegionalMailSyncError(code,status);}

export type RegionalMailImage={
  path:string;
  caption:string;
  kind:'cloud'|'legacy';
};

export type RegionalMailItem={
  key:string;
  sourceLetterId:string;
  source:'imported'|'firebase-cloud';
  kind:'global_general'|'regional_general'|'identical_all_peers_reserved';
  status:'pending'|'already_received'|'already_visible_global';
  defaultSelected:boolean;
  subject:string;
  content:string;
  senderName:string;
  signedBy:string|null;
  campaignDate:string|null;
  creationWeek:number;
  deliveryWeek:number;
  createdAt:string;
  deliveredAt:string;
  batchKey:string|null;
  peerHouseIds:string[];
  peerHouseNames:string[];
  totalRecipientHouses:number;
  images:RegionalMailImage[];
  mediaCount:number;
  tooLarge:boolean;
};

export type RegionalMailAnalysis={
  targetHouse:{id:string;name:string;region:string|null;groupId:'1'|'2'|null;groupLabel:string|null};
  peerHouses:{id:string;name:string}[];
  openRound:number;
  summary:{
    totalGeneral:number;
    pendingGeneral:number;
    alreadyReceived:number;
    alreadyVisibleGlobal:number;
    optionalReservedMatches:number;
    pendingImages:number;
  };
  items:RegionalMailItem[];
};

export type RegionalMailDeliverResult={
  houseId:string;
  houseName:string;
  region:string|null;
  deliveredCount:number;
  skippedCount:number;
  deliveredIds:string[];
  totalImagesPreserved:number;
};

export type AnalyzeInput={
  targetHouseId:string;
  houses:Row[];
  players:Row[];
  memberships:Row[];
  letters:Row[];
  openRound:number;
  snapshotId:string;
};

function extractMedia(content:string):{images:RegionalMailImage[];mediaCount:number}{
  const images:RegionalMailImage[]=[];
  const seen=new Set<string>();
  for(const part of contentParts(content)){
    if('path' in part&&part.path&&!seen.has(part.path)){
      seen.add(part.path);
      images.push({
        path:part.path,
        caption:part.caption,
        kind:part.path.startsWith('private/')?'cloud':'legacy',
      });
    }
  }
  const mediaCount=campaignMediaParts(content).filter(p=>'kind' in p).length;
  return {images,mediaCount};
}

function groupIdForHouse(house:Row):'1'|'2'|null{
  const id=String(house['id']??'').toLowerCase();
  const explicit=NARRATION_GROUPS.find(g=>g.houseIds.some(x=>x===id));
  if(explicit)return explicit.id;
  return narrationGroupIdForRegion(typeof house['region']==='string'?house['region']:null);
}

function resolveLetterRecipientHouse(
  letter:Row,
  playerHouseMap:ReadonlyMap<string,string>,
):string|null{
  const direct=letter['recipient_house_id'];
  if(typeof direct==='string'&&direct.trim())return direct.trim();
  const pid=letter['recipient_player_id'];
  if(typeof pid==='string'&&pid.trim()){
    return playerHouseMap.get(pid.trim())??null;
  }
  return null;
}

function isRootNarratorDelivered(letter:Row):boolean{
  if(letter['deleted_at']!==null&&letter['deleted_at']!==undefined)return false;
  if(letter['publication_state']!=='delivered')return false;
  if(letter['origin_house_id']!==null&&letter['origin_house_id']!==undefined)return false;
  if(typeof letter['reply_to_id']==='string'&&letter['reply_to_id'])return false;
  const id=String(letter['id']??'');
  const conv=letter['conversation_id'];
  const batch=letter['batch_key'];
  if(typeof conv==='string'&&conv&&conv!==id&&!(typeof batch==='string'&&batch))return false;
  return typeof letter['subject']==='string'&&letter['subject'].trim().length>0&&
    typeof letter['content']==='string'&&letter['content'].trim().length>0;
}

function pickCanonicalCopy(rows:Row[]):Row{
  return [...rows].sort((a,b)=>{
    const aDate=typeof a['campaign_date']==='string'&&a['campaign_date']?1:0;
    const bDate=typeof b['campaign_date']==='string'&&b['campaign_date']?1:0;
    if(aDate!==bDate)return bDate-aDate;
    const aSigned=typeof a['signed_by']==='string'&&a['signed_by']?1:0;
    const bSigned=typeof b['signed_by']==='string'&&b['signed_by']?1:0;
    if(aSigned!==bSigned)return bSigned-aSigned;
    const aAt=String(a['created_at']??'');
    const bAt=String(b['created_at']??'');
    return aAt.localeCompare(bAt)||String(a['id']??'').localeCompare(String(b['id']??''));
  })[0]!;
}

function safeSignedBy(row:Row):string|null{
  const explicit=typeof row['signed_by']==='string'?row['signed_by'].trim():'';
  if(explicit&&explicit.length<=120)return explicit;
  const sender=typeof row['sender_name']==='string'?row['sender_name'].trim():'';
  if(sender&&sender!=='Narrador'&&sender!=='Jogador'&&sender.length<=120)return sender;
  return null;
}

function safeWeek(value:unknown,fallback:number):number{
  if(typeof value==='number'&&Number.isSafeInteger(value)&&value>=1)return value;
  return Math.max(1,fallback);
}

/**
 * Pure, deterministic analysis of regional general missives for a target House.
 * Only selects letters sent by the Narrator to 100% of peer Houses in the same region.
 */
export function analyzeRegionalGeneralMail(input:AnalyzeInput):RegionalMailAnalysis{
  const {targetHouseId,houses,players,memberships,letters,openRound,snapshotId}=input;
  const target=houses.find(h=>h['id']===targetHouseId);
  if(!target)fail('house_not_found',404);
  if(target['active']!==true||target['season']!==2)fail('house_unavailable',404);

  const targetGroupId=groupIdForHouse(target);
  const targetRegion=typeof target['region']==='string'&&target['region'].trim()?target['region'].trim():null;
  const groupDef=NARRATION_GROUPS.find(g=>g.id===targetGroupId)??null;

  // Build playerId -> houseId map (for early historical rows addressed to recipient_player_id)
  const playerHouseMap=new Map<string,string>();
  for(const p of players){
    const pid=typeof p['id']==='string'?p['id']:null;
    const rh=typeof p['roster_house_id']==='string'?p['roster_house_id']:null;
    if(pid&&rh)playerHouseMap.set(pid,rh);
  }
  for(const m of memberships){
    const pid=typeof m['player_id']==='string'?m['player_id']:null;
    const hid=typeof m['house_id']==='string'?m['house_id']:null;
    if(pid&&hid&&!playerHouseMap.has(pid))playerHouseMap.set(pid,hid);
  }

  // Same-region active Season 2 Houses (excluding targetHouseId)
  const sameRegionHouses=houses.filter(h=>{
    const id=String(h['id']??'');
    if(!id||id===targetHouseId||h['active']!==true||h['season']!==2)return false;
    if(targetGroupId)return groupIdForHouse(h)===targetGroupId;
    const reg=typeof h['region']==='string'?h['region'].trim().toLowerCase():'';
    return targetRegion!==null&&reg===targetRegion.toLowerCase();
  });

  // Houses that actually participate in regional mail (have received at least 1 Narrator letter)
  const deliveredNarratorRoots=letters.filter(isRootNarratorDelivered);
  const housesWithMail=new Set<string>();
  for(const l of deliveredNarratorRoots){
    const rh=resolveLetterRecipientHouse(l,playerHouseMap);
    if(rh)housesWithMail.add(rh);
  }
  const peerHouseRows=(sameRegionHouses.some(h=>housesWithMail.has(String(h['id'])))
    ?sameRegionHouses.filter(h=>housesWithMail.has(String(h['id'])))
    :sameRegionHouses
  ).sort((a,b)=>String(a['name']??'').localeCompare(String(b['name']??''),CAMPAIGN_LOCALE_TAG));

  const peerHouseIds=peerHouseRows.map(h=>String(h['id']));
  const peerSet=new Set(peerHouseIds);
  const houseNameById=new Map(houses.map(h=>[String(h['id']),String(h['name']??h['id'])]));

  // Existing delivered letters already belonging to targetHouseId (for dedup)
  const targetBatchKeys=new Set<string>();
  const targetContentSigs=new Set<string>();
  const targetIds=new Set<string>();
  for(const l of deliveredNarratorRoots){
    const rh=resolveLetterRecipientHouse(l,playerHouseMap);
    if(rh!==targetHouseId)continue;
    targetIds.add(String(l['id']));
    if(typeof l['batch_key']==='string'&&l['batch_key'])targetBatchKeys.add(l['batch_key']);
    targetContentSigs.add(normalizeSubject(String(l['subject']))+'|'+contentDigest(String(l['content'])));
  }

  const items:RegionalMailItem[]=[];

  // 1) Imported global broadcasts (recipient_house_id === null && recipient_player_id === null)
  // These are already automatically readable by all active House players via canReadLetterAs.
  for(const l of deliveredNarratorRoots){
    if(l['source']!=='imported')continue;
    if(l['letter_kind']!=='geral')continue;
    if(l['recipient_house_id']!==null&&l['recipient_house_id']!==undefined)continue;
    if(l['recipient_player_id']!==null&&l['recipient_player_id']!==undefined)continue;
    const subject=String(l['subject']).trim();
    const content=String(l['content']);
    const {images,mediaCount}=extractMedia(content);
    const createdAt=validDate(l['created_at'])?l['created_at']:new Date(0).toISOString();
    const deliveredAt=validDate(l['delivered_at'])?l['delivered_at']:createdAt;
    const creationWeek=safeWeek(l['creation_week'],safeWeek(l['delivery_week'],1));
    const deliveryWeek=safeWeek(l['delivery_week'],creationWeek);
    items.push({
      key:sha256('global:'+String(l['id'])),
      sourceLetterId:String(l['id']),
      source:'imported',
      kind:'global_general',
      status:'already_visible_global',
      defaultSelected:false,
      subject,
      content,
      senderName:safeSignedBy(l)??'Narrador',
      signedBy:safeSignedBy(l),
      campaignDate:typeof l['campaign_date']==='string'&&l['campaign_date']?l['campaign_date']:null,
      creationWeek,
      deliveryWeek,
      createdAt,
      deliveredAt,
      batchKey:typeof l['batch_key']==='string'&&l['batch_key']?l['batch_key']:null,
      peerHouseIds:[...peerHouseIds],
      peerHouseNames:peerHouseIds.map(id=>houseNameById.get(id)??id),
      totalRecipientHouses:peerHouseIds.length,
      images,
      mediaCount,
      tooLarge:subject.length>MAX_SUBJECT_CHARS||content.length>MAX_CONTENT_CHARS,
    });
  }

  // 2) Group multi-house Narrator letters by batch_key OR normalized (subject + content digest)
  type Group={
    rawKey:string;
    rows:Row[];
    recipientHouses:Set<string>;
    batchKeys:Set<string>;
    hasGeneralFlag:boolean;
  };
  const groups=new Map<string,Group>();
  for(const l of deliveredNarratorRoots){
    const rh=resolveLetterRecipientHouse(l,playerHouseMap);
    if(!rh)continue;
    const batch=typeof l['batch_key']==='string'&&l['batch_key'].trim()?l['batch_key'].trim():null;
    const contentSig=normalizeSubject(String(l['subject']))+'|'+contentDigest(String(l['content']));
    const rawKey=batch?'batch:'+batch:'content:'+contentSig;
    let g=groups.get(rawKey);
    if(!g){
      g={rawKey,rows:[],recipientHouses:new Set(),batchKeys:new Set(),hasGeneralFlag:false};
      groups.set(rawKey,g);
    }
    g.rows.push(l);
    g.recipientHouses.add(rh);
    if(batch)g.batchKeys.add(batch);
    if(l['letter_kind']==='geral'||Boolean(batch))g.hasGeneralFlag=true;
  }

  // Evaluate each group strictly: must cover 100% of peerHouses in target's region
  if(peerHouseIds.length>0){
    const emittedContentSigs=new Set<string>();
    for(const g of groups.values()){
      const coveredPeers=peerHouseIds.filter(id=>g.recipientHouses.has(id));
      if(coveredPeers.length!==peerHouseIds.length)continue;

      const canonical=pickCanonicalCopy(g.rows.filter(r=>{
        const rh=resolveLetterRecipientHouse(r,playerHouseMap);
        return rh!==null&&peerSet.has(rh);
      }));
      const subject=String(canonical['subject']).trim();
      const content=String(canonical['content']);
      const sig=normalizeSubject(subject)+'|'+contentDigest(content);
      // Avoid duplicate entries if same letter exists under two keys
      if(emittedContentSigs.has(sig))continue;
      emittedContentSigs.add(sig);

      const stableKey=sha256('regional:'+g.rawKey);
      const deterministicId=sha256('cloud-mail-backfill:'+snapshotId+':'+targetHouseId+':'+stableKey);
      const alreadyReceived=
        g.recipientHouses.has(targetHouseId)||
        targetIds.has(deterministicId)||
        [...g.batchKeys].some(bk=>targetBatchKeys.has(bk))||
        targetContentSigs.has(sig);

      const {images,mediaCount}=extractMedia(content);
      const createdAt=validDate(canonical['created_at'])?canonical['created_at']:new Date().toISOString();
      const deliveredAt=validDate(canonical['delivered_at'])?canonical['delivered_at']:createdAt;
      const creationWeek=safeWeek(canonical['creation_week'],safeWeek(canonical['delivery_week'],1));
      const deliveryWeek=safeWeek(canonical['delivery_week'],creationWeek);
      const batchKey=typeof canonical['batch_key']==='string'&&canonical['batch_key'].trim()
        ?canonical['batch_key'].trim():null;
      const signedBy=safeSignedBy(canonical);
      const tooLarge=subject.length>MAX_SUBJECT_CHARS||content.length>MAX_CONTENT_CHARS;
      const kind:RegionalMailItem['kind']=g.hasGeneralFlag
        ?'regional_general'
        :'identical_all_peers_reserved';
      const status:RegionalMailItem['status']=alreadyReceived?'already_received':'pending';

      items.push({
        key:stableKey,
        sourceLetterId:String(canonical['id']),
        source:canonical['source']==='firebase-cloud'?'firebase-cloud':'imported',
        kind,
        status,
        defaultSelected:kind==='regional_general'&&status==='pending'&&!tooLarge,
        subject,
        content,
        senderName:signedBy??'Narrador',
        signedBy,
        campaignDate:typeof canonical['campaign_date']==='string'&&canonical['campaign_date']
          ?canonical['campaign_date']:null,
        creationWeek,
        deliveryWeek,
        createdAt,
        deliveredAt,
        batchKey,
        peerHouseIds:coveredPeers,
        peerHouseNames:coveredPeers.map(id=>houseNameById.get(id)??id),
        totalRecipientHouses:g.recipientHouses.size,
        images,
        mediaCount,
        tooLarge,
      });
    }
  }

  // Chronological sort: deliveryWeek ASC -> campaignDate ASC -> createdAt ASC -> subject ASC
  items.sort((a,b)=>{
    if(a.deliveryWeek!==b.deliveryWeek)return a.deliveryWeek-b.deliveryWeek;
    const da=a.campaignDate??'';
    const db=b.campaignDate??'';
    if(da!==db)return da.localeCompare(db);
    if(a.createdAt!==b.createdAt)return a.createdAt.localeCompare(b.createdAt);
    return a.subject.localeCompare(b.subject,CAMPAIGN_LOCALE_TAG);
  });

  const generalItems=items.filter(i=>i.kind!=='identical_all_peers_reserved');
  const pendingGeneralItems=generalItems.filter(i=>i.status==='pending');

  return {
    targetHouse:{
      id:String(target['id']),
      name:String(target['name']??target['id']),
      region:targetRegion,
      groupId:targetGroupId,
      groupLabel:groupDef?.label??targetRegion,
    },
    peerHouses:peerHouseIds.map(id=>({id,name:houseNameById.get(id)??id})),
    openRound,
    summary:{
      totalGeneral:generalItems.length,
      pendingGeneral:pendingGeneralItems.length,
      alreadyReceived:generalItems.filter(i=>i.status==='already_received').length,
      alreadyVisibleGlobal:generalItems.filter(i=>i.status==='already_visible_global').length,
      optionalReservedMatches:items.filter(i=>i.kind==='identical_all_peers_reserved'&&i.status==='pending').length,
      pendingImages:pendingGeneralItems.reduce((sum,i)=>sum+i.images.length,0),
    },
    items,
  };
}

export function createFirebaseRegionalMailSync({
  db,auth,snapshotId,projectId,enabled=false,env=process.env,
  clock=()=>new Date().toISOString(),
}:{
  db:any;auth:any;snapshotId:string;projectId:string;enabled?:boolean;
  env?:Record<string,string|undefined>;clock?:()=>string;
}){
  if(enabled!==true||projectId!=='cormyr'||!SNAPSHOT.test(snapshotId??'')||
     env['FIRESTORE_EMULATOR_HOST']||env['FIREBASE_AUTH_EMULATOR_HOST']||
     typeof db?.runTransaction!=='function'||
     typeof auth?.verifyIdToken!=='function'||typeof auth?.getUser!=='function')
    fail('regional_mail_sync_disabled',503);

  const stage=db.collection('migrationDomainStage').doc(snapshotId);
  const timeStage=db.collection('migrationTimeEngineStage').doc(snapshotId);
  const runtime=db.collection('campaignCloudRuntime').doc(snapshotId);
  const mailRuntime=db.collection('campaignMailRuntime').doc(snapshotId);

  async function verifyNarrator(idToken:string):Promise<{uid:string;openRound:number}>{
    if(typeof idToken!=='string'||idToken.length<10||idToken.length>10000)
      fail('authentication_required',401);
    let decoded:any,user:any;
    try{
      decoded=await auth.verifyIdToken(idToken,true);
      if(typeof decoded?.uid!=='string'||!SAFE_ID.test(decoded.uid))fail('authentication_required',401);
      user=await auth.getUser(decoded.uid);
    }catch(e){
      if(e instanceof RegionalMailSyncError)throw e;
      fail('authentication_required',401);
    }
    if(user?.uid!==decoded.uid||user.disabled===true)fail('authentication_required',401);
    const uid=decoded.uid as string;
    const [accessDoc,overlayDoc,live,mailGate,calendar]=await Promise.all([
      stage.collection('access').doc(uid).get(),
      runtime.collection('accountAccess').doc(uid).get(),
      runtime.get(),
      mailRuntime.get(),
      timeStage.collection('calendar').doc('current').get(),
    ]);
    const current=chooseCurrentAccountAccess(
      uid,
      accessDoc.exists?accessDoc.data():null,
      overlayDoc.exists?overlayDoc.data():null,
      live.exists?live.data():null,
    );
    if(!current||current.active!==true||current.requirePasswordChange!==false||
       current.profile!=='narrador'||current.admin!==true)
      fail('access_denied',403);
    if(!live.exists||!mailGate.exists||!calendar.exists||
       !cloudMailRuntimeApproved(live.data(),mailGate.data(),calendar.data(),snapshotId))
      fail('mail_runtime_not_approved',503);
    return {uid,openRound:live.data().openRound as number};
  }

  async function loadAuthoritativeContext(houseId:string,openRound:number){
    const [importedHouses,opHouses,importedPlayers,accessList,importedLetters,mailDocs,moderation]=await Promise.all([
      readWorkspaceTable(db,snapshotId,'campaign_houses') as Promise<Row[]>,
      listOperationalHouses(db,snapshotId),
      readWorkspaceTable(db,snapshotId,'campaign_players') as Promise<Row[]>,
      listCurrentAccountAccess(db,snapshotId),
      readWorkspaceTable(db,snapshotId,'campaign_letters') as Promise<Row[]>,
      readAllPaged(runtime.collection('letters'),MAIL_LETTERS_MAX),
      readAllPaged(runtime.collection('legacyMailModeration'),MAIL_LETTERS_MAX),
    ]);
    if(mailDocs.overLimit)fail('mailbox_requires_pagination',503);
    if(moderation.overLimit)fail('mail_moderation_too_large',503);

    // Merge campaign_houses with operationalHouses overlays
    const opById=new Map<string,any>();
    for(const h of opHouses)opById.set(String(h.sourceId),h);
    const houses:Row[]=importedHouses.map(row=>{
      const ov=opById.get(String(row['id']));
      if(!ov)return row;
      return {
        ...row,
        name:ov.name??row['name'],
        region:ov.region??row['region'],
        lord_name:ov.lordName!==undefined?ov.lordName:row['lord_name'],
        castle:ov.castle!==undefined?ov.castle:row['castle'],
        motto:ov.motto!==undefined?ov.motto:row['motto'],
        crest:ov.crest!==undefined?ov.crest:row['crest'],
      };
    });
    const importedHouseIds=new Set(houses.map(h=>String(h['id'])));
    for(const h of opHouses){
      if(!importedHouseIds.has(String(h.sourceId)))houses.push(toCampaignHouseRow(h));
    }

    // Merge players + current memberships
    const existingPlayers=new Set(importedPlayers.map(p=>String(p['id'])));
    const players:Row[]=[
      ...importedPlayers,
      ...accessList
        .filter((a:any)=>a.profile==='jogador'&&typeof a.playerId==='string'&&!existingPlayers.has(a.playerId))
        .map((a:any)=>({
          id:a.playerId,
          user_id:a.userId,
          name:a.name,
          roster_house_id:a.rosterHouseId??a.memberHouseIds?.[0]??null,
          active:a.active===true&&a.requirePasswordChange===false,
        })),
    ];
    const memberships:Row[]=accessList
      .filter((a:any)=>a.active===true&&a.requirePasswordChange===false&&a.profile==='jogador'&&a.playerId)
      .flatMap((a:any)=>(Array.isArray(a.memberHouseIds)?a.memberHouseIds:[]).map((hid:string)=>({
        player_id:a.playerId,
        house_id:hid,
      })));

    // Apply legacy moderation + lazy delivery by openRound
    const markers=new Map<string,Record<string,unknown>>();
    for(const d of moderation.docs){
      const m=d.data();
      if(m&&typeof m['letterId']==='string'&&m['sourceSnapshotId']===snapshotId)
        markers.set(m['letterId'],m);
    }
    const archived:Row[]=importedLetters.map(l=>{
      const mark=markers.get(String(l['id']));
      const base:Row={
        ...l,
        source:'imported',
        ...(mark?{deleted_at:mark['deletedAt'],removal_kind:mark['removalKind'],version:mark['version']}:{}),
      };
      if(base['deleted_at']==null&&base['publication_state']==='scheduled'){
        const week=base['delivery_week'];
        if(typeof week==='number'&&Number.isSafeInteger(week)&&week<=openRound){
          return {...base,publication_state:'delivered',delivered_at:base['delivered_at']??base['created_at']};
        }
      }
      return base;
    });

    const operational=projectCloudLetters(mailDocs.docs,snapshotId,openRound);
    const analysis=analyzeRegionalGeneralMail({
      targetHouseId:houseId,
      houses,
      players,
      memberships,
      letters:[...archived,...operational],
      openRound,
      snapshotId,
    });
    return {analysis,existingCloudCount:mailDocs.docs.length};
  }

  return {
    async analyze(idToken:string,rawHouseId:unknown):Promise<RegionalMailAnalysis>{
      if(typeof rawHouseId!=='string'||!SAFE_ID.test(rawHouseId.trim()))
        fail('invalid_house_id',400);
      const {openRound}=await verifyNarrator(idToken);
      const {analysis}=await loadAuthoritativeContext(rawHouseId.trim(),openRound);
      return analysis;
    },

    async deliver(
      idToken:string,
      input:unknown,
    ):Promise<RegionalMailDeliverResult>{
      if(!input||typeof input!=='object'||Array.isArray(input))fail('invalid_request',400);
      const rec=input as Record<string,unknown>;
      const rawHouseId=rec['houseId'];
      const rawKeys=rec['keys'];
      if(typeof rawHouseId!=='string'||!SAFE_ID.test(rawHouseId.trim()))
        fail('invalid_house_id',400);
      if(!Array.isArray(rawKeys)||rawKeys.length===0||rawKeys.length>100||
         rawKeys.some(k=>typeof k!=='string'||!/^[a-f0-9]{64}$/.test(k)))
        fail('invalid_keys',400);
      const houseId=rawHouseId.trim();
      const keySet=new Set(rawKeys as string[]);
      const {uid,openRound}=await verifyNarrator(idToken);
      const {analysis,existingCloudCount}=await loadAuthoritativeContext(houseId,openRound);

      const selected=analysis.items.filter(item=>
        keySet.has(item.key)&&item.status==='pending'&&!item.tooLarge);

      if(existingCloudCount+selected.length>PROJECT_CLOUD_LETTERS_LIMIT)
        fail('cloud_mailbox_limit_exceeded',409);

      const lettersCol=runtime.collection('letters');
      const auditsCol=runtime.collection('mailAudits');
      const now=clock();
      if(typeof now!=='string'||!Number.isFinite(Date.parse(now)))
        fail('invalid_server_clock',503);

      const deliveredIds:string[]=[];
      let skippedCount=0;
      let totalImagesPreserved=0;

      // Chunk writes in transactions of up to 20 letters (40 writes per tx)
      for(let offset=0;offset<selected.length;offset+=20){
        const chunk=selected.slice(offset,offset+20);
        await db.runTransaction(async(tx:any)=>{
          const prepared=chunk.map(item=>{
            const id=sha256('cloud-mail-backfill:'+snapshotId+':'+houseId+':'+item.key);
            const batchKey=item.batchKey&&VALID_BATCH_KEY.test(item.batchKey)
              ?item.batchKey
              :'backfill_'+item.key.slice(0,32);
            const requestKey='backfill_'+item.key.slice(0,48);
            const requestFingerprint=sha256(JSON.stringify({
              action:'regional_backfill',
              houseId,
              sourceLetterId:item.sourceLetterId,
              key:item.key,
            }));
            return {item,id,ref:lettersCol.doc(id),auditRef:auditsCol.doc(id),batchKey,requestKey,requestFingerprint};
          });
          const existingDocs=await Promise.all(prepared.map(p=>tx.get(p.ref)));
          prepared.forEach((p,idx)=>{
            if(existingDocs[idx].exists){
              skippedCount++;
              return;
            }
            const {item}=p;
            const deliveryRound=Math.max(1,Math.min(item.deliveryWeek,openRound));
            const creationRound=Math.max(1,Math.min(item.creationWeek,deliveryRound));
            tx.create(p.ref,{
              id:p.id,
              source:'firebase-cloud',
              sourceSnapshotId:snapshotId,
              requestKey:p.requestKey,
              requestFingerprint:p.requestFingerprint,
              senderUid:uid,
              senderPlayerId:null,
              senderName:'Narrador',
              ...(item.signedBy?{signedBy:item.signedBy}:{}),
              originHouseId:null,
              recipientKind:'house',
              recipientHouseId:houseId,
              recipientPlayerId:null,
              subject:item.subject,
              content:item.content,
              createdAt:item.createdAt,
              deliveredAt:item.deliveredAt,
              ...(item.campaignDate?{campaignDate:item.campaignDate}:{}),
              creationRound,
              deliveryRound,
              publicationState:'delivered',
              deletedAt:null,
              version:1,
              batchKey:p.batchKey,
            });
            tx.create(p.auditRef,{
              action:'regional_backfill',
              actorUid:uid,
              targetHouseId:houseId,
              sourceLetterId:item.sourceLetterId,
              sourceOrigin:item.source,
              letterId:p.id,
              batchKey:p.batchKey,
              requestFingerprint:p.requestFingerprint,
              occurredAt:now,
            });
            deliveredIds.push(p.id);
            totalImagesPreserved+=item.images.length;
          });
        });
      }

      return {
        houseId:analysis.targetHouse.id,
        houseName:analysis.targetHouse.name,
        region:analysis.targetHouse.region,
        deliveredCount:deliveredIds.length,
        skippedCount:skippedCount+(keySet.size-selected.length),
        deliveredIds,
        totalImagesPreserved,
      };
    },
  };
}
