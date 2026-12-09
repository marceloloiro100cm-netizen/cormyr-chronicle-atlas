/**
 * Acervo de missivas para download (Markdown para IA e PDF para leitura).
 *
 * Modelo único, puro e seguro para o navegador: as duas saídas leem o mesmo
 * fio, os mesmos autores, destinatários, datas e estados, e o mesmo texto
 * literal. Nada aqui consulta o banco: quem chama entrega apenas o que o
 * servidor já liberou para aquele leitor (mail_page), então o jogador baixa
 * somente as missivas que pode ler, e o Narrador, o acervo integral.
 */
import {buildConversations,type MailRow,type ReplyRow} from '@/components/players/chancelaria/chancelaria-model';
import {campaignMediaParts,contentParts} from '@/lib/campaign-content';
import {formatDate,parseDate} from '@/lib/calendar/harptos';
import {NARRATION_GROUPS} from '@/lib/mail-groups';
import {CAMPAIGN_LOCALE_TAG} from '@/lib/i18n/format';

export type ArchiveHouse={id:string;name:string;crest?:string|null};
export type ArchivePlayer={id:string;name:string;user_id?:string|null;roster_house_id?:string|null};
export type ArchiveViewer={
 /** narrador: acervo integral; jogador: só o que esta conta pode ler. */
 role:'narrador'|'jogador';
 /** Ex.: "Narrador" ou "Casa Erdenor". */
 label:string;
 uid:string;
 /** Casas do jogador (destacadas no índice). */
 houseIds?:string[];
};
export type ArchiveBody=
 |{type:'text';text:string}
 |{type:'image';path:string;caption:string}
 |{type:'audio';path:string;title:string}
 |{type:'video';path:string;title:string}
 |{type:'embed';kind:'youtube'|'drive';id:string;title:string};
export type ArchiveState='delivered'|'scheduled'|'draft'|'other';
export type ArchiveMessage={
 /** Código estável dentro do arquivo: C3.M2 */
 code:string;number:number;id:string;original:boolean;
 author:string;authorHouseId:string|null;recipient:string;recipientHouseId:string|null;
 state:ArchiveState;stateLabel:string;
 campaignDate:string|null;campaignDateLabel:string;
 createdAt:string|null;deliveredAt:string|null;creationWeek:number|null;deliveryWeek:number|null;
 replyTo:string|null;origin:string;courtAssignment:string|null;
 body:ArchiveBody[];
};
export type ArchiveConversation={
 code:string;number:number;id:string;subject:string;kindLabel:string;
 groups:string[];week:string;houseIds:string[];messages:ArchiveMessage[];
};
export type ArchiveHouseEntry={
 houseId:string;name:string;crest:string|null;mine:boolean;
 written:ArchiveMessage[];received:ArchiveMessage[];conversations:string[];
};
export type MailArchive={
 viewer:ArchiveViewer;extractedAt:string;campaignDate:string|null;
 conversations:ArchiveConversation[];houses:ArchiveHouseEntry[];
 totals:{conversations:number;messages:number;replies:number;media:number};
 states:[string,number][];
};

const changed=()=>new Error('O acervo mudou ou a consulta veio incompleta. Tente baixar novamente.');
const str=(v:unknown)=>typeof v==='string'&&v.trim()?v.trim():null;
const num=(v:unknown)=>typeof v==='number'&&Number.isFinite(v)?v:null;
const oneLine=(v:unknown,fallback='Não informado')=>String(v??fallback).replace(/[\r\n]+/g,' ').trim()||fallback;

export function archiveState(v:unknown):{state:ArchiveState;label:string}{
 if(v==='draft')return {state:'draft',label:'Rascunho (não enviado)'};
 if(v==='scheduled')return {state:'scheduled',label:'Programada (não entregue)'};
 if(v==='delivered'||!v)return {state:'delivered',label:'Entregue'};
 return {state:'other',label:oneLine(v)};
}

