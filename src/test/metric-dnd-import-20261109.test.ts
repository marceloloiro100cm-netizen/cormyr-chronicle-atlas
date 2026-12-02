import {describe,expect,it} from 'vitest';
import {DND_PROVISIONAL_FLY_SPEED_FT,dndCormyrCreature,parseDndCustomMonster}
 from '@/lib/crusade/dnd-cormyr-300';
import {formatDndMetres} from '@/lib/crusade/dnd-metric';
import {crzRangeHexFromMetres} from '@/lib/crusade/convert';

describe('Importação métrica canônica de criaturas do Cormyr',()=>{
 it('aviso de voo provisório usa metros, e não pés',()=>{
  const provisional=parseDndCustomMonster({
   id:'voador-teste',name:'Voador',group:'Dragões',source:'Teste autorizado',
   challenge_rating:1,hp:10,ac:12,size:'M',speed_ft:0,
   melee:{name:'Garras',bonus:2,damage:'1d4+1'},ranged:null,
  });
  const flyer=dndCormyrCreature(provisional);
  expect(flyer.warnings.join(' ')).toContain(formatDndMetres(DND_PROVISIONAL_FLY_SPEED_FT));
  expect(flyer.warnings.join(' ')).not.toMatch(/\bpés\b/i);
 });
 it('faixas métricas respeitam pontos limítrofes',()=>{
  expect(crzRangeHexFromMetres(9)).toBe(2);
  expect(crzRangeHexFromMetres(9.01)).toBe(3);
  expect(crzRangeHexFromMetres(24)).toBe(3);
  expect(crzRangeHexFromMetres(24.01)).toBe(4);
 });
});
