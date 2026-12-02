import {describe, expect, it} from 'vitest';
import {dateKey} from '@/lib/calendar/harptos';
import {advanceHarptosDesdia,getHarptosDesdia,getHarptosOrdinal,getHarptosSeason,listCrossedHarptosPeriods} from '@/lib/calendar/temporal-engine';

describe('Hub Temporal · Lote 2 · motor puro de Harptos', () => {

  it('posiciona cada festival intercalar após seu mês, inclusive Midwinter', () => {
    const hammer30 = getHarptosOrdinal('1522-01-30');
    const midwinter = getHarptosOrdinal('1522-F-midwinter');
    const alturiak1 = getHarptosOrdinal('1522-02-01');
    expect(midwinter - hammer30).toBe(1);
    expect(alturiak1 - midwinter).toBe(1);

    const flamerule30 = getHarptosOrdinal('1524-07-30');
    const midsummer = getHarptosOrdinal('1524-F-midsummer');
    const shieldmeet = getHarptosOrdinal('1524-F-shieldmeet');
    const eleasis1 = getHarptosOrdinal('1524-08-01');
    expect([midsummer, shieldmeet, eleasis1].map(d => d - flamerule30)).toEqual([1, 2, 3]);
  });

  it('classifica mês, estação e désdia sem converter para semanas gregorianas', () => {
    expect(getHarptosDesdia('1522-03-01')).toBe(1);
    expect(getHarptosDesdia('1522-03-10')).toBe(1);
    expect(getHarptosDesdia('1522-03-11')).toBe(2);
    expect(getHarptosDesdia('1522-03-21')).toBe(3);
    expect(getHarptosDesdia('1522-F-midwinter')).toBeNull();
    expect(getHarptosSeason('1522-F-greengrass')).toBe('spring');
    expect(getHarptosSeason('1524-F-shieldmeet')).toBe('summer');
    expect(getHarptosSeason('1522-12-01')).toBe('winter');
  });

  it('soma DEZ dias ordinários, não salta à próxima fronteira de intervalo', () => {
    expect(dateKey(advanceHarptosDesdia('1522-03-17'))).toBe('1522-03-27');
    expect(dateKey(advanceHarptosDesdia('1522-02-25'))).toBe('1522-03-05');
    expect(dateKey(advanceHarptosDesdia('1522-03-11'))).toBe('1522-03-21');
    expect(dateKey(advanceHarptosDesdia('1522-03-17', 0))).toBe('1522-03-17');
  });

  it('suporta consultas de intervalos retroativos, sem reverter histórico', () => {
    const p = listCrossedHarptosPeriods('1522-03-01', '1522-02-30');
    expect(p.direction).toBe('backward');
    expect(p.calendarDaysElapsed).toBe(-1);
    expect(p.ordinaryDaysElapsed).toBe(-1);
    expect(p.crossedMonths.map(x => x.month)).toEqual([1]);
    expect(p.crossedSeasons).toEqual([
      {year: 1522, month: 1, from: 'spring', to: 'winter'},
    ]);
    expect(p.crossedYears).toEqual([]);
    const reverse = listCrossedHarptosPeriods('1524-08-01', '1524-07-30');
    expect(reverse.crossedFestivals.map(f => f.festivalId)).toEqual([
      'shieldmeet', 'midsummer',
    ]);
  });
});