/** Texto literal com os marcadores internos convertidos em partes legíveis. */
export function archiveBody(content:string):ArchiveBody[]{
 const out:ArchiveBody[]=[];
 const pushText=(text:string)=>{if(text)out.push({type:'text',text});};
 for(const media of campaignMediaParts(content)){
  if('text' in media){
   for(const piece of contentParts(media.text)){
    if('text' in piece)pushText(piece.text);
    else out.push({type:'image',path:piece.path,caption:piece.caption.trim()});
   }
  }else if(media.kind==='audio'||media.kind==='video')out.push({type:media.kind,path:media.path,title:media.title});
  else out.push({type:'embed',kind:media.kind,id:media.id,title:media.title});
 }
 return out;
}

export function buildMailArchive({mail,houses,players,viewer,extractedAt,campaignDate}:{
 mail:{total:number;letters:MailRow[];replies:ReplyRow[]};
 houses:ArchiveHouse[];players:ArchivePlayer[];viewer:ArchiveViewer;
 extractedAt:string;campaignDate?:string|null|undefined;
}):MailArchive{
 const houseById=new Map<string,ArchiveHouse>();
 for(const h of houses)if(h?.id&&!houseById.has(h.id))houseById.set(h.id,h);
 const houseName=(id:string|null|undefined)=>id?houseById.get(id)?.name??id:null;
 const playerById=(id:unknown)=>typeof id==='string'?players.find(p=>p.id===id):undefined;
 const playerByUid=(id:unknown)=>typeof id==='string'?players.find(p=>p.user_id===id):undefined;
 const named=(name:unknown,houseId:string|null)=>{
  const h=houseName(houseId),n=oneLine(name,'Remetente não registrado');
  return h&&!n.toLocaleLowerCase(CAMPAIGN_LOCALE_TAG).includes(h.toLocaleLowerCase(CAMPAIGN_LOCALE_TAG))?n+' (Casa '+h+')':n;
 };

 const letters=mail.letters.filter(l=>!l.deleted_at);
 const ids=new Set(letters.map(l=>l.id));
 const replies=mail.replies.filter(r=>!r.deleted_at&&ids.has(r.letter_id));
 const sorted=buildConversations(letters,replies).sort((a,b)=>
  (a.root.delivery_week??Number.MAX_SAFE_INTEGER)-(b.root.delivery_week??Number.MAX_SAFE_INTEGER)||
  String(a.root['campaign_date']??'9999').localeCompare(String(b.root['campaign_date']??'9999'))||
  a.root.created_at.localeCompare(b.root.created_at)||a.root.id.localeCompare(b.root.id));
 const counted=sorted.reduce((n,c)=>n+1+c.items.length,0);
 if(counted!==letters.length+replies.length)throw changed();

 const letterRecipient=(m:MailRow):{label:string;house:string|null}=>{
  const historic=str(m.historical_recipient_name);
  const direct=playerById(m.recipient_player_id);
  const house=m.recipient_house_id??direct?.roster_house_id??null;
  if(historic)return {label:historic,house};
  if(m.recipient_player_id)return {label:direct?named(direct.name,direct.roster_house_id??null):'Jogador não identificado',house};
  if(m.recipient_house_id)return {label:'Casa '+houseName(m.recipient_house_id),house};
  if(m.origin_house_id||m.sender_player_id)return {label:'Narrador',house:null};
  return {label:m.letter_kind==='geral'?'Geral (todas as Casas)':'Destinatário não registrado',house:null};
 };

 const conversations:ArchiveConversation[]=sorted.map((c,ci)=>{
  const number=ci+1,code='C'+number,root=c.root;
  const messages:ArchiveMessage[]=[];
  const add=(record:Record<string,unknown>,input:{id:string;author:string;authorHouseId:string|null;
   recipient:{label:string;house:string|null};content:string;replyTo:string|null})=>{
   const n=messages.length+1;
   const {state,label}=archiveState(record['publication_state']);
   const date=str(record['campaign_date']);
   messages.push({code:code+'.M'+n,number:n,id:input.id,original:n===1,
    author:input.author,authorHouseId:input.authorHouseId,
    recipient:input.recipient.label,recipientHouseId:input.recipient.house,
    state,stateLabel:label,campaignDate:date,
    campaignDateLabel:date&&parseDate(date)?formatDate(date):'Sem data de Cormyr',
    createdAt:str(record['created_at']),deliveredAt:str(record['delivered_at']),
    creationWeek:num(record['creation_week']),deliveryWeek:num(record['delivery_week']),
    replyTo:input.replyTo,
    origin:oneLine(record['source']??(n>1?'Resposta histórica':'Não registrada')),
    courtAssignment:str(record['court_assignment']),
    body:archiveBody(input.content)});
  };
  const letterAuthorHouse=(l:MailRow)=>l.origin_house_id??playerById(l.sender_player_id)?.roster_house_id??null;
  add(root,{id:root.id,author:named(root.sender_name,letterAuthorHouse(root)),authorHouseId:letterAuthorHouse(root),
   recipient:letterRecipient(root),content:root.content,replyTo:null});
  for(const item of c.items){
   if(item.letter){
    const l=item.letter;
    add(l,{id:l.id,author:named(l.sender_name,letterAuthorHouse(l)),authorHouseId:letterAuthorHouse(l),
     recipient:letterRecipient(l),content:l.content,replyTo:str(l['reply_to_id'])??root.id});
   }else if(item.reply){
    const r=item.reply,record=r as unknown as Record<string,unknown>;
    const author=playerByUid(r.author_user_id),target=playerByUid(r.recipient_user_id);
    const authorHouse=str(record['house_id'])??author?.roster_house_id??null;
    // Resposta histórica ao remetente de uma carta do Narrador vai ao Narrador.
    const toNarrator=r.recipient_user_id&&(r.recipient_user_id===(viewer.role==='narrador'?viewer.uid:null)||
     (!root.origin_house_id&&r.recipient_user_id===root.sender_user_id));
    add(record,{id:r.id,author:named(r.author_name??author?.name??'Resposta',authorHouse),authorHouseId:authorHouse,
     recipient:toNarrator?{label:'Narrador',house:null}
      :target?{label:named(target.name,target.roster_house_id??null),house:target.roster_house_id??null}
      :{label:'Destinatário não registrado',house:null},
     content:r.content??'',replyTo:r.reply_to_id??r.letter_id});
   }
  }
  const houseIds=[...new Set(messages.flatMap(m=>[m.authorHouseId,m.recipientHouseId]).filter((x):x is string=>Boolean(x)))];
  const groups=NARRATION_GROUPS.filter(g=>g.houseIds.some(id=>houseIds.includes(id))).map(g=>g.label);
  return {code,number,id:root.id,subject:oneLine(root.subject,'Sem assunto'),kindLabel:c.kindLabel,
   groups,week:oneLine(root.delivery_week??root.letter_number),houseIds,messages};
 });

 // Índice por Casa: o que cada Casa escreveu e recebeu, com os códigos do fio.
 const entries=new Map<string,ArchiveHouseEntry>();
 const entry=(id:string)=>{
  let e=entries.get(id);
  if(!e){
   const h=houseById.get(id);
   e={houseId:id,name:h?.name??id,crest:h?.crest??null,mine:Boolean(viewer.houseIds?.includes(id)),
    written:[],received:[],conversations:[]};
   entries.set(id,e);
  }
  return e;
 };
 for(const c of conversations){
  for(const m of c.messages){
   if(m.authorHouseId)entry(m.authorHouseId).written.push(m);
   if(m.recipientHouseId&&m.recipientHouseId!==m.authorHouseId)entry(m.recipientHouseId).received.push(m);
  }
  for(const id of c.houseIds){const e=entry(id);if(!e.conversations.includes(c.code))e.conversations.push(c.code);}
 }
 const housesOut=[...entries.values()].sort((a,b)=>Number(b.mine)-Number(a.mine)||a.name.localeCompare(b.name,CAMPAIGN_LOCALE_TAG));

 const all=conversations.flatMap(c=>c.messages);
 const states=all.reduce((out,m)=>{out.set(m.stateLabel,(out.get(m.stateLabel)??0)+1);return out;},new Map<string,number>());
 return {viewer,extractedAt,campaignDate:campaignDate??null,conversations,houses:housesOut,
  totals:{conversations:conversations.length,messages:all.length,replies:all.length-conversations.length,
   media:all.reduce((n,m)=>n+m.body.filter(b=>b.type!=='text').length,0)},
  states:[...states]};
}

