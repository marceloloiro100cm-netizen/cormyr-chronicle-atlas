import {createHash} from 'node:crypto';
import {actionEconomyEnabled} from './mail-action-priority.mjs';
import {effectiveCloudMail} from './cloud-mail-delivery-core.mjs';
import {chooseCurrentAccountAccess} from './operational-account-access.mjs';
import {activeSeason2HouseScopeValid} from './cloud-season2-house-scope.mjs';
import {txReadHouseDoc} from './operational-houses.mjs';
import {readWorkspaceTable,WORKSPACE_ROOT} from './workspace-import.mjs';

const hash=value=>createHash('sha256').update(value).digest('hex');
const fields=['id','source','sourceSnapshotId','senderUid','originHouseId','recipientHouseId',
  'recipientPlayerId','threadRootId','replyToId','publicationState',
  'deliveryRound','deliveredAt','createdAt','scheduledAt','deletedAt'];

// The import is immutable. All mutable inputs, including overlays, are read
// under the same transaction as the two campaign clocks.
async function readArchive(tx,db,snapshotId){
  const marker=await tx.get(db.collection(WORKSPACE_ROOT).doc(snapshotId));
  if(!marker.exists)return [[],[],[]];
  return Promise.all(['campaign_letters','letter_replies','campaign_players']
    .map(table=>readWorkspaceTable(db,snapshotId,table)));
}

async function playersForClose(tx,db,snapshotId,live,domain,cloud){
  const [accounts,updates]=await Promise.all([
    tx.get(domain.collection('access').select('userId','profile','active','admin','playerId',
      'requirePasswordChange','memberHouseIds','editHouseIds','rosterHouseId')),
    tx.get(cloud.collection('accountAccess').select('userId','profile','active','admin',
      'playerId','requirePasswordChange','memberHouseIds','editHouseIds','attrHouseIds','rosterHouseId')),
  ]);
  const current=new Map(accounts.docs.map(d=>[d.id,d.data()]));
  for(const d of updates.docs)
    current.set(d.id,chooseCurrentAccountAccess(d.id,current.get(d.id),d.data(),live));
  const players=[...current].filter(([uid,a])=>a.userId===uid&&a.profile==='jogador'&&
    a.admin===false&&a.active===true&&a.requirePasswordChange===false&&a.playerId&&
    a.editHouseIds?.length&&Array.isArray(a.memberHouseIds)).map(([,a])=>a);
  const houses=new Map();
  for(const id of new Set(players.flatMap(a=>a.memberHouseIds)))
    houses.set(id,txReadHouseDoc(tx,db,snapshotId,id));
  const valid=await Promise.all(players.map(async a=>activeSeason2HouseScopeValid({
    memberHouseIds:a.memberHouseIds,editHouseIds:a.editHouseIds,
    houseDocuments:await Promise.all(a.memberHouseIds.map(id=>houses.get(id))),
  })));
  return players.filter((_,i)=>valid[i]);
}

const delivered=(row,round)=>!row.deleted_at&&
  (row.delivery_week==null||row.delivery_week<=round)&&
  (row.publication_state==='delivered'||row.publication_state==='scheduled'&&
    Number.isSafeInteger(row.delivery_week)&&row.delivery_week<=round);

// Keep only routing metadata. A reply in a thread supersedes an earlier turn.
// A draft never answers an incoming letter. A scheduled delivery enters the
// inbox only once its round has opened.
function turnsForClose(docs,removed,archive,replies,snapshotId,round){
  const deleted=new Set(removed.docs.map(d=>d.data()).filter(m=>m.deletedAt).map(m=>m.letterId));
  const turns=[];
  const pendingSends=new Set();
  for(const l of archive){
    if(l.deleted_at)deleted.add(l.id);
    if(!delivered(l,round))continue;
    turns.push({root:l.id,target:l.id,author:l.sender_user_id,origin:l.origin_house_id,
      house:l.recipient_house_id,person:l.recipient_player_id,general:!l.origin_house_id&&l.letter_kind==='geral',
      week:l.delivery_week,at:l.delivered_at??l.created_at});
  }
  const roots=new Map(turns.map(t=>[t.root,t]));
  for(const r of replies){
    const parent=roots.get(r.letter_id);
    if(parent&&!r.deleted_at&&r.publication_state==='scheduled'&&r.delivery_week>round)
      pendingSends.add(JSON.stringify([r.author_user_id,parent.root]));
    if(!parent||!delivered(r,round))continue;
    turns.push({...parent,target:r.id,author:r.author_user_id,toUser:r.recipient_user_id,
      historical:true,week:r.delivery_week??r.creation_week,at:r.delivered_at??r.created_at});
  }
  for(const d of docs.docs){
    const m=effectiveCloudMail(d.data(),round);
    if(m.source!=='firebase-cloud'||m.sourceSnapshotId!==snapshotId||m.id!==d.id)
      throw Error('mail_week_invalid_source');
    if(m.deletedAt)deleted.add(m.id);
    if(!m.deletedAt&&m.publicationState==='scheduled'&&m.replyToId)
      pendingSends.add(JSON.stringify([m.senderUid,m.threadRootId??m.replyToId]));
    if(m.deletedAt||m.publicationState!=='delivered'||m.deliveryRound>round)continue;
    turns.push({root:m.threadRootId??m.replyToId??m.id,target:m.id,author:m.senderUid,
      origin:m.originHouseId,house:m.recipientHouseId,person:m.recipientPlayerId,
      week:m.deliveryRound,at:m.deliveredAt??m.createdAt});
  }
  return {pendingSends,turns:turns.filter(t=>!deleted.has(t.root)).sort((a,b)=>
    (a.week!=null&&b.week!=null?a.week-b.week:0)||Date.parse(a.at)-Date.parse(b.at))};
}

