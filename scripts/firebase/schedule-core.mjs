import {UUID} from './validators.mjs';
/**
 * Pure rules of the shared campaign schedule (port of 0043/0060):
 * save_campaign_schedule_event, the event half of publication and
 * get_campaign_schedule_events. The calendar date change itself belongs to
 * the Temporal engine slice and is not modeled here. No I/O.
 */
import {validateHarptosDate} from './stage-temporal-emulator.mjs';

const FESTIVAL_MONTH={midwinter:0,greengrass:3,midsummer:6,shieldmeet:6,highharvestide:8,'feast-moon':10};

export class ScheduleError extends Error {
  constructor(code,message){super(message);this.name='ScheduleError';this.code=code;}
}
const fail=(code,m)=>{throw new ScheduleError(code,m);};

export function isCampaignDate(v){
  if(typeof v!=='string')return false;
  const regular=/^(\d{4})-(\d{2})-(\d{2})$/.exec(v);
  if(regular)return validateHarptosDate(Number(regular[1]),Number(regular[2])-1,Number(regular[3]),null);
  const f=/^(\d{4})-F-(midwinter|greengrass|midsummer|shieldmeet|highharvestide|feast-moon)$/.exec(v);
  return !!f&&validateHarptosDate(Number(f[1]),FESTIVAL_MONTH[f[2]],1,f[2]);
}
export const requireActive=raw=>{
  if(!raw||raw.active!==true)fail('denied','Acesso não autorizado');
};
export const requireNarrator=raw=>{
  requireActive(raw);
  if(raw.profile!=='narrador'||raw.admin!==true||raw.requirePasswordChange===true)
    fail('denied','Apenas o Narrador altera eventos');
};

const changed=e=>e.draftDeleted
  ?e.publishedDate!=null
  :(e.publishedDate!==e.draftDate||e.publishedTitle!==e.draftTitle||
    e.publishedDescription!==e.draftDescription);
