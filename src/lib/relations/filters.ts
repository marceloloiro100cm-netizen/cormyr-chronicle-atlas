import {CAMPAIGN_LOCALE_TAG} from '@/lib/i18n/format';
export type DiplomaticPolarity='all'|'positive'|'neutral'|'negative'|'formal';

/**
 * Filter existing registered attitudes, never infer a neutral disposition from
 * a missing row. "formal" displays active ties/obligations, not opinions.
 */
export function matchesDiplomaticPolarity(disposition:number,filter:DiplomaticPolarity){
  if(!Number.isInteger(disposition)||disposition< -3||disposition>3)return false;
  switch(filter){
    case 'all':return true;
    case 'positive':return disposition>0;
    case 'neutral':return disposition===0;
    case 'negative':return disposition<0;
    case 'formal':return false;
  }
}
export function matchesDiplomaticText(query:string,...parts:string[]){
  const normalized=query.trim().normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase(CAMPAIGN_LOCALE_TAG);
  return !normalized||parts.some(p=>p.normalize('NFD').replace(/[\u0300-\u036f]/g,'')
    .toLocaleLowerCase(CAMPAIGN_LOCALE_TAG).includes(normalized));
}
