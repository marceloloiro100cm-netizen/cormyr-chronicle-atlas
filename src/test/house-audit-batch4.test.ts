import {describe,it,expect} from 'vitest';
import {balances} from '@/lib/house/engine';
import {legacyCostIssues,reconcileLegacyCosts,previewLegacyCostReconciliation} from '@/lib/house/legacy-cost-reconciliation';
import {newHouseState} from '@/lib/house/types';
import {depositGold,donateGold,donateGlory,spendInfluence,redeemIntrigueBonus,pendingIntrigueBonuses,purchasedFortuneDice} from '@/lib/house/resource-transactions';
import {rollPreview,fortuneLawModifier,fortunePopulationModifier,fortuneModifier} from '@/lib/house/fortune';

describe('item 17 — moeda, Glória e benefícios por Influência',()=>{
 it('ouro só entra por depósito conferido e doação só consome moedas disponíveis',()=>{
  const s=newHouseState('h');
  expect(()=>donateGold(s,1)).toThrow('Cofre');
  const credited=depositGold(s,450);
  const next=donateGold(credited,2);
  expect(next.treasury).toBe(50);
  expect(next.permanent.wealth).toBe(2);
  expect(s.treasury).toBe(0);
  expect(()=>donateGold(next,1)).toThrow('Cofre');
  expect(()=>depositGold(s,-5)).toThrow('inválida');
  expect(()=>donateGold(credited,0)).toThrow('inválida');
 });
 it('Glória transforma pontos em ganhos permanentes por atributo escolhido',()=>{
  const s=newHouseState('h'),next=donateGlory(s,'power',3);
  expect(next.permanent.power).toBe(3);
  expect(s.permanent.power).toBe(0);
  expect(()=>donateGlory(s,'power',0)).toThrow('inválida');
 });
 it('Sorte exige casa ativa, 5 Influência disponíveis e não permite compra após resolver o mês',()=>{
  const s=newHouseState('h');s.phase='active';s.base.influence=20;
  expect(()=>spendInfluence(newHouseState('h'),'fortune','unique')).toThrow('em campanha');
  const next=spendInfluence(s,'fortune','f1');
  expect(next.permanent.influence).toBe(-5);
  expect(balances(next).available.influence).toBe(15);
  expect(purchasedFortuneDice(next)).toBe(1);
  const p=rollPreview(next,{status:3,testDice:[6,5,4,3],bonusDice:[],modifier:0});
  expect(p.kept).toHaveLength(4);
  expect(()=>rollPreview(next,{status:3,testDice:[6,5,4],bonusDice:[],modifier:0})).toThrow('4 dados');
  next.fortunes.push({month:next.month,mode:'alternative',dice:[],bonusDice:[],modifier:0,result:1,outcome:'Crescimento',resource:'wealth',changes:{wealth:1},source:'test'});
  expect(()=>spendInfluence(next,'fortune','f2')).toThrow('já resolvida');
 });
 it('Intriga cria +1B rastreado; resgate único não devolve Influência',()=>{
  const s=newHouseState('h');s.phase='active';s.base.influence=10;
  const paid=spendInfluence(s,'intrigue','benefit-1');
  expect(paid.permanent.influence).toBe(-2);expect(pendingIntrigueBonuses(paid)).toBe(1);
  const used=redeemIntrigueBonus(paid,'benefit-1');
  expect(pendingIntrigueBonuses(used)).toBe(0);
  expect(used.permanent.influence).toBe(-2);
  expect(()=>redeemIntrigueBonus(used,'benefit-1')).toThrow('indisponível');
 });
});
describe('item 18 — modificadores mecânicos de Lei e População',()=>{
 it('exibe componentes da tabela sem contar o modificador duas vezes',()=>{
  expect(fortuneLawModifier(30)).toBe(-2);
  expect(fortunePopulationModifier(35)).toBe(3);
  expect(fortuneModifier(30,35)).toBe(1);
 });
});
