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
  assert.ok(size > 0 && size <= 10 * 1024 * 1024);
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
  assert.equal(s.food, before);
  assert.equal(s.city.cargo[0].n, 12000);
  assert.ok(C.night());
  assert.equal(
    s.food - before + s.city.cargo.reduce((n, x) => n + x.n, 0),
    12000 + 450 - s.city.service.reduce((n, x) => n + x.food.delivery, 0),
  );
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
    if (d === 12 && path !== "socorro" && ["alianca", "paz"].includes(path))
      C.sign("EX04");
    if (d >= 10 && s.validate <= d && !s.known.includes("EX02")) C.sign("EX02");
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
      if (d >= 10 && s.validate <= d && !s.known.includes("EX02"))
        C.sign("EX02");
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
        if (d >= 24 && s.anger >= 85 && !s.active.includes("AU07"))
          C.sign("AU07");
      }
      if (path === "F08" && s.route && !s.active.includes("EX06"))
        C.sign("EX06");
      if (path !== "F03") s.tasks = s.tasks.filter((k) => k !== "repair");
      if (path === "F08" && [19, 20].includes(d)) {
        s.target = 2;
        s.tasks.push("repair");
      }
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
            H25: path === "F08" ? 0 : 2,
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
      if (path === "F08" && s.pop < 180) s.tasks = [];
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
    run(4, "normal", "02"),
    run(4, "veterano", "03"),
    run(5, "normal", "04"),
    run(5, "veterano", "05"),
    run(5, "veterano", "06"),
    {...run(6, "veterano", "07"), resumo: {...run(6,"veterano","07").resumo, cerco:{migrada:true}}},
    run(6, "veterano", "08"),
    run(7,"veterano","09"),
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
  assert.equal(hall.jogadores[1].partidas.length, 9);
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
test("R01 • recibo preserva a coorte antes de perdas e registra ausência", () => {
  const s = open();
  s.promise = { sector: 5, metric: "food", group: "Famílias" };
  s.city.service = s.city.people.map(() => ({}));
  C.distribute("food", 2250, true);
  const p = s.city.service[5].food.proof;
  assert.equal(p.beneficiaries, s.city.groups[5][0]);
  assert.ok(Number.isFinite(p.coverage));
  const before = p.beneficiaries;
  C.relocate(5, s.city.people[5], 2, "transferência");
  assert.equal(p.beneficiaries, before);
  C.distribute("food", 2250, true);
  assert.equal(s.city.service[5].food.proof.status, "sem beneficiários");
});
test("R02 • portão fechado, trégua cancelada e destino lotado impedem saída", () => {
  const s = open();
  s.active.push("EX04", "EX06");
  s.safe = true;
  s.city.passAccepted = 1;
  s.truce = true;
  s.walls[4] = 0;
  C.depart(100, false);
  assert.equal(s.evac, 0);
  s.walls[4] = 70;
  s.truce = false;
  C.depart(100, false);
  assert.equal(s.evac, 0);
  s.truce = true;
  s.city.shelter = 0;
  C.depart(100, false);
  assert.equal(s.evac, 0);
  s.city.shelter = 100;
  C.depart(100, false);
  assert.equal(s.evac, 0);
  assert.equal(C.pendingEvac(), 100);
  assert.ok(s.city.loads[10] > 0);
  assert.equal(s.city.convoys[0].from, 2);
  s.day++;
  s.walls[4] = 0;
  C.transport();
  assert.equal(s.evac, 0);
  assert.equal(C.pendingEvac(), 100);
  s.day++;
  s.walls[4] = 70;
  C.transport();
  assert.equal(s.evac, 100);
  assert.equal(C.pendingEvac(), 0);
});
test("R03 • assinatura depende de garantias, confirmação e caminho aberto", () => {
  const s = open();
  s.active.push("EX04");
  s.city.treaty = { signed: 1, due: 2, stage: "assinado", terms: "H38" };
  C.diplomacy(2);
  assert.equal(s.city.treaty.stage, "assinado");
  s.city.parley = { day: 1, stage: "garantias" };
  C.diplomacy(3);
  assert.equal(s.city.treaty.stage, "contrassinado");
  s.walls[4] = 0;
  C.diplomacy(4);
  assert.equal(s.city.treaty.stage, "contrassinado");
  s.walls[4] = 80;
  C.diplomacy(5);
  assert.equal(s.city.treaty.scouts.day, 5);
});
test("R04 e R08 • relíquia sem remédio e hospital sem acesso ao santuário", () => {
  const s = open();
  s.med = 0;
  s.active.push("SA05");
  const a = C.careForPatients(true);
  assert.equal(a.relic, 20);
  assert.equal(a.total, 20);
  s.city.ill.fill(0);
  s.city.ill[0] = 30;
  s.walls[0] = s.walls[5] = 0;
  s.med = 30;
  const b = C.careForPatients(true);
  assert.equal(b.relic, 0);
  assert.equal(b.medicine, 15);
  s.day = 14;
  s.city.days.push({ cured: 15, relic: 0 });
  assert.notEqual(C.event(), "H24");
  s.city.days.push({ cured: 15, relic: 15 });
  assert.equal(C.event(), "H24");
});
test("R05 e R06 • desvio de carga, bloqueio, fila sem reserva parcial e retomada", () => {
  const s = open();
  s.city.loads[5] = 150;
  assert.ok(C.pathTo(5, 2, 1).length > 1);
  s.city.loads.fill(0);
  s.walls[1] = s.walls[4] = 0;
  const food = s.food;
  C.incoming(2, 1100, "teste");
  assert.equal(s.food, food);
  s.city.transit = [{ a: 5, b: 2, n: 50, path: [5] }];
  C.transport();
  assert.equal(s.city.transit.length, 1);
  assert.equal(s.city.loads[5], 0);
  s.walls[1] = 80;
  C.transport();
  assert.equal(s.food, food + 1100);
  assert.equal(s.city.cargo.length, 0);
  assert.equal(s.city.transit.length, 0);
  assert.equal(s.city.loads[5], 78);
});
test("R07 e R09 • ordem bloqueada e recusa de dívida", () => {
  const s = open();
  s.salvage = true;
  assert.ok(C.lock("demo"));
  assert.equal(C.allowed(C.effects.H05[0]), false);
  s.day = 15;
  s.debt = true;
  s.active.push("AL07");
  assert.equal(C.event(), "L11");
  C.choose(2);
  assert.equal(s.debt, true);
});
test("R10 e R11 • perda militar atinge guardas e comércio fica fora da extração", () => {
  const s = open(),
    n = C.countGroups()[5];
  C.relocate(0, 1, null, "roubo");
  assert.equal(C.countGroups()[5], n - 1);
  s.active.push("EX01");
  C.incoming(7, 750, "deep");
  C.incoming(7, 500, "exchange");
  assert.equal(s.below, 750);
  assert.equal(s.city.bought, 500);
});
test("R13 e R14 • estado musical e legados simultâneos", () => {
  const s = campaign("socorro");
  s.coercion = 6;
  s.walls[0] = 0;
  s.below = 18000;
  const summary = cleanSummary(C.resumoFinal());
  assert.ok(
    ["Coerção", "Muralhas rompidas", "Coleta subterrânea"].every((k) =>
      summary.cerco.legado.includes(k),
    ),
  );
  s.end = "F03";
  assert.equal(C.musicState(), 11);
  s.end = "F01";
  assert.equal(C.musicState(), 10);
});
test("254 opções • contrato, disponibilidade e bloqueio de débitos sem estoque", () => {
  let options = 0;
  for (const [id, card] of Object.entries(D.CERCO.cards)) {
    for (const [i, option] of card[2].entries()) {
      options++;
      assert.ok(option[0] && option[1], id);
      const s = open();
      const passive = id.startsWith("P") || id === "H46";
      const effect = C.effects[id]?.[i] ?? (passive ? {} : null);
      assert.ok(effect, id + " " + i);
      const initial = JSON.stringify(s);
      assert.equal(typeof C.allowed(effect), "boolean");
      assert.equal(JSON.stringify(s), initial);
      for (const key of [
        "food",
        "fuel",
        "magic",
        "stone",
        "wood",
        "metal",
        "copper",
        "water",
      ]) {
        if (effect[key] < 0) {
          s[key] = 0;
          assert.equal(C.allowed(effect), false, id + " " + key);
        }
      }
    }
  }
  assert.equal(options, 254);
});

