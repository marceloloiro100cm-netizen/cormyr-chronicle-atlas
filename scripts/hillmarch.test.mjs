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
  const media = Object.entries(m.arquivos).filter(([p]) =>
    p.startsWith(D.MANIFESTO.pasta + "/media/"),
  );
  const size = media.reduce((n, [, v]) => n + v.bytes, 0);
  assert.ok(size > 0 && size <= 7 * 1024 * 1024);
  assert.ok(m.bytes - size <= 45 * 1024 * 1024);
  for (const [file, v] of media)
    assert.equal(
      readFileSync(new URL("../game-build/" + file, import.meta.url)).length,
      v.bytes,
    );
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

test("censo, transferência, fila, conclusão e investimento único", () => {
  const s = open();
  assert.equal(
    Array.from({ length: 9 }, (_, i) => C.space(i)).reduce((a, b) => a + b),
    3350,
  );
  assert.ok(C.move(0, 5));
  const n = s.city.transit[0].n;
  assert.equal(C.move(0, 5), false);
  assert.ok(C.build(5));
  assert.equal(C.build(5), false);
  assert.equal(s.wood, 92);
  C.choose(0);
  assert.ok(C.night(1));
  assert.equal(C.night(1), false);
  assert.equal(s.city.people[5], 950 + n);
  assert.equal(C.space(5), 1020);
  C.choose(0);
  assert.ok(C.night(2));
  assert.equal(C.space(5), 1070);
  for (const row of s.city.balance)
    for (const v of Object.values(row.ledger))
      assert.equal(v.open + v.in - v.out, v.close);
});
test("isolamento, rota alternativa, falta de trabalhadores e migração V1", () => {
  const s = open();
  assert.ok(C.pathTo(5, 2));
  s.walls[1] = 0;
  assert.ok(C.pathTo(5, 2).length > 1);
  s.walls[4] = 0;
  assert.equal(C.pathTo(5, 2), null);
  assert.equal(C.move(5, 2), false);
  assert.match(C.lock("cook"), /Rota/);
  C.draft(200);
  assert.ok(s.city.troops.reduce((a, b) => a + b) <= 1000);
  const old = JSON.parse(JSON.stringify(s));
  delete old.city;
  assert.equal(
    C.migrate(old).city.people.reduce((a, b) => a + b),
    s.pop,
  );
});
test("áudio diferencia estados de crise, trégua e esgotamento industrial", () => {
  const s = open();
  assert.equal(C.track(), 1);
  s.food = 1;
  assert.equal(C.track(), 2);
  s.fire = true;
  assert.equal(C.track(), 7);
  s.anger = 99;
  assert.equal(C.track(), 6);
  s.breach = 1;
  assert.equal(C.track(), 8);
  s.end = "F05";
  assert.equal(C.track(), 11);
  s.end = "F01";
  assert.equal(C.track(), 10);
});
test("desfecho adulterado ou contagem divergente não entra no Hall", () => {
  const s = campaign("socorro"),
    result = C.resumoFinal();
  assert.equal(cleanSummary(result).cerco.dias, 30);
  assert.throws(() =>
    cleanSummary({
      ...result,
      cerco: { ...result.cerco, presentes: s.pop + 1 },
    }),
  );
  assert.throws(() =>
    cleanSummary({ ...result, cerco: { ...result.cerco, final: "F07" } }),
  );
});
test("L14 só surge com reserva arcana disputada. H46 usa o censo real", () => {
  const s = open();
  s.day = 15;
  s.active.push("FE04");
  s.magic = 12;
  assert.equal(C.event(), "L14");
  assert.equal(C.narrative("H46").includes("{"), false);
});

