import {describe,expect,it} from 'vitest';
import {formatRoundHarptosReference,roundPeriodMatchesCurrent} from '@/lib/calendar/chronology';

describe('Hub Temporal · Lote 8 · distinção entre rodada e désdia',()=>{
 it('mostra o período de abertura de uma semana sem inventar data da carta',()=>{
  expect(formatRoundHarptosReference('1522-01:désdia-3')).toBe('3ª désdia · Hammer · 1522 CV');
  expect(formatRoundHarptosReference('1522-F-midwinter')).toContain('Midwinter');
  expect(formatRoundHarptosReference(null)).toBe('Referência histórica não registrada');
  expect(formatRoundHarptosReference('1522-13:désdia-2')).toContain('inválida');
  expect(roundPeriodMatchesCurrent('1522-01:désdia-3','1522-01-25')).toBe(true);
  expect(roundPeriodMatchesCurrent('1522-01:désdia-3','1522-02-01')).toBe(false);
  expect(roundPeriodMatchesCurrent('1522-F-midwinter','1522-F-midwinter')).toBe(true);
  expect(roundPeriodMatchesCurrent(null,'1522-01-01')).toBe(false);
 });
});
