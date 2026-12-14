import {isLetterRead,deliveredReply,type LetterRow,type ReceiptRef,type ReplyRef} from '@/lib/letters';

/** Linha de missiva vinda do mail_page (projeção Firebase ou legado). */
export type MailRow=LetterRow&{source?:string;removal_kind?:string|null;edited_at?:string|null;[key:string]:unknown};
export type ReplyRow=ReplyRef&{id:string;author_name?:string;content?:string;reply_to_id?:string|null;lazily_delivered_imported?:boolean};
export type QueueId='attention'|'yourturn'|'waiting'|'mediation'|'scheduled'|'drafts'|'trash'|'all';
export type QueueContext={uid:string;admin:boolean;receipts:ReceiptRef[];receiptIndex?:Map<string,ReceiptRef>;openRound:number|null;editHouses?:Set<string>;
  viewerPlayerId?:string|null|undefined;viewerRosterHouseId?:string|null|undefined};
export type ConversationKind='narrador'|'ao-narrador'|'entre'|'geral';

const CLOUD_ID=/^[a-f0-9]{64}$/;
const delivered=(m:MailRow)=>!m.deleted_at&&(!m.publication_state||m.publication_state==='delivered');
const at=(m:{delivered_at?:string|null;created_at?:string})=>m.delivered_at??m.created_at??'';
export function indexReceipts(receipts:ReceiptRef[],uid:string){
  const index=new Map<string,ReceiptRef>();
  for(const r of receipts)if(r.user_id===uid&&!index.has(r.letter_id))index.set(r.letter_id,r);
  return index;
}
const receiptOf=(ctx:QueueContext,id:string)=>ctx.receiptIndex?ctx.receiptIndex.get(id):ctx.receipts.find(r=>r.letter_id===id&&r.user_id===ctx.uid);

/** Um item do fio: resposta Cloud (gravada como missiva) ou resposta histórica. */
export type ThreadItem={
  id:string;author:string;content:string;at:string;authorUid:string|undefined;
  letter:MailRow|null;reply:ReplyRow|null;
  mine:(uid:string)=>boolean;isNewFor:(ctx:QueueContext)=>boolean;
};

export type Conversation={
  root:MailRow;letters:MailRow[];items:ThreadItem[];historical:ReplyRow[];
  kind:ConversationKind;kindLabel:string;lastAt:string;
  unreadLetterIds:(ctx:QueueContext)=>string[];
  lastIncomingLetterId:(uid:string)=>string|null;
  replyTarget:(uid:string,admin:boolean,editHouses:Set<string>,viewerPlayerId?:string|null,viewerRosterHouseId?:string|null)=>string|null;
  replyToHistoricalId:(uid:string,admin:boolean,editHouses:Set<string>)=>string|null;
};

export function conversationKind(root:Pick<LetterRow,'origin_house_id'|'recipient_house_id'|'letter_kind'|'sender_user_id'>):ConversationKind{
  if(!root.origin_house_id&&!root.recipient_house_id)return 'geral';
  if(!root.origin_house_id)return root.letter_kind==='geral'?'geral':'narrador';
  if(!root.recipient_house_id)return 'ao-narrador';
  return 'entre';
}
const KIND_LABEL:Record<ConversationKind,string>={narrador:'Do Narrador','ao-narrador':'Ao Narrador',entre:'Entre Casas',geral:'Geral'};

