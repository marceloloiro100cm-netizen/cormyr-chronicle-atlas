import {isNarrativeNpc} from './narrative-npc';
import type { HouseState } from './types';
export type VassalHouse = { id:string; name:string; crest:string|null;region?:string|null;castle?:string|null;lord_name?:string|null };
/** Crest paths in house_catalog are relative to public/cormyr, not the site root.
 * Keep absolute URLs and independently uploaded asset paths unchanged. */
export function vassalCrestUrl(source:string|null|undefined):string|null{
 const raw=source?.trim();
 if(!raw)return null;
 if(/^(?:https?:\/\/|data:image\/|blob:)/i.test(raw))return raw;
 if(raw.startsWith('public/cormyr/'))return '/'+raw.slice('public/'.length);
 if(raw.startsWith('/cormyr/'))return raw;
 if(raw.startsWith('cormyr/'))return '/'+raw;
 if(raw.startsWith('public/'))return '/'+raw.slice('public/'.length);
 if(raw.startsWith('assets/'))return '/cormyr/'+raw;
 if(raw.startsWith('/'))return raw;
 return '/cormyr/'+raw.replace(/^\.\//,'');
}
export function validateVassalNpcs(houseId:string,ids:string[],records:{id:string;house_id:string|null;kind:string;title:string;content:string}[]) {
  if(new Set(ids).size!==ids.length)throw new Error('Um NPC não pode ser vinculado duas vezes ao mesmo brasão.');
  for(const id of ids){const record=records.find(r=>r.id===id);if(!record||record.house_id!==houseId||!isNarrativeNpc(record))throw new Error('Selecione apenas NPCs existentes e acessíveis desta casa.');}
  return [...ids];
}
export function linkVassalNpcs(state:HouseState,id:string,npcIds:string[]):HouseState {
  const next=structuredClone(state),v=next.vassals?.find(v=>v.id===id);
  if(!v||v.status!=='approved')throw new Error('Somente vínculos aprovados podem receber esta alteração.');
  if(new Set(npcIds).size!==npcIds.length)throw new Error('NPC duplicado no vínculo.');
  v.npcIds=[...npcIds];return next;
}
