import {buildConversations,type MailRow,type ReplyRow} from './chancelaria-model';
import {NARRATION_GROUPS} from '@/lib/mail-groups';

export type ExportMailPage={total:number;letters:MailRow[];replies:ReplyRow[]};
export type ExportPlayer={id:string;name:string;user_id?:string|null;roster_house_id?:string|null};
export type ExportHouse={id:string;name:string};
const PAGE_SIZE=50;
const changed=()=>new Error('O acervo mudou ou a consulta veio incompleta. Tente exportar novamente.');

/** Fresh pages, not the filtered UI cache. Fail closed rather than download a partial archive. */
export async function readExportMail(readPage:(page:number,size:number)=>Promise<ExportMailPage>):Promise<ExportMailPage>{
 const letters=new Map<string,MailRow>(),replies=new Map<string,ReplyRow>();
 let total=-1;
 for(let page=0;;page++){
  const result=await readPage(page,PAGE_SIZE);
  if(!result||!Number.isSafeInteger(result.total)||result.total<0||!Array.isArray(result.letters)||!Array.isArray(result.replies))throw changed();
  if(page===0)total=result.total;
  if(result.total!==total||result.letters.length!==Math.min(PAGE_SIZE,Math.max(0,total-page*PAGE_SIZE)))throw changed();
  const pageIds=new Set(result.letters.map(l=>l.id));
  for(const letter of result.letters){
   if(!letter.id||letters.has(letter.id)||typeof letter.content!=='string')throw changed();
   letters.set(letter.id,letter);
  }
  for(const reply of result.replies){
   if(!reply.id||replies.has(reply.id)||!pageIds.has(reply.letter_id)||typeof reply.content!=='string')throw changed();
   replies.set(reply.id,reply);
  }
  if(letters.size===total)break;
 }
 return {total,letters:[...letters.values()],replies:[...replies.values()]};
}

