import {describe,expect,it} from 'vitest';
import {UNIT_TYPES} from '@/lib/house/engine';
import {DND_MILITARY_MAPPING,DND_MILITARY_CREATURES,
 dndMilitaryTemplateId,DND_MILITARY_CONVERSION_VERSION} from '@/lib/crusade/dnd-military';
import {DND_DEFAULT_STACKS,dndBattleReady}
 from '@/lib/crusade/dnd-battle';
import {CRZ_TRAINING_DEFAULTS} from '@/lib/crusade/training-demo';
import {crzReplayBegin,crzVerifyReplay} from '@/lib/crusade/replay';
import {crzLegalCommands} from '@/lib/crusade/turns';
import {crzBuildCatalog} from '@/lib/crusade/catalog';

const options={...CRZ_TRAINING_DEFAULTS,seed:'deaf2026',resolution:'rolled' as const};

describe('D&D simplificado: de/para 17 tipos, não converte o livro GOT',()=>{
 it('tem exatamente 17 tipos, IDs iguais ao livro do Cormyr, sem dados duplicados',()=>{
  expect(DND_MILITARY_CONVERSION_VERSION).toBe('CCA-DND-17-1');
  expect(DND_MILITARY_MAPPING).toHaveLength(17);
  expect(new Set(DND_MILITARY_MAPPING.map(u=>u.typeId)).size).toBe(17);
  expect(DND_MILITARY_MAPPING.map(u=>u.typeId).sort()).toEqual(
   UNIT_TYPES.map(x=>x.id).sort());
  expect(DND_MILITARY_CREATURES).toHaveLength(16);
  expect(DND_MILITARY_MAPPING.find(x=>x.typeId==='warships')?.unavailableReason)
   .toMatch(/naval|Navios/);
  expect(DND_MILITARY_CREATURES.find(x=>x.id===dndMilitaryTemplateId('warships')))
   .toBeUndefined();
  expect(DND_MILITARY_MAPPING.find(x=>x.typeId==='cavalry')?.individualsPerOriginalUnit).toBe(20);
  expect(DND_MILITARY_MAPPING.find(x=>x.typeId==='warships')?.individualsPerOriginalUnit).toBe(5);
  expect(DND_MILITARY_MAPPING.find(x=>x.typeId==='special')?.requiresNarratorReview).toBe(true);
 });
 it('cada unidade militar terrestre tem atributos, alcance e licença explícitos',()=>{
  for(const template of DND_MILITARY_CREATURES){
   expect(template.hp.average).toBeGreaterThan(0);
   expect(template.ac).toBeGreaterThan(0);
   expect(template.speedFt.walk).toBeGreaterThan(0);
   expect(template.attacks.some(a=>a.kind==='melee')).toBe(true);
   expect(template.provenance.license).toBe('original-authorized');
   expect(template.provenance.srd).toBe(false);
   expect(template.warnings.join(' ')).toMatch(/Conversão D&D digital/);
  }
  const archer=DND_MILITARY_CREATURES.find(x=>x.id===dndMilitaryTemplateId('archers'))!;
  expect(archer.attacks.some(a=>a.kind==='ranged')).toBe(true);
  expect(archer.attacks.find(a=>a.kind==='ranged')?.rangeFt?.normal).toBe(150);
 });
});


describe('D&D: pilhas, iniciativa d20, combate e replay verificável',()=>{
 it('monta batalha quadrada com d20, PV/CA/alcance e quantidade variável',()=>{
  const ready=dndBattleReady(options,DND_DEFAULT_STACKS);
  expect(ready.rulesetId).toBe('CRZ-5E');
  expect(ready.map.grid).toBe('square');
  expect(ready.resolution).toBe('rolled');
  expect(ready.stacks).toHaveLength(4);
  const infantry=ready.stacks.find(x=>x.templateId===dndMilitaryTemplateId('infantry'))!;
  expect(infantry.hpPool).toBe(infantry.hpPerCreature*infantry.initialCount);
  expect(infantry.template.ac).toBe(15);
  expect(infantry.meleeRoutine).not.toBeNull();
  expect(ready.stacks.find(x=>x.templateId===dndMilitaryTemplateId('archers'))?.rangedRoutine)
   .not.toBeNull();
  for(const stack of ready.stacks){
   const bonus=stack.template.abilityMods.dex+ready.ruleset.training[stack.training].initiative;
   expect(stack.initiative-bonus).toBeGreaterThanOrEqual(1);
   expect(stack.initiative-bonus).toBeLessThanOrEqual(20);
  }
  expect(dndBattleReady(options,DND_DEFAULT_STACKS).stacks).toEqual(ready.stacks);
  const session=crzReplayBegin(ready);
  expect(session.state.stacks.every(s=>s.hpPool>0)).toBe(true);
  expect(crzVerifyReplay(session.replay).ok).toBe(true);
  const commands=crzLegalCommands(session.state);
  expect(commands.length).toBeGreaterThan(0);
  expect(commands.filter(c=>c.type==='ABILITY'||c.type==='CAST')).toEqual([]);
 });
 it('protege limite de 7 pilhas por lado, tipos desconhecidos e IDs duplicados',()=>{
  expect(()=>dndBattleReady(options,[
   {...DND_DEFAULT_STACKS[0]!,templateId:dndMilitaryTemplateId('warships')},
   ...DND_DEFAULT_STACKS.slice(1)])).toThrow(/desconhecido/);
  expect(()=>dndBattleReady(options,[
   {...DND_DEFAULT_STACKS[0]!,count:0},...DND_DEFAULT_STACKS.slice(1)]))
   .toThrow(/quantidade/);
  expect(()=>dndBattleReady(options,[
   DND_DEFAULT_STACKS[0]!,{...DND_DEFAULT_STACKS[1]!,id:DND_DEFAULT_STACKS[0]!.id},
   ...DND_DEFAULT_STACKS.slice(2)])).toThrow(/duplicado/);
  const eight=Array.from({length:8},(_,i)=>({
   ...DND_DEFAULT_STACKS[0]!,id:'attacker-'+i}));
  expect(()=>dndBattleReady(options,[...eight,DND_DEFAULT_STACKS[2]!]))
   .toThrow(/1 a 7/);
 });
});
