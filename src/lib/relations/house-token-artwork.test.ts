import {describe,it,expect} from 'vitest';
import {DIPLOMATIC_HOUSE_TOKEN_COUNT,diplomaticHouseTokenUrl,
  diplomaticHouseTokenKey,diplomaticOrganizationTokenId,diplomaticOrganizationTokenUrl,
  isPublicDiplomaticTokenId,publicDiplomaticTokenIds} from './house-token-artwork';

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
  it('indexa os tokens das guildas e da Companhia de Comércio pelo id do catálogo',()=>{
    for(const id of ['harpistas','zhentarim','alianca-lordes','ordem-manopla','enclave-esmeralda']){
      const token=diplomaticOrganizationTokenId({kind:'faction',id:'catalog-faction-'+id});
      expect(token).toBeTruthy();
      expect(isPublicDiplomaticTokenId(token!)).toBe(true);
    }
    expect(diplomaticOrganizationTokenUrl({kind:'merchant',id:'catalog-merchant-companhia-comercio'}))
      .toMatch(/^https:\/\/drive\.google\.com\/thumbnail\?id=[\w-]+&sz=w320$/);
    expect(diplomaticOrganizationTokenId({kind:'merchant',id:'catalog-faction-harpistas'})).toBeNull();
    expect(diplomaticOrganizationTokenId({kind:'npc',id:'qualquer'})).toBeNull();
    // Entidades criadas pelo Narrador têm id próprio do Firestore.
    expect(diplomaticOrganizationTokenId({kind:'faction',id:'abc123',name:'Aliança dos Lordes'}))
      .toBe(diplomaticOrganizationTokenId({kind:'faction',id:'catalog-faction-alianca-lordes'}));
    expect(diplomaticOrganizationTokenId({kind:'faction',id:'x',name:' Os Harpistas (Harpers) '}))
      .toBe(diplomaticOrganizationTokenId({kind:'faction',id:'catalog-faction-harpistas'}));
    expect(diplomaticOrganizationTokenId({kind:'merchant',id:'x',name:'Companhia de Comércio de Faerûn'}))
      .toBe(diplomaticOrganizationTokenId({kind:'merchant',id:'catalog-merchant-companhia-comercio'}));
    expect(diplomaticOrganizationTokenId({kind:'npc',id:'x',name:'Zhentarim'})).toBeNull();
    expect(new Set(publicDiplomaticTokenIds()).size).toBe(172+6);
  });
});