const value=(v:unknown)=>typeof v==='string'&&v.trim()?v.trim():null;
const label=(v:unknown)=>String(v??'Não informado').replace(/[\r\n]+/g,' ').trim()||'Não informado';
const state=(v:unknown)=>v==='draft'?'Rascunho (não enviado)':v==='scheduled'?'Programada (não entregue)':v==='delivered'||!v?'Entregue':label(v);
function body(text:string){
 // Keep verbatim text, even if it contains Markdown or a code fence itself.
 let length=3;
 for(const m of text.matchAll(/`+/g))length=Math.max(length,m[0].length+1);
 const fence='`'.repeat(length);
 return [fence+'text',text,fence].join('\n');
}

export function formatMailArchive({mail,houses,players,narratorId,extractedAt,campaignDate}:{
 mail:ExportMailPage;houses:ExportHouse[];players:ExportPlayer[];narratorId:string;extractedAt:string;campaignDate?:string|undefined;
}):{markdown:string;conversations:number;messages:number}{
 const houseName=(id:string|null|undefined)=>id?houses.find(h=>h.id===id)?.name??id:null;
 const player=(id:string|null|undefined)=>players.find(p=>id&&p.id===id);
 const user=(id:string|null|undefined)=>players.find(p=>id&&p.user_id===id);
 const named=(name:unknown,houseId:string|null|undefined)=>{const h=houseName(houseId);return label(name)+(h?' (Casa '+label(h)+')':'');};
 const recipient=(m:MailRow)=>{
  const historic=value(m.historical_recipient_name);
  if(historic)return historic;
  if(m.recipient_player_id){const p=player(m.recipient_player_id);return p?named(p.name,p.roster_house_id):'Jogador não identificado';}
  if(m.recipient_house_id)return 'Casa '+houseName(m.recipient_house_id);
  if(m.origin_house_id||m.sender_player_id)return 'Narrador';
  return m.letter_kind==='geral'?'Geral (sem destinatário individual registrado)':'Destinatário não registrado';
 };
 const letters=mail.letters.filter(l=>!l.deleted_at);
 const ids=new Set(letters.map(l=>l.id));
 const replies=mail.replies.filter(r=>!r.deleted_at&&ids.has(r.letter_id));
 const conversations=buildConversations(letters,replies).sort((a,b)=>
  (a.root.delivery_week??Number.MAX_SAFE_INTEGER)-(b.root.delivery_week??Number.MAX_SAFE_INTEGER)||
  (a.root.campaign_date??'9999').localeCompare(b.root.campaign_date??'9999')||
  a.root.created_at.localeCompare(b.root.created_at)||a.root.id.localeCompare(b.root.id));
 const messages=letters.length+replies.length;
 const counted=conversations.reduce((n,c)=>n+1+c.items.length,0);
 if(counted!==messages)throw changed();
 const states=[...letters,...replies].reduce((out,m)=>{const s=state(m.publication_state);out.set(s,(out.get(s)??0)+1);return out;},new Map<string,number>());
 const lines=['# Missivas - Site | Atlas de Cormyr','',
  '- **Extraído em (UTC):** '+label(extractedAt),
  '- **Data da campanha:** '+label(campaignDate),
  '- **Escopo:** acervo integral ativo acessível ao Narrador, de todas as casas e semanas, sem filtros de tela.',
  '- **Atenção:** rascunhos e programadas não são acontecimentos confirmados; respeite o estado de cada mensagem. Lixeira, notas privadas e auditoria excluídas.',
  '- **Anexos:** referências originais preservadas no texto; arquivos binários não incorporados.',
  '- **Conversas:** '+conversations.length,
  '- **Mensagens:** '+messages+' ('+conversations.length+' originais e '+(messages-conversations.length)+' respostas)',
  '- **Estados:** '+([...states].map(([s,n])=>s+': '+n).join(' · ')||'Sem mensagens'),''];
 for(const [index,c] of conversations.entries()){
  const root=c.root;
  const houseIds=new Set(c.letters.flatMap(l=>[l.origin_house_id,l.recipient_house_id,player(l.sender_player_id)?.roster_house_id,player(l.recipient_player_id)?.roster_house_id]).filter(Boolean));
  const groups=NARRATION_GROUPS.filter(g=>g.houseIds.some(id=>houseIds.has(id))).map(g=>g.label);
  lines.push('---','','## Conversa '+(index+1)+' — '+label(root.subject),'',
   '- **ID:** '+root.id,'- **Tipo:** '+c.kindLabel,'- **Grupo:** '+(groups.join(' / ')||'Não registrado'),
   '- **Semana:** '+label(root.delivery_week??root.letter_number),'- **Mensagens:** '+(1+c.items.length),'');
  const append=(index:number,id:string,author:string,to:string,record:Record<string,unknown>,text:string,replyTo?:unknown)=>{
   lines.push('### Mensagem '+index+(index===1?' — Missiva original':' — Resposta'),'','- **ID:** '+id,
    '- **Origem:** '+label(record['source']??(index>1?'Resposta histórica / origem não registrada':'Não registrada')),
    '- **De:** '+label(author),'- **Para:** '+label(to),'- **Status:** '+state(record['publication_state']),
    '- **Data de Cormyr:** '+label(record['campaign_date']),'- **Registro (UTC):** '+label(record['created_at']),
    '- **Entrega (UTC):** '+label(record['delivered_at']),'- **Semana de criação:** '+label(record['creation_week']),
    '- **Semana de entrega:** '+label(record['delivery_week']));
   if(replyTo)lines.push('- **Em resposta a:** '+label(replyTo));
   if(record['court_assignment'])lines.push('- **Vínculo de corte:** '+label(record['court_assignment']));
   if(record['court_member_id'])lines.push('- **ID de membro da corte:** '+label(record['court_member_id']));
   if(record['military_unit_id'])lines.push('- **ID de unidade militar:** '+label(record['military_unit_id']));
   lines.push('',body(text),'');
  };
  append(1,root.id,named(root.sender_name,root.origin_house_id??player(root.sender_player_id)?.roster_house_id),recipient(root),root,root.content);
  for(const [i,item] of c.items.entries()){
   if(item.letter){const l=item.letter;append(i+2,l.id,named(l.sender_name,l.origin_house_id??player(l.sender_player_id)?.roster_house_id),recipient(l),l,l.content,l['reply_to_id']??root.id);}
   else if(item.reply){const r=item.reply,record=r as unknown as Record<string,unknown>;
    const p=user(r.author_user_id),target=user(r.recipient_user_id);
    append(i+2,r.id,named(r.author_name??p?.name??'Resposta',value(record['house_id'])??p?.roster_house_id),
     r.recipient_user_id===narratorId?'Narrador':target?named(target.name,target.roster_house_id):'Destinatário não registrado',
     record,r.content??'',r.reply_to_id??r.letter_id);
   }
  }
 }
 return {markdown:lines.join('\n')+'\n',conversations:conversations.length,messages};
}

export function downloadMailArchive(markdown:string,filename:string){
 const url=URL.createObjectURL(new Blob([markdown],{type:'text/markdown;charset=utf-8'}));
 const anchor=document.createElement('a');
 try{anchor.href=url;anchor.download=filename;document.body.appendChild(anchor);anchor.click();}
 finally{anchor.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
}
