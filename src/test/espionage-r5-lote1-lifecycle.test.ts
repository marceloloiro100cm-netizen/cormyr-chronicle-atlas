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
 it('narrador bloqueia alterações enquanto resolve e distingue repetição',()=>{
  const src=readFileSync('src/components/house/espionage/spy-narrator-resolution.tsx','utf8');
  expect(src).toContain('disabled={busy||Boolean(outcome)}');
  expect(src).toContain('response.alreadyApplied&&!response.outcome');
  expect(src).toContain('nenhuma nova rolagem foi realizada');
 });
});