function outstanding({turns,pendingSends},player,roster){
  const uid=player.userId,edit=player.editHouseIds;
  const current=new Map();
  for(const t of turns){
    if(t.author===uid){current.delete(t.root);continue;}
    if(t.historical&&t.toUser!==uid)continue;
    // Never apply the narrator economy to diplomacy between Houses.
    if(t.origin&&(t.house||t.person))continue;
    if(t.person&&t.person!==player.playerId)continue;
    const house=t.person?roster:t.house??(t.historical?t.origin:null)??
      (t.general&&edit.length===1?edit[0]:null);
    if(!house||!edit.includes(house))continue;
    current.set(t.root,{uid,root:t.root,target:t.target,houseId:house});
  }
  return [...current.values()].filter(t=>!pendingSends.has(JSON.stringify([uid,t.root])));
}

export async function closeMailWeek({tx,db,snapshotId,cloud,domain,live,at,auditId}){
  if(!actionEconomyEnabled(live))return 0;
  const round=live.openRound;
  const [players,letters,removed,[archive,replies,roster]]=await Promise.all([
    playersForClose(tx,db,snapshotId,live,domain,cloud),
    tx.get(cloud.collection('letters').select(...fields)),
    tx.get(cloud.collection('legacyMailModeration').select('letterId','deletedAt')),
    readArchive(tx,db,snapshotId),
  ]);
  const turns=turnsForClose(letters,removed,archive,replies,snapshotId,round);
  const pending=players.flatMap(p=>{
    const record=roster.find(r=>r.id===p.playerId&&r.user_id===p.userId);
    return outstanding(turns,p,p.rosterHouseId??(record?record.roster_house_id:p.memberHouseIds[0]));
  });
  const decisions=cloud.collection('mailActionDecisions');
  const refs=pending.map(({uid,root})=>decisions.doc(hash('mail-decision:'+uid+':'+root)));
  const prior=[];
  for(let i=0;i<refs.length;i+=200)prior.push(...await tx.getAll(...refs.slice(i,i+200)));
  let count=0;
  for(const [i,{uid,root,target,houseId}] of pending.entries()){
    const old=prior[i].data()??{};
    if(prior[i].exists&&(old.uid!==uid||old.root!==root))throw Error('mail_week_invalid_decision');
    const key=round+':'+target;
    const history=old.history?.[round]??null,byTarget=old.byTarget?.[key]??null;
    if([history,byTarget].some(v=>v?.target===target&&
      (v.state==='prioritaria'||v.state==='negligenciada'||v.replyId||v.activeReplies?.length)))continue;
    const decision={round,target,houseId,state:'negligenciada',replyId:null,
      activeReplies:[],at,automatic:true};
    // Preserve the previous turn for undo, without copying the whole history.
    const targets={...old.byTarget,[key]:decision};
    // Older records may have a choice for a different turn only in history.
    const legacyKey=history?.target&&history.target!==target?round+':'+history.target:null;
    const migrated=legacyKey&&!targets[legacyKey]?legacyKey:null;
    if(migrated)targets[migrated]=history;
    tx.set(refs[i],{...old,uid,root,history:{...old.history,[round]:decision},
      byTarget:targets,autoCloseId:auditId,
      autoCloseBefore:{history,byTarget,migrated,created:!prior[i].exists}});
    count++;
  }
  return count;
}

export async function undoMailClose(tx,cloud,last,auditId){
  if(!last.autoNeglected)return;
  const decisions=cloud.collection('mailActionDecisions');
  const result=await tx.get(decisions.where('autoCloseId','==',auditId));
  if(result.docs.length!==last.autoNeglected)throw Error('mail_week_undo_conflict');
  for(const doc of result.docs){
    const {autoCloseId,autoCloseBefore:before,...row}=doc.data();
    const week=last.fromRound,item=row.history[week],key=week+':'+item?.target;
    if(!before||!item?.automatic||!row.byTarget[key]?.automatic)throw Error('mail_week_undo_conflict');
    const history={...row.history},byTarget={...row.byTarget};
    if(before.migrated)delete byTarget[before.migrated];
    if(before.history)history[week]=before.history;else delete history[week];
    if(before.byTarget)byTarget[key]=before.byTarget;else delete byTarget[key];
    const ref=decisions.doc(doc.id);
    if(before.created&&!Object.keys(history).length&&!Object.keys(byTarget).length)tx.delete(ref);
    else tx.set(ref,{...row,history,byTarget});
  }
}