/** Letra pode ser respondida por este usuário? Espelha cloudReplyRoute do servidor. */
export function canReplyTo(m:MailRow,uid:string,admin:boolean,editHouses:Set<string>,
  viewerPlayerId?:string|null,viewerRosterHouseId?:string|null):boolean{
  if(!delivered(m)||m.sender_user_id===uid||
     !['firebase-cloud','imported'].includes(m.source??'')||
     m.source==='firebase-cloud'&&!CLOUD_ID.test(m.id))return false;
  // A direct-person letter is NOT a letter to the entire House. The backend
  // checks the original recipient person before mapping that person's House.
  if(admin)return !m.recipient_house_id&&!m.recipient_player_id&&Boolean(m.origin_house_id);
  if(m.source==='imported'&&m.letter_kind==='geral'&&!m.origin_house_id&&
     !m.recipient_house_id&&!m.recipient_player_id)return editHouses.size===1;
  const house=m.recipient_player_id
    ?m.recipient_player_id===viewerPlayerId?viewerRosterHouseId:null
    :m.recipient_house_id;
  return Boolean(house)&&editHouses.has(house as string)&&
    m.origin_house_id!==house;
}

export function buildConversations(letters:MailRow[],replies:ReplyRow[]):Conversation[]{
  const byId=new Map(letters.map(l=>[l.id,l]));
  const groups=new Map<string,MailRow[]>();
  for(const l of letters){
    // Respostas Cloud carregam conversation_id da carta raiz; lotes do
    // Narrador são entregas independentes e cada uma é sua própria raiz.
    const rootId=l.conversation_id&&l.conversation_id!==l.id&&byId.has(l.conversation_id)&&
      (!l.batch_key||byId.get(l.conversation_id)?.batch_key!==l.batch_key)?l.conversation_id:l.id;
    const list=groups.get(rootId)??[];list.push(l);groups.set(rootId,list);
  }
  const result:Conversation[]=[];
  for(const [rootId,members] of groups){
    const root=byId.get(rootId)??members[0]!;
    const children=members.filter(m=>m.id!==root.id).sort((a,b)=>at(a).localeCompare(at(b)));
    const ownIds=new Set(members.map(m=>m.id));
    const historical=replies.filter(r=>ownIds.has(r.letter_id)).sort((a,b)=>at(a).localeCompare(at(b)));
    const items:ThreadItem[]=[
      ...children.map(m=>({id:m.id,author:m.sender_name,content:m.content,at:at(m),authorUid:m.sender_user_id,letter:m,reply:null,
        mine:(uid:string)=>m.sender_user_id===uid,
        isNewFor:(ctx:QueueContext)=>delivered(m)&&m.sender_user_id!==ctx.uid&&!receiptOf(ctx,m.id)})),
      ...historical.map(r=>({id:r.id,author:r.author_name??'Resposta',content:r.content??'',at:at(r),authorUid:r.author_user_id,letter:null,reply:r,
        mine:(uid:string)=>r.author_user_id===uid,
        isNewFor:(ctx:QueueContext)=>{
          if(!deliveredReply(r)||r.author_user_id===ctx.uid)return false;
          const receipt=receiptOf(ctx,r.letter_id);
          return !receipt||Boolean(receipt.read_at&&receipt.read_at<at(r));
        }})),
    ].sort((a,b)=>a.at.localeCompare(b.at));
    const all=[root,...children];
    const kind=conversationKind(root);
    // The original narrator broadcast can have no House address at the
    // root. A delivered historical reply is still addressed to the narrator.
    // Verify the reply's recipient, not only the original letter category.
    const historicalAddressed=(r:ReplyRow,uid:string,admin:boolean,editHouses:Set<string>)=>
      deliveredReply(r)&&r.author_user_id!==uid&&
      (r.recipient_user_id===uid||
       (admin&&!root.origin_house_id&&
        r.recipient_user_id===root.sender_user_id&&
        r.author_user_id!==root.sender_user_id))&&
      (admin?kind==='ao-narrador'||kind==='narrador'||kind==='geral':
       kind!=='geral'||editHouses.size===1);
    result.push({root,letters:all,items,historical,kind,kindLabel:KIND_LABEL[kind],
      lastAt:[...(delivered(root)?[at(root)]:[]),...items.filter(i=>i.letter?delivered(i.letter):i.reply&&deliveredReply(i.reply)).map(i=>i.at)].sort().at(-1)??at(root),
      unreadLetterIds:(ctx)=>{
        const ids=all.filter(m=>delivered(m)&&m.sender_user_id!==ctx.uid&&!receiptOf(ctx,m.id)).map(m=>m.id);
        // Respostas históricas contam pela confirmação da carta a que pertencem.
        for(const l of all)if(!ids.includes(l.id)&&historical.some(r=>r.letter_id===l.id&&r.author_user_id!==ctx.uid&&deliveredReply(r))&&
          !isLetterRead(l.id,receiptOf(ctx,l.id),historical.filter(r=>r.author_user_id!==ctx.uid)))ids.push(l.id);
        return ids;
      },
      lastIncomingLetterId:(uid)=>all.filter(m=>delivered(m)&&m.sender_user_id!==uid).sort((a,b)=>at(a).localeCompare(at(b))).at(-1)?.id??null,
      replyTarget:(uid,admin,editHouses,viewerPlayerId,viewerRosterHouseId)=>{
        const cloud=all.filter(m=>canReplyTo(m,uid,admin,editHouses,viewerPlayerId,viewerRosterHouseId))
          .map(m=>({id:m.id,at:at(m)}));
        const old=historical.filter(r=>historicalAddressed(r,uid,admin,editHouses))
          .map(r=>({id:root.id,at:at(r)}));
        return [...cloud,...old].sort((a,b)=>a.at.localeCompare(b.at))
          .at(-1)?.id??null;
      },
      replyToHistoricalId:(uid,admin,editHouses)=>{
        const candidate=historical.filter(r=>historicalAddressed(r,uid,admin,editHouses)&&!r['lazily_delivered_imported'])
          .sort((a,b)=>at(a).localeCompare(at(b))).at(-1);
        const newestCloud=all.filter(m=>canReplyTo(m,uid,admin,editHouses))
          .sort((a,b)=>at(a).localeCompare(at(b))).at(-1);
        return candidate&&(!newestCloud||at(candidate)>at(newestCloud))
          ?candidate.id:null;
      },
    });
  }
  return result;
}