test("V2.3 • sugestão econômica é optativa e busca adicional finita", () => {
  const s = open();
  assert.equal(s.resultVersion, 5);
  assert.equal(s.city.searchReserve, 16500);
  C.choose(0);
  const food = s.food, fuel = s.fuel, day = s.day;
  assert.equal(C.recommendWork(), true);
  assert.ok(C.used() <= C.capacity());
  assert.equal(s.food, food);
  assert.equal(s.fuel, fuel);
  assert.equal(s.day, day);
  assert.equal(C.intensiveSearch(), true);
  assert.ok(C.night());
  assert.equal(s.city.searchReserve, 15950);
  assert.equal(s.qty.search, 29);
  assert.ok(s.city.production.some(x => x.source === "search" && x.amount === 1000));
});
test("V2.3 • caminho residual máximo, transporte repartido e recibos por recurso", () => {
  const s = open();
  s.city.loads[5] = 149;
  assert.ok(!C.bestPath(5, 2, 100).includes(5));
  const food = s.food;
  C.incoming(2, 1500, "regressão");
  assert.equal(s.food, food + 1500);
  assert.ok(s.city.loads.every((n, i) => n <= C.route(i).cap));
  const fuel = s.fuel;
  s.city.loads.fill(0);
  C.incoming(3, 200, "coal", "fuel");
  assert.equal(s.fuel, fuel + 200);
  assert.equal(s.food, food + 1500);
  assert.ok(s.city.deliveries.some(x => x.key === "fuel" && x.amount === 200));
});
test("V2.3 • distribuição por coorte e população presente no cálculo de revolta", () => {
  const s = open();
  s.active.push("AL04");
  assert.deepEqual(Array.from(C.foodReceipt([50, 50, 0, 0, 0, 0, 0, 0], 60)), [50,10,0,0,0,0,0,0]);
  s.support = [0,100,100,100,100,100,100,100];
  assert.equal(C.revoltPopulation(), 550);
  const n = s.city.groups[5][0];
  assert.ok(n > 0);
  C.relocate(5, n, null, "evacuados");
  assert.equal(C.revoltPopulation(), 550 - n);
});
test("V2.3 • compra pendente não é entrega concluída do pacto", () => {
  const s = open();
  const before = s.city.dealsDelivered;
  C.incoming(7, 500, "exchange");
  assert.equal(s.city.dealsDelivered, before);
  assert.equal(s.city.bought, 0);
  s.active.push("EX01");
  C.transport();
  assert.equal(s.city.dealsDelivered, before + 1);
  assert.equal(s.city.bought, 500);
});


