import {describe,expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import {archiveSuzerainOf,archiveVassalsOf,assertArchiveVassalage,isArchiveHouse} from './archive-vassalage';

describe('vassalagem entre Casas vem só do acervo',()=>{
  it('lê suserano e vassalos do catálogo gerado de data.js',()=>{
    expect(archiveSuzerainOf('aunkspear')).toBe('evenhand');
    expect(archiveSuzerainOf('everet')).toBe('everlost');
    expect(archiveSuzerainOf('silversword')).toBe('torchwinter');
    expect(archiveVassalsOf('evenhand')).toEqual(expect.arrayContaining(['aunkspear','darstan','erdusking']));
    expect(archiveVassalsOf('evenhand')).not.toContain('marliir');
  });
  it('recusa Casa do acervo ligada a outra suserana e aceita vassalos menores',()=>{
    expect(()=>assertArchiveVassalage('evenhand','aunkspear')).not.toThrow();
    expect(()=>assertArchiveVassalage('phelles','aunkspear')).toThrow('vassal_not_in_archive');
    expect(isArchiveHouse('vassal-1234')).toBe(false);
    expect(()=>assertArchiveVassalage('phelles','vassal-1234')).not.toThrow();
  });
  it('servidor e Nobreza usam a mesma regra',()=>{
    const tx=readFileSync('src/lib/house/firebase-house-operation-transaction.ts','utf8');
    expect(tx).toContain("assertArchiveVassalage(houseId,linkedHouse)");
    expect(tx).toContain("fail('vassal_not_in_archive',409)");
    expect(readFileSync('src/components/house/vassals.tsx','utf8')).toContain('archiveVassalsOf(state.houseId)');
  });
});