test("Rotas dirigidas de queda, evacuação, coerção e colapso subterrâneo", () => {
  for (let path of ["F05", "F08", "F03", "F14"]) {
    let s = C.nova();
    while (s.p < 5) C.choose(0);
    let events = [];
    while (!s.end) {
      let d = s.day;
      if (path === "F03" && d === 21) s.tasks.push("shield");
      if (
        d >= 20 &&
        path === "F08" &&
        !s.tasks.includes("deep") &&
        !C.lock("deep")
      )
        s.tasks.push("deep");
      if (path === "F03" && [7, 8, 10, 11, 13, 14, 16].includes(d))
        s.tasks = s.tasks.filter((k) => k !== "cook");
      if (
        path === "F03" &&
        ![7, 8, 10, 11, 13, 14, 16].includes(d) &&
        !s.tasks.includes("cook")
      )
        s.tasks.push("cook");
      if (d === 1) C.sign("AL02");
      if (d === 2) C.sign("EX01");
      if (path === "F08") {
        if (d === 3) C.sign("SA05");
        if (d === 4) C.sign("HA04");
        if (d === 8) s.tasks.push("demo");
        if (d >= 21) C.draft(200);
      }
      if (d === 3 && !s.tasks.includes("deep")) s.tasks.push("deep");
      if (d === 7) s.tasks.push("garden");
      if (d === 11) s.tasks.push("b");
      if (path === "F03") {
        if (d === 12) C.sign("AU03");
        if (d === 10) C.sign("AU04");
        if (d >= 11 && s.anger >= 70 && !s.active.includes("AU05"))
          C.sign("AU05");
        if (d >= 21 && s.anger >= 85 && !s.active.includes("AU07"))
          C.sign("AU07");
      }
      if (path === "F08" && s.route && !s.active.includes("EX06"))
        C.sign("EX06");
      if (path !== "F03") s.tasks = s.tasks.filter((k) => k !== "repair");
      if (path === "F14" && s.collapse)
        s.tasks = s.tasks.filter((k) => k !== "cook");
      let id = C.event();
      if (id) {
        events.push(d + id);
        let i =
          {
            H36: 2,
            S13: 2,
            S17: 2,
            S07: path === "F14" ? 2 : 1,
            H44: 2,
            H25: 2,
            H33: 2,
            H34: 2,
            H30: 2,
            H31: 2,
            H39: 0,
            H43: 0,
            S18: 0,
          }[id] ?? 0;
        for (let j = 0; j < 3 && C.event(); j++) C.choose((i + j) % 3);
      }
      while (C.used() > C.capacity()) {
        const k = [
          "ammo",
          "rubble",
          "search",
          "garden",
          "a",
          "b",
          "heat",
          "demo",
          "coal",
          "heal",
          "well",
          "cook",
        ].find((k) => s.tasks.includes(k));
        if (!k) break;
        s.tasks.splice(s.tasks.indexOf(k), 1);
      }
      if (!C.night()) break;
    }
    assert.equal(s.end, path);
    assert.equal(cleanSummary(C.resumoFinal()).cerco.final, path);
  }
});
test("reprodução das dez estratégias restantes até o Hall", () => {
  const plans = JSON.parse(
    readFileSync(new URL("./hillmarch-partidas.json", import.meta.url), "utf8"),
  );
  for (const [end, steps] of Object.entries(plans)) {
    const s = open();
    for (const [laws, card, choice, tasks] of steps) {
      laws.forEach(C.sign);
      assert.equal(C.event(), card, end + " dia " + s.day);
      if (card) C.choose(choice);
      s.tasks = tasks.slice();
      assert.ok(C.night(), end + " dia " + s.day);
    }
    assert.equal(s.end, end);
    assert.equal(cleanSummary(C.resumoFinal()).cerco.final, end);
  }
});

