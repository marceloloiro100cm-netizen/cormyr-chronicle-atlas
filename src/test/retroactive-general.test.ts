import {describe,it,expect} from 'vitest';
import {retroactiveGeneralCandidates} from '@/lib/mail/retroactive-general';
import type {MailDataset,MailLetter} from '@/lib/mail/mail-page-contract';
const l=(id:string,extra:Partial<MailLetter>={}):MailLetter=>({
 id,sender_user_id:'gm',sender_player_id:null,sender_name:'Narrador',
 recipient_house_id:'goldfin',recipient_player_id:null,origin_house_id:null,
 subject:'Comunicado',content:'Texto geral',created_at:'2026-11-01T12:00:00Z',delivered_at:'2026-11-01T12:00:00Z',
 deleted_at:null,publication_state:'delivered',creation_week:1,delivery_week:1,letter_number:1,letter_kind:'geral',
 court_member_id:null,court_assignment:null,military_unit_id:null,batch_key:null,campaign_date:'1522-10-01',...extra});
const ds=(letters:MailLetter[]):MailDataset=>({
 letters,replies:[],receipts:[],players:[],memberships:[],
 houses:[{id:'susfridun',name:'Susfridun'}],rounds:[{number:3,status:'open'}],adminUserIds:new Set(['gm'])});
describe('histórico de missivas gerais por Casa',()=>{
 it('mantém semana e data, agrupa entregas repetidas e exclui outras regiões, reservadas e respostas',()=>{
  const rows=retroactiveGeneralCandidates(ds([
   l('a'),l('b',{recipient_house_id:'ashkar'}),l('c',{recipient_house_id:'harcourt',subject:'Outro grupo'}),
   l('d',{letter_kind:'reservada',subject:'Privada'}),l('e',{origin_house_id:'goldfin',subject:'Resposta'}),
   l('f',{recipient_player_id:'p',subject:'Pessoal'}),l('g',{publication_state:'draft',subject:'Rascunho'}),
   l('h',{deleted_at:'2026-11-02',subject:'Lixeira'}),
   l('i',{subject:'Outro dia',campaign_date:null,delivery_week:2}),
  ]),'susfridun');
  expect(rows.map(x=>[x.row.subject,x.week,x.date])).toEqual([['Comunicado',1,'1522-10-01'],['Outro dia',2,null]]);
  expect(rows[0]?.regional).toBe(true);
 });
 it('não duplica entrega existente e sinaliza divergências de original',()=>{
  const rows=retroactiveGeneralCandidates(ds([l('a'),l('b',{recipient_house_id:'susfridun'}),
   l('c',{subject:'Divergência'}),l('d',{subject:'Divergência',recipient_house_id:'ashkar',content:'Outro texto'})]),'susfridun');
  expect(rows.find(x=>x.row.subject==='Comunicado')?.already).toBe(true);
  expect(rows.find(x=>x.row.subject==='Divergência')?.conflict).toBe(true);
 });
});
