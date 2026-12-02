export type LetterRow = {
  campaign_date?:string|null;
  historical_recipient_name?:string|null;historical_source?:string|null;
 origin_house_id?:string|null;court_member_id?:string|null;court_assignment?:string|null;military_unit_id?:string|null;house_sheet_version?:number|null;batch_key?:string|null;recipient_read?:boolean;
  id: string;
  sender_user_id: string;
  sender_player_id?: string | null;
  version?: number;
  sender_name: string;
  recipient_house_id: string | null;
  recipient_player_id: string | null;
  subject: string;
  content: string;
  created_at: string;
  sync_state: string;
  last_synced_at: string | null;
  letter_number: number | null;
  letter_kind: 'geral' | 'reservada';
  publication_state?: string;
  delivery_week?: number | null;
  creation_week?: number | null;
  conversation_id?: string | null;
  deleted_at?: string | null;
  delivered_at?: string | null;
};

/** Missing playable-house registration must not turn an external historical
 * letter into a fictitious message to the Narrador. */
export function mailRecipientLabel(
 letter:Pick<LetterRow,'historical_recipient_name'|'recipient_house_id'|'recipient_player_id'>,
 houseName:(id:string)=>string|undefined,
 playerName:(id:string)=>string|undefined,
):string {
 if(letter.historical_recipient_name)return letter.historical_recipient_name;
 if(letter.recipient_house_id)return 'Casa '+(houseName(letter.recipient_house_id)??letter.recipient_house_id);
 if(letter.recipient_player_id)return playerName(letter.recipient_player_id)??'Jogador';
 return 'Narrador';
}

export type LetterGroup = {
  number: number | null;
  letters: LetterRow[];
};

export type ReplyRef = {id?:string;letter_id:string;created_at?:string;delivered_at?:string|null;publication_state?:string;author_user_id?:string;recipient_user_id?:string;delivery_week?:number|null;creation_week?:number|null;deleted_at?:string|null};
export const deliveredReply = (r:ReplyRef) => !r.deleted_at && (!r.publication_state || r.publication_state==='delivered');
export const hasDeliveredAnswer = (l:LetterRow,replies:ReplyRef[]) => replies.some(r=>r.letter_id===l.id&&deliveredReply(r)&&r.author_user_id!==l.sender_user_id);
/** Cartas de um mesmo envio em lote são entregas independentes. O batch_key
 * agrupa o envio administrativo, nunca as respostas privadas dos destinatários. */
export function relatedConversationLetters(letter:LetterRow,letters:LetterRow[]):LetterRow[]{
 if(!letter.conversation_id)return [];
 return letters.filter(other=>other.id!==letter.id&&other.conversation_id===letter.conversation_id
   &&(!letter.batch_key||other.batch_key!==letter.batch_key))
   .sort((a,b)=>a.created_at.localeCompare(b.created_at));
}
export type ReceiptRef = {letter_id:string;user_id:string;read_at?:string;no_action_at?:string|null};

/** Momento da informação mais recente de uma missiva (a resposta entregue mais nova). */
export function lastReplyActivity(letterId:string, replies:ReplyRef[], userId?:string):string {
  return replies.reduce((latest,r)=>{
    if(r.letter_id!==letterId||!deliveredReply(r)||(userId&&r.author_user_id===userId))return latest;
    const t=r.delivered_at??r.created_at??'';
    return t>latest?t:latest;
  },'');
}

/** Qual participante deve responder ao último turno já entregue?
 * Rascunhos e mensagens programadas não mudam o turno ativo. */
