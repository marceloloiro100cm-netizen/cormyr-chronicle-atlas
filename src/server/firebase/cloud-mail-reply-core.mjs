import {HEX64 as HASH} from './validators.mjs';
/** Server-derived participants for historical and Cloud correspondence.
 * Never accept House or recipient from the reply form.
 */
const ID=/^[^/\u0000-\u001f\u007f]{1,128}$/;
const validId=v=>typeof v==='string'&&ID.test(v);

export function cloudReplyRoute(actor,letter,snapshotId,{recipientPersonHouseId=null}={}){
 if(!actor||!letter||typeof letter!=='object'||Array.isArray(letter)||
    !validId(letter.id)||!['firebase-cloud','imported'].includes(letter.source)||
    (letter.source==='firebase-cloud'&&(!HASH.test(letter.id)||
      letter.sourceSnapshotId!==snapshotId))||
    letter.publicationState!=='delivered'||letter.deletedAt!==null||
    !validId(letter.senderUid)||(letter.senderUid===actor.uid&&actor.role!=='narrador')||
    typeof letter.subject!=='string'||!letter.subject.trim()||
    typeof letter.content!=='string')return null;
 const origin=letter.originHouseId??null;
 const recipient=letter.recipientKind==='player'
  ?recipientPersonHouseId:letter.recipientHouseId;
 if(origin!==null&&!validId(origin))return null;
 if(letter.recipientKind==='player'&&!validId(recipient))return null;
 if(letter.recipientKind==='house'&&!validId(recipient))return null;
 if(letter.recipientKind==='narrator'&&recipient!==null)return null;
 if(actor.role==='narrador'){
  // Continue a previously delivered individual narrator letter in its own thread.
  if(letter.senderUid===actor.uid){
   return letter.source==='firebase-cloud'&&origin===null&&letter.recipientKind==='house'&&validId(recipient)?{originHouseId:null,recipientKind:'house',recipientHouseId:recipient}:null;
  }
  if(letter.recipientKind==='narrator'&&validId(origin))
   return {originHouseId:null,recipientKind:'house',recipientHouseId:origin};
  // The Narrator's own broadcast may be answered by a House. The latest
  // Cloud response is then addressed to the Narrator.
  return null;
 }
 if(actor.role!=='jogador'||!Array.isArray(actor.editHouses))return null;
 // The historic narrator broadcast contains no individual destination.
 // A reply may originate ONLY from the caller's single verified edit House.
 if(letter.source==='imported'&&letter.letterKind==='geral'&&
    origin===null&&recipient===null&&
    letter.recipientKind==='narrator'&&actor.editHouses.length===1&&
    validId(actor.editHouses[0]))
   return {originHouseId:actor.editHouses[0],recipientKind:'narrator',
     recipientHouseId:null};
 if(!validId(recipient)||!actor.editHouses.includes(recipient)||
    origin===recipient)return null;
 return {originHouseId:recipient,
   recipientKind:origin===null?'narrator':'house',
   recipientHouseId:origin};
}

/**
 * Restore the original direct-to-Narrator address from the immutable workspace
 * archive when the older typed migration stage omitted or misclassified it.
 * The narrator is the ONLY role eligible for this reconciliation. Never infer
 * a recipient from the browser, an email subject, or a House filter.
 */
export function verifiedArchivedNarratorLetter(rows,letterId,actor){
 if(actor?.role!=='narrador'||!validId(actor.uid)||
    !validId(letterId)||!Array.isArray(rows))return null;
 const matches=rows.filter(row=>row&&typeof row==='object'&&
   !Array.isArray(row)&&row.id===letterId);
 if(matches.length!==1)return null;
 const row=matches[0];
 if(row.publication_state!=='delivered'||row.deleted_at!==null||
    row.recipient_house_id!==null||row.recipient_player_id!==null||
    !validId(row.origin_house_id)||!validId(row.sender_user_id)||
    row.sender_user_id===actor.uid||
    typeof row.subject!=='string'||!row.subject.trim()||
    typeof row.content!=='string')return null;
 // Explicit sender House and null recipient columns are necessary. A general
 // narrator broadcast has a null origin and cannot pass this check.
 return {
  id:letterId,sourceId:letterId,source:'imported',
  senderUid:row.sender_user_id,originHouseId:row.origin_house_id,
  recipientKind:'narrator',recipientHouseId:null,recipientPlayerId:null,
  publicationState:'delivered',deletedAt:null,
  subject:row.subject,content:row.content,
  letterKind:row.letter_kind??null,
 };
}
