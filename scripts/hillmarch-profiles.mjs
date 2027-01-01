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
const profiles = {
  MilitarAgrícola: [
    "AU02 AU03 EX07",
    "well cook repair ammo audit garden a b search coal heat shield heal rubble",
  ],
  AutoritárioAgrícola: [
    "AU02 AU03 JU02 JU05 AU05",
    "well cook repair audit ammo garden a b search coal heat heal",
  ],
  Militar: [
    "AU02 AU03 EX07",
    "well cook repair ammo heat shield audit a b search coal heal rubble",
  ],
  Subterrâneo: [
    "EX01 SA06 EX02 EX03",
    "well cook deep audit heat coal repair a b heal ammo garden",
  ],
  Diplomacia: [
    "EX04 EX05",
    "well cook audit trade coal heat a b repair garden ammo heal",
  ],
  Humanitário: [
    "SA02 SA05 AL04 HA01",
    "well cook heal audit garden a b heat coal search repair ammo",
  ],
  Autoritário: [
    "AU02 AU03 JU02 JU05 AU05",
    "well cook repair audit ammo a b heat coal search heal",
  ],
  Misto: [
    "EX01 EX04 EX05",
    "well cook audit deep a b heat repair coal garden ammo heal",
  ],
  Novato: ["", ""],
  NovatoOrientado: ["AL02", ""],
  Recuperação: [
    "EX01 HA04",
    "well cook audit deep a b coal heat repair garden heal ammo demo",
  ],
};
for (const [name, [laws, priority]] of Object.entries(profiles)) {
  const series = [];
  let out = {},
    dead = 0,
    failDay = 0;
  for (let trial = 0; trial < 30; trial++) {
    seed = 48514 + trial;
    const first = { seed };
    series.push(first);
    let s = C.nova();
    while (s.p < 5) C.choose(rnd(3));
    while (!s.end) {
      let d = s.day;
      if (name !== "Novato") {
        if (d === 1) C.sign("AL02");
        else
          for (let k of laws.split(" "))
            if (!s.known.includes(k) && !C.reason(k)) {
              C.sign(k);
              break;
            }
      }
      const card = C.event();
      if (card) {
        let i =
          name === "Novato"
            ? rnd(3)
            : ({
                H02: 0,
                H21: 0,
                H36: name === "Diplomacia" ? 0 : 2,
                H37: 0,
                H38: 0,
                S01: 0,
                S03: 0,
                S09: 1,
                S10: 0,
                S13: 2,
                H44: 2,
              }[card] ?? rnd(3));
        for (let j = 0; j < 3 && C.event(); j++) C.choose((i + j) % 3);
      }
      if (name === "NovatoOrientado") {
        C.recommendWork();
        if (!s.city.searchIntensive && s.city.searchReserve > 0) C.intensiveSearch();
      }
      if (priority) {
        s.tasks = [];
        for (let k of priority.split(" ")) {
          if (name === "Recuperação" && d < 3 && k === "cook") continue;
          if (C.lock(k)) continue;
          s.tasks.push(k);
          if (C.used() > C.capacity()) s.tasks.pop();
        }
      }
      if (C.used() > C.capacity()) first.equipe ??= d;
      while (C.used() > C.capacity() && s.tasks.length) s.tasks.pop();
      if (C.event()) {
        C.choose(2);
        if (C.event()) C.choose(1);
      }
      let result, attempts=0;
      do {
        result=C.advanceClock(1440);
        if(result==="event") {for(let j=0;j<3&&C.event();j++)C.choose(j);}
        if(result==="staff")while(C.used()>C.capacity()&&s.tasks.length)s.tasks.pop();
        assert.ok(++attempts<=30 && result!=="blocked",name+" "+d+" "+result+" "+C.event());
      }while(result!=="day");
      const daily = s.city.days.at(-1);
      if (daily?.day === d) {
        if (daily.served < 0.55) first.pao ??= d;
        if (daily.heat < 0.8) first.frio ??= d;
        if (daily.wall < 30) first.defesa ??= d;
      }
    }
    cleanSummary(C.resumoFinal());
    assert.ok(C.stateValid(s),name+" save inválido");
    assert.ok(Buffer.byteLength(JSON.stringify(s),"utf8")<=200000,name+" excede limite do salvamento");
    first.final = s.end;
    out[s.end] = (out[s.end] || 0) + 1;
    dead += s.dead;
    if (s.end === "F07") failDay += s.day;
  }
  if (process.argv.includes("--detalhes"))
    console.log(JSON.stringify({ name, series }));
  console.log(
    name,
    JSON.stringify(out),
    Math.round(dead / 30),
    failDay && Math.round(failDay / out.F07),
  );
}
