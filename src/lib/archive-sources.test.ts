import {describe,expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import {CORMYR_REGIONS,canonicalHouse} from '../../scripts/firebase/cloud-relations-catalog.mjs';
import {NARRATION_GROUPS,narrationGroupIdForRegion} from './mail-groups';
import {CORMYR_REGIONS as CREATE_REGIONS} from './house/firebase-house-create';

/** Regiões e grupos de narração têm uma fonte: o acervo público (data.js). */
describe('fontes únicas do acervo',()=>{
  it('regiões são as do acervo, sem cópia à mão',()=>{
    const raw=readFileSync('public/cormyr/data.js','utf8');
    const live=JSON.parse(raw.slice(raw.indexOf('{'),raw.lastIndexOf('}')+1));
    expect([...CORMYR_REGIONS]).toEqual(live.regions.map((r:{name:string})=>r.name));
    expect(CREATE_REGIONS).toBe(CORMYR_REGIONS);
    for(const f of ['src/components/players/narrator/CreateHouseModal.tsx','src/lib/house/firebase-house-create.ts','scripts/firebase/create-house-cli.mjs'])
      expect(readFileSync(f,'utf8')).not.toMatch(/'Dragon Coast','Horselands'/);
  });
  it('cada Casa dos grupos de narração está na região do grupo no acervo',()=>{
    for(const g of NARRATION_GROUPS)for(const id of g.houseIds){
      const house=canonicalHouse(id);
      expect(house,id).toBeTruthy();
      expect(narrationGroupIdForRegion(house!.region),id).toBe(g.id);
    }
  });
});
