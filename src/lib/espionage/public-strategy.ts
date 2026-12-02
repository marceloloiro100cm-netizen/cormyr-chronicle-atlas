
import {REGIONS,regionBonus,regionId} from '@/lib/house/regions';
import {spyLawDifficulty} from './spy-law-difficulty';

export function spyRegionalBaseline(region:string){
 const id=regionId(region);
 if(!id)return null;
 const regionalLaw=regionBonus(id).law;
 return {regionId:id,regionName:REGIONS[id]!.name,
  regionalLaw,basalDifficulty:spyLawDifficulty(regionalLaw),
  source:'regional_law_bonus' as const};
}
export function allSpyRegionalBaselines(){
 return Object.keys(REGIONS).map(id=>spyRegionalBaseline(id)!).sort(
  (a,b)=>b.regionalLaw-a.regionalLaw||a.regionName.localeCompare(b.regionName));
}
