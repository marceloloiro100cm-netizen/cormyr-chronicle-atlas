/**
 * Vassalagem entre Casas consultada SOMENTE no acervo (public/cormyr/data.js,
 * via catálogo gerado). Teia, Nobreza e servidor usam estas funções; nenhuma
 * outra lista decide quem é vassalo de quem.
 *
 * Vassalos menores criados na ficha (sem Casa no acervo) não são Casas e não
 * passam por esta regra: pertencem só à ficha da suserana.
 */
import {CORMYR_HOUSES} from '../../../scripts/firebase/cloud-relations-catalog.mjs';
import {canonicalSuzerain,type VassalageHouse} from './vassalage-sources';

export const ARCHIVE_HOUSES:readonly VassalageHouse[]=CORMYR_HOUSES.map(h=>({id:h.id,name:h.name,
  parentHouseId:h.parentId,formerParentHouseId:h.formerParentId??null,
  hierarchyKind:h.hierarchyKind,extinct:h.extinct===true}));
export const ARCHIVE_INDEX:ReadonlyMap<string,VassalageHouse>=new Map(ARCHIVE_HOUSES.map(h=>[h.id,h]));

export const isArchiveHouse=(id:string)=>ARCHIVE_INDEX.has(id);
export const archiveSuzerainOf=(id:string)=>canonicalSuzerain(ARCHIVE_INDEX.get(id),ARCHIVE_INDEX);
export const archiveVassalsOf=(suzerainId:string)=>ARCHIVE_HOUSES
  .filter(h=>!h.extinct&&archiveSuzerainOf(h.id)===suzerainId).map(h=>h.id);

/**
 * Uma Casa do acervo só entra na ficha como vassala da Casa que o acervo
 * aponta como suserana. Para mudar, altere hierarchy.parent em data.js.
 */
export function assertArchiveVassalage(suzerainId:string,vassalHouseId:string){
  if(!isArchiveHouse(vassalHouseId))return;
  if(archiveSuzerainOf(vassalHouseId)!==suzerainId)
    throw Error('vassal_not_in_archive');
}