test("V2.3 • crise não apaga a audiência programada", () => {
  const s = open();
  s.day = 22; s.fire = true;
  assert.equal(C.event(), "H32");
  C.choose(1);
  assert.ok(s.city.deferred.includes("H36"));
  s.day++;
  assert.equal(C.event(), "H36");
});


test("Hillmarch em tempo contínuo: decisões, jornada acumulada e fechamento", () => {
  const s=open();
  assert.equal(C.advanceClock(60),"blocked");
  C.choose(0);
  assert.equal(C.advanceClock(720),"tick");
  assert.equal(C.estado().clockWork.search,360);
  assert.equal(C.estado().day,1);
  assert.equal(C.advanceClock(720),"day");
  assert.equal(C.estado().day,2);
  assert.equal(C.estado().clockWork.search,0);
  assert.equal(C.estado().resultVersion,7);
});
test("Equipe designada às 17h não recebe produção de jornada completa", () => {
  const s=open(); C.choose(0);
  s.tasks=s.tasks.filter(k=>k!=="search");
  C.advanceClock(1020);
  s.tasks.push("search");
  C.advanceClock(420);
  assert.equal(C.estado().clockWork.search,60);
  assert.equal(C.estado().city.production.filter(x=>x.source==="search").length,0);
});

test("Motor de Cerco V7: abastecimento horário e ciclo produtivo sem duplicação",()=>{
  const s=open();C.choose(0);const food=s.food;
  assert.equal(C.advanceClock(60),"tick");assert.ok(s.food<food);assert.equal(s.clockDay.hour,1);assert.ok(C.stateValid(s));
  assert.equal(C.advanceClock(900),"tick");assert.ok(s.city.production.some(x=>x.source==="search"));
  const n=s.qty.search;assert.equal(C.advanceClock(480),"day");assert.equal(s.qty.search,n);assert.equal(s.day,2);assert.ok(C.stateValid(s));assert.equal(s.clockDay,undefined);
});
test("Motor de Cerco V7: meia equipe não completa jornada integral",()=>{
  const s=open();C.choose(0);assert.ok(C.adjustStaff("search",-40));const plan=C.workforcePlan();
  assert.ok(Object.values(plan.assignments).every(x=>x.row.every(n=>n>=0)));
  assert.equal(C.advanceClock(960),"tick");assert.ok(s.clockWork.search<600);assert.equal(s.city.production.filter(x=>x.source==="search").length,0);
});

