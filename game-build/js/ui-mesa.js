/* A mesa: as peças da tela de mapa que TODA aventura usa. É um jogo só, com histórias diferentes.
   Regra: tela de mapa nova se monta com estas peças, nunca com cópia delas. O padrão está em docs/PADRAO-VISUAL.md; o teste, em testes/padrao.js.
   Só desenha: não sabe nada de regra, história nem campanha. */
(function () {
  'use strict';
  const { h, ic, num, botao, dica } = UI;
  /* Moldura da tela: barra no alto, coluna da esquerda (exércitos e telas), coluna da direita (objetivo, lugar e tempo) e zoom.
     o: { fundo: [...], cls, recursos, data, menu: [botões], exercitos, telas, objetivo, lugar, avancos, zoom: [botões] } */
  function colunas(o) {
    return [h('header', { class: 'barra k-hud cantos' }, o.recursos, h('span', { class: 'k-espaco' }), o.data, h('div', { class: 'menu' }, o.menu)),
      h('aside', { class: 'esq' }, o.exercitos, o.telas), h('aside', { class: 'dir' }, o.objetivo, o.lugar, o.avancos)];
  }
  const montar = o => h('section', { class: `mapa ${o.cls || ''}`.trim() }, o.fundo, h('div', { class: 'vinheta' }), ...colunas(o), h('div', { class: 'zoom' }, o.zoom));
  const pecas = () => ({ recursos: h('ul', { class: 'recursos k-recursos' }), data: h('div', { class: 'dia' }), exercitos: h('div', { class: 'exercitos' }), objetivo: h('div', { class: 'objetivo-cx k-painel' }), lugar: h('div', { class: 'no-cx k-painel' }), avancos: h('div', { class: 'avancos' }), telas: h('nav', { class: 'atalhos', 'aria-label': 'Telas' }) });
  /* Contador da barra: ícone, número e, sempre, uma palavra embaixo que diz o que é ou quanto entra */
  const recurso = o => h('li', {}, dica(h('button', { type: 'button', class: `k-recurso rec-${o.id}` }, ic(o.icone), h('b', { 'data-v': o.id }, num(o.valor)), h('small', { class: o.tom === undefined ? 'ganho' : o.tom }, o.extra), o.depois || null), o.dica));
  /* Botão de tela, com nome escrito. selo: "!" ou um número curto, quando há o que fazer lá */
  function atalho(o) { const b = botao({ id: o.id, icone: o.icone, texto: o.texto, cls: 'atalho largo', dica: o.dica, dicaTitulo: o.texto, acao: o.acao }); if (o.selo) b.append(h('em', { class: 'selo' }, o.selo)); return b; }
  function objetivo(cx, o) { cx.className = 'objetivo-cx k-painel' + (o.perigo ? ' perigo' : ''); cx.replaceChildren(h('p', { class: 'k-sub' }, o.titulo), h('button', { type: 'button', class: 'objetivo', onclick: o.acao }, ic(o.perigo ? 'medo' : 'objetivo'), h('span', {}, o.texto))); }
  /* Recolher a ficha: fica só o alto dela, e o mapa aparece embaixo. Vale até o jogador abrir de novo, mesmo trocando de lugar */
  let curta = false;
  function recolher() {
    const b = botao({ id: 'recolher-lugar', cls: 'redondo mini-t', rotulo: curta ? 'Abrir a ficha' : 'Recolher a ficha', extra: h('i', { class: 'seta-r', 'aria-hidden': 'true' }), acao: () => { curta = !curta; SOM.tocar('clique', .4); marca(); } });
    const marca = () => { const e = b.closest('.no-cx'); if (e) e.classList.toggle('recolhida', curta); b.setAttribute('aria-expanded', String(!curta)); b.setAttribute('aria-label', curta ? 'Abrir a ficha' : 'Recolher a ficha'); }; b.setAttribute('aria-expanded', String(!curta)); queueMicrotask(marca); return b;
  }
  /* A parte da janela que as colunas deixam à mostra. No computador, entre as duas colunas; no celular, entre a barra e a ficha */
  function livre(raiz) { const q = s => raiz.querySelector(s).getBoundingClientRect(), r = raiz.getBoundingClientRect(), t = q('.barra').bottom - r.top, d = q('.dir'); if (getComputedStyle(raiz).getPropertyValue('--trilhos').trim() !== '0') return { l: q('.esq').right - r.left, t, r: d.left - r.left, b: r.height }; return { l: 0, t, r: r.width, b: Math.max(t + 120, d.top - r.top) }; }
  /* Quanto a câmera anda para "pontos" (o primeiro é o que importa; os outros, se couberem) ficarem na parte livre. Não mexe se já estão */
  function enquadrar(f, pontos, folga) { const eixo = (k, a, z) => { let r = [-1e9, 1e9]; for (const p of pontos) { const n = [Math.max(r[0], a + folga[k] - p[k]), Math.min(r[1], z - folga[k] - p[k])]; if (n[0] <= n[1]) r = n; } return Math.max(r[0], Math.min(r[1], 0)); }; return [eixo(0, f.l, f.r), eixo(1, f.t, f.b)]; }
  /* Alto da ficha de um lugar: pintura de fundo, brasão, nome e de quem é */
  const cabecalho = o => h('header', { class: `no-topo ${o.nosso ? 'nosso' : 'deles'} ${o.emblema ? '' : 'sem-casa'}`, style: { backgroundImage: `url(${o.fundo})` } }, h('i', { class: 'veuzinho' }), o.emblema ? h('img', { class: 'no-emb', src: o.emblema, alt: o.casa || '' }) : o.marco ? h('img', { class: 'no-marco', src: o.marco, alt: '' }) : null, h('div', {}, h('h3', { class: 'k-titulo' }, o.nome), h('small', {}, o.sub)), recolher(), botao({ id: 'fechar-lugar', icone: 'cancelar', cls: 'redondo mini-t', rotulo: 'Fechar', acao: o.fechar }));
  /* A coluna da esquerda nunca passa do pé da janela: aperta um passo de cada vez até caber */
  function apertar(exs, telas) { const e = exs.parentElement; if (!e) return; e.classList.remove('aperta1', 'aperta2'); if (innerWidth < 900 || innerHeight <= 520) return; for (const k of ['aperta1', 'aperta2']) { if (telas.offsetTop + telas.offsetHeight <= e.clientHeight - 4 && exs.offsetTop + Math.max(exs.offsetHeight, exs.scrollHeight - 1) <= telas.offsetTop) return; e.classList.add(k); } }
  window.MESA = { colunas, montar, pecas, recurso, atalho, objetivo, cabecalho, apertar, livre, enquadrar };
})();
