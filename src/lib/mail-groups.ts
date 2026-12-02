/** Grupos oficiais de narração da segunda temporada, alinhados às regiões
 * da Central de missivas do Narrador (Grupo 1 · Dragon Coast, Grupo 2 ·
 * Horselands). Harcourt pertence a Horselands (decisão do proprietário,
 * 19/11/2026). Casas desconhecidas ficam sem grupo até o Narrador confirmar. */
export const NARRATION_GROUPS=[
 {id:'1',label:'Grupo 1 · Costa do Dragão',houseIds:['ashkar','fewmerry','goldfin','grantass','susfridun']},
 {id:'2',label:'Grupo 2 · Horselands',houseIds:['erdenor','everlost','harcourt','silversky']},
] as const;
// Regra \u00fanica regi\u00e3o \u2192 grupo, compartilhada com o CLI de cria\u00e7\u00e3o de Casas.
import {narrationGroupIdForRegion} from '../../scripts/firebase/narration-groups.mjs';
export {narrationGroupIdForRegion};
export function narrationHouseIds(group:string,available:string[],regionsByHouse?:ReadonlyMap<string,string|null|undefined>):string[]{
 const ids=NARRATION_GROUPS.find(g=>g.id===group)?.houseIds??[];
 return available.filter(id=>{
  if(ids.some(x=>x===id.toLowerCase()))return true;
  const reg=regionsByHouse?.get(id);
  return reg?narrationGroupIdForRegion(reg)===group:false;
 });
}
