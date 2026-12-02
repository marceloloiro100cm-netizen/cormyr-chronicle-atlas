import {describe,expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import {temporalQueryKeysForInvalidation}
 from '@/lib/calendar/time-connections';

describe('R5 Lote 1: função real, contrato de banco e ciclo de premiação',()=>{
 it('publicação oficial do HUB invalida painel, plano, operação, dossiê e previsão',()=>{
  const keys=temporalQueryKeysForInvalidation().map(k=>k[0]);
  for(const keyName of ['spy-house-management','espionage-regional-strategy',
   'spy-narrator-operations','spy-dossiers','spy-mission-odds']){
   expect(keys).toContain(keyName);
   expect(keys.filter(k=>k===keyName)).toHaveLength(1);
  }
 });
 it('teste SQL exige rollback e recusa ambiente de produção/com usuários',()=>{
  const sql=readFileSync('scripts/espionage-r5-lot1-rollback-acceptance.sql','utf8');
  expect(sql).toMatch(/^--/);
  expect(sql).toContain('BEGIN;');
  expect(sql).toContain("RAISE EXCEPTION 'R5: ambiente não isolado");
  expect(sql).toContain("IF EXISTS(SELECT 1 FROM public.campaign_calendar)");
  expect(sql).toContain("OR EXISTS(SELECT 1 FROM auth.users)");
  expect(sql.trim().endsWith('ROLLBACK;')).toBe(true);
  expect(sql).not.toMatch(/\bCOMMIT\s*;/i);
  for(const objective of ['house_resources','army','possessions']){
   expect(sql).toContain("'"+objective+"'");
  }
  expect(sql).toContain('spy_intelligence_finalize');
  expect(sql).toContain('spy_resolve_agent_mission');
  expect(sql).toContain("event_type='promoted'");
  expect(sql).toContain('mission_failure');
 });
 it('narrador bloqueia alterações enquanto resolve e distingue repetição',()=>{
  const src=readFileSync('src/components/house/espionage/spy-narrator-resolution.tsx','utf8');
  expect(src).toContain('disabled={busy||Boolean(outcome)}');
  expect(src).toContain('response.alreadyApplied&&!response.outcome');
  expect(src).toContain('nenhuma nova rolagem foi realizada');
 });
});