test("A reserva isolada alimenta cem moradores apenas uma vez", () => {
  const s = open();
  C.choose(0);
  C.relocate(2, 380, 5, "transferência");
  s.walls[1] = s.walls[4] = 0;
  s.tasks = [];
  s.city.stock[2] = 200;
  assert.ok(C.night());
  assert.equal(s.city.stock[2], 100);
  assert.equal(s.city.service[2].food.own, 100);
  assert.equal(s.city.service[2].water.delivery, 0);
  assert.equal(s.city.service[2].fuel.delivery, 0);
});
test("Cargas compartilham o limite e o bloqueio cancela a entrega", () => {
  const s = open();
  const path = C.pathTo(5, 2);
  assert.equal(C.ship(path, 100), 100);
  assert.equal(C.ship(path, 100), 50);
  s.walls[1] = 0;
  assert.equal(C.ship(path, 1), 0);
});
test("Estoque local e coortes persistem e saldos fecham", () => {
  const s = open();
  C.choose(0);
  C.reserve(2);
  assert.ok(C.night());
  assert.equal(s.city.stock[2], 100);
  for (const x of Object.values(s.city.balance[0].ledger))
    assert.equal(x.open + x.in - x.out, x.close);
  const copy = JSON.parse(JSON.stringify(s));
  assert.ok(C.stateValid(copy));
  copy.city.groups[2][0]++;
  assert.equal(C.stateValid(copy), false);
});
test("Prioridade altera a distribuição sem criar alimentos", () => {
  function allocate(k) {
    const s = open();
    s.active.push(k);
    s.food = 100;
    s.city.service = s.city.people.map(() => ({}));
    assert.equal(C.distribute("food", 3000, true), 100);
    return s.city.service[5].food.delivery;
  }
  assert.ok(allocate("AL04") > allocate("AL05"));
});
test("Sem tratamento nem fogo, as cartas não surgem por data ou falta de carvão", () => {
  let s = open();
  s.day = 14;
  s.magic = 300;
  s.fuel = 500;
  s.sick = 0;
  assert.notEqual(C.event(), "H24");
  s.day = 25;
  s.fuel = 0;
  s.pressure = 55;
  assert.notEqual(C.event(), "H32");
  s.fire = true;
  assert.equal(C.event(), "H32");
});
test("Eventos críticos verificam condições de guerra e da galeria", () => {
  const s = open();
  s.day = 15;
  s.active.push("EX01");
  s.choices.S01 = 1;
  s.tasks.push("deep");
  s.walls[2] = 40;
  assert.equal(C.event(), "H25");
  s.walls[2] = 0;
  assert.equal(C.event(), "H35");
  s.collapse = true;
  assert.equal(C.event(), "S07");
});
test("Evacuação total registra zero lugares e mantém o censo", () => {
  const s = open();
  C.choose(0);
  s.escape = true;
  s.route = true;
  s.active.push("EX01", "EX06");
  s.progress.deep = 7;
  s.choices.S03 = 0;
  s.validate = 1;
  s.tasks = ["deep", "cook"];
  for (let i = 0; i < 8 && !s.end; i++) {
    while (C.event()) {
      let id = C.event();
      for (let n of [2, 1, 0]) if (C.event() === id) C.choose(n);
      assert.notEqual(id, C.event());
    }
    s.food = s.water = 10000;
    s.tasks = s.pop <= 600 ? ["deep"] : ["deep", "cook"];
    assert.ok(C.night());
  }
  assert.equal(s.end, "F08");
  assert.equal(C.resumoFinal().lugares, 0);
  assert.equal(s.city.snapshot.held, 0);
  assert.equal(s.evac + s.dead, 3000);
});
test("Hall preserva o histórico e separa consentimento, versão e dificuldade", async () => {
  const { readHall, hallCache } =
    await import("../src/server/firebase/game-hall.mjs");
  const db = {};
  const run = (versao, dif, em) => ({
    em,
    resumo: { campanha: id, versao, dif, decisoes: ["H01.0"], venceu: false },
  });
  const runs = [
    run(2, "veterano", "01"),
    run(3, "normal", "02"),
    run(3, "veterano", "03"),
    run(3, "veterano", "04"),
  ];
  hallCache.set(db, {
    at: 1,
    data: Promise.resolve(
      [true, false].map((publico, i) => ({
        uid: String(i),
        p: { publico },
        runs,
      })),
    ),
  });
  const hall = await readHall(db, id, {
    now: 2,
    contract: GAME_CONTRACT,
    uid: "0",
  });
  assert.equal(hall.primeiras, 1);
  assert.equal(hall.jogadores.length, 2);
  assert.equal(hall.jogadores[1].partidas.length, 4);
  assert.equal(hall.jogadores[1].partidas[0].decisoes, null);
});
test("36 instalações cadastradas, enfermaria B21 cobrada uma vez e três noites de obra", () => {
  const s = open();
  assert.equal(new Set(C.catalog.map(([id]) => id)).size, 36);
  s.tasks = [];
  assert.equal(C.commission("B21", 6), true);
  assert.equal(C.commission("B21", 6), false);
  assert.deepEqual([s.wood, s.stone, s.metal], [85, 165, 105]);
  for (let n = 2; n >= 0; n--) {
    C.choose(2);
    assert.ok(C.night());
    assert.equal(s.city.buildings.B21.left, n);
  }
  assert.equal(C.used(), 30);
  assert.equal(C.stateValid(s), true);
});
test("56 leis respeitam o bloqueio do conselho e não permitem segunda assinatura", () => {
  assert.equal(Object.keys(D.CERCO.laws).length, 56);
  for (const k of Object.keys(D.CERCO.laws)) {
    const s = open(),
      why = C.reason(k);
    C.sign(k);
    assert.equal(s.city.history.length, why ? 0 : 1, k);
    if (!why) {
      C.sign("EX01");
      assert.equal(s.city.history.length, 1);
    }
  }
});
test("Textos das 85 cartas e 14 epílogos não deixam variáveis sem resolver", () => {
  open();
  const ids = Object.keys(D.CERCO.cards);
  assert.equal(ids.length, 99);
  for (const k of ids)
    assert.doesNotMatch(C.narrative(k), /[{}]|undefined|NaN|Infinity/, k);
});
