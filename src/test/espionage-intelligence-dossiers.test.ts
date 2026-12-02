import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {SPY_INTELLIGENCE_OBJECTIVES} from '@/lib/espionage/spy-intelligence-rules';

const read=(p:string)=>readFileSync(p,'utf8');
const migration=()=>read('docs/espionage/sql/0104_spy_intelligence_dossiers_lotes_1_3.sql');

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
 it('mantém inteligência isolada por Casa e operação única, sem SELECT público',()=>{
  const sql=migration();
  expect(sql).toContain('UNIQUE(owner_house_id,target_house_id)');
  expect(sql).toContain('UNIQUE(dossier_id,objective,subject_key)');
  expect(sql).toContain('operation_id uuid PRIMARY KEY REFERENCES public.spy_operations(id)');
  expect(sql).toContain('ALTER TABLE public.spy_intelligence_findings ENABLE ROW LEVEL SECURITY');
  expect(sql).toContain('REVOKE ALL ON public.spy_intelligence_findings FROM PUBLIC,anon,authenticated');
  expect(sql).toContain("v_objective NOT IN('house_resources','army','possessions')");
  expect(sql).toContain('AFTER INSERT ON public.spy_mission_decisions');
  expect(sql).toContain("NEW.resolution<>'success'");
  expect(sql).toContain('waiting_catalog');
 });
});
