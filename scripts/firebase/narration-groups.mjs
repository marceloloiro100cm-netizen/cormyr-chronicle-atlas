/**
 * Regra única região → grupo de narração da segunda temporada.
 * Usada pelo app (src/lib/mail-groups.ts) e pelo CLI de criação de Casas.
 * Grupo 1 · Dragon Coast; Grupo 2 · Horselands. Demais regiões: sem grupo.
 */
export function narrationGroupIdForRegion(region){
  if(!region)return null;
  const r=String(region).normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().trim();
  if(r==='dragon coast'||r==='costa do dragao')return '1';
  if(r==='horselands')return '2';
  return null;
}
