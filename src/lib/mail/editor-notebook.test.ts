import {it,expect} from 'vitest';
import {mergeBook,validBook} from './editor-notebook';
const clip={letterId:'a',title:'Título',source:'Casa',excerpt:'texto',addedAt:'hoje'};
it('une edições concorrentes preservando a exclusão e a inclusão remotas',()=>{
 const base={clips:[clip],flags:['a']};
 const local={clips:[clip,{...clip,excerpt:'novo'}],flags:['a','b']};
 const remote={clips:[{...clip,excerpt:'outro'}],flags:['c']};
 const merged=mergeBook(base,local,remote);
 expect(merged.flags).toEqual(['c','b']);
 expect(merged.clips.map(c=>c.excerpt)).toEqual(['outro','novo']);
 expect(mergeBook(base,local,merged)).toEqual(merged);
});
it('preserva recortes extensos e rejeita dados inválidos',()=>{
 expect(validBook({clips:[{...clip,excerpt:'a'.repeat(1200)}],flags:[]})).toBe(true);
 expect(validBook({clips:[null],flags:[]})).toBe(false);
});