export function conversationUnread(c:Conversation,ctx:QueueContext):boolean{
  return c.unreadLetterIds(ctx).length>0;
}

/** Conversa dispensada pelo usuário ("Sem ação"): sai de "Sua vez" até chegar nova mensagem. */
export function conversationNoAction(c:Conversation,ctx:QueueContext):boolean{
  if(!ctx.admin&&c.kind!=='entre'){
    const history=weeklyActionDecisions(c);
    if(history.length){
      const target=c.replyToHistoricalId(ctx.uid,false,ctx.editHouses??new Set<string>())??c.replyTarget(ctx.uid,false,ctx.editHouses??new Set<string>(),ctx.viewerPlayerId,ctx.viewerRosterHouseId);
      return history.some(d=>d.round===ctx.openRound&&d.target===target&&d.state==='negligenciada');
    }
  }
  const receipt=receiptOf(ctx,c.root.id);
  const noActionAt=receipt?.no_action_at;
  if(!ctx.admin&&c.kind!=='entre'&&receipt?.no_action_round!==undefined&&receipt.no_action_round!==ctx.openRound)return false;
  if(!noActionAt)return false;
  return !c.lastAt||noActionAt>=c.lastAt;
}

/** O Narrador também pode dispensar Mediação, mesmo sem responder às Casas. */
export type WeeklyActionDecision={round:number;state:'prioritaria'|'negligenciada'|'pendente';target:string;house_id:string;reply_id:string|null};
export function weeklyActionDecisions(c:Conversation):WeeklyActionDecision[]{
 const raw=c.root['action_decisions'];
 return Array.isArray(raw)?(raw as WeeklyActionDecision[]).slice().sort((a,b)=>b.round-a.round):[];
}

/** Player decision filtering uses the decision week, not the root letter's delivery week.
 * Direct actions to the narrator also count, even when no incoming letter exists. */
