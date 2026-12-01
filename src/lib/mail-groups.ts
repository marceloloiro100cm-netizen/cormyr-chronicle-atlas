/** Grupos oficiais de narração da segunda temporada, alinhados às regiões
 * da Central de missivas do Narrador (Grupo 1 · Dragon Coast, Grupo 2 ·
 * Horselands). Harcourt pertence a Horselands (decisão do proprietário,
 * 19/11/2026). Casas desconhecidas ficam sem grupo até o Narrador confirmar. */
export const NARRATION_GROUPS=[
 {id:'1',label:'Grupo 1 · Costa do Dragão',houseIds:['ashkar','fewmerry','goldfin','grantass','susfridun']},
 {id:'2',label:'Grupo 2 · Horselands',houseIds:['erdenor','everlost','harcourt','silversky']},
] as const;
export function narrationGroupIdForRegion(region:string|null|undefined):'1'|'2'|null{
 if(!region)return null;
 const r=region.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
 if(r==='dragon coast'||r==='costa do dragao')return '1';
 if(r==='horselands')return '2';
 return null;
}
export function narrationHouseIds(group:string,available:string[],regionsByHouse?:ReadonlyMap<string,string|null|undefined>):string[]{
 const ids=NARRATION_GROUPS.find(g=>g.id===group)?.houseIds??[];
 return available.filter(id=>{
  if(ids.some(x=>x===id.toLowerCase()))return true;
  const reg=regionsByHouse?.get(id);
  return reg?narrationGroupIdForRegion(reg)===group:false;
 });
}
