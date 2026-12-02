import {describe,it,expect} from 'vitest';
import {spyDiceSuccessPercent} from '@/lib/espionage/spy-mission-probability';

describe('Cormyr · evolução individual dos espiões',()=>{
 it('probabilidade cresce de forma correta com maior graduação',()=>{
  expect(spyDiceSuccessPercent(3,15)).toBeLessThan(spyDiceSuccessPercent(4,15));
  expect(spyDiceSuccessPercent(4,15)).toBeLessThan(spyDiceSuccessPercent(5,15));
  expect(spyDiceSuccessPercent(5,15)).toBeLessThan(spyDiceSuccessPercent(6,15));
 });
});
