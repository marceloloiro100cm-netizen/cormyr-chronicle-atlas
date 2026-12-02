import {describe,it,expect} from 'vitest';
import {readCharacterV2} from '@/lib/character-v2/read-adapter';
import {CHARACTER_SKILL_IDS,emptyCharacterSkillRanks} from '@/lib/character-v2/schema';
import {blankChronicleSheet,serializeChronicleSheet} from '@/lib/house/character-sheet';

const id='00000000-0000-4000-8000-000000000011';
const record=(content:string)=>({id,houseId:'cormyr-test',playerId:'player-test',
 version:7,title:'Ficha de Aldaeric',content});

describe('Character V2 — lotes 01 e 02',()=>{
 it('modelo contém as 19 habilidades oficiais, sem Briga independente',()=>{
  expect(CHARACTER_SKILL_IDS).toHaveLength(19);
  expect(new Set(CHARACTER_SKILL_IDS).size).toBe(19);
  expect(CHARACTER_SKILL_IDS).toContain('cunning');
  expect(CHARACTER_SKILL_IDS).not.toContain('brawling');
  expect(Object.keys(emptyCharacterSkillRanks())).toHaveLength(19);
 });
 it('não converte documentos alheios nem aceita identidades de registro inválidas',()=>{
  expect(readCharacterV2(record('Narrativa de personagem')).character).toBeNull();
  const v1=blankChronicleSheet();v1.name='Personagem';
  const invalid=readCharacterV2({...record(serializeChronicleSheet(v1)),id:'not-uuid'});
  expect(invalid.character).toBeNull();
  expect(invalid.warnings.some(w=>w.includes('inválido'))).toBe(true);
 });
});
