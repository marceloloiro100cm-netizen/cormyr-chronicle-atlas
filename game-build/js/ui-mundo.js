/* "Escolha a campanha": mapa do reino inteiro. Uma região aberta; as outras sombreadas, com selo. */
(function () {
  'use strict';
  const { h, botao } = UI, D = DADOS, M = D.MUNDO, NS = 'http://www.w3.org/2000/svg';
  let viu = false; // o prólogo toca uma vez por visita
  TELAS.mundo = () => {
    const ids = Object.keys(M.regioes), aberta = ids.find(i => M.regioes[i].aberta), a = M.regioes[aberta]; let saindo = false;
    const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', `0 0 ${M.largura} ${M.altura}`); svg.setAttribute('class', 'mundo-svg'); svg.setAttribute('aria-hidden', 'true');
    svg.innerHTML = ids.map(i => `<path class="${i === aberta ? 'reg-aberta' : 'reg-fechada'}" data-reg="${i}" d="${M.regioes[i].d}"/>`).join('');
    const palco = h('div', { class: 'mundo-palco', style: { aspectRatio: `${M.largura} / ${M.altura}`, transformOrigin: `${a.x}% ${a.y}%` } }, h('img', { class: 'mundo-img', src: UI.arte(M.arte.luz), alt: '', draggable: 'false' }), h('img', { class: 'mundo-img', src: UI.arte(M.arte.sombra), alt: '', draggable: 'false' }), svg);
    const lupa = h('div', { class: 'mundo-info', role: 'status' }); const info = i => { const r = M.regioes[i]; lupa.replaceChildren(...[h('h2', { class: 'k-titulo' }, r.nome), r.aberta ? h('p', { class: 'mundo-ano' }, D.txt('mundoAno')) : null, h('p', { class: 'texto' }, r.texto)].filter(Boolean)); if (!r.aberta) lupa.append(h('p', { class: 'k-sub' }, M.fechada)); palco.querySelectorAll('.foco').forEach(e => e.classList.remove('foco')); palco.querySelectorAll(`[data-reg="${i}"]`).forEach(e => e.classList.add('foco')); };
    async function entrar() {
      if (saindo) return; saindo = true; SOM.tocar('trompa-batalha', 0.5); el.classList.add('zoom-m'); await UI.espera(UI.reduzido() ? 0 : 900); if (!el.isConnected) return; const nova = () => TELAS.nova(() => { saindo = false; el.classList.remove('zoom-m'); }); if (viu) nova(); else { viu = true; TELAS.prologo(nova); }
    }
    const escolher = i => { info(i); if (M.regioes[i].aberta) entrar(); else SOM.tocar('erro-golpe', 0.35); };
    // o nome já está pintado no mapa: aqui entra só o selo, logo abaixo dele
    ids.forEach(i => { const r = M.regioes[i]; palco.append(h('button', { type: 'button', class: `reg-n ${r.aberta ? 'aberta' : ''}`, 'data-reg': i, style: r.y > 88 ? { left: r.x + 15 + '%', top: r.y - 1 + '%' } : { left: r.x + '%', top: r.y + (Math.abs(r.giro) > 45 ? 13.5 : r.aberta ? 7.4 : 6.6) + '%' }, 'aria-label': `${r.nome}. ${r.aberta ? M.aberta : M.fechada}`, onpointerenter: () => info(i), onfocus: () => info(i), onclick: () => escolher(i) }, r.aberta ? h('span', { class: 'k-placa' }, M.aberta) : [h('span', { class: 'k-selo' }), h('small', {}, M.fechada)])); });
    svg.addEventListener('pointerover', e => { const i = e.target.getAttribute('data-reg'); if (i) info(i); }); svg.addEventListener('click', e => { const i = e.target.getAttribute('data-reg'); if (i) escolher(i); });
    const el = h('section', {}, h('div', { class: 'mundo-lado k-painel' }, h('header', { class: 'mundo-topo' }, botao({ icone: 'retirada', cls: 'redondo', rotulo: 'Voltar ao título', dica: 'Atalho: Esc', acao: () => UI.transicao(() => TELAS.titulo()) }), h('div', {}, h('p', { class: 'k-sub' }, M.titulo), h('h1', { class: 'k-titulo' }, M.chamada))), h('hr', { class: 'k-divisor' }), lupa, botao({ id: 'entrar', texto: M.entrar, cls: 'forte grande largo', acao: entrar })), h('div', { class: 'mundo-quadro' }, palco));
    UI.tela('mundo', el); info(aberta); SOM.tema('musica-mapa');
  };
})();
