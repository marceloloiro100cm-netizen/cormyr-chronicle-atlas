import type {MailRow,ReplyRow} from './chancelaria-model';
import {buildMailArchive,formatMailArchiveMarkdown} from '@/lib/mail/mail-archive';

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

/** Markdown do acervo integral do Narrador (mantido para compatibilidade). */
export function formatMailArchive({mail,houses,players,narratorId,extractedAt,campaignDate}:{
 mail:ExportMailPage;houses:ExportHouse[];players:ExportPlayer[];narratorId:string;extractedAt:string;campaignDate?:string|undefined;
}):{markdown:string;conversations:number;messages:number}{
 const archive=buildMailArchive({mail,houses,players,extractedAt,campaignDate,
  viewer:{role:'narrador',label:'Narrador',uid:narratorId}});
 return {markdown:formatMailArchiveMarkdown(archive),conversations:archive.totals.conversations,messages:archive.totals.messages};
}

export function downloadMailArchive(content:string|Blob,filename:string){
 const blob=typeof content==='string'?new Blob([content],{type:'text/markdown;charset=utf-8'}):content;
 const url=URL.createObjectURL(blob);
 const anchor=document.createElement('a');
 try{anchor.href=url;anchor.download=filename;document.body.appendChild(anchor);anchor.click();}
 finally{anchor.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
}