export function narratorThreadStage(letter:LetterRow,replies:ReplyRef[],narratorId:string):'awaiting-house'|'awaiting-narrator'|null {
  const turns:{author:string;time:string;rank:number;id:string}[]=[];
  if(!letter.deleted_at&&(!letter.publication_state||letter.publication_state==='delivered'))
    turns.push({author:letter.sender_user_id,time:letter.delivered_at??letter.created_at,rank:0,id:letter.id});
  for(const reply of replies)if(reply.letter_id===letter.id&&deliveredReply(reply)&&reply.author_user_id)
    turns.push({author:reply.author_user_id,time:reply.delivered_at??reply.created_at??'',rank:1,id:reply.id??''});
  turns.sort((a,b)=>b.time.localeCompare(a.time)||b.rank-a.rank||b.id.localeCompare(a.id));
  const last=turns[0];
  if(!last)return null;
  if(last.author===narratorId)return 'awaiting-house';
  const involved=letter.sender_user_id===narratorId||
    (letter.recipient_house_id===null&&letter.recipient_player_id===null)||
    replies.some(r=>r.letter_id===letter.id&&deliveredReply(r)&&r.author_user_id===narratorId);
  return involved?'awaiting-narrator':null;
}

/** Uma missiva lida volta a ser não lida quando chega resposta mais nova que a leitura. */
export function isLetterRead(letterId:string, receipt:ReceiptRef|undefined, replies:ReplyRef[]):boolean {
  if(!receipt)return false;
  const lastReply=lastReplyActivity(letterId,replies,receipt.user_id);
  return !lastReply||!receipt.read_at||receipt.read_at>=lastReply;
}

/** Missivas recebidas do narrador, agrupadas por número (mais recente primeiro). */
export function groupReceivedLetters(letters: LetterRow[], userId: string, includeOutgoing = false): LetterGroup[] {
  const received = includeOutgoing ? letters : letters.filter((l) => l.sender_user_id !== userId);
  const byNumber = new Map<number | null, LetterRow[]>();
  for (const letter of received) {
    const key = letter.letter_number;
    const list = byNumber.get(key) ?? [];
    list.push(letter);
    byNumber.set(key, list);
  }
  return [...byNumber.entries()]
    .sort(([a], [b]) => (b ?? -1) - (a ?? -1))
    .map(([number, group]) => ({
      number,
      letters: group.sort((x, y) => y.created_at.localeCompare(x.created_at)),
    }));
}

/** Missivas escritas pelo próprio jogador, mais recentes primeiro. */
export function sentLetters(letters: LetterRow[], userId: string): LetterRow[] {
  return letters
    .filter((l) => l.sender_user_id === userId)
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
}

/** Próximo número de missiva do narrador. */
export function nextLetterNumber(letters: {letter_number:number|null}[]): number {
  return letters.reduce((max, l) => Math.max(max, l.letter_number ?? 0), 0) + 1;
}

/**
 * Missivas que chegaram ao usuário e ainda não foram abertas: recebidas (não escritas por ele),
 * não excluídas, já entregues, sem registro de leitura — ou lidas antes de uma resposta mais nova.
 * Segue exatamente a mesma regra do rótulo "Não lida" e do filtro de leitura da lista.
 */
export function unreadReceivedCount(letters: LetterRow[], replies: ReplyRef[], receipts: ReceiptRef[], userId: string, isNarrator=false): number {
  return letters.filter((l) => {
    // Narrador recebe uma notificação virtual de mediação por missiva entregue
    // entre casas. Não cria outra campaign_letter nem altera a privacidade dos jogadores.
    const mediatedHouseMail=isNarrator&&l.sender_player_id!=null&&l.recipient_house_id!=null;
    if(isNarrator&&!mediatedHouseMail&&l.sender_user_id!==userId&&
       (l.recipient_house_id!==null||l.recipient_player_id!==null)&&
       !replies.some(r=>r.letter_id===l.id&&deliveredReply(r)&&r.author_user_id===userId))return false;
    if (l.sender_user_id === userId && !replies.some(r=>r.letter_id===l.id&&deliveredReply(r)&&r.author_user_id!==userId)) return false;
    if (l.deleted_at) return false;
    if (l.publication_state && l.publication_state !== 'delivered') return false;
    const receipt = receipts.find((r) => r.letter_id === l.id && r.user_id === userId);
    return !isLetterRead(l.id, receipt, replies);
  }).length;
}