export type PlayerDecisionFilter='todos'|'prioritaria'|'negligenciada'|'pendente';
export function playerDecisionWeeks(c:Conversation,uid:string):number[]{
 const weeks=weeklyActionDecisions(c).map(d=>d.round);
 for(const m of c.letters){
  if(!m.deleted_at&&m.sender_user_id===uid&&!m.recipient_house_id&&!m.recipient_player_id&&
     m.publication_state!=='draft'&&['alta','baixa'].includes(String(m['action_priority']))){
   const round=m['priority_charge_round']??m.creation_week??m.delivery_week;
   if(typeof round==='number')weeks.push(round);
  }
 }
 return [...new Set(weeks)];
}
export function matchesPlayerDecision(c:Conversation,ctx:QueueContext,state:PlayerDecisionFilter,round:number|null):boolean{
 if(state==='todos')return true;
 if(c.kind==='entre'||c.root.deleted_at)return false;
 const history=weeklyActionDecisions(c).filter(d=>round===null||d.round===round);
 if(state==='prioritaria')return history.some(d=>d.state===state)||c.letters.some(m=>{
  const week=m['priority_charge_round']??m.creation_week??m.delivery_week;
  return !m.deleted_at&&m.sender_user_id===ctx.uid&&!m.recipient_house_id&&!m.recipient_player_id&&
   m.publication_state!=='draft'&&['alta','baixa'].includes(String(m['action_priority']))&&(round===null||round===week);
 });
 if(state==='negligenciada')return history.some(d=>d.state===state);
 // Pending means a current incoming action with no current decision, never a historical guess.
 if(round!==ctx.openRound||!isActionableTurn(c,ctx))return false;
 const target=c.replyToHistoricalId(ctx.uid,false,ctx.editHouses??new Set<string>())??c.replyTarget(ctx.uid,false,ctx.editHouses??new Set<string>(),ctx.viewerPlayerId,ctx.viewerRosterHouseId);
 return !history.some(d=>d.target===target&&d.state!=='pendente');
}
export function consecutiveNeglectedWeeks(c:Conversation,round:number|null):number{
 if(round===null)return 0;
 const history=weeklyActionDecisions(c);
 let n=0;
 for(let w=round;w>0;w--){const rows=history.filter(d=>d.round===w);if(!rows.length||rows.some(d=>d.state!=='negligenciada'))break;n++;}
 return n;
}
export function canOfferNoAction(c:Conversation,ctx:QueueContext):boolean{
  return conversationNoAction(c,ctx)||isActionableTurn(c,ctx)||
    (ctx.admin&&c.kind==='entre'&&delivered(c.root));
}

/** Autor do último turno já entregue (rascunhos e programadas não contam). */
export function lastAuthor(c:Conversation):string|undefined{
  const turns=[...(delivered(c.root)?[{uid:c.root.sender_user_id,at:at(c.root)}]:[]),
    ...c.letters.slice(1).filter(delivered).map(m=>({uid:m.sender_user_id,at:at(m)})),
    ...c.historical.filter(deliveredReply).map(r=>({uid:r.author_user_id,at:at(r)}))];
  return turns.sort((a,b)=>a.at.localeCompare(b.at)).at(-1)?.uid;
}

const pendingOwn=(c:Conversation,ctx:QueueContext,state:string)=>c.letters.some(m=>!m.deleted_at&&
  m.publication_state===state&&(m.sender_user_id===ctx.uid||(ctx.admin&&state==='scheduled')))||
  c.historical.some(r=>!r.deleted_at&&r.publication_state===state&&(r.author_user_id===ctx.uid||(ctx.admin&&state==='scheduled')));

