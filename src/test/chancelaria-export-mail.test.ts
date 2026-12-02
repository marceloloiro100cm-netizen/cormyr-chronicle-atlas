import {describe,it,expect} from 'vitest';
import {readExportMail,formatMailArchive} from '@/components/players/chancelaria/export-mail';
import type {MailRow,ReplyRow} from '@/components/players/chancelaria/chancelaria-model';

const letter=(id:string,overrides:Partial<MailRow>={}):MailRow=>({
 id,sender_user_id:'gm',sender_name:'Narrador',sender_player_id:null,recipient_house_id:'goldfin',recipient_player_id:null,
 subject:'Relato '+id,content:'Texto integral com ç e ```',created_at:'2026-11-01T12:00:00Z',campaign_date:'1522-10-04',
 sync_state:'synced',last_synced_at:null,letter_number:1,letter_kind:'reservada',publication_state:'delivered',delivery_week:1,
 source:'imported',...overrides,
});
describe('Exportação de missivas Markdown',()=>{
 it('busca todas as páginas e recusa resultados incompletos ou duplicados',async()=>{
  const letters=Array.from({length:101},(_,i)=>letter(String(i)));
  const calls:number[]=[];
  const all=await readExportMail(async(page,size)=>{calls.push(page);return {total:101,letters:letters.slice(page*size,(page+1)*size),replies:[]};});
  expect(calls).toEqual([0,1,2]);expect(all.letters).toHaveLength(101);
  await expect(readExportMail(async()=>({total:101,letters:letters.slice(0,50),replies:[]}))).rejects.toThrow('incompleta');
  await expect(readExportMail(async()=>({total:101,letters:[],replies:[]}))).rejects.toThrow('incompleta');
 });
 it('mantém cartas de envios em lote independentes, respostas históricas e Cloud, datas, destinatários e estados',()=>{
  const letters=[letter('root',{batch_key:'batch'}),letter('another',{batch_key:'batch',conversation_id:'root',recipient_house_id:'ashkar'}),
   letter('cloud',{source:'firebase-cloud',conversation_id:'root',sender_name:'Hektor',sender_user_id:'player',origin_house_id:'goldfin',recipient_house_id:null,publication_state:'scheduled',content:'Resposta futura'}),
   letter('draft',{publication_state:'draft',content:'Texto de rascunho',historical_recipient_name:'Lord externo'}),
   letter('trash',{deleted_at:'2026-11-02',content:'NÃO INCLUIR CARTA'})];
  const replies:ReplyRow[]=[{id:'historical',letter_id:'root',author_user_id:'player',author_name:'Hektor',recipient_user_id:'gm',content:'Resposta histórica',publication_state:'delivered'},
   {id:'removed',letter_id:'root',content:'NÃO INCLUIR RESPOSTA',deleted_at:'2026-11-02'}];
  const output=formatMailArchive({mail:{total:letters.length,letters,replies},houses:[{id:'goldfin',name:'Goldfin'},{id:'ashkar',name:'Ashkar'}],
   players:[{id:'p',name:'Hektor',user_id:'player',roster_house_id:'goldfin'}],narratorId:'gm',extractedAt:'2026-12-02T00:00:00Z'});
  expect(output.conversations).toBe(3);expect(output.messages).toBe(5);
  for(const fragment of ['Casa Goldfin','Casa Ashkar','Lord externo','1522-10-04','Resposta histórica','Resposta futura','Programada (não entregue)','Rascunho (não enviado)','Texto integral com ç e ```','````text','Grupo 1'])expect(output.markdown).toContain(fragment);
  expect(output.markdown).not.toContain('NÃO INCLUIR');
 });
 it('exporta acervo vazio com contagem zero',()=>{
  const report=formatMailArchive({mail:{total:0,letters:[],replies:[]},houses:[],players:[],narratorId:'gm',extractedAt:'2026-12-02'});
  expect(report.messages).toBe(0);expect(report.markdown).toContain('Conversas:** 0');
 });
});
