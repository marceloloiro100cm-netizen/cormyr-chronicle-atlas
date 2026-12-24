import { it, expect } from "vitest";
import { autoFortune, confirmFortune } from "@/lib/house/fortune";
import { alternativeFortune, fortuneRequired } from "@/lib/house/engine";
import { newHouseState, type Effect } from "@/lib/house/types";
const plan = { month: 100, status: 1, administration: 0, resource: "wealth" as const, modifier: 0 };
function make() {
  const state = newHouseState("example", "Ferlin", 100);
  state.phase = "active";
  Object.assign(state.base, { law: 50, population: 20, influence: 50 });
  return state;
}
function add(s: ReturnType<typeof make>, itemId: string, effects: Effect[] = []) {
  s.holdings.push({
    id: itemId,
    itemId,
    name: itemId,
    domainId: "",
    status: "active",
    costs: [],
    effects,
    source: "test",
    ruleVersion: "1",
  });
}
it.each([
  [2, -6],
  [3, -3],
  [4, -1],
  [6, 1],
  [12, 6],
  [14, 3],
])("aplica a faixa do total %i", (total, amount) => {
  const s = make(),
    n = autoFortune(s, { ...plan, modifier: total - 1 }, [1, 6]);
  expect(n.permanent.wealth).toBe(amount);
  expect(s.permanent.wealth).toBe(0);
  expect(() => autoFortune(n, plan, [6])).toThrow();
});
it("divide dádivas, limita declínio e impede o segundo recurso manual indevido", () => {
  const s = make();
  expect(
    autoFortune(s, { ...plan, modifier: 6, secondary: "law" }, [6, 6, 1]).fortunes[0]?.changes,
  ).toEqual({ wealth: 3, law: 1 });
  expect(autoFortune(s, { ...plan, secondary: "law" }, [4]).fortunes[0]?.changes).toEqual({
    wealth: -1,
  });
  expect(() =>
    confirmFortune(s, {
      status: 1,
      testDice: [4],
      bonusDice: [],
      resource: "law",
      changes: { law: -1, wealth: -1 },
      modifier: 0,
      justification: "x",
    }),
  ).toThrow();
});
it("vassalo aprovado e influência adicionam dados mantidos, especialidade descarta o pior e posses acumulam por etapa", () => {
  const s = make();
  s.vassals = [
    {
      id: "v",
      houseId: "b",
      name: "V",
      status: "approved",
      cost: 0,
      influencePenalty: 0,
      notes: "",
    },
  ];
  s.influenceBenefits = [
    { id: "a", kind: "fortune", month: 100 },
    { id: "b", kind: "fortune", month: 99 },
  ];
  add(s, "bonus", [
    { kind: "fortune", amount: 2, description: "" },
    { kind: "gain", resource: "wealth", amount: 4, description: "" },
  ]);
  const f = autoFortune(s, { ...plan, administration: 1 }, [1, 3, 3, 4, 3, 5, 6]).fortunes[0]!;
  expect(f.detail?.kept).toEqual([4, 3, 3]);
  expect(f.result).toBe(12);
  expect(f.changes).toEqual({ wealth: 11 });
});
it("mitigação não gera crédito e gangues agravam perdas de Lei", () => {
  const s = make();
  add(s, "pros-street-gangs", [
    { kind: "mitigation", resource: "law", amount: 3, description: "" },
  ]);
  expect(autoFortune(s, { ...plan, resource: "law" }, [4, 1]).permanent.law).toBe(-1);
  expect(autoFortune(s, { ...plan, resource: "law" }, [4, 6]).permanent.law).toBe(0);
});
it("Mente Matemática soma Astúcia e apenas um ponto extra ao ganho de Riqueza", () => {
  expect(
    autoFortune(make(), { ...plan, status: 3, administration: 1, math: 3 }, [1, 1, 1, 1]).permanent
      .wealth,
  ).toBe(2);
});
it("a alternativa bloqueia nova tentativa e exige rolagem no terceiro mês", () => {
  let s = alternativeFortune(make(), "law");
  expect(() => autoFortune(s, plan, [6])).toThrow();
  s.month++;
  s = alternativeFortune(s, "law");
  s.month++;
  expect(fortuneRequired(s)).toBe(true);
  expect(() => alternativeFortune(s, "law")).toThrow();
});

it("aplica penalidade isolada, escola, serraria, influência derivada e Lei adicional", () => {
  const s = make();
  add(s, "pros-poor", [{ kind: "fortune", amount: -1, description: "" }]);
  expect(autoFortune(s, plan, [6, 1]).fortunes[0]?.result).toBe(5);
  add(s, "pros-scholar--school", [{ kind: "action", description: "SF +1" }]);
  add(s, "pros-timber--lumber-mill", [{ kind: "action", description: "Sorte" }]);
  add(s, "pros-minstrel-s-seat");
  add(s, "pros-slave-market--penal-slavery");
  expect(autoFortune(s, { ...plan, modifier: 6 }, [6, 5]).fortunes[0]?.changes).toEqual({
    wealth: 6,
    influence: 2,
    law: 1,
  });
});
it("distingue população baixa, alívio da Lei e efeitos condicionais do torneio", () => {
  const s = make();
  s.base.population = 5;
  s.base.law = 30;
  add(s, "pros-sewer");
  add(s, "pros-secret-police");
  add(s, "pros-bailiffs");
  add(s, "pros-tournament-field--market-days");
  expect(autoFortune(s, plan, [6, 1]).fortunes[0]?.result).toBe(1);
  s.actions.push({ type: "Torneio", month: 100, notes: "" });
  expect(autoFortune(s, plan, [6, 1]).fortunes[0]?.result).toBe(4);
});
it("sindicato redireciona perdas acima do limite e cobra Lei pela mitigação ativa", () => {
  const s = make();
  add(s, "pros-criminal-syndicate", [
    { kind: "mitigation", resource: "wealth", amount: 1, description: "" },
  ]);
  expect(autoFortune(s, plan, [4]).fortunes[0]?.changes).toEqual({ wealth: 0, law: -1 });
  s.base.law = 25;
  expect(autoFortune(s, plan, [5]).fortunes[0]?.changes).toEqual({ wealth: 0, law: -1 });
});
