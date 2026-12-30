/* Título, nova campanha, menu, salvar/carregar, ajustes, ajuda, diário, créditos. */
(function () {
  'use strict';
  const { h, ic, num, plural, botao, abrir, dicaHTML } = UI, D = DADOS, C = CAMPANHA, B = BATALHA, A = D.AMBIENTE;
  window.TELAS = window.TELAS || {};
  const primeiro = id => D.GENERAIS[id].nome.split(' ')[0];

  /* Brasas subindo sobre uma pintura */
  function brasas(cv, o) {
    o = o || {}; const x = cv.getContext('2d'); let P = [], w, a, ant = 0;
    const med = () => { w = cv.width = Math.max(1, cv.clientWidth); a = cv.height = Math.max(1, cv.clientHeight); const n = Math.min(o.max || 60, Math.round(w * a / 16000)); P = Array.from({ length: UI.reduzido() ? 0 : n }, () => ({ x: Math.random() * w, y: Math.random() * a, r: 0.6 + Math.random() * 1.9, v: 9 + Math.random() * 26, f: Math.random() * 7, c: Math.random() < (o.roxo || 0) ? '208,90,160' : '255,176,88' })); };
    const passo = t => {
      if (!cv.isConnected) { removeEventListener('resize', med); return; } requestAnimationFrame(passo); if (t - ant < 32) return; const dt = Math.min(0.08, (t - ant) / 1000); ant = t; x.clearRect(0, 0, w, a); x.globalCompositeOperation = 'lighter';
      for (const p of P) { p.y -= p.v * dt; p.x += Math.sin(t / 900 + p.f) * 12 * dt + 5 * dt; if (p.y < -6) { p.y = a + 6; p.x = Math.random() * w; } if (o.neve) { p.y += p.v * dt * 2.1; if (p.y > a + 6) { p.y = -5; p.x = Math.random() * w; } x.fillStyle = `rgba(240,246,255,${0.35 + 0.3 * p.r / 2.5})`; x.beginPath(); x.arc(p.x, p.y, p.r * 1.25, 0, 7); x.fill(); continue; } const br = (0.45 + 0.4 * Math.sin(t / 260 + p.f)) * Math.min(1, p.y / (a * 0.35)); x.fillStyle = `rgba(${p.c},${br * 0.22})`; x.beginPath(); x.arc(p.x, p.y, p.r * 3.2, 0, 7); x.fill(); x.fillStyle = `rgba(${p.c},${br})`; x.beginPath(); x.arc(p.x, p.y, p.r, 0, 7); x.fill(); }
    };
    addEventListener('resize', med); requestAnimationFrame(() => { med(); requestAnimationFrame(passo); });
  }
  TELAS.brasas = brasas;

  const logo = () => h('div', { class: 'k-logo duas' }, h('img', { src: UI.arte(A.ornamento), alt: '', width: 750, height: 172 }), h('h1', { 'aria-label': A.logo }, A.linhas.map(l => h('span', {}, l + ' '))));
  TELAS.titulo = () => {
    const auto = JOGO.lerVaga('auto'), tem = auto || ['1', '2', '3'].some(v => JOGO.lerVaga(v)), cv = h('canvas', { class: 'brasas neve' });
    const nova = botao({ id: 'nova', texto: 'Nova campanha', cls: auto ? 'largo' : 'forte grande largo', acao: () => UI.transicao(() => TELAS.mundo()) });
    const cont = auto ? botao({ id: 'continuar', texto: `Continuar: ${C.nomeData(C.dataDe(auto))}`, cls: 'forte grande largo', dicaTitulo: D.GENERAIS[auto.exercitos[0].general].nome, dica: `${D.DIFICULDADES[auto.dif].nome}, ${C.balanco(auto).nos} de ${C.balanco(auto).total} lugares.`, acao: () => UI.transicao(() => JOGO.usar(auto)) }) : null;
    const el = h('section', {}, h('div', { class: 'pinturas' }, h('div', { class: 'pintura larga', style: { backgroundImage: `url(${UI.arte(A.capa)})` } })), cv, h('span', { class: 'k-tapete esq' }), h('span', { class: 'k-tapete dir' }), h('div', { class: 'titulo-cx' }, logo(),
      h('nav', { class: 'titulo-menu', 'aria-label': 'Menu principal' }, cont, nova, botao({ texto: 'Carregar', cls: 'largo', motivo: tem ? null : 'Nenhuma campanha salva ainda.', acao: () => TELAS.vagas('carregar') }),
        h('div', { class: 'linha' }, botao({ icone: 'engrenagem', cls: 'redondo', rotulo: 'Ajustes', dica: 'Som, velocidade e movimento.', acao: () => TELAS.ajustes() }), botao({ icone: 'ajuda', cls: 'redondo', rotulo: 'Como jogar', dica: 'As regras em dez páginas curtas.', acao: () => TELAS.ajuda() }), botao({ icone: 'pergaminho', cls: 'redondo', rotulo: 'Créditos', dica: 'Quem fez o que você vê e ouve.', acao: () => TELAS.creditos() })))));
    UI.tela('titulo', el); brasas(cv, { max: 130, neve: true }); SOM.tema('musica-mapa');
  };
  TELAS.logo = logo;

  /* Poderes do general em fichas */
  TELAS.poderes = (g, gg) => h('div', { class: 'poderes-l' }, UI.dica(h('span', { class: 'passiva' }, ic(g.icone), g.passiva.nome), dicaHTML(g.passiva.nome, g.passiva.texto, null, 'Sempre ativa')), g.poderes.map(p => UI.dica(h('span', {}, ic(D.PODERES[p].icone), D.PODERES[p].nome), dicaHTML(D.PODERES[p].nome, B.textoPoder(gg, p), [['Vigor', D.PODERES[p].vigor]], gg.nivel === 1 ? 'Valores do nível 1' : null))));

  TELAS.nova = aoVoltar => {
    let gen = Object.keys(D.GENERAIS)[0], dif = 'veterano', guia = true; const lista = h('div', { class: 'gen-lista', role: 'radiogroup', 'aria-label': 'General' }), det = h('div', { class: 'gen-det' });
    const pintar = () => {
      lista.replaceChildren(...Object.keys(D.GENERAIS).map(id => { const g = D.GENERAIS[id]; return h('button', { type: 'button', role: 'radio', 'aria-checked': String(gen === id), class: `k-cartao ginkgo ilustrado gen-op ${gen === id ? 'sel' : ''}`, 'data-gen': id, 'aria-label': g.nome, onclick: () => { gen = id; SOM.tocar('selecionar', 0.6); pintar(); } }, h('span', { class: 'k-cartao-arte' }, h('img', { src: UI.retratoGeneral(id, 'lorde'), alt: '', draggable: 'false', style: { objectPosition: g.foco } })), h('span', { class: 'k-placa' }, g.nome.split(' ')[0], h('span', { class: 'sobrenome' }, ' ' + g.nome.split(' ').slice(1).join(' ')))); }));
      const g = D.GENERAIS[gen], gg = { id: gen, nivel: 1, mods: g.passiva.mods };
      det.replaceChildren(h('header', {}, h('img', { class: 'emblema', src: UI.casa(g.casa, 'emblema'), alt: `Casa ${D.CASAS[g.casa].nome}` }), h('div', {}, h('h3', { class: 'k-titulo' }, g.titulo), h('p', { class: 'k-sub' }, g.recomendado || `Casa ${D.CASAS[g.casa].nome}`))), h('p', { class: 'k-fala' }, g.falas.escolha), h('p', { class: 'texto' }, g.sobre), TELAS.poderes(g, gg), h('hr', { class: 'k-divisor' }),
        UI.abas(Object.keys(D.DIFICULDADES).map(id => ({ v: id, t: D.DIFICULDADES[id].nome })), dif, v => { dif = v; pintar(); }, 'Dificuldade'), h('p', { class: 'nota' }, D.DIFICULDADES[dif].texto));
    }; pintar();
    const g = h('input', { type: 'checkbox', id: 'guia-op' }); g.checked = true; g.addEventListener('change', () => { guia = g.checked; });
    const comeca = () => { UI.transicao(() => JOGO.iniciarNovo({ general: gen, dif, guia, semente: (Math.random() * 1e9) | 0 })); };
    abrir({ titulo: D.txt('novaTitulo'), cls: 'largo nova', aoFechar: () => { if (aoVoltar && UI.tela_.nome === 'mundo') aoVoltar(); }, corpo: [lista, det], pe: [h('label', { class: 'marca', for: 'guia-op' }, g, h('i', {}, ic('confirmar')), 'Dicas nos primeiros meses'), botao({ id: 'assumir', texto: 'Assumir o comando', icone: 'bandeira', cls: 'forte', som: 'trompa-batalha', acao: () => { if (JOGO.lerVaga('auto')) UI.confirmar('Nova campanha', 'A campanha salva automaticamente será substituída. Os espaços manuais não mudam.', 'Começar', comeca); else comeca(); } })] });
  };

  TELAS.menu = () => {
    const p = abrir({ titulo: 'Menu', cls: 'estreito', corpo: h('div', { class: 'pilha' }, botao({ texto: 'Voltar ao mapa', cls: 'forte largo', acao: () => p.fechar() }), botao({ texto: 'Salvar em um espaço', icone: 'salvar', cls: 'largo', acao: () => TELAS.vagas('salvar') }), botao({ texto: 'Carregar', icone: 'carregar', cls: 'largo', acao: () => TELAS.vagas('carregar') }), botao({ texto: 'Ajustes', icone: 'engrenagem', cls: 'largo', acao: () => TELAS.ajustes() }), botao({ texto: 'Como jogar', icone: 'ajuda', cls: 'largo', acao: () => TELAS.ajuda() }), botao({ texto: 'Ir para o título', icone: 'retirada', cls: 'largo', acao: () => { JOGO.salvar(); UI.transicao(() => TELAS.titulo()); } }), h('p', { class: 'nota centro' }, JOGO.podeSalvar() ? 'O jogo salva sozinho a cada mês.' : 'Este navegador não permite salvar. A campanha vale até fechar a página.')) });
  };
  TELAS.vagas = modo => {
    const corpo = h('div', { class: 'pilha' }), pintar = () => corpo.replaceChildren(...(modo === 'carregar' ? ['auto', '1', '2', '3'] : ['1', '2', '3']).map(v => {
      const c = JOGO.lerVaga(v), nome = v === 'auto' ? 'Automático' : `Espaço ${v}`;
      return h('div', { class: 'vaga k-linha' }, c ? UI.moldura(UI.retratoGeneral(c.exercitos[0].general), 'mini') : h('span', { class: 'vaga-r' }, ic('pergaminho')), h('div', {}, h('b', {}, nome), h('small', {}, c ? `${D.GENERAIS[c.exercitos[0].general].nome}, ${C.nomeData(C.dataDe(c))}, ${D.DIFICULDADES[c.dif].nome}, ${C.balanco(c).nos} de ${C.balanco(c).total} lugares` : 'Vazio')),
        modo === 'carregar' ? botao({ texto: 'Carregar', motivo: c ? null : 'Nada salvo aqui.', acao: () => UI.transicao(() => JOGO.usar(c)) }) : botao({ texto: 'Salvar', motivo: JOGO.podeSalvar() ? null : 'Este navegador não permite salvar.', acao: () => { if (JOGO.salvar(v)) UI.aviso(`Salvo no espaço ${v}.`, 'salvar', 'bom'); else UI.aviso('Não foi possível salvar.', 'cancelar', 'mau'); pintar(); } }));
    })); pintar(); abrir({ titulo: modo === 'carregar' ? 'Carregar campanha' : 'Salvar campanha', icone: modo === 'carregar' ? 'carregar' : 'salvar', cls: 'medio', corpo });
  };
  TELAS.ajustes = () => {
    const P = UI.pref, faixa = (rot, k, icone) => { const r = h('input', { type: 'range', min: 0, max: 100, step: 5, 'aria-label': rot }); r.value = P[k] * 100; const v = h('output', {}, Math.round(P[k] * 100) + '%'), poe = () => r.style.setProperty('--p', r.value + '%'); poe(); r.addEventListener('input', () => { P[k] = r.value / 100; v.textContent = r.value + '%'; poe(); SOM.volume(k, P[k]); }); r.addEventListener('change', () => { JOGO.guardarPref(); if (k === 'efeitos') SOM.tocar('espada-1'); }); return h('label', { class: 'aj' }, ic(icone), h('span', {}, rot), r, v); };
    const seg = (rot, icone, ops, le, poe) => { const cx = h('div', { class: 'aj-seg' }), pin = () => cx.replaceChildren(UI.abas(ops.map(([v, t]) => ({ v, t })), le(), v => { poe(v); JOGO.guardarPref(); pin(); }, rot)); pin(); return h('div', { class: 'aj' }, ic(icone), h('span', {}, rot), cx); };
    abrir({ titulo: 'Ajustes', icone: 'engrenagem', cls: 'medio', corpo: h('div', { class: 'ajustes' }, faixa('Música', 'musica', 'som-ligado'), faixa('Efeitos', 'efeitos', 'ataque'), seg('Velocidade da batalha', 'velocidade', [[1, '1×'], [2, '2×'], [4, '4×']], () => P.velocidade, v => { P.velocidade = v; }), seg('Movimento na tela', 'espiar', [[null, 'Do sistema'], [false, 'Completo'], [true, 'Reduzido']], () => P.reduzido, v => { P.reduzido = v; document.body.classList.toggle('reduz', UI.reduzido()); })) });
  };
  TELAS.diario = () => { const c = JOGO.estado; abrir({ titulo: 'Diário da Marcha', moldura: 'papel', cls: 'medio', corpo: h('ol', { class: 'diario' }, c.diario.slice().reverse().map(x => h('li', {}, h('b', {}, C.nomeData(x)), h('span', {}, x.carta ? h('em', {}, `${x.carta}. `) : null, x.texto)))) }); };

  const R = D.REGRAS;
  const ajudas = () => [
    ['Objetivo', 'objetivo', D.txt('ajObjetivo') + `<p class="lv-margem">${D.txt('notaMapa')}</p>`], ['Meses e marcha', 'bota', D.txt('ajDias', { parada: D.DIFICULDADES[JOGO.estado ? JOGO.estado.dif : 'veterano'].parada.dias })], ['Recrutas', 'recrutas', D.txt('ajRecrutas')],
    [D.NOS[0].nome, 'castelo', `<p>Uma obra por vez, sete terrenos livres. Alguns edifícios ganham força <b>lado a lado</b>. As linhas douradas mostram o bônus antes de confirmar.</p><ul>${Object.values(D.EDIFICIOS).filter(e => e.adj).map(e => `<li><b>${e.nome}.</b> ${e.adj.texto}</li>`).join('')}</ul>`],
    ['Batalha', 'combate', `<p>Cada esquadrão age uma vez por rodada, por ordem de <b>iniciativa</b>. Clique numa casa clara para mover, num inimigo para atacar. Passe o mouse, ou toque uma vez, para ver a previsão com a conta aberta.</p><p><b>Dano</b> = tropas × dano × (1 + 5% por ponto de Ataque acima da Defesa), entre 30% e 250%.</p><p><b>Retaliação:</b> quem apanha de perto revida uma vez por rodada, com quem sobrou. <b>Esperar</b> joga o turno para o fim da rodada. <b>Defender</b> dá +3 de Defesa.</p><p><b>Moral de combate</b>, de −3 a +3: cada ponto vale ${R.moralPct}% de chance de agir de novo ou de perder a vez.</p><p><b>Exaustão:</b> da rodada ${R.exaustaoRodada} em diante, todos causam +${R.exaustaoPct}% de dano a cada rodada.</p>`],
    ['General', 'general', D.txt('ajGeneral')], ['Quem vence quem', 'justica', D.txt('ajContra')], ['Incursões', 'medo', D.txt('ajIncursoes')], ['O cerco', 'cerco', D.txt('ajCerco')],
    ['Atalhos', 'informacao', `<table class="atl"><tr><td>Espaço</td><td>Avançar 1 mês</td></tr><tr><td>Enter</td><td>Avançar até algo acontecer</td></tr><tr><td>C, R, E, B, D</td><td>${D.NOS[0].nome}, Recrutar, Exércitos, ${D.txt('bencaosTitulo')}, Decretos</td></tr><tr><td>J, H, Esc</td><td>Diário, Ajuda, Menu ou fechar</td></tr><tr><td>1 a 4</td><td>Poderes do general (batalha)</td></tr><tr><td>W, D, S</td><td>Esperar, Defender, Socorro (batalha)</td></tr><tr><td>A, V, L</td><td>Automático, velocidade, registro (batalha)</td></tr></table>`]
  ];
  TELAS.ajuda = qual => {
    let at = qual || 0; const AJUDA = ajudas(), nav = h('nav', { class: 'aj-nav' }), t = h('div', { class: 'aj-txt' }), pin = () => { nav.replaceChildren(...AJUDA.map((a, i) => h('button', { type: 'button', class: i === at ? 'sel' : '', onclick: () => { at = i; SOM.tocar('clique', 0.5); pin(); } }, ic(a[1]), h('span', {}, a[0])))); requestAnimationFrame(() => { const s = nav.querySelector('.sel'); if (s) s.scrollIntoView({ block: 'nearest', inline: 'center' }); }); t.innerHTML = `<h3 class="k-titulo">${AJUDA[at][0]}</h3>${AJUDA[at][2]}`; t.scrollTop = 0; }; pin();
    abrir({ titulo: 'Como jogar', moldura: 'papel', cls: 'largo ajuda', corpo: [nav, t] });
  };
  TELAS.creditos = () => abrir({ titulo: 'Créditos', moldura: 'papel', cls: 'medio', corpo: h('div', { class: 'texto creditos', html: `<p><b>${A.titulo}: ${A.sobre}</b>. Código sob GPL-3.0-or-later.</p>${D.TEXTOS.creditosExtra || ''}<p>Tropas, generais, rostos de 1455, pinturas das cartas, sons e música: adaptados de The Battle for Wesnoth e seus colaboradores. Este projeto não tem ligação com eles nem o seu endosso. A lista completa de autores, arquivos e licenças acompanha o jogo em assets/CREDITS.md.</p><p lang="en"><i>Art, sound and music adapted from The Battle for Wesnoth (wesnoth.org) and its contributors, GPL v2+ / CC BY-SA 4.0. Icons by Lorc, Delapouite, Skoll, sbed, HeavenlyDog and Guard13007 (game-icons.net), CC BY 3.0. Fonts: Cinzel, Cinzel Decorative, Alegreya, Alegreya Sans, SIL OFL 1.1. Full list in assets/CREDITS.md.</i></p>` }) });
})();
