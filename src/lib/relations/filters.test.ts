import {describe,expect,it} from 'vitest';
import {matchesDiplomaticPolarity,matchesDiplomaticText} from './filters';

describe('Teia: filtros políticos privados',()=>{
  it('mantém as disposições direcionais e não inventa neutralidade a partir da ausência',()=>{
    expect([-3,-2,-1,0,1,2,3].filter(score=>
      matchesDiplomaticPolarity(score,'negative'))).toEqual([-3,-2,-1]);
    expect([-3,-2,-1,0,1,2,3].filter(score=>
      matchesDiplomaticPolarity(score,'neutral'))).toEqual([0]);
    expect([-3,-2,-1,0,1,2,3].filter(score=>
      matchesDiplomaticPolarity(score,'positive'))).toEqual([1,2,3]);
    expect(matchesDiplomaticPolarity(NaN,'neutral')).toBe(false);
    expect(matchesDiplomaticPolarity(4,'all')).toBe(false);
    expect(matchesDiplomaticPolarity(0,'formal')).toBe(false);
  });
  it('busca nomes e justificativas com acentos em português',()=>{
    expect(matchesDiplomaticText('ASHKAR','Casa Ashkar','Comércio')).toBe(true);
    expect(matchesDiplomaticText('comercio','Casa Goldfin','Comércio autorizado')).toBe(true);
    expect(matchesDiplomaticText('hostil','Casa Goldfin','Pacto público')).toBe(false);
    expect(matchesDiplomaticText('  ','Casa Goldfin')).toBe(true);
  });
});
