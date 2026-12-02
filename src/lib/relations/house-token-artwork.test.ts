import {describe,it,expect} from 'vitest';
import {diplomaticHouseTokenUrl,diplomaticHouseTokenKey} from './house-token-artwork';

describe('Teia: medalhões circulares das Casas',()=>{
  it('normaliza nomes e corrige somente aliases confirmados',()=>{
    expect(diplomaticHouseTokenKey(' Casa Von der Harten ')).toBe('vonderharten');
    expect(diplomaticHouseTokenUrl('Casa Darendaal')).toBe(diplomaticHouseTokenUrl('Darendall'));
    expect(diplomaticHouseTokenUrl('Casa Greenhorns')).toBe(diplomaticHouseTokenUrl('Greenhorn'));
    expect(diplomaticHouseTokenUrl('Casa Montgomery')).toBeNull();
    expect(diplomaticHouseTokenUrl('Casa Wintersun')).toBeNull();
  });
});
