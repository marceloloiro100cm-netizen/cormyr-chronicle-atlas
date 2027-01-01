/* "Escolha a campanha": mapa do reino inteiro. Clicar numa região só mostra o texto dela ao lado; quem abre a campanha é o botão roxo. As regiões sem campanha ficam sombreadas, com selo e um convite.
   Lê só os manifestos: os arquivos da campanha vêm quando ela é escolhida. */
(function () {
  'use strict';
  const { h, ic, botao } = UI, D = DADOS, NS = 'http://www.w3.org/2000/svg';
  const viu = {}; // o prólogo de cada campanha toca uma vez por visita
  const naRegiao = i => CAMPANHAS.lista().filter(m => m.regiao === i && m.situacao === 'disponivel'), emBreve = i => CAMPANHAS.lista().find(m => m.regiao === i && m.situacao !== 'disponivel');
  TELAS.mundo = () => {
    const COMUM = CAMPANHAS.comumMontado().MUNDO, M = Object.assign({}, COMUM), ids = Object.keys(M.regioes); let saindo = false;
    ids.forEach(i => { const r = M.regioes[i], l = naRegiao(i), b = emBreve(i); r.campanhas = l; r.aberta = l.length > 0; if (b && b.convite) r.texto = b.convite; });
    let vez = CAMPANHAS.manifestoDe(JOGOS.atual), aberta = vez && M.regioes[vez.regiao] ? vez.regiao : ids.find(i => M.regioes[i].aberta); const a = M.regioes[aberta];
    const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', `0 0 ${M.largura} ${M.altura}`); svg.setAttribute('class', 'mundo-svg'); svg.setAttribute('aria-hidden', 'true');
    svg.innerHTML = ids.map(i => `<path class="${M.regioes[i].aberta ? 'reg-aberta' : 'reg-fechada'}" data-reg="${i}" d="${M.regioes[i].d}"/>`).join('');
    const palco = h('div', { class: 'mundo-palco', style: { aspectRatio: `${M.largura} / ${M.altura}`, transformOrigin: `${a.x}% ${a.y}%` } }, h('img', { class: 'mundo-img', src: UI.arte(M.arte.luz), alt: '', draggable: 'false' }), h('img', { class: 'mundo-img', src: UI.arte(M.arte.sombra), alt: '', draggable: 'false' }), svg);
    const btEntrar = botao({ id: 'entrar', texto: 'Iniciar campanha', cls: 'forte grande largo', acao: () => entrar() }), rotulo = btEntrar.querySelector('.bt-t'), cont = h('div', { class: 'mundo-cont' });
    const marcar = (cls, i) => { palco.querySelectorAll('.' + cls).forEach(e => e.classList.remove(cls)); if (i) palco.querySelectorAll(`[data-reg="${i}"]`).forEach(e => e.classList.add(cls)); };
    /* O painel fala da região escolhida com um clique (ou Enter): a campanha dela, ou o convite de quem ainda vem */
    const lupa = h('div', { class: 'mundo-info', role: 'status' }), info = i => {
      const r = M.regioes[i], m = r.campanhas.includes(vez) ? vez : r.campanhas[0]; if (m) { vez = m; aberta = i; }
      if (m) { const T = m, n = CAMPANHAS.lista().filter(x => x.situacao === 'disponivel').indexOf(m); rotulo.textContent = T.botao || 'Iniciar campanha';
        lupa.replaceChildren(...[h('p', { class: 'mundo-fita' }, h('span', {}, ['Primeira', 'Segunda', 'Terceira', 'Quarta', 'Quinta'][n] ? `${['Primeira', 'Segunda', 'Terceira', 'Quarta', 'Quinta'][n]} campanha` : 'Campanha'), m.etiqueta ? h('b', { class: 'mundo-etiqueta' }, m.etiqueta) : null), m.capa && UI.arte(m.capa) ? h('div', { class: 'mundo-capa', style: { backgroundImage: `url(${UI.arte(m.capa)})` } }) : null, h('h1', { class: 'k-titulo' }, m.nome), h('p', { class: 'mundo-ano' }, `${r.nome}, ${m.anos || ''}`.replace(/, $/, '')), h('p', { class: 'texto' }, T.texto || m.resumo || r.texto), T.fatos ? h('ul', { class: 'mundo-fatos' }, T.fatos.map((f, k) => h('li', {}, ic(['calendario', 'bandeira', 'coroa'][k % 3]), f))) : null, r.campanhas.length > 1 ? UI.abas(r.campanhas.map(x => ({ v: x.id, t: x.nome })), m.id, v => { vez = CAMPANHAS.manifestoDe(v); info(i); }, 'Campanhas desta região') : null].filter(Boolean)); }
      else lupa.replaceChildren(h('p', { class: 'mundo-fita' }, h('span', {}, 'Outra terra')), h('h1', { class: 'k-titulo' }, r.nome), h('p', { class: 'texto' }, r.texto), h('p', { class: 'mundo-lacre' }, h('i', {}), 'Ainda não escrita'));
      btEntrar.hidden = !m; const s = m && JOGO.fichaAuto(m.id); cont.replaceChildren(s ? botao({ id: 'continuar', texto: `Continuar: ${s.data}`, cls: 'largo', dica: `${s.general}, ${s.dif}, ${s.lugares} lugares.`, acao: async () => { await JOGO.escolher(m.id); const c = JOGO.lerVaga('auto'); if (c) UI.transicao(() => JOGO.usar(c)); } }) : '');
      marcar('foco', i); palco.querySelectorAll('.reg-n').forEach(e => e.setAttribute('aria-pressed', e.dataset.reg === i)); };
    async function entrar() {
      if (saindo) return; saindo = true; const z = M.regioes[aberta]; palco.style.transformOrigin = `${z.x}% ${z.y}%`; SOM.tocar('trompa-batalha', 0.5); el.classList.add('zoom-m'); const id = vez.id, volta = () => { saindo = false; el.classList.remove('zoom-m'); };
      if (vez.motor === 'cerco') {
        try {
          await CARREGADOR.trazer(id);
          if (el.isConnected) JOGOS.abrir(id).C.iniciar();
        } catch (e) {
          console.error(e);
          UI.aviso('Não foi possível abrir o cerco.', 'cancelar', 'mau');
        } finally { volta(); }
        return;
      }
      try { await Promise.all([JOGO.escolher(id), UI.espera(UI.reduzido() ? 0 : 900)]); } catch (e) { console.error(e); volta(); return UI.aviso('Esta campanha não abriu. Tente de novo.', 'cancelar', 'mau'); }
      if (!el.isConnected) return; const nova = () => TELAS.nova(volta); if (viu[id]) nova(); else { viu[id] = true; TELAS.prologo(nova); }
    }
    const escolher = i => { if (saindo) return; info(i); SOM.tocar(M.regioes[i].aberta ? 'selecionar' : 'erro-golpe', 0.35); };
    // o nome já está pintado no mapa: aqui entra só o selo, logo abaixo dele
    ids.forEach(i => { const r = M.regioes[i]; palco.append(h('button', { type: 'button', class: `reg-n ${r.aberta ? 'aberta' : ''}`, 'data-reg': i, style: r.y > 88 ? { left: r.x + 15 + '%', top: r.y - 1 + '%' } : { left: r.x + '%', top: r.y + (Math.abs(r.giro) > 45 ? 13.5 : r.aberta ? 7.4 : 6.6) + '%' }, 'aria-label': `${r.nome}. ${r.aberta ? M.aberta : M.fechada}`, onpointerenter: () => marcar('mira', i), onfocus: () => marcar('mira', i), onblur: () => marcar('mira'), onclick: () => escolher(i) }, r.aberta ? [h('span', { class: 'k-placa' }, M.aberta), r.campanhas[0].etiqueta ? h('b', { class: 'mundo-etiqueta' }, r.campanhas[0].etiqueta) : null] : [h('span', { class: 'k-selo' }), h('small', {}, M.fechada)])); });
    svg.addEventListener('pointerover', e => marcar('mira', e.target.getAttribute('data-reg'))); svg.addEventListener('click', e => { const i = e.target.getAttribute('data-reg'); if (i) escolher(i); });
    const el = h('section', {}, h('div', { class: 'mundo-lado k-painel' }, h('header', { class: 'mundo-topo' }, botao({ icone: 'retirada', cls: 'redondo', rotulo: 'Voltar ao título', dica: 'Atalho: Esc', acao: () => UI.transicao(() => TELAS.titulo()) }), h('img', { class: 'mundo-marca', src: UI.arte('marca/05_Logo_Horizontal_Transparente'), alt: DADOS.AMBIENTE.logo })), lupa, h('div', { class: 'mundo-pe' }, cont, btEntrar)), h('div', { class: 'mundo-quadro' }, palco));
    palco.addEventListener('pointerleave', () => marcar('mira')); UI.tela('mundo', el); UI.avisarMais(el.querySelector('.mundo-lado'), lupa); if (aberta) info(aberta); SOM.tema('musica-mapa');
  };
})();
