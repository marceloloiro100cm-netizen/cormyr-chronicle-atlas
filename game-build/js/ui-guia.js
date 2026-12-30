/* Introdução contextual, guiada pelo estado. Pode ser pulada a qualquer momento. */
(function () {
  'use strict';
  const { h, botao } = UI, D = DADOS, C = CAMPANHA; let bolha = null, alvo = null, chave = '', laco = 0;
  function esconder() { if (bolha) bolha.remove(); bolha = alvo = null; chave = ''; clearInterval(laco); document.querySelectorAll('.guia-alvo').forEach(e => e.classList.remove('guia-alvo')); }
  function lugar() {
    if (!bolha) return; if (alvo.isConnected === false) return esconder(); const r = alvo.getBoundingClientRect(), w = bolha.offsetWidth, a = bolha.offsetHeight, W = innerWidth, H = innerHeight;
    let x, y, s; if (W >= 900 && H > 520) { if (r.right + 16 + w < W && r.height < H * 0.7) { x = r.right + 14; y = r.top + r.height / 2 - a / 2; s = 'e'; } else if (r.left - 16 - w > 0) { x = r.left - w - 14; y = r.top + r.height / 2 - a / 2; s = 'd'; } else if (r.top - a - 14 > 0) { x = r.left + r.width / 2 - w / 2; y = r.top - a - 14; s = 'b'; } else { x = r.left + r.width / 2 - w / 2; y = r.bottom + 14; s = 'c'; } }
    else { // tela pequena: entre seis lugares, o que cobre menos botões e nunca o próprio alvo
      const bts = [...document.querySelectorAll('.k-botao, .ex-card, .lote, .k-opcao, .no .placa, .no-cx, .objetivo-cx')].filter(b => b !== alvo && !bolha.contains(b) && b.offsetParent && !b.closest('[inert]')).map(b => b.getBoundingClientRect()), cobre = (px, py, q) => Math.max(0, Math.min(px + w, q.right) - Math.max(px, q.left)) * Math.max(0, Math.min(py + a, q.bottom) - Math.max(py, q.top)), cx = r.left + r.width / 2 - w / 2, cy = r.top + r.height / 2 - a / 2;
      [x, y, s] = [[r.right + 14, cy, 'e'], [r.left - w - 14, cy, 'd'], [cx, r.top - a - 14, 'b'], [cx, r.bottom + 14, 'c'], [(W - w) / 2, H - a - 70, 'x'], [(W - w) / 2, 130, 'x']].map((p, i) => { const px = Math.max(6, Math.min(W - w - 6, p[0])), py = Math.max(6, Math.min(H - a - 6, p[1])); return [px, py, p[2], cobre(px, py, r) * 20 + bts.reduce((t, q) => t + cobre(px, py, q), 0) + (i > 3 ? 7000 : i * 40)]; }).sort((p, q) => p[3] - q[3])[0];
    }
    bolha.dataset.lado = s; bolha.style.left = Math.max(6, Math.min(W - w - 6, x)) + 'px'; bolha.style.top = Math.max(6, Math.min(H - a - 6, y)) + 'px';
  }
  /* Dica presa a um elemento, ou a qualquer objeto com getBoundingClientRect (batalha) */
  function mostrar(k, el, texto, o) {
    o = o || {}; if (!el || el.isConnected === false) return esconder(); if (chave === k && alvo === el) return lugar(); esconder(); chave = k; alvo = el; if (el.classList) el.classList.add('guia-alvo');
    bolha = h('div', { class: 'guia k-painel papel', role: 'status' }, h('p', {}, texto), h('div', { class: 'linha' }, botao({ texto: 'Pular dicas', cls: 'mini-t', acao: pular }), o.ok ? botao({ texto: o.ok, cls: 'mini-t forte', acao: () => { esconder(); if (o.aoOk) o.aoOk(); } }) : null)); document.body.append(bolha); lugar(); laco = setInterval(lugar, 200);
  }
  function pular() { if (JOGO.estado) { JOGO.estado.guia = -1; JOGO.salvar(); } esconder(); }
  const botaoId = id => [...document.querySelectorAll(`[data-id="${id}"]`)].pop();
  function atualizar() {
    const c = JOGO.estado; if (!c || c.guia < 0 || c.fim) return esconder(); if (BATALHA_UI.ativa) return; const p = UI.topo();
    if (p) {
      const tem = k => p.el.classList.contains(k);
      if (tem('cidadela')) { if (c.obra || C.temPredio(c, 'forja')) return esconder(); const l = p.el.querySelector('[data-slot="4"]'); return l && !l.classList.contains('sel') ? mostrar('lote', l, D.txt('guiaLote')) : mostrar('constroi', botaoId('construir'), D.txt('guiaObra')); }
      if (tem('recrutar') && c.est.recrutas === 0) return mostrar('tudo', botaoId('tudo'), 'O jeito rápido: recruta do mais valioso ao mais simples. Para escolher, use os controles de cada tropa.');
      if (tem('pre') && c.est.batalhas === 0) return mostrar('lutar', botaoId('lutar'), 'A vantagem é sua. Lute esta à mão para aprender; depois, o automático usa as mesmas regras.'); return esconder();
    }
    if (!MAPA.ativo) return esconder(); const v = c.est.vitorias, perto = C.viz(c, 0)[0];
    if (!v && c.exercitos[0].no === 0) return MAPA.selecionado !== perto ? mostrar('no', MAPA.no(perto), D.txt('guiaComeco', { no: D.NOS[perto].nome }).replace(/em (?=Picos)/, 'nos ')) : mostrar('marchar', botaoId('marchar'), 'A marcha leva um mês. A batalha começa na chegada.');
    if (v && !c.obra && !C.temPredio(c, 'forja') && !C.motivoObra(c, 'forja')) return mostrar('cid', botaoId('cidadela'), 'Há recursos para a primeira obra. Abra Hawkhar.');
    if (v && c.est.recrutas === 0 && c.ouro >= 12) return mostrar('rec', botaoId('recrutar'), 'A leva espera no pátio. Recrute para repor as baixas.');
    if (v) return mostrar('fim', botaoId('ate'), 'Escolha o próximo lugar no mapa, ou passe os meses por aqui. O botão de ajuda explica o resto. Boa sorte.', { ok: 'Entendi', aoOk: () => { c.guia = -1; JOGO.salvar(); } });
    esconder();
  }
  window.GUIA = { atualizar, esconder, mostrar, pular, evento: () => atualizar(), get chave() { return chave; } };
})();
