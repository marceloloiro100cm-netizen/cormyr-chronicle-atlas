/** Public archive catalog (generated from public/cormyr/data.js). */
export type CatalogHouse={
  id:string;name:string;region:string;crest:string|null;
  parentId:string|null;hierarchyKind:string;hierarchyNote:string|null;
  formerParentId?:string;extinct?:boolean;
};
export type CatalogEntity={id:string;kind:string;name:string;region:string;role?:string;description?:string};
export const CORMYR_HOUSES:readonly CatalogHouse[];
export const CORMYR_REGIONS:readonly string[];
export const CORMYR_ENTITIES:readonly CatalogEntity[];
export const CORMYR_HIERARCHY_AUDIT:Readonly<Record<string,unknown>>;
export function canonicalHouse(id:string):CatalogHouse|null;
export function canonicalEntity(kind:string,id:string):CatalogEntity|null;
export function normalizeCatalogName(s:string):string;
export function mergeDiplomaticHouses(official:unknown[]):Record<string,unknown>[];
export function mergeDiplomaticEntities(live:unknown[]):Record<string,unknown>[];