/* ---------- Markdown para IA ---------- */

/** Rótulo de anexo usado no Markdown e na cópia para IA. */
export function archiveMediaLabel(part:Exclude<ArchiveBody,{type:'text'}>):string{
 if(part.type==='image')return `[Imagem anexa: ${part.caption||'sem legenda'}]`;
 if(part.type==='audio')return `[Áudio: ${part.title||'sem título'}. Consulte o vídeo ou áudio no site]`;
 if(part.type==='video')return `[Vídeo: ${part.title||'sem título'}. Consulte o vídeo ou áudio no site]`;
 return `[${part.kind==='youtube'?'Vídeo do YouTube':'Mídia do Google Drive'}: ${part.title}. Consulte o vídeo ou áudio no site]`;
}
export function archiveBodyText(body:ArchiveBody[]):string{
 return body.map(p=>p.type==='text'?p.text:'\n'+archiveMediaLabel(p)+'\n').join('').replace(/\n{3,}/g,'\n\n').trim();
}
function fenced(text:string){
 // Texto literal, mesmo que contenha Markdown ou cercas de código.
 let length=3;
 for(const m of text.matchAll(/`+/g))length=Math.max(length,m[0].length+1);
 const fence='`'.repeat(length);
 return [fence+'text',text,fence].join('\n');
}
const dateWithKey=(m:ArchiveMessage)=>m.campaignDate?`${m.campaignDateLabel} (${m.campaignDate})`:m.campaignDateLabel;

export function formatMailArchiveMarkdown(archive:MailArchive):string{
 const {viewer,totals}=archive;
 const scope=viewer.role==='narrador'
  ?'acervo integral ativo do Narrador, de todas as Casas e semanas, sem os filtros da tela.'
  :`somente as missivas que ${viewer.label} pode ler no site, sem os filtros da tela.`;
 const lines=[`# Missivas · Atlas Cormyr · ${viewer.label}`,'',
  '- **Extraído em (UTC):** '+oneLine(archive.extractedAt),
  '- **Data da campanha:** '+(archive.campaignDate&&parseDate(archive.campaignDate)?`${formatDate(archive.campaignDate)} (${archive.campaignDate})`:oneLine(archive.campaignDate)),
  '- **Escopo:** '+scope,
  '- **Conversas:** '+totals.conversations,
  '- **Mensagens:** '+totals.messages+' ('+totals.conversations+' originais e '+totals.replies+' respostas)',
  '- **Estados:** '+(archive.states.map(([s,n])=>s+': '+n).join(' · ')||'Sem mensagens'),
  '- **Anexos:** '+totals.media+' (imagens, áudios e vídeos ficam no site; aqui aparecem como marcadores)','',
  '## Como ler este arquivo','',
  '1. Cada conversa tem um código (C1, C2…) e cada mensagem dentro dela também (C1.M1 é a missiva original, C1.M2 a primeira resposta).',
  '2. Para atender a um pedido como "leia a Casa X", use o **Índice por Casa**: ele lista, pelo código, tudo o que a Casa escreveu e recebeu. Depois leia as mensagens em **Conversas**, que mantêm o fio inteiro na ordem em que aconteceu.',
  '3. O texto de cada mensagem está entre cercas `text`, literal, sem correções. Anexos aparecem como [Imagem anexa: …], [Áudio: …] ou [Vídeo: …].',
  '4. Rascunhos e programadas ainda não são acontecimentos confirmados na campanha: respeite o estado de cada mensagem.',
  '5. Lixeira, notas privadas do Narrador e auditoria não fazem parte deste arquivo.',''];

 lines.push('## Índice por Casa','');
 if(!archive.houses.length)lines.push('Nenhuma Casa identificada nas missivas deste arquivo.','');
 for(const h of archive.houses){
  lines.push(`### Casa ${h.name}${h.mine?' (sua Casa)':''}`,'',
   `- **Conversas com a Casa:** ${h.conversations.join(', ')||'nenhuma'}`,
   `- **Escritas pela Casa (${h.written.length}):**`);
  for(const m of h.written)lines.push(`  - ${m.code} · ${m.campaignDateLabel} · ${subjectOf(archive,m)} · por ${m.author} · para ${m.recipient} · ${m.stateLabel}`);
  if(!h.written.length)lines.push('  - nenhuma');
  lines.push(`- **Recebidas pela Casa (${h.received.length}):**`);
  for(const m of h.received)lines.push(`  - ${m.code} · ${m.campaignDateLabel} · ${subjectOf(archive,m)} · de ${m.author} · ${m.stateLabel}`);
  if(!h.received.length)lines.push('  - nenhuma');
  lines.push('');
 }

 lines.push('## Conversas','');
 for(const c of archive.conversations){
  lines.push('---','',`### ${c.code} · ${c.subject}`,'',
   '- **ID:** '+c.id,'- **Tipo:** '+c.kindLabel,
   '- **Casas envolvidas:** '+(c.houseIds.map(id=>'Casa '+(archive.houses.find(h=>h.houseId===id)?.name??id)).join(', ')||'nenhuma (Narrador)'),
   '- **Grupo:** '+(c.groups.join(' / ')||'Não registrado'),
   '- **Semana:** '+c.week,'- **Mensagens:** '+c.messages.length,'');
  for(const m of c.messages){
   lines.push(`#### ${m.code} · ${m.original?'Missiva original':'Resposta '+(m.number-1)}`,'',
    '- **ID:** '+m.id,'- **De:** '+m.author,
    '- **Casa autora:** '+(m.authorHouseId?archive.houses.find(h=>h.houseId===m.authorHouseId)?.name??m.authorHouseId:'Narrador ou sem Casa'),
    '- **Para:** '+m.recipient,'- **Status:** '+m.stateLabel,
    '- **Data de Cormyr:** '+dateWithKey(m),
    '- **Registro (UTC):** '+oneLine(m.createdAt),'- **Entrega (UTC):** '+oneLine(m.deliveredAt),
    '- **Semana de criação:** '+oneLine(m.creationWeek),'- **Semana de entrega:** '+oneLine(m.deliveryWeek),
    '- **Origem:** '+m.origin);
   if(m.replyTo)lines.push('- **Em resposta a:** '+m.replyTo);
   if(m.courtAssignment)lines.push('- **Vínculo de corte:** '+m.courtAssignment);
   lines.push('',fenced(archiveBodyText(m.body)),'');
  }
 }
 return lines.join('\n')+'\n';
}
function subjectOf(archive:MailArchive,m:ArchiveMessage){
 const c=archive.conversations.find(x=>m.code.startsWith(x.code+'.'));
 return '"'+(c?.subject??'Sem assunto')+'"';
}

export function archiveFileName(archive:MailArchive,ext:'md'|'pdf'){
 const who=archive.viewer.label.normalize('NFC').replace(/[^\p{L}\p{N} _-]+/gu,'').trim()||'Missivas';
 const stamp=archive.extractedAt.slice(0,16).replace('T',' ').replace(':','h');
 return `Missivas - ${who} - ${stamp}.${ext}`;
}