test("Motor compartilhado interrompe o avanço na primeira hora solicitada",()=>{
  const hours=[];
  const end=context.MOTOR_CERCO.advance(0,1440,{work(){},hour(h){hours.push(h);return h<2;}});
  assert.equal(end,180);assert.deepEqual(hours,[0,1,2]);
});
test("Motor compartilhado conserva demanda e não duplica pessoas",()=>{
  let residue=0,total=0;
  for(let h=0;h<24;h++){const r=context.MOTOR_CERCO.rate(350,residue);residue=r.residue;total+=r.amount;}
  assert.equal(total,350);assert.equal(residue,0);
  const p=context.MOTOR_CERCO.allocate([5,7],[{id:"a",number:8},{id:"b",number:6}]);
  assert.equal(p.assignments.a.row[0]+p.assignments.b.row[0],5);
  assert.equal(p.assignments.b.missing,2);
});
test("Motor V7: cada hora possui conciliação de recursos",()=>{
  const s=open();C.choose(0);assert.equal(C.advanceClock(1440),"day");
  const h=s.city.lastHourly.rows;assert.equal(h.length,24);assert.equal(s.city.balance.at(-1).hourly.hours,24);
  for(const row of h)for(const x of Object.values(row.changes))assert.equal(x.open+x.in-x.out,x.close);
  assert.ok(C.stateValid(s));
});

test("Motor V7: a velocidade não altera a economia e os saldos",()=>{
  let s=open();C.choose(0);assert.equal(C.advanceClock(1440),"day");
  const a=JSON.stringify(s);
  s=open();C.choose(0);for(let i=0;i<24;i++)C.advanceClock(60);
  assert.equal(JSON.stringify(s),a);
});
test("Motor V7: salvamento durante a jornada retoma sem duplicar a hora",()=>{
  const s=open();C.choose(0);assert.equal(C.advanceClock(720),"tick");
  assert.ok(C.stateValid(JSON.parse(JSON.stringify(s))));
  assert.equal(C.advanceClock(720),"day");assert.equal(s.city.lastHourly.rows.length,24);
});

test("Motor V7: rejeita salvamento sem recibos da jornada em curso",()=>{
  const s=open();C.choose(0);C.advanceClock(60);
  const copy=JSON.parse(JSON.stringify(s));delete copy.clockDay;
  assert.equal(C.stateValid(copy),false);
});
test("Motor V7: entulho recupera madeira por lote finito e recibo",()=>{
  const s=open();C.choose(0);s.tasks=["rubble"];const qty=s.qty.rubble,wood=s.wood;
  C.advanceClock(960);assert.equal(s.qty.rubble,qty-1);assert.equal(s.wood,wood+3);
  assert.ok(s.city.production.some(x=>x.source==="rubble"&&x.key==="wood"&&x.amount===3));
});
