/**
 * Teia compartilhada: publicação manual por Narrador e solicitações de Casas.
 * Nenhum registro da Teia privada é projetado automaticamente.
 * A projeção usa allowlist; campos internos/espionagem nunca saem para editor/jogador.
 */
import {validId,validKey,validVersion,validText} from './cloud-relations-core.mjs';

// Only additions: stored rows with the original types stay valid.
export const PUBLICATION_TYPES=['alliance','treaty','trade','truce','marriage',
  'vassalage','announcement','other'];
// `vassalage` asks the Narrator to change the archive hierarchy (single source);
// `correction` contests a registered link. Neither changes anything by itself.
export const PLAYER_PROPOSAL_TYPES=['contact','alliance','trade','truce','marriage',
  'vassalage','correction','other'];
export const REVIEW_STATES=['acknowledged','declined'];

export function parseBulletin(input){
  const keys=['action','sourceHouseId','targetHouseId','type','title','summary',
    'requestKey','expectedVersion'];
  if(!input||Object.keys(input).some(k=>!keys.includes(k))||
     !validId(input.sourceHouseId)||
     !(input.targetHouseId==null||validId(input.targetHouseId))||
     input.targetHouseId===input.sourceHouseId||
     !PUBLICATION_TYPES.includes(input.type)||
     !validText(input.title,4,140)||!validText(input.summary,20,1600)||
     !validKey(input.requestKey)||input.expectedVersion!==0)
    throw Error('invalid_public_bulletin');
  return {sourceHouseId:input.sourceHouseId,targetHouseId:input.targetHouseId??null,
    type:input.type,title:input.title.trim(),summary:input.summary.trim()};
}
export function parseBulletinWithdrawal(input){
  if(!input||Object.keys(input).some(k=>!['action','id','reason','requestKey','expectedVersion'].includes(k))||
     !validId(input.id)||!validVersion(input.expectedVersion)||input.expectedVersion<1||
     !validText(input.reason,10,400)||!validKey(input.requestKey))
    throw Error('invalid_public_bulletin_withdrawal');
  return {id:input.id,reason:input.reason.trim()};
}
export function parsePlayerProposal(input){
  if(!input||Object.keys(input).some(k=>!['action','houseId','targetHouseId','type',
    'title','message','requestKey'].includes(k))||
     !validId(input.houseId)||!validId(input.targetHouseId)||
     input.houseId===input.targetHouseId||
     !PLAYER_PROPOSAL_TYPES.includes(input.type)||
     !validText(input.title,4,140)||!validText(input.message,20,1800)||
     !validKey(input.requestKey))
    throw Error('invalid_player_diplomatic_proposal');
  return {houseId:input.houseId,targetHouseId:input.targetHouseId,
    type:input.type,title:input.title.trim(),message:input.message.trim()};
}
export function parseReview(input){
  if(!input||Object.keys(input).some(k=>!['action','id','decision','reply',
    'requestKey','expectedVersion'].includes(k))||
     !validId(input.id)||!REVIEW_STATES.includes(input.decision)||
     !validText(input.reply,10,1000)||!validVersion(input.expectedVersion)||
     input.expectedVersion<1||!validKey(input.requestKey))
    throw Error('invalid_diplomatic_review');
  return {id:input.id,decision:input.decision,reply:input.reply.trim()};
}

export function publicBulletin(row){
  if(!row||row.schemaVersion!==1||row.state!=='published'||
    !validId(row.id)||!validId(row.sourceHouseId)||
    !(row.targetHouseId===null||validId(row.targetHouseId))||
    !PUBLICATION_TYPES.includes(row.type)||
    !validText(row.title,4,140)||!validText(row.summary,20,1600)||
    typeof row.publishedAt!=='string')
    throw Error('invalid_public_bulletin_source');
  return {id:row.id,sourceHouseId:row.sourceHouseId,
    targetHouseId:row.targetHouseId,type:row.type,
    title:row.title,summary:row.summary,publishedAt:row.publishedAt};
}
export function proposalForOwner(row,uid){
  if(!row||row.createdBy!==uid||row.schemaVersion!==1||
    !validId(row.id)||!validId(row.houseId)||!validId(row.targetHouseId)||
    !PLAYER_PROPOSAL_TYPES.includes(row.type)||
    !validText(row.title,4,140)||!validText(row.message,20,1800)||
    !['pending',...REVIEW_STATES].includes(row.status))
    throw Error('invalid_diplomatic_proposal_source');
  return {id:row.id,houseId:row.houseId,targetHouseId:row.targetHouseId,
    type:row.type,title:row.title,message:row.message,status:row.status,
    version:row.version,
    createdAt:row.createdAt,
    reply:row.status==='pending'?null:row.reply??null,
    reviewedAt:row.status==='pending'?null:
      typeof row.reviewedAt==='string'?row.reviewedAt:null,
    reviewedCampaignDate:row.status==='pending'?null:
      typeof row.reviewedCampaignDate==='string'?row.reviewedCampaignDate:null};
}
export function proposalForNarrator(row){
  if(!row||!validId(row.createdBy))throw Error('invalid_diplomatic_proposal_source');
  return {...proposalForOwner(row,row.createdBy),createdBy:row.createdBy};
}

/**
 * A forward is not the player's original request. The Narrator writes a fresh
 * limited text for the target House; source proposal content is never copied.
 */
export function parseForwardPlayerProposal(input){
  if(!input||Object.keys(input).some(k=>!['action','proposalId','title',
    'summary','requestKey','expectedVersion'].includes(k))||
    !validId(input.proposalId)||!validVersion(input.expectedVersion)||
    input.expectedVersion<1||!validText(input.title,4,140)||
    !validText(input.summary,20,1600)||!validKey(input.requestKey))
    throw Error('invalid_diplomatic_forward');
  return {proposalId:input.proposalId,title:input.title.trim(),
    summary:input.summary.trim()};
}

export function parseForwardReply(input){
  if(!input||Object.keys(input).some(k=>!['action','id','reply',
    'requestKey','expectedVersion'].includes(k))||
    !validId(input.id)||!validVersion(input.expectedVersion)||
    input.expectedVersion<1||!validText(input.reply,10,1200)||
    !validKey(input.requestKey))
    throw Error('invalid_diplomatic_forward_reply');
  return {id:input.id,reply:input.reply.trim()};
}

export function forwardForRecipient(row,houseId){
  if(!row||row.schemaVersion!==1||row.targetHouseId!==houseId||
    !validId(row.id)||!validId(row.sourceHouseId)||
    !validId(row.targetHouseId)||row.sourceHouseId===row.targetHouseId||
    !['awaiting','answered'].includes(row.status)||
    !validVersion(row.version)||row.version<1||
    !validText(row.title,4,140)||!validText(row.summary,20,1600)||
    typeof row.createdAt!=='string')
    throw Error('invalid_diplomatic_forward_source');
  return {id:row.id,sourceHouseId:row.sourceHouseId,
    targetHouseId:row.targetHouseId,title:row.title,summary:row.summary,
    status:row.status,version:row.version,createdAt:row.createdAt,
    reply:row.status==='answered'&&typeof row.reply==='string'?row.reply:null,
    answeredAt:row.status==='answered'&&typeof row.answeredAt==='string'?
      row.answeredAt:null};
}

export function forwardForNarrator(row){
  if(!row||!validId(row.sourceProposalId)||!validId(row.forwardedBy))
    throw Error('invalid_diplomatic_forward_source');
  return {...forwardForRecipient(row,row.targetHouseId),
    sourceProposalId:row.sourceProposalId};
}
