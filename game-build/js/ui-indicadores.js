/* Guerras Cormyrianas: a ficha que abre ao clicar num recurso, num indicador ou num atributo de exército.
   Os números e os textos vêm de FRENTE.indicador (js/frente.js). Aqui só se desenha: abrir e fechar não muda a partida.
   INDICADORES.liga(elemento, id, exId) transforma o elemento em botão de ficha; a dica rápida do mouse continua. */
(function () {
  'use strict';
  const { h, ic, num, botao } = UI; let aberta = null, solta = 0;
  const CENTRAL = { leis: 'Ver as leis', construcoes: 'Ver construções', exercito: 'Ver recrutamento', diplomacia: 'Ver a diplomacia' }, estreito = () => innerWidth < 760 || innerHeight < 520;
  function fechar(foco) { if (!aberta) return; const a = aberta; aberta = null; a.el.remove(); if (a.alvo.isConnected) { a.alvo.setAttribute('aria-expanded', 'false'); if (foco) a.alvo.focus({ preventScroll: true }); } }
  function abrir(alvo, id, exId) {
    const mesmo = aberta && aberta.chave === id + (exId || ''); fechar(); if (mesmo || performance.now() - solta < 250 && solta && ultimo === id + (exId || '')) return; const c = JOGO.estado, X = window.FRENTE, f = X.indicador(c, id, exId === undefined ? undefined : X.exDe(c, exId)); if (!f) return; UI.calar(); SOM.tocar('clique', 0.35);
    const lin = (t, v, cls) => v ? h('p', { class: `ind-mov ${cls}` }, h('b', {}, t), ' ', v) : null, sobe = f.id === 'cansaco' || f.mau;
    const el = h('div', { class: `ind-ficha k-painel ${estreito() ? 'baixo' : ''}`, role: 'dialog', 'aria-label': f.nome, tabindex: '-1' }, h('header', {}, h('h3', { class: 'k-titulo' }, f.nome, f.de ? h('small', {}, f.de) : null), h('strong', {}, num(f.valor), f.max ? h('small', {}, ` de ${f.max}`) : null), botao({ icone: 'cancelar', cls: 'redondo xis', rotulo: 'Fechar', acao: () => fechar(true) })),
      f.max ? UI.barra(f.valor, f.max, f.mau ? 'vida' : 'vigor', false) : null, h('p', { class: 'ind-que' }, f.texto), f.agora.length ? h('dl', {}, f.agora.map(l => h('div', { class: l.t }, h('dt', {}, l.r), h('dd', {}, l.v)))) : null, lin(sobe ? 'Piora com:' : 'Melhora com:', f.sobe, sobe ? 'perda' : 'ganho'), lin(sobe ? 'Melhora com:' : 'Piora com:', f.desce, sobe ? 'ganho' : 'perda'), f.nota ? h('p', { class: 'nota' }, f.nota) : null,
      f.vai && window.CENTRAIS && !UI.topo() ? botao({ id: 'ind-ir', texto: CENTRAL[f.vai], cls: 'mini', acao: () => { fechar(); CENTRAIS.abrir(f.vai); } }) : null);
    (alvo.closest('.veu') || document.getElementById('app')).append(el); if (!estreito()) UI.posicionarDica(el, alvo); alvo.setAttribute('aria-expanded', 'true'); aberta = { el, alvo, chave: id + (exId || '') }; el.focus({ preventScroll: true });
  }
  let ultimo = '';
  function liga(e, id, exId) {
    if (e.tagName !== 'BUTTON') { e.setAttribute('role', 'button'); e.setAttribute('tabindex', '0'); e.addEventListener('keydown', ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); ev.stopPropagation(); abrir(e, id, exId); } }); }
    e.setAttribute('aria-haspopup', 'dialog'); e.classList.add('ind-b'); e.addEventListener('click', ev => { ev.stopPropagation(); abrir(e, id, exId); }); return e;
  }
  addEventListener('pointerdown', ev => { if (!aberta || aberta.el.contains(ev.target)) return; ultimo = aberta.alvo.contains(ev.target) ? aberta.chave : ''; solta = performance.now(); fechar(); }, true);
  addEventListener('keydown', ev => { if (aberta && ev.key === 'Escape') { ev.preventDefault(); ev.stopImmediatePropagation(); fechar(true); } }, true);
  addEventListener('resize', () => fechar()); setInterval(() => { if (aberta && !aberta.alvo.isConnected && !aberta.el.contains(document.activeElement)) fechar(); }, 500);
  window.INDICADORES = { abrir, liga, fechar, get aberta() { return aberta && aberta.chave; } };
})();
