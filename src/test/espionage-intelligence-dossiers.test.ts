import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {SPY_INTELLIGENCE_OBJECTIVES} from '@/lib/espionage/spy-intelligence-rules';

const read=(p:string)=>readFileSync(p,'utf8');

describe('Dossiês de espionagem · primeiros 3 lotes',()=>{
 it('oferece as três modalidades no planejador antes da confirmação',()=>{
  expect(SPY_INTELLIGENCE_OBJECTIVES.map(x=>x.id))
   .toEqual(['house_resources','army','possessions']);
  const ui=read('src/components/house/espionage/spy-regional-turns-panel.tsx');
  const confirmation=read('src/components/house/espionage/spy-submit-house-mission.tsx');
  const client=read('src/lib/espionage/spy-browser-client.ts');
  expect(ui).toContain('Objetivo da espionagem');
  expect(ui).toContain('SPY_INTELLIGENCE_OBJECTIVES.map');
  expect(confirmation).toContain('destinationRegion,objective,');
  expect(confirmation).toContain('<strong>Objetivo:</strong>');
  expect(confirmation).not.toContain('id="spy-mission-objective"');
  expect(client).toContain('p_objective:input.objective');
  expect(client).toContain('parsed.data.objective!==input.objective');
 });
});
