import {UUID} from './validators.mjs';
/**
 * Pure rules of "A Folha Sem Selo" (port of SQL 0111 and 0117 to 0123):
 * edition stamp/audit triggers, state machine, read receipts, commissions with
 * the permanent Wealth debit, staff, story models, engravings, settings,
 * scheduled publication and the editor calendar. No I/O: the transactional
 * service feeds data in and persists what comes out.
 */
import {isCampaignDate} from './schedule-core.mjs';
import {wealthAvailable,setPermanentWealth,wealthInt as int} from './house-wealth-core.mjs';

export const STATES=new Set(['draft','published','archived','cancelled']);
export const PUBLISHED=new Set(['published','archived']);
export const TEMPLATES=new Set(['classico','guerra','gazeta']);
export const FONTS=new Set(['classico','editorial','condensado','gotica','romana']);
const PUBLIC_SRC=/^\/newspaper\/gravuras\/[A-Za-z0-9_.-]+$/;
const FESTIVAL_ORD={midwinter:0,greengrass:3000,midsummer:6000,shieldmeet:6000,highharvestide:8000,'feast-moon':10000};
export const MAX_PENDING_PER_HOUSE=3;

export class NewspaperError extends Error {
  constructor(code,message){super(message);this.name='NewspaperError';this.code=code;}
}
const fail=(code,m)=>{throw new NewspaperError(code,m);};
const trimLen=s=>typeof s==='string'?s.trim().length:-1;
const isObj=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);

/* ------------------------------ authorization ----------------------------- */

export const foldName=s=>String(s??'').trim().toLowerCase();
export const requireEditor=scope=>{if(!scope.canEdit)fail('denied','Acesso não autorizado');};

/* ------------------------------- dates ----------------------------------- */

export const isNewspaperDate=isCampaignDate;
/** newspaper_date_ordinal (0122): position of a date in the Harptos year. */
export function dateOrdinal(p){
  if(typeof p!=='string')return null;
  let m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(p);
  if(m)return Number(m[1])*100000+(Number(m[2])-1)*1000+Number(m[3])*2;
  m=/^(\d{4})-F-([a-z-]+)$/.exec(p);
  if(m&&m[2] in FESTIVAL_ORD)
    return Number(m[1])*100000+FESTIVAL_ORD[m[2]]+(m[2]==='shieldmeet'?62:61);
  return null;
}

/* ------------------------------- editions -------------------------------- */

export const DEFAULT_TITLE='Gazeta de Cormyr';

function cleanFields(f,id){
  const title=f.title,subtitle=f.subtitle??'';
  if(trimLen(title)<1||title.length>180)fail('invalid','Título deve ter de 1 a 180 caracteres');
  if(typeof subtitle!=='string'||subtitle.length>240)fail('invalid','Subtítulo até 240 caracteres');
  if(!TEMPLATES.has(f.template))fail('invalid','Modelo inválido');
  if(!FONTS.has(f.fontStyle))fail('invalid','Fonte inválida');
  if(!STATES.has(f.state))fail('invalid','Estado inválido');
  if(!isCampaignDate(f.campaignDate))fail('invalid','Data inválida');
  if(!Array.isArray(f.blocks)||f.blocks.length>80)fail('invalid','Até 80 blocos por edição');
  const pdf=f.pdfPath??null;
  if(pdf!==null&&(typeof pdf!=='string'||pdf.length>300||!pdf.startsWith(id+'/')||!pdf.endsWith('.pdf')))
    fail('invalid','Caminho do PDF inválido');
  const on=f.publishOn??null;
  if(on!==null&&!isCampaignDate(on))fail('invalid','Data de publicação agendada inválida');
  return {title,subtitle,template:f.template,fontStyle:f.fontStyle,state:f.state,
    campaignDate:f.campaignDate,blocks:f.blocks,pdfPath:pdf,publishOn:on};
}

const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const FIELDS=['title','subtitle','campaignDate','template','fontStyle','state','blocks','pdfPath','publishOn'];
const IDENTITY=['id','editionNo','createdBy','createdAt'];