/** Verdadeiro quando a última palavra é do outro lado e o usuário pode responder (independente de "Sem ação"). */
export function isActionableTurn(c:Conversation,ctx:QueueContext):boolean{
  const edit=ctx.editHouses??new Set<string>();
  return !c.root.deleted_at&&c.replyTarget(ctx.uid,ctx.admin,edit,ctx.viewerPlayerId,ctx.viewerRosterHouseId)!==null&&lastAuthor(c)!==ctx.uid&&
    (!ctx.admin||!pendingOwn(c,ctx,'draft'))&&!pendingOwn(c,{...ctx,admin:false},'scheduled');
}

export function queueMembers(q:QueueId,list:Conversation[],ctx:QueueContext):Conversation[]{
  const live=list.filter(c=>!c.root.deleted_at);
  switch(q){
    case 'attention':return ctx.admin
      ?live.filter(c=>!conversationNoAction(c,ctx)&&(
        isActionableTurn(c,ctx)||(c.kind==='entre'&&delivered(c.root))))
      :live.filter(c=>conversationUnread(c,ctx));
    case 'yourturn':return live.filter(c=>isActionableTurn(c,ctx)&&!conversationNoAction(c,ctx));
    case 'waiting':return live.filter(c=>delivered(c.root)&&lastAuthor(c)===ctx.uid);
    case 'mediation':return live.filter(c=>c.kind==='entre'&&!conversationNoAction(c,ctx));
    case 'scheduled':return live.filter(c=>pendingOwn(c,ctx,'scheduled'));
    case 'drafts':return live.filter(c=>pendingOwn(c,ctx,'draft'));
    case 'trash':return list.filter(c=>Boolean(c.root.deleted_at));
    default:return live;
  }
}

/** Quantidade de conversas na fila "Sua vez" (mesma regra da Chancelaria, já excluindo "Sem ação"). */
export function yourTurnCount(
  letters:MailRow[],replies:ReplyRow[],receipts:ReceiptRef[],
  uid:string,admin:boolean,openRound:number|null,editHouses?:Set<string>,
  viewerPlayerId?:string|null,viewerRosterHouseId?:string|null,
):number{
  const convs=buildConversations(letters,replies);
  return queueMembers('yourturn',convs,{uid,admin,receipts,receiptIndex:indexReceipts(receipts,uid),openRound,...(editHouses?{editHouses}:{}),viewerPlayerId,viewerRosterHouseId}).length;
}

export function visibleDecision(c:Conversation,week:string,state:string,house=''){
  return weeklyActionDecisions(c).find(d=>(!week||String(d.round)===week)&&(!state||d.state===state)&&(!house||d.house_id===house));
}

export function weeklyHouseRows(list:Conversation[],round:number){
  const rows=new Map<string,{received:number;prioritaria:number;negligenciada:number;pendente:number}>();
  for(const c of list){
    if(c.root.deleted_at||c.kind==='entre')continue;
    const incoming=c.letters.filter(m=>delivered(m)&&!m.origin_house_id&&m.recipient_house_id&&m.delivery_week===round);
    const decisions=weeklyActionDecisions(c).filter(d=>d.round===round);
    const houses=new Set([...incoming.map(m=>m.recipient_house_id!),...decisions.map(d=>d.house_id)]);
    for(const id of houses){
      const row=rows.get(id)??{received:0,prioritaria:0,negligenciada:0,pendente:0};
      const received=incoming.filter(m=>m.recipient_house_id===id);
      if(received.length)row.received++;
      const choices=decisions.filter(d=>d.house_id===id);
      const states=new Set(choices.map(d=>d.state));
      const last=received.at(-1);
      if(last&&!choices.some(d=>d.target===last.id)&&
        !c.letters.some(m=>delivered(m)&&m.origin_house_id===id&&at(m)>=at(last))&&
        !c.historical.some(r=>deliveredReply(r)&&r.author_user_id!==last.sender_user_id&&at(r)>=at(last)))states.add('pendente');
      for(const state of states)row[state]++;
      rows.set(id,row);
    }
  }
  return [...rows.entries()];
}
