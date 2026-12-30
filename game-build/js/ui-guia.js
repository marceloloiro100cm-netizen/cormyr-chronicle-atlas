/* Introdução contextual, guiada pelo estado. Pode ser pulada a qualquer momento. */
(function () {
  'use strict';
  const { h, botao } = UI, D = DADOS, C = CAMPANHA; let bolha = null, alvo = null, chave = '', laco = 0;
  function esconder() { if (bolha) bolha.remove(); bolha = alvo = null; chave = ''; clearInterval(laco); document.querySelectorAll('.guia-alvo').forEach(e => e.classList.remove('guia-alvo')); }
  function lugar() {
    if (!bolha) return; const topo = UI.topo(); if (alvo.isConnected === false || (topo && alvo.nodeType && !topo.el.contains(alvo))) return esconder(); /* nunca por cima de um painel que se abriu */ const r = alvo.getBoundingClientRect(), w = bolha.offsetWidth, a = bolha.offsetHeight, W = innerWidth, H = innerHeight;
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
  /* Segunda parte: cada novidade ganha uma dica só, na primeira vez que aparece. `guia` guarda 16 mais um bit por dica já lida */
  const TARDIAS = [
    { bit: 1, k: 'incursao', el: () => document.querySelector('.ameaca'), texto: 'Uma incursão vem aí. Se não houver exército no caminho, a guarnição luta sozinha. Clique no aviso para ver onde ela chega e mande a coluna a tempo.' },
    { bit: 2, k: 'segundo', el: c => c.exercitos.length > 1 && document.querySelector('.ex-card[data-ex="1"]'), texto: 'Agora são dois exércitos. Clique no cartão de cada um para dar a ordem dele: os dois andam juntos quando o mês acaba.' },
    { bit: 4, k: 'decreto', el: c => !c.exercitos.some(e => c.generais[e.general].ferido) && Object.keys(D.DECRETOS).some(id => !C.motivoDecreto(c, id)) && botaoId('decretos'), texto: 'Há um decreto pronto para assinar. Vale um por vez, por alguns meses. Escolha o que ajuda no que você vai fazer agora.' },
    { bit: 8, k: 'pedido', el: c => Object.keys(D.BENCAOS).some(id => !C.motivoBencao(c, id)) && botaoId('bencaos'), texto: 'O Favor já paga um pedido. É um por mês, e serve melhor antes de uma batalha difícil ou quando falta alguma coisa.' }
  ];
  function tardia(c) {
    const t = TARDIAS.find(x => !(c.guia & x.bit) && x.el(c)); if (!t) return esconder(); const el = t.el(c), lida = () => { if (JOGO.estado !== c || c.guia < 16) return; c.guia |= t.bit; if (c.guia === 31) c.guia = -1; JOGO.salvar(); esconder(); };
    if (chave !== t.k) el.addEventListener('click', lida, { once: true }); mostrar(t.k, el, t.texto, { ok: 'Entendi', aoOk: lida });
  }
  function atualizar() {
    const c = JOGO.estado; if (!c || c.guia < 0 || c.fim) return esconder(); if (BATALHA_UI.ativa) return; const p = UI.topo();
    if (c.guia >= 16) return p || !MAPA.ativo ? esconder() : tardia(c);
    if (p) {
      const tem = k => p.el.classList.contains(k);
      if (tem('cidadela')) { if (c.obra || !D.EDIFICIOS.forja || C.temPredio(c, 'forja')) return esconder(); const l = p.el.querySelector('[data-slot="4"]'); return l && !l.classList.contains('sel') ? mostrar('lote', l, D.txt('guiaLote')) : mostrar('constroi', botaoId('construir'), D.txt('guiaObra')); }
      if (tem('recrutar') && c.est.recrutas === 0) return mostrar('tudo', botaoId('tudo'), 'O jeito rápido: recruta do mais valioso ao mais simples. Para escolher, use os controles de cada tropa.');
      if (tem('pre') && c.est.batalhas === 0) return mostrar('lutar', botaoId('lutar'), 'A vantagem é sua. Lute esta à mão para aprender; depois, o automático usa as mesmas regras.'); return esconder();
    }
    if (!MAPA.ativo) return esconder(); const v = c.est.vitorias, perto = C.viz(c, 0)[0];
    if (!v && c.exercitos[0].no === 0) return MAPA.selecionado !== perto ? mostrar('no', MAPA.no(perto), D.txt('guiaComeco', { no: D.NOS[perto].nome }).replace(/em (?=\S+[^.]*\.$)/, { o: 'no ', a: 'na ', os: 'nos ', as: 'nas ' }[D.NOS[perto].artigo.trim()] || 'em ')) : c.exercitos[0].rota.length ? mostrar('dia', botaoId('dia'), 'A ordem está dada, e ainda dá para mudar de ideia. Encerre o mês: só aí a coluna anda.') : mostrar('marchar', botaoId('marchar') || MAPA.no(perto), 'Dê a ordem. Nada anda até você encerrar o mês.');
    if (v && !c.obra && D.EDIFICIOS.forja && !C.temPredio(c, 'forja') && !C.motivoObra(c, 'forja')) return mostrar('cid', botaoId('cidadela'), `Há recursos para a primeira obra. Abra ${D.NOS[0].nome}.`);
    if (v && c.est.recrutas === 0 && c.ouro >= 12) return mostrar('rec', botaoId('recrutar'), 'A leva espera no pátio. Recrute para repor as baixas.');
    if (v) return mostrar('fim', botaoId('ate'), 'Escolha o próximo lugar no mapa e dê a ordem. Depois, siga por aqui até algo acontecer. O botão de ajuda explica o resto. Boa sorte.', { ok: 'Entendi', aoOk: () => { c.guia = 16; JOGO.salvar(); } });
    esconder();
  }
  window.GUIA = { atualizar, esconder, mostrar, pular, evento: () => atualizar(), get chave() { return chave; } };
})();
