import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import {
  cleanSummary,
  leaderboardScore,
} from "../src/server/firebase/game-rules.mjs";
import { GAME_CONTRACT } from "../src/server/firebase/game-contract.mjs";
import { readFileSync } from "node:fs";
const require = createRequire(import.meta.url);
import vm from "node:vm";
const context = vm.createContext({});
context.window = context;
const run = (path) =>
  vm.runInContext(
    readFileSync(new URL("../game-build/" + path, import.meta.url), "utf8"),
    context,
    { filename: path },
  );
for (const key of [
  "registro",
  "comum",
  "comum-textos",
  "mundo",
  "mecanicas",
  "batalha",
  "campanha",
  "diplomacia",
  "frente",
  "jogo",
])
  run("js/" + key + ".js");
run("campanhas/indice.js");
for (const path of context.CAMPANHAS.indice) {
  run(path + "/manifesto.js");
  const m = context.CAMPANHAS.lista().at(-1);
  for (const file of m.arquivos) run(path + "/" + file);
}
const jogos = context.JOGOS;
const id = "cerco-de-hillmarch";
const { D, C } = jogos.abrir(id);

function open() {
  const s = C.nova();
  for (let i = 1; i <= 5; i++) {
    assert.equal(C.event(), "P0" + i);
    C.choose(0);
  }
  return s;
}

test("Helmlands mantém as duas aventuras e o tutorial continua separado", () => {
  assert.deepEqual(
    Array.from(context.CAMPANHAS.lista())
      .filter((x) => x.regiao === "helmlands")
      .map((x) => x.id),
    ["guerra-dos-goblins", id],
  );
  assert.ok(jogos.abrir("marcha-de-ferro").C);
  assert.ok(jogos.abrir("guerra-dos-goblins").X);
  assert.equal(D.NOS.length, 10);
  assert.equal(Object.keys(D.CERCO.cards).length, 99);
  assert.equal(Object.keys(D.CERCO.laws).length, 56);
  assert.ok(GAME_CONTRACT.campanhas[id].decisoes.H01);
});
test("mapa e pacote na lista protegida, com tamanhos reais", () => {
  const m = require("../game-build/manifesto.json");
  assert.ok(m.campanhas.includes(id));
  for (const file of [
    "manifesto.js",
    ...D.MANIFESTO.arquivos,
    D.MANIFESTO.conta,
    "mapa.webp",
  ]) {
    const path = D.MANIFESTO.pasta + "/" + file;
    assert.equal(
      m.arquivos[path].bytes,
      readFileSync(new URL("../game-build/" + path, import.meta.url)).length,
    );
  }
  assert.ok(m.bytes <= 45 * 1024 * 1024);
});
test("o prólogo não dobra estoque e o conselho bloqueia uma segunda assinatura", () => {
  const s = open();
  assert.deepEqual(
    [s.pop, s.food, s.fuel, s.water, Math.round(C.wall())],
    [3000, 9000, 800, 16500, 72],
  );
  assert.equal(C.event(), "H01");
  assert.equal(C.night(), false);
  C.sign("AL02");
  C.sign("EX01");
  assert.ok(s.active.includes("AL02") && !s.active.includes("EX01"));
  C.choose(0);
  C.choose(0);
  assert.equal(s.hope, 28);
  assert.equal(C.night(), true);
  assert.equal(s.food, 7200);
  C.sign("EX01");
  assert.ok(s.active.includes("EX01"));
});
test("a escala excessiva não consome materiais nem avança a data", () => {
  const s = open();
  C.choose(0);
  C.sign("EX01");
  s.tasks.push("deep", "garden");
  assert.ok(C.used() > C.capacity());
  const before = JSON.stringify(s);
  assert.equal(C.night(), false);
  assert.equal(JSON.stringify(s), before);
});
test("Southgate só recupera pão mediante prova e julgamento único", () => {
  const s = open();
  for (let d = 1; d <= 5; d++) {
    C.choose(0);
    assert.equal(C.night(), true);
  }
  assert.equal(s.progress.audit, 4);
  assert.equal(C.event(), "H21");
  const before = s.food;
  C.choose(0);
  C.choose(0);
  assert.equal(s.food, before + 12000);
});
test("quatro noites sem distribuição encerram a partida e congelam o resultado", () => {
  const s = open();
  s.tasks = [];
  for (let d = 1; d <= 4; d++) {
    C.choose(2);
    assert.ok(C.night());
  }
  assert.equal(s.end, "F07");
  assert.equal(C.night(), false);
  assert.equal(leaderboardScore(cleanSummary(C.resumoFinal())), 0);
});
function campaign(path) {
  const s = open();
  const seen = [];
  while (!s.end) {
    const d = s.day,
      card = C.event();
    assert.ok(d <= 30);
    if (card) {
      assert.ok(!seen.includes(card));
      seen.push(card);
      assert.doesNotMatch(C.narrative(card), /[{}]|undefined/);
      C.choose(
        {
          H36: path === "socorro" ? 2 : 0,
          H37: path === "alianca" ? 0 : 2,
          S13: 2,
          S17: 1,
          H44: 0,
        }[card] ?? 0,
      );
      if (C.event()) C.choose(2);
    }
    if (d === 1) C.sign("AL02");
    if (d === 2) C.sign("EX01");
    if (d === 3) s.tasks.push("deep");
    if (d === 8) s.tasks.push("garden");
    if (d === 11) s.tasks.push("b");
    while (C.used() > C.capacity()) {
      const k = ["heal", "ammo", "rubble", "search", "garden", "deep"].find(
        (k) => s.tasks.includes(k),
      );
      assert.ok(k);
      s.tasks.splice(s.tasks.indexOf(k), 1);
    }
    assert.ok(C.night(), card);
    assert.equal(s.pop + s.evac + s.dead, 3000);
    for (const k of [
      "food",
      "water",
      "fuel",
      "med",
      "stone",
      "wood",
      "metal",
      "magic",
      "ammo",
    ])
      assert.ok(s[k] >= 0, k);
  }
  const result = cleanSummary(C.resumoFinal());
  assert.equal(result.decisoes.length, seen.length + 5);
  assert.ok(result.venceu);
  assert.ok(leaderboardScore(result) > 0);
  return s;
}
test("resistir até Ches 11 exige resolver 30 noites", () => {
  const s = campaign("socorro");
  assert.equal(s.day, 31);
  assert.equal(s.log.filter(([, t]) => t.startsWith("Noite ")).length, 30);
  assert.ok(s.choices.S18 !== undefined);
});
test("Quendolin e armistício têm desfechos distintos depois da retirada", () => {
  assert.equal(campaign("alianca").end, "F02");
  assert.equal(campaign("paz").end, "F11");
});