export const commissionIdsOf=blocks=>Array.isArray(blocks)
  ?[...new Set(blocks.filter(b=>isObj(b)&&typeof b.commissionId==='string').map(b=>b.commissionId))]:[];

/** mark_campaign_newspaper_read */
export function markRead({scope,edition,now}){
  if(!scope.canRead)fail('denied','Leitura não autorizada');
  if(!edition)fail('invalid','Edição não encontrada');
  if(!PUBLISHED.has(edition.state))fail('invalid','Edição ainda não publicada');
  return {newspaperId:edition.id,userId:scope.uid,readVersion:edition.publicationRevision,
    readAt:now||new Date().toISOString()};
}

/* Wealth arithmetic is shared with the espionage purchases (house-wealth-core.mjs). */
export {wealthAvailable};

/* ------------------------------ commissions ------------------------------ */

export const commissionRow=c=>({id:c.id,house_id:c.houseId,requested_by:c.requestedBy,title:c.title,
  body:c.body,image_path:c.imagePath,cost_wealth:c.costWealth,state:c.state,rejection_note:c.rejectionNote,
  rejected_at:c.rejectedAt,rejected_by:c.rejectedBy,request_key:c.requestKey,newspaper_id:c.newspaperId,
  created_at:c.createdAt,published_at:c.publishedAt,seen_at:c.seenAt});

/**
 * newspaper_commission_story. `existingByKey` is the commission already using
 * the key (any house), `ledgerKeyTaken` whether the house ledger already uses
 * the key, `pendingCount` the pending commissions of the house.
 */
export function commissionStory({scope,houseId,title,body,imagePath,key,sheet,existingByKey,ledgerKeyTaken,
  pendingCount,newId,now}){
  const canHouse=scope.admin||scope.editHouseIds.has(houseId);
  if(!canHouse)fail('denied','Contratação de notícia não autorizada');
  const t=(title??'').toString().trim(),b=(body??'').toString().trim();
  if(typeof key!=='string'||!UUID.test(key)||t.length<3||t.length>180||b.length<10||b.length>6000||
     (imagePath!=null&&(typeof imagePath!=='string'||imagePath.length>300||
      !(imagePath.startsWith(houseId+'/')||
        /^newspaper-media\/[a-f0-9]{64}\/commission\/[0-9a-f-]{36}\.(?:png|jpg|webp)$/.test(imagePath)))))
    fail('invalid','Notícia inválida: informe título e texto');
  if(!sheet||!isObj(sheet.state)||sheet.state.phase!=='active')fail('invalid','A Casa precisa de ficha ativa');
  if(existingByKey&&existingByKey.houseId===houseId)
    return {alreadyApplied:true,commissionId:existingByKey.id,houseVersion:sheet.version};
  if(existingByKey||ledgerKeyTaken)fail('conflict','Chave já utilizada em outra operação');
  if(pendingCount>=MAX_PENDING_PER_HOUSE)fail('invalid','A Casa já tem 3 notícias aguardando publicação');
  const at=now||new Date().toISOString();
  const {available,oldPerm}=wealthAvailable(sheet.state);
  if(available<1)fail('invalid','Sem recursos: exige 1 ponto de Riqueza disponível');
  const next=setPermanentWealth(sheet.state,oldPerm-1);
  const id=newId();
  const commission={id,houseId,requestedBy:scope.uid,title:t,body:b,imagePath:imagePath??null,costWealth:1,
    state:'pending',rejectionNote:null,rejectedAt:null,rejectedBy:null,requestKey:key,newspaperId:null,
    createdAt:at,publishedAt:null,seenAt:null};
  const version=sheet.version+1;
  return {alreadyApplied:false,commission,
    sheet:{...sheet,state:next,version,updatedBy:scope.uid,updatedAt:at},
    ledger:{houseId,operationKey:key,actor:scope.uid,action:'newspaper_commission',
      explanation:'Notícia contratada em A Folha Sem Selo: '+t+' (−1 Riqueza).',
      rule:'Cormyr: notícia contratada no jornal · custo permanente 1 Riqueza',
      campaignMonth:int(next.month),beforeState:sheet.state,afterState:next,version,createdAt:at},
    result:{commissionId:id,alreadyApplied:false,houseVersion:version,remainingWealthEstimate:available-1}};
}

