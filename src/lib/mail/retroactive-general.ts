import type {MailDataset,MailLetter} from './mail-page-contract';
import {NARRATION_GROUPS} from '../mail-groups';
import {parseDate} from '../calendar/harptos';
import {CAMPAIGN_LOCALE_TAG} from '@/lib/i18n/format';

export const generalTitle=(s:string)=>s.normalize('NFC').trim().toLocaleLowerCase(CAMPAIGN_LOCALE_TAG).replace(/\s+/g,' ');
const week=(l:MailLetter)=>l.delivery_week??l.letter_number;
const general=(l:MailLetter)=>l.letter_kind==='geral'&&l.origin_house_id===null&&l.recipient_player_id===null&&
 l.deleted_at===null&&l.publication_state==='delivered'&&!l['reply_to_id']&&
 (!l['conversation_id']||l['conversation_id']===l.id||Boolean(l.batch_key));
const key=(l:MailLetter)=>JSON.stringify([generalTitle(l.subject),week(l)]);
export function retroactiveGeneralCandidates(ds:MailDataset,houseId:string){
 const group=NARRATION_GROUPS.find(g=>g.houseIds.some(h=>h===houseId));
 if(!group||!ds.houses.some(h=>h.id===houseId))return [];
 const current=ds.rounds.filter(r=>r.status==='open').reduce((n,r)=>Math.max(n,r.number),0);
 const matches=ds.letters.filter(l=>general(l)&&Number.isSafeInteger(week(l))&&Number(week(l))>=1&&Number(week(l))<=current&&
  (l.recipient_house_id===null||group.houseIds.some(h=>h===l.recipient_house_id)));
 const byKey=new Map<string,MailLetter[]>();
 for(const row of matches){const id=key(row);byKey.set(id,[...(byKey.get(id)??[]),row]);}
 return [...byKey.values()].map(rows=>{
  const texts=new Set(rows.map(l=>l.content.replace(/\s+/g,' ').trim()));
  const dates=[...new Set(rows.map(l=>l['campaign_date']).filter((v):v is string=>typeof v==='string'&&Boolean(parseDate(v))))];
  const dated=rows.find(l=>typeof l['campaign_date']==='string'&&dates.includes(l['campaign_date'] as string));
  const row=dated??rows[0]!;
  return {row,week:Number(week(row)),date:dates.length===1?dates[0]!:null,
   conflict:dates.length>1||texts.size>1,already:rows.some(l=>l.recipient_house_id===houseId),
   regional:rows.some(l=>l.recipient_house_id!==null&&l.recipient_house_id!==houseId)};
 }).sort((a,b)=>a.week-b.week||(a.date??'').localeCompare(b.date??'')||a.row.subject.localeCompare(b.row.subject));
}
