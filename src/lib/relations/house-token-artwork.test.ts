import {describe,it,expect} from 'vitest';
import {DIPLOMATIC_HOUSE_TOKEN_COUNT,diplomaticHouseTokenUrl,
  diplomaticHouseTokenKey} from './house-token-artwork';

describe('Teia: medalhões circulares das Casas',()=>{
  it('indexa os 172 tokens do Drive sem interferir no cadastro de Casas',()=>{
    expect(DIPLOMATIC_HOUSE_TOKEN_COUNT).toBe(172);
    expect(diplomaticHouseTokenUrl('Casa Evenhand')).toMatch(/^https:\/\/drive\.google\.com\/thumbnail\?id=[\w-]+&sz=w320$/);
    expect(diplomaticHouseTokenUrl('Casa Susfridun')).toContain('drive.google.com/thumbnail');
  });
  it('normaliza nomes e corrige somente aliases confirmados',()=>{
    expect(diplomaticHouseTokenKey(' Casa Von der Harten ')).toBe('vonderharten');
    expect(diplomaticHouseTokenUrl('Casa Darendaal')).toBe(diplomaticHouseTokenUrl('Darendall'));
    expect(diplomaticHouseTokenUrl('Casa Greenhorns')).toBe(diplomaticHouseTokenUrl('Greenhorn'));
    expect(diplomaticHouseTokenUrl('Casa Montgomery')).toBeNull();
    expect(diplomaticHouseTokenUrl('Casa Wintersun')).toBeNull();
  });
});
