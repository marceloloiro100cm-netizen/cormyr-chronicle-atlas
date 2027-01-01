import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { JSDOM } from "jsdom";
import vm from "node:vm";

test("Helmlands → cerco → conselho → livro radial → noite → reino → continuar", async () => {
  const dom = new JSDOM('<main id="app"></main><div id="avisos"></div>', {
    runScripts: "outside-only",
    pretendToBeVisual: true,
    url: "https://atlas.example/jogo/",
  });
  const w = dom.window,
    doc = w.document;
  try {
    w.matchMedia = () => ({ matches: false });
    w.HTMLDialogElement.prototype.showModal = function () {
      this.open = true;
    };
    w.HTMLDialogElement.prototype.close = function () {
      this.open = false;
    };
    const run = (p) =>
      vm.runInContext(
        readFileSync(new URL("../game-build/" + p, import.meta.url), "utf8"),
        dom.getInternalVMContext(),
        { filename: p },
      );
    for (const n of [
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
      "conquistas",
      "carregador",
      "assets-data",
      "ui-base",
      "ui-titulo",
      "ui-mundo",
    ])
      run("js/" + n + ".js");
    run("campanhas/indice.js");
    doc.head.append = (el) => {
      run(el.getAttribute("src"));
      el.onload();
    };
    await w.CARREGADOR.manifestos();
    await w.CARREGADOR.carregar("marcha-de-ferro");
    let stepClock = null;
    w.setInterval = (fn) => { stepClock = fn; return 1; };
    w.clearInterval = () => { stepClock = null; };
    const slots = new Map();
    let failOnce = true;
    w.JOGO = {
      fichaAuto: () => null,
      exportar: () => Array.from(slots.values()),
      importar: ([x]) => {
        if (failOnce) {
          failOnce = false;
          return 0;
        }
        slots.set(x.campanha, JSON.parse(JSON.stringify(x)));
        return 1;
      },
    };
    w.SOM = { tocar() {}, tema() {} };
    w.UI.marcarTroca = () => {};
    w.UI.montar();
    w.TELAS.mundo();
    const light = doc.querySelector('#mundo-regioes-luz');
    assert.equal(light.querySelectorAll('path').length, 2);
    for (const region of ['stonelands', 'helmlands']) {
      const d = doc.querySelector('path[data-reg="' + region + '"]').getAttribute('d');
      assert.ok([...light.querySelectorAll('path')].some(p => p.getAttribute('d') === d));
    }
    assert.equal(doc.querySelector('button[data-reg="stonelands"]').textContent.trim(), 'Tutorial');
    assert.equal(doc.querySelector('button[data-reg="helmlands"]').textContent.trim(), '');
    assert.doesNotMatch(doc.querySelector('.mundo-palco').textContent, /Campanha disponível/);
    doc.querySelector('button[data-reg="helmlands"]').click();
    const selector = doc.querySelector('.mundo-campanhas');
    assert.ok(!selector.hidden);
    assert.equal(selector.querySelectorAll('[role="tab"]').length, 2);
    assert.ok(selector.compareDocumentPosition(doc.querySelector('.mundo-info')) & w.Node.DOCUMENT_POSITION_FOLLOWING);
    await Promise.resolve();
    assert.equal(doc.querySelectorAll('.tela-mundo x-u, .tela-mundo x-t').length, 0);
    const tab = selector.querySelector('[data-v="cerco-de-hillmarch"]');
    assert.ok(tab);
    tab.click();
    assert.match(
      doc.querySelector(".mundo-info").textContent,
      /O Cerco de Hillmarch/,
    );
    const open = async () => {
      await new Promise((r) => setTimeout(r, 350));
      doc.querySelector('[data-id="entrar"]').click();
      await new Promise((r) => setTimeout(r, 20));
      return doc.querySelector("dialog div").shadowRoot;
    };
    let root = await open();
    const click = (a) => {
      let el = root.querySelector('button[data-act="' + a + '"]');
      assert.ok(el && !el.disabled, a);
      el.click();
    };
    click("new");
    assert.match(root.textContent, /Somente nesta sessão/);
    assert.ok(root.querySelector('[data-act="confirmchoice"]').disabled);
    const decide = (i) => { click("choice:" + i); click("confirmchoice"); };
    click("choice:0");
    assert.equal(root.querySelector('[data-act="choice:0"]').getAttribute("aria-checked"),"true");
    assert.equal(slots.size,0);
    click("confirmchoice");
    for (let n = 1; n < 6; n++) decide(0);
    assert.equal(slots.get("cerco-de-hillmarch").dados.cerco.revision, 6);
    assert.ok(root.querySelector('link[href$="css/kit.css"]'));
    assert.ok(root.querySelector(".hillmarch-shell"));
    assert.ok(root.querySelector(".view .map"));
    assert.equal(root.querySelector('[data-act="text"]'), null);
    assert.equal(root.querySelector('[data-act="commit"]'), null);
    assert.ok(root.querySelector('[data-act="clock:4"]'));
    assert.match(root.querySelector("aside").textContent, /Ordens do dia/);
    assert.equal(root.querySelector("[data-clock-status]").textContent, "Pausado");
    assert.equal(root.querySelectorAll("footer nav button svg").length, 7);
    click("clock:0");
    for (let n = 0; n < 20; n++) stepClock();
    assert.equal(slots.get("cerco-de-hillmarch").dados.cerco.clockMinute, 0);
    click("tab:2");
    assert.equal(root.querySelectorAll(".node").length, 56);
    assert.equal(root.querySelectorAll(".lawline").length, 0);
    assert.ok(root.querySelectorAll(".ring svg line").length > 0);
    assert.equal(root.querySelectorAll(".branch").length, 8);
    assert.equal(root.querySelectorAll(".law-index option").length, 56);
    const index = root.querySelector(".law-index");
    index.value = "AL03";
    index.dispatchEvent(new w.Event("input", { bubbles: true }));
    assert.equal(root.querySelector(".node.sel").dataset.act, "law:AL03");
    assert.ok(root.querySelector('[data-act="sign"]').disabled);
    click("law:AL02");
    click("sign");
    assert.match(root.querySelector('[role="status"]').textContent, /Ativa/);
    assert.ok(root.querySelector('[data-act="sign"]').disabled);
    click("tab:0");
    click("place:2");
    assert.equal(root.querySelectorAll("polygon.zone").length, 9);
    root
      .querySelector('polygon[data-act="place:2"]')
      .dispatchEvent(
        new doc.defaultView.MouseEvent("click", { bubbles: true }),
      );
    assert.match(root.querySelector("aside").textContent, /Southgate/);
    assert.ok(root.querySelector("aside img"));
    click("layer:6");
    assert.ok(root.querySelector(".legend").textContent);
    click("layer:0");
    click("preview");
    click("back");
    assert.equal(slots.get("cerco-de-hillmarch").dados.cerco.day, 1);
    click("preview");
    click("clock:4");
    for (let n = 0; n < 90; n++) stepClock();
    assert.equal(slots.get("cerco-de-hillmarch").dados.cerco.day, 2);
    click("exit");
    assert.equal(doc.querySelector("dialog"), null);
    root = await open();
    click("continue");
    assert.match(
      root.querySelector("aside").textContent,
      /O celeiro de Southgate/,
    );
    assert.equal(slots.size, 1);
    click("exit");
    let sends = 0;
    const snapshot = slots.get("cerco-de-hillmarch").dados.cerco;
    snapshot.lost = 3;
    snapshot.tasks = [];
    w.CONTA = {
      partida: (s) => {
        s.partida = "TestePartida123";
      },
      registrarFim: async (r, o) => {
        sends++;
        assert.equal(o.partida, "TestePartida123");
        return { ok: true, enviado: true };
      },
    };
    root = await open();
    click("continue");
    decide(2);
    click("preview");
    click("clock:4");
    for (let n = 0; n < 89; n++) stepClock();
    failOnce = true;
    stepClock();
    assert.equal(sends, 0);
    assert.equal(slots.get("cerco-de-hillmarch").dados.cerco.end, "");
    click("retry");
    await new Promise((r) => setTimeout(r, 15));
    assert.equal(sends, 1);
    assert.equal(
      slots.get("cerco-de-hillmarch").dados.cerco.sync,
      "Confirmado",
    );
    click("exit");
    assert.equal(w.JOGOS.atual, "marcha-de-ferro");
  } finally {
    w.close();
  }
});