/** newspaper_reject_commission: refund 1 Wealth, note 3..1000, pending only. */
export function rejectCommission({scope,commission,note,sheet,ledgerKey,now}){
  requireEditor(scope);
  const n=(note??'').toString().trim();
  if(n.length<3||n.length>1000)fail('invalid','Escreva uma nota explicando a recusa');
  if(!commission)fail('invalid','Pedido não encontrado');
  if(commission.state!=='pending')fail('invalid','Este pedido já foi publicado ou recusado');
  if(!sheet||!isObj(sheet.state))fail('invalid','Ficha da Casa indisponível');
  const at=now||new Date().toISOString();
  const next=setPermanentWealth(sheet.state,(int(sheet.state.permanent&&sheet.state.permanent.wealth)??0)+commission.costWealth);
  const version=sheet.version+1;
  return {
    commission:{...commission,state:'rejected',rejectionNote:n,rejectedAt:at,rejectedBy:scope.uid},
    sheet:{...sheet,state:next,version,updatedBy:scope.uid,updatedAt:at},
    ledger:{houseId:commission.houseId,operationKey:ledgerKey,actor:scope.uid,action:'newspaper_commission_refund',
      explanation:'Notícia recusada pelo Editor-Chefe: '+commission.title+' (+1 Riqueza devolvida). Nota: '+n,
      rule:'Cormyr: recusa de notícia contratada · devolução de 1 Riqueza',
      campaignMonth:int(next.month),beforeState:sheet.state,afterState:next,version,createdAt:at},
    result:{commissionId:commission.id,refunded:commission.costWealth,houseVersion:version}};
}

/** mark_newspaper_commissions_seen */
export function markCommissionsSeen({scope,houseId,commissions,now}){
  if(!(scope.admin||scope.memberHouseIds.has(houseId)))fail('denied','Acesso não autorizado');
  const at=now||new Date().toISOString();
  return commissions.filter(c=>c.houseId===houseId&&c.state!=='pending'&&c.seenAt==null)
    .map(c=>({...c,seenAt:at}));
}

/* ------------------------------ editor calendar --------------------------- */

const FESTIVAL_MONTHS={0:['midwinter'],3:['greengrass'],6:['midsummer','shieldmeet'],8:['highharvestide'],10:['feast-moon']};

export function newspaperScope({uid,access,player}){
  if(!access||access.userId!==uid||access.active!==true||access.requirePasswordChange===true)
    fail('denied','Acesso não autorizado');
  const admin=access.profile==='narrador'&&access.admin===true;
  const leonardo=!!player&&player.active===true&&player.requirePasswordChange!==true&&
    player.userId===uid&&foldName(player.name)==='leonardo'&&player.rosterHouseId==='espiao';
  const canEdit=admin||leonardo;
  const isPlayer=typeof access.playerId==='string'&&access.playerId.length>0;
  return {uid,admin,canEdit,canRead:canEdit||isPlayer,access,
    memberHouseIds:new Set(Array.isArray(access.memberHouseIds)?access.memberHouseIds:[]),
    editHouseIds:new Set(Array.isArray(access.editHouseIds)?access.editHouseIds:[])};
}

export function createEdition({input,actorUid,id,editionNo,now}){
  if(!isObj(input))fail('invalid','Edição inválida');
  if(!UUID.test(id))fail('invalid','Identificador inválido');
  if(input.state!==undefined&&input.state!=='draft')fail('denied','Nova edição deve ser rascunho');
  const at=now||new Date().toISOString();
  const c=cleanFields({
    title:input.title??DEFAULT_TITLE,subtitle:input.subtitle??'',template:input.template??'classico',
    fontStyle:input.fontStyle??'classico',state:'draft',campaignDate:input.campaignDate,
    blocks:input.blocks??[],pdfPath:input.pdfPath??null,publishOn:input.publishOn??null},id);
  return {id,editionNo,...c,version:1,publicationRevision:0,createdBy:actorUid,updatedBy:actorUid,
    createdAt:at,updatedAt:at,publishedAt:null,archivedAt:null,cancelledAt:null};
}
