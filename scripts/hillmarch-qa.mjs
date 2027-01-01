import assert from "node:assert/strict";
import { cleanSummary } from "../src/server/firebase/game-rules.mjs";
import { readFileSync } from "node:fs";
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
let seed = 48514;
const rnd = (n) => (seed = (seed * 16807) % 2147483647) % n;
const endings = {},
  seen = new Set(),
  plays = {};
for (let l = 0; l < 500; l++) {
  const s = C.nova(),
    logs = [];
  while (s.p < 5) C.choose(rnd(3));
  while (!s.end) {
    let d = s.day;
    const laws = Object.keys(D.CERCO.laws);
    if (d === 1) C.sign("AL02");
    else if (d === 2 && l % 2 === 0) C.sign("EX01");
    else C.sign(laws[rnd(56)]);
    let card = C.event();
    if (card) {
      seen.add(card);
      let i = rnd(3);
      for (let j = 0; j < 3 && C.event(); j++) C.choose((i + j) % 3);
      if (C.event())
        throw Error(
          JSON.stringify([
            card,
            C.event(),
            s.active,
            s.food,
            s.magic,
            s.choices,
          ]),
        );
    }
    for (let k of ["garden", "deep", "b", "trade", "shield", "demo"])
      if (!s.tasks.includes(k) && !C.lock(k) && rnd(4) < 2) s.tasks.push(k);
    while (C.used() > C.capacity()) s.tasks.splice(rnd(s.tasks.length), 1);
    logs.push([
      s.city.history.filter((x) => x.day === d && x.law).map((x) => x.law),
      card,
      s.choices[card],
      s.tasks,
    ]);
    assert.ok(C.night());
    assert.equal(s.pop + s.evac + s.dead + (s.missing || 0), 3000);
    assert.equal(
      s.city.people.reduce((a, b) => a + b, 0),
      s.pop,
    );
    for (let k of [
      "food",
      "water",
      "fuel",
      "wood",
      "metal",
      "stone",
      "copper",
      "magic",
      "ammo",
      "med",
    ])
      assert.ok(s[k] >= 0, k);
  }
  cleanSummary(C.resumoFinal());
  endings[s.end] = (endings[s.end] || 0) + 1;
  plays[s.end] ??= logs;
}
console.log(
  endings,
  seen.size,
  Object.keys(D.CERCO.cards).filter((k) => !seen.has(k) && /^[HSL]/.test(k)),
);
