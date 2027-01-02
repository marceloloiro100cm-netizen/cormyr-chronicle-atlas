/* Telas das campanhas de frente (motor js/frente.js): mapa que se arrasta, exércitos, lugares, obras, leis, acontecimentos e fim.
   Título, escolha de general, salvamentos, batalha, conta e Hall são os comuns. Este arquivo só assume quando a campanha da vez tem motor próprio (window.FRENTE). */
(function () {
  'use strict';
  const { h, ic, num, sinal, plural, botao, abrir, dicaHTML, arte } = UI, D = DADOS, B = BATALHA, ativa = () => !!window.FRENTE;
  let X, F, U; JOGOS.aoTrocar(() => { X = window.FRENTE; if (X) { F = D.FRENTE; U = D.UNIDADES; } }); const E = () => JOGO.estado;
  const pct = x => Math.round(x * 100), dias = n => plural(n, 'dia', 'dias'), rostoG = g => UI.retratoGeneral(g), nomeL = k => X.LUG[k].nome, romano = n => ['', 'I', 'II', 'III', 'IV', 'V'][n];
  const REC = ['ouro', 'material', 'comida', 'remedio', 'arcano'], ICR = { ouro: 'ouro', material: 'materiais', comida: 'comida', remedio: 'hospital', arcano: 'mana' };
  const ICL = { cidade: 'castelo', vila: 'vila', aldeia: 'vila', forte: 'muralha', torre: 'torre', solar: 'cavaleiro', cidadela: 'castelo', ponte: 'portao', passagem: 'bussola', ruina: 'ruinas', portal: 'portal' };
  const ICO = { recrutas: 'recrutas', arqueiros: 'arqueiros', cavalaria: 'cavalaria', material: 'forja', comida: 'comida', ouro: 'mercado', moral: 'calice', hospital: 'hospital', graca: 'fe', defesa: 'defesa', espiar: 'espiar', muralha: 'muralha', magia: 'biblioteca' };
  const custos = o => REC.filter(k => o[k]).map(k => UI.custo(ICR[k], num(o[k]), E()[k] < o[k] ? 'perda' : ''));

  /* ---------- Mapa ---------- */
  let raiz = null, palco, svg, marcas, mesa, painelL, cam = { x: 0, y: 0, z: .5 }, sel = null, exSel = null, aba = 'resumo', andando = false, comQuem = 'lugar', guardada = null; // comQuem: com quem a coluna troca tropa (o lugar ou outro exército); guardada: a missão que o jogador minimizou para olhar o mapa
  const LARG = 2400, ALT = 1600, zMin = () => Math.max(innerWidth / LARG, innerHeight / ALT) * .98;
  function aplicar() { cam.z = Math.max(zMin(), Math.min(1.7, cam.z)); const r = raiz.getBoundingClientRect(); const f = MESA.livre(raiz), l = [f.r - LARG * cam.z - 20, f.l + 20], a = [f.b - ALT * cam.z - 20, f.t + 20]; /* qualquer ponto do mapa sai de trás das colunas */ cam.x = l[0] < l[1] ? Math.min(l[1], Math.max(l[0], cam.x)) : (l[0] + l[1]) / 2; cam.y = a[0] < a[1] ? Math.min(a[1], Math.max(a[0], cam.y)) : (a[0] + a[1]) / 2; palco.style.transform = `translate(${cam.x}px,${cam.y}px) scale(${cam.z})`; palco.style.setProperty('--inv', Math.min(2.1, 1 / Math.pow(cam.z, .86))); raiz.classList.toggle('longe', cam.z < .62); }
  function zoom(f, px, py) { const z = cam.z; cam.z = Math.max(zMin(), Math.min(1.7, z * f)); const k = cam.z / z; cam.x = px - (px - cam.x) * k; cam.y = py - (py - cam.y) * k; aplicar(); }
  /* Depois de escolher um lugar: ele e os vizinhos saem de trás da ficha. Espera um instante, para o segundo clique de um clique duplo cair no mesmo lugar */
  let espera = 0;
  function mostrar(k) { clearTimeout(espera); espera = setTimeout(() => { if (!raiz || sel !== k || raiz.classList.contains('arrasta')) return; const f = MESA.livre(raiz), pt = n => [cam.x + X.LUG[n].x * cam.z, cam.y + X.LUG[n].y * cam.z], viz = X.VIZ[k].filter(v => !X.secreto(E(), v)).map(pt), eu = pt(k); viz.sort((a, b) => Math.hypot(a[0] - eu[0], a[1] - eu[1]) - Math.hypot(b[0] - eu[0], b[1] - eu[1])); const [dx, dy] = MESA.enquadrar(f, [eu, ...viz], innerWidth < 900 ? [62, 58] : [84, 66]); if (Math.abs(dx) + Math.abs(dy) < 4) return; palco.classList.add('suave'); cam.x += dx; cam.y += dy; aplicar(); setTimeout(() => palco && palco.classList.remove('suave'), 420); }, 300); }
  function centrar(k, z) { const p = X.LUG[k], r = raiz.getBoundingClientRect(); if (z) cam.z = z; const f = MESA.livre(raiz); palco.classList.add('suave'); cam.x = (f.l + f.r) / 2 - p.x * cam.z; cam.y = (f.t + f.b) / 2 - p.y * cam.z; aplicar(); setTimeout(() => palco && palco.classList.remove('suave'), 420); }
  function gestos() {
    const pt = new Map(); let moveu = 0, dist = 0; const jan = raiz.querySelector('.fr-janela');
    jan.addEventListener('pointerdown', e => { pt.set(e.pointerId, [e.clientX, e.clientY]); moveu = 0; if (pt.size === 2) { const [a, b] = [...pt.values()]; dist = Math.hypot(a[0] - b[0], a[1] - b[1]); } });
    addEventListener('pointermove', e => { const p = pt.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; moveu += Math.abs(dx) + Math.abs(dy); pt.set(e.pointerId, [e.clientX, e.clientY]); if (pt.size === 1) { if (moveu > 5) { cam.x += dx; cam.y += dy; aplicar(); raiz.classList.add('arrasta'); } } else { const [a, b] = [...pt.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (dist) zoom(d / dist, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); dist = d; } }, { signal: fimMapa.signal });
    const larga = e => { pt.delete(e.pointerId); dist = 0; if (!pt.size) setTimeout(() => raiz && raiz.classList.remove('arrasta'), 0); }; addEventListener('pointerup', larga, { signal: fimMapa.signal }); addEventListener('pointercancel', larga, { signal: fimMapa.signal });
    jan.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(-e.deltaY * .0014), e.clientX, e.clientY); }, { passive: false }); jan.addEventListener('click', e => { if (moveu > 8) { e.stopPropagation(); e.preventDefault(); } }, true); jan.addEventListener('click', e => { if (e.target === jan || e.target === palco || e.target.tagName === 'IMG' || e.target.closest('svg.fr-rotas')) { sel = null; pintarPainel(); pintarMapa(); } });
    jan.addEventListener('contextmenu', e => { const n = e.target.closest('[data-lugar]'); if (n) { e.preventDefault(); ordenar(n.dataset.lugar); } }); addEventListener('resize', () => raiz && aplicar(), { signal: fimMapa.signal });
  }
  let fimMapa = new AbortController();
  function abrirMapa() {
    fimMapa.abort(); fimMapa = new AbortController(); const M = F.MAPA; svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('viewBox', `0 0 ${LARG} ${ALT}`); svg.setAttribute('class', 'fr-rotas'); svg.setAttribute('aria-hidden', 'true'); marcas = h('div', { class: 'fr-marcas' });
    palco = h('div', { class: 'fr-palco' }, h('img', { src: arte(M.imagem), alt: D.MAPA.alt, draggable: 'false', width: LARG, height: ALT }), svg, marcas); mesa = MESA.pecas(); painelL = mesa.lugar; painelL.classList.add('fr-pn');
    raiz = MESA.montar(Object.assign(mesa, { cls: 'frente', fundo: h('div', { class: 'fr-janela' }, palco),
      menu: [botao({ id: 'diario', icone: 'livro', cls: 'redondo', rotulo: 'Diário', dica: 'O que aconteceu na campanha. Atalho: J', acao: telaDiario }), botao({ id: 'ajuda', icone: 'ajuda', cls: 'redondo', rotulo: 'Ajuda', dica: 'Como tudo funciona. Atalho: H', acao: () => TELAS.ajuda() }), botao({ id: 'menu', icone: 'engrenagem', cls: 'redondo', rotulo: 'Menu', dica: 'Salvar, carregar e ajustes. Atalho: Esc', acao: () => TELAS.menu() })],
      zoom: [botao({ texto: '+', cls: 'redondo mini-t', rotulo: 'Aproximar', dica: 'Também pela roda do mouse ou com dois dedos.', acao: () => zoom(1.3, innerWidth / 2, innerHeight / 2) }), botao({ texto: '−', cls: 'redondo mini-t', rotulo: 'Afastar', acao: () => zoom(1 / 1.3, innerWidth / 2, innerHeight / 2) }), botao({ icone: 'bussola', cls: 'redondo mini-t', rotulo: 'Ir ao exército', dica: 'Centra o mapa no exército selecionado.', acao: () => { const x = X.exDe(E(), exSel); if (x) centrar(x.via ? x.via.para : x.em); } })] }));
    mesa.avancos.append(botao({ id: 'dia', icone: 'calendario', texto: 'Encerrar o dia', cls: 'av grande largo forte', dicaTitulo: 'Encerrar o dia', dica: 'Os exércitos andam, as obras seguem e o inimigo também. Atalho: Espaço', acao: () => passar(1) }), botao({ id: 'ate', icone: 'proximo', texto: 'Seguir', extra: h('span', { class: 'longo', style: { marginLeft: '-3px' } }, 'até algo acontecer'), rotulo: 'Seguir até algo acontecer', cls: 'av largo', dicaTitulo: 'Seguir', dica: 'Passa os dias até algo pedir a sua atenção, dez no máximo. Atalho: S', acao: () => passar(10) }));
    if (!E().exercitos.some(x => x.id === exSel)) exSel = E().exercitos.length ? E().exercitos[0].id : null; guardada = null; UI.tela('frente', raiz, () => { fimMapa.abort(); raiz = null; }); const x = exSel && X.exDe(E(), exSel); cam.z = innerWidth < 700 ? .62 : .8; gestos(); pintar(); centrar(x ? x.em : 'arabel'); addEventListener('resize', () => raiz && MESA.apertar(mesa.exercitos, mesa.telas), { signal: fimMapa.signal }); SOM.tema('musica-mapa'); SOM.ambiente(null);
  }
  const pintar = () => { if (!raiz) return; pintarTopo(); pintarMapa(); pintarExs(); pintarPainel(); CENTRAIS.refaz(); };
  const posEx = x => { if (!x.via) { const p = X.LUG[x.em]; return [p.x, p.y]; } const e = X.EST[[x.via.de, x.via.para].sort().join('|')], c = document.createElementNS('http://www.w3.org/2000/svg', 'path'); c.setAttribute('d', e.d); const t = c.getTotalLength(), f = Math.min(1, x.via.feito / x.via.custo), p = c.getPointAtLength(t * (e.de === x.via.de ? f : 1 - f)); return [p.x, p.y]; };
  function rotaD(de, rota) { let a = de; const l = []; for (const k of rota) { l.push(X.EST[[a, k].sort().join('|')].d); a = k; } return l; }
  function pintarMapa() {
    if (!raiz) return; const c = E(), v = X.vistos(c), S = []; const mis = {}; for (const id in c.abertas) c.abertas[id].em.forEach(k => { (mis[k] = mis[k] || []).push(id); }); const x = exSel && X.exDe(c, exSel);
    for (const y of c.exercitos) { const cor = D.GENERAIS[y.general].cor, d = (y.via ? [X.EST[[y.via.de, y.via.para].sort().join('|')].d] : []).concat(rotaD(y.via ? y.via.para : y.em, y.rota)); if (y.via || y.rota.length) d.forEach(p => S.push(`<path d="${p}" class="fr-rota ${y.id === exSel ? 'at' : ''}" style="--cor:${cor}"/>`)); }
    if (x && sel && sel !== x.em && !X.motivoMarchar(c, x, sel)) { const p = X.previsao(c, x.id, sel); if (p) rotaD(x.via ? (p.rota[0] && X.VIZ[x.via.para].includes(p.rota[0]) ? x.via.para : x.via.de) : x.em, p.rota).forEach(q => S.push(`<path d="${q}" class="fr-rota rasc" style="--cor:${D.GENERAIS[x.general].cor}"/>`)); } svg.innerHTML = S.join('');
    const L = X.IDS.filter(k => !X.secreto(c, k)).map(k => {
      const p = X.LUG[k], l = c.lugares[k], m = mis[k], dono = l.dono === 1 ? 'mau' : l.dono === 0 ? (l.gere ? 'meu' : 'nosso') : 'livre', resta = m && Math.min(...m.map(id => (c.abertas[id].ate === null ? 999 : c.abertas[id].ate - c.dia)));
      return h('button', { type: 'button', class: `fr-lugar ${dono} t-${p.tipo} ${sel === k ? 'sel' : ''} ${l.cerco ? 'cerco' : ''} ${guardada && guardada.em === k ? 'missao' : ''}`, 'data-lugar': k, style: { left: p.x + 'px', top: p.y + 'px' }, 'aria-label': `${p.nome}${l.dono === 1 ? ', em mãos inimigas' : ''}${m ? ', pedido de socorro' : ''}${guardada && guardada.em === k ? ', a missão aberta é aqui' : ''}`, onclick: () => tocarLugar(k), ondblclick: () => ordenar(k) }, h('span', { class: 'fr-nome' }, ic(ICL[p.tipo] || 'marcador'), h('b', {}, p.nome), l.cerco ? ic('cerco', 'alerta') : null), m ? h('span', { class: `fr-pedido ${resta <= 4 ? 'urge' : ''}` }, ic('pergaminho'), resta < 99 ? h('i', {}, num(resta)) : null) : null);
    });
    const juntos = {}, P = c.exercitos.map(y => { const [a, b] = posEx(y), k = y.via ? 'v' + y.id : y.em, i = juntos[k] = (juntos[k] || 0) + 1; return h('button', { type: 'button', class: `fr-peca ${y.id === exSel ? 'sel' : ''} ${y.via || y.rota.length ? 'anda' : 'guarda'}`, style: { left: a + 'px', top: b + 'px', '--cor': D.GENERAIS[y.general].cor, '--i': i - 1 }, 'aria-label': `Exército de ${X.nome(y)}`, onclick: e => { e.stopPropagation(); escolherEx(y.id); } }, h('span', {}, h('img', { src: rostoG(y.general), alt: '', draggable: 'false' })), h('i', {}, num(X.homens(y.esq)))); });
    const I = c.colunas.filter(q => X.visivel(c, q, v)).map(q => { const [a, b] = posEx(q), maior = q.esq.slice().sort((m, n) => U[n[0]].ouro * n[1] - U[m[0]].ouro * m[1])[0]; return UI.dica(h('button', { type: 'button', class: 'fr-peca mau', style: { left: a + 'px', top: b + 'px', '--i': 0 }, 'aria-label': 'Coluna inimiga', onclick: e => { e.stopPropagation(); tocarLugar(q.via ? q.via.para : q.em); } }, UI.retrato(maior[0], 'redondo'), h('i', {}, num(X.homens(q.esq)))), dicaHTML('Coluna inimiga', q.alvo ? `Marcha para ${nomeL(q.alvo)}.` : 'Parada.', q.esq.map(e => [U[e[0]].nome, num(e[1])]))); });
    marcas.replaceChildren(...L, ...I, ...P);
  }
  function pintarTopo() {
    const c = E(), e = X.economia(c), A = F.ATOS[c.ato - 1], dt = X.dataDe(c), saldo = { ouro: e.ouro + e.soldo, material: e.material, comida: e.comida + e.boca + e.civis, remedio: e.remedio, arcano: e.arcano }, tom = v => (v < -.5 ? 'perda' : v >= .5 ? 'ganho' : '');
    const med = (k, icone, nome, txt) => MESA.recurso({ id: k, icone, valor: c[k], extra: nome, tom: '', dica: dicaHTML(nome, txt, [['Agora', `${num(c[k])} de 100`]]) });
    mesa.recursos.replaceChildren(...REC.map(k => MESA.recurso({ id: k, icone: ICR[k], valor: c[k], tom: tom(saldo[k]), extra: Math.abs(saldo[k]) >= .5 ? `${sinal(saldo[k])} por dia` : F.RECURSOS[k].nome,
        dica: dicaHTML(F.RECURSOS[k].nome, k === 'ouro' ? 'Renda dos lugares ligados às bases, menos soldo e manutenção.' : k === 'comida' ? 'Exércitos comem onde houver estrada livre até uma base. No cerco, a cidade também come daqui.' : k === 'material' ? 'Madeira, pedra e ferro para obras e reparos.' : k === 'remedio' ? 'Ajuda os feridos a voltar depois da batalha.' : 'Serviços de magos para rituais, portais e investigações.', k === 'ouro' ? [['Renda', sinal(e.ouro)], ['Soldo', sinal(e.soldo)]] : k === 'comida' ? [['Produção', sinal(e.comida)], ['Tropas', sinal(e.boca)], ['Cidades', sinal(e.civis)]] : [['Por dia', sinal(saldo[k])]]) })),
      med('esperanca', 'luz-sagrada', 'Esperança', 'O que o povo espera do futuro. Traz recrutas e milícia às muralhas.'), med('insatisf', 'chefe', 'Insatisfação', `O que o povo aguenta hoje. A partir de 30 vêm menos recrutas, de 45 as obras param um dia em cada três, de 60 as cidades rendem menos ouro. ${['Por enquanto, nada disso.', 'Agora: menos recrutas.', 'Agora: menos recrutas e obras lentas.', 'Agora: menos recrutas, obras lentas e menos ouro.'][X.cansaco(c)]}`), med('legit', 'coroa', 'Legitimidade', 'Quanto aceitam que seja você a mandar. Encurta a espera entre as leis.')); REC.concat('esperanca', 'insatisf', 'legit').forEach(k => INDICADORES.liga(mesa.recursos.querySelector('.rec-' + k), k));
    const leva = 10 - c.dia % 10; mesa.data.replaceChildren(h('b', {}, `${dt.dia} ${F.CALENDARIO.meses[dt.mes].nome}`), h('span', { class: 'pinos' }, Array.from({ length: 10 }, (_, i) => h('i', { class: `${i < 10 - leva ? 'foi' : i === 10 - leva ? 'hoje' : ''} ${i === 9 ? 'leva' : ''}` }))), h('small', {}, `Ano de ${dt.ano}`));
    UI.dica(mesa.data, dicaHTML(dt.texto, '', [['Dias de guerra', num(c.dia)], ['Próxima leva em', dias(leva)]]));
    MESA.objetivo(mesa.objetivo, { titulo: `Ato ${romano(c.ato)}: ${A.nome}`, texto: A.pergunta, acao: () => { CENTRAIS.abrir('missoes'); } }); UI.dica(mesa.objetivo.querySelector('.objetivo'), dicaHTML(A.nome, 'A pergunta deste ato. As pistas estão nas estradas.', Object.entries(contaPistas(c))));
    /* Os cinco atalhos ficam sempre à mão: um para cada central (js/ui-centrais.js). O selo conta o que há para fazer */
    const leis = X.vale(c, F.COMECO.leis) && (X.leiPronta(c) || Object.keys(c.leis).some(l => !X.motivoAcaoLei(c, l))), selos = Object.assign({ leis: [leis ? '!' : '', ''] }, CENTRAIS.selos(c)), chave = JSON.stringify(selos); if (mesa.telas.chave === chave) return; mesa.telas.chave = chave;
    const DICA = { leis: 'As leis de emergência: assinar, trocar e usar.', diplomacia: 'As casas, a Coroa e os acordos.', construcoes: 'O que dá para erguer em cada lugar.', exercito: 'Recrutar, ver tropas e formar colunas.', missoes: 'Pedidos de ajuda, prazos e quem chega a tempo.' };
    mesa.telas.replaceChildren(...CENTRAIS.ABAS.map(([id, texto, icone, tecla, curto]) => { const b = MESA.atalho({ id, icone, texto: curto && innerWidth < 600 ? curto : texto, acao: () => CENTRAIS.abrir(id), dica: `${DICA[id]} Atalho: ${tecla}`, selo: selos[id][0] }); const e = b.querySelector('.selo'); if (e && selos[id][1]) e.classList.add(selos[id][1]); return b; }));
  }
  const NOMEP = { oficial: 'Quem comanda', arcana: 'O que come a magia', dragoa: 'Quem está por trás', grodd: 'O que Grodd quer' }, contaPistas = c => { const r = {}; c.pistas.forEach(p => { const t = NOMEP[F.PISTAS[p].de]; r[t] = (r[t] || 0) + 1; }); return r; };
  const ordemTxt = (c, x) => X.posGrodd(x) ? `Em Grodd: ${X.distritos[X.posGrodd(x)][0]}` : x.preso ? `Parado: ${dias(x.preso)}` : x.via || x.rota.length ? `Para ${nomeL(x.rota.length ? x.rota[x.rota.length - 1] : x.via.para)}` : c.lugares[x.em].cerco ? 'Cercado' : `Guarda ${nomeL(x.em)}`;
  const fichaDe = (c, x) => ({ onde: x.via ? `Na estrada para ${nomeL(x.via.para)}.` : `Em ${nomeL(x.em)}.${x.preso ? ` Parado por ${dias(x.preso)}${x.por ? `: ${x.por}` : ''}.` : ''}`, esquadroes: `${x.esq.length} de ${X.esquadroes(c, x)}` });
  /* O exército escolhido abre o cartão inteiro, como no tutorial; os outros ficam em uma linha, porque aqui cabem seis */
  function pintarExs() {
    const c = E(); mesa.exercitos.replaceChildren(...c.exercitos.map(x => {
      const g = c.generais[x.general], G = D.GENERAIS[x.general], at = x.id === exSel, dado = (icone, v, nome, txt, mau, ind) => { const e = UI.dica(h('i', { class: mau ? 'perda' : '' }, ic(icone), v), dicaHTML(nome, txt)); return ind && at ? INDICADORES.liga(e, ind, x.id) : e; }, foco = () => escolherEx(x.id, true);
      return h('div', { class: `ex-card k-painel ${at ? 'sel' : 'breve'}`, 'data-ex': x.id, role: 'button', tabindex: '0', 'aria-label': `Exército de ${X.nome(x)}: ${ordemTxt(c, x)}`, style: { '--cor': G.cor }, onclick: foco, onkeydown: e => { if (e.key === 'Enter' && e.target === e.currentTarget) foco(); } },
        TELAS.retratoAbre(h('div', { class: 'ex-ret' }, UI.moldura(rostoG(x.general), 'aliado', null, G.nome), UI.dica(h('em', {}, g.nivel), dicaHTML(`Nível ${g.nivel}`, `+${BATALHA.posto(g.nivel)} de Ataque e Defesa para o exército.`, [['Experiência', g.nivel < D.NIVEIS.max ? `${num(g.xp)} de ${num(D.NIVEIS.xp[g.nivel])}` : 'nível máximo'], ['Vagas de esquadrão', X.esquadroes(c, x)]]))), at, x.general, () => fichaDe(c, x), foco),
        h('div', { class: 'ex-inf' }, h('b', {}, X.nome(x).replace('Sor ', '').split(' ')[0]), at ? INDICADORES.liga(UI.dica(UI.barra(g.vigor, X.vigorMax(c, x.general), 'vigor'), dicaHTML('Vigor', 'Paga os poderes do general em batalha.')), 'vigor', x.id) : null, h('div', { class: 'st' }, h('span', {}, ordemTxt(c, x)))),
        h('div', { class: 'fr-ex-n' }, dado('exercito', num(X.homens(x.esq)), 'Soldados', 'Quantos marcham com este general.', false, 'homens'), dado('comida', num(x.prov), 'Provisões', 'Dias de comida que a coluna leva consigo.', x.prov < 3, 'provisoes'), dado('moral', num(x.moral), 'Moral', 'De 0 a 100. Baixa, a tropa luta pior.', x.moral < 30, 'moral'), x.fadiga > 50 ? dado('bota', num(x.fadiga), 'Cansaço', 'Descanse em lugar nosso para baixar.', true, 'cansaco') : null, g.ferido ? dado('hospital', num(g.ferido), 'Ferido', `Volta em ${dias(g.ferido)}.`, true) : null),
        at ? h('div', { class: 'ex-tropas' }, x.esq.map(e => UI.dica(UI.contado(e[0], e[1]), () => UI.fichaUnidade(e[0])))) : null);
    })); MESA.apertar(mesa.exercitos, mesa.telas);
  }
  function escolherEx(id, centra) { SOM.tocar('selecionar', .5); exSel = id; const x = X.exDe(E(), id); sel = x.via ? null : x.em; aba = aba === 'obras' ? 'obras' : 'tropa'; pintar(); if (centra) centrar(x.via ? x.via.para : x.em); }
  function tocarLugar(k) { SOM.tocar('selecionar', .4); if (sel !== k) aba = 'resumo'; sel = k; pintarMapa(); pintarPainel(); mostrar(k); }
  function ordenar(k) { const c = E(), x = exSel && X.exDe(c, exSel); if (!x) return UI.aviso('Escolha um exército primeiro.', 'informacao'); const m = X.motivoMarchar(c, x, k); if (m) { SOM.tocar('erro-golpe', .5); return UI.aviso(m, 'cancelar', 'mau'); } X.marchar(c, x.id, k); SOM.tocar('trompa-batalha', .35); sel = k; JOGO.salvar(); pintar(); }

  /* ---------- Painel do lugar ---------- */
  const tropaEl = (l, vazio) => l.length ? h('div', { class: 'tropas-n' }, l.slice().sort((a, b) => U[b[0]].ouro * b[1] - U[a[0]].ouro * a[1]).map(e => UI.dica(h('span', { class: 'tropa-n' }, UI.contado(e[0], e[1])), () => UI.fichaUnidade(e[0])))) : h('p', { class: 'nota' }, vazio || 'Ninguém.');
  function pintarPainel() {
    if (!raiz) return; raiz.classList.toggle('tem-sel', !!sel); raiz.classList.toggle('ficha-aberta', !!sel); painelL.classList.toggle('ver', !!sel); if (!sel) { painelL.replaceChildren(); return; } const c = E(), k = sel, p = X.LUG[k], l = c.lugares[k], x = exSel && X.exDe(c, exSel), aqui = X.noLugar(c, k), v = X.vistos(c)[k], hostis = X.colunasEm(c, k).filter(q => X.visivel(c, q)); const abas = [['resumo', 'Lugar', 'informacao']]; if (p.grade) abas.push(['obras', 'Obras', 'oficina']); if (l.dono === 0 || aqui.length) abas.push(['tropa', 'Tropa', 'exercito']); if (!abas.some(a => a[0] === aba)) aba = 'resumo';
    const dono = l.dono === 1 ? 'Em mãos inimigas' : p.casa && F.CASAS[p.casa] ? (p.casa === 'coroa' ? 'Terra da Coroa' : `Casa ${F.CASAS[p.casa].nome}`) : l.dono === 0 ? 'Sem senhor' : 'Terra de ninguém', bras = p.casa && UI.casa(p.casa, 'emblema'), pintura = (p.casa && UI.casa(p.casa, 'castelo')) || arte('terrain/' + (p.fundo && p.fundo !== 'batalha-floresta' ? p.fundo : 'batalha-campo'));
    const corpo = { resumo, obras, tropa }[aba](c, k, p, l, x, aqui, v, hostis), rola = painelL.querySelector('.fr-corpo'), y = rola && painelL.dataset.k === k + aba ? rola.scrollTop : 0; painelL.dataset.k = k + aba;
    painelL.replaceChildren(...[MESA.cabecalho({ nome: p.nome, sub: dono, nosso: l.dono === 0, fundo: pintura, emblema: bras, casa: dono, fechar: () => { sel = null; pintarPainel(); pintarMapa(); } }), marcha(c, k, x), abas.length > 1 ? UI.abas(abas.map(([v, t, icone]) => ({ v, t, icone })), aba, v => { aba = v; pintarPainel(); }, 'Seções') : null, h('div', { class: 'fr-corpo' }, corpo)].filter(Boolean)); UI.avisarMais(painelL, painelL); painelL.querySelector('.fr-corpo').scrollTop = y;
  }
  function marcha(c, k, x) {
    if (!x) return null; const n = X.nome(x).replace('Sor ', '').split(' ')[0]; if (!x.via && x.em === k) { if (c.lugares[k].cerco) return h('div', { class: 'fr-marcha' }, h('p', {}, `Cercados. A muralha cede em cerca de ${dias(Math.max(1, Math.round(c.lugares[k].muro / 4)))}.`), botao({ id: 'sortida', texto: 'Sair e lutar', icone: 'combate', cls: 'forte', acao: () => { X.sortida(c, k); JOGO.seguir(); } })); return x.rota.length ? h('div', { class: 'fr-marcha' }, h('p', {}, `${n} vai partir.`), botao({ texto: 'Ficar aqui', acao: () => { X.parar(c, x.id); JOGO.salvar(); pintar(); } })) : null; }
    const m = X.motivoMarchar(c, x, k), p = m ? null : X.previsao(c, x.id, k), indo = x.rota[x.rota.length - 1] === k || (x.via && !x.rota.length && x.via.para === k); if (indo) return h('div', { class: 'fr-marcha' }, h('p', {}, `${n} chega em ${dias(p ? p.dias : 1)}.`), botao({ texto: 'Parar na próxima', acao: () => { X.parar(c, x.id); JOGO.salvar(); pintar(); } }));
    return h('div', { class: 'fr-marcha' }, h('p', { class: p && p.perigo ? 'perda' : '' }, m || `${dias(p.dias)} de marcha.${p.dias > x.prov + 2 ? ' Falta provisão.' : ''}${p.perigo ? ` Inimigo em ${nomeL(p.perigo)}.` : ''}`), botao({ id: 'marchar', texto: `Marchar com ${n}`, icone: 'bota', cls: 'forte', motivo: m, acao: () => ordenar(k) }));
  }
  function resumo(c, k, p, l, x, aqui, v, hostis) {
    const mis = Object.keys(c.abertas).filter(id => c.abertas[id].em.includes(k)), r = p.renda || {}; return [h('p', { class: 'fala' }, p.texto), ...(k === 'arabel' ? X.promessas(c).map(q => h('p', { class: 'nota' }, `${q.nome}, ${q.falta ? 'faltam ' + dias(q.falta) : 'vence hoje'}. ${q.texto}`)) : []), ...mis.map(id => { const a = c.abertas[id], q = F.CARTAS[id]; return h('div', { class: 'fr-mis' }, ic('pergaminho'), h('div', {}, h('b', {}, q.titulo), h('small', {}, a.ate === null ? 'Espera por você.' : `Espera mais ${dias(a.ate - c.dia)}. Leve um exército até aqui.`))); }),
      hostis.length ? h('div', { class: 'fr-host' }, h('h4', {}, 'Coluna inimiga'), tropaEl(hostis[0].esq)) : null, l.dono === 1 ? h('div', { class: 'fr-host' }, h('h4', {}, 'Guarnição inimiga'), v ? tropaEl(l.guarn) : h('p', { class: 'nota' }, 'Ninguém nosso está perto para contar.')) : null,
      ...(c.fontes || []).filter(f => f.em === k).map(f => h('div', { class: 'fr-mis' }, ic(f.tropa ? 'recrutas' : 'comida'), h('div', {}, h('b', {}, f.nome), h('small', {}, !X.fonteViva(c, f) ? 'Parada enquanto o inimigo estiver aqui.' : f.tropa ? `${f.n} ${U[f.tropa].nome} em ${dias(X.fonteFalta(c, f))}.` : Object.keys(f.renda).map(q => `+${num(f.renda[q])} de ${F.RECURSOS[q].nome.toLowerCase()} por dia`).join(', ') + '.')))),
      l.evacuados ? h('p', {}, 'Evacuados · ' + num(l.evacuados)) : null,
      p.muro && l.gere && l.dono === 0 ? h('p', { class: 'nota' }, 'Reserva de cerco · ' + (l.deposito || 0).toFixed(2).replace('.',',') + ' unidades · aprox. ' + String(X.autonomia(c,k)).replace('.',',') + ' dias. Com ligação, guarda 5 de comida e 3 de material por dia se sobrarem 40 e 10. Protege moradores e ajuda a reparar a muralha.') : null,
      l.cerco ? h('p', { class: 'perda' }, `Cercada há ${dias(l.cerco.dias)}.`) : null, p.muro || l.muro ? h('div', { class: 'fr-l' }, h('span', {}, 'Muralha'), UI.barra(l.muro, X.muroMax(c, k) || 1, 'vida')) : null, l.pop ? h('div', { class: 'fr-l' }, h('span', {}, 'Moradores'), h('b', {}, num(l.pop))) : null,
      Object.keys(r).length ? h('div', { class: 'fr-l' }, h('span', {}, 'Rende por dia'), h('span', { class: 'k-custos' }, Object.keys(r).map(q => UI.custo(ICR[q], '+' + r[q])))) : null, p.casa && F.CASAS[p.casa] ? h('div', { class: 'fr-l' }, h('span', {}, 'Confiança'), UI.barra(c.casas[p.casa], 100, 'vigor', false)) : null, p.grade && !l.gere && l.dono === 0 ? h('p', { class: 'nota' }, 'Para construir aqui é preciso ganhar a confiança de quem governa.') : null, l.dono === null ? h('p', { class: 'nota' }, 'Não dá renda nem reabastece. Um exército parado aqui barra a passagem.') : null];
  }
  function obras(c, k, p, l) {
    const n = Math.sqrt(p.grade), fila = l.fila, cel = l.obras.map((o, i) => { const z = fila.find(q => q.slots.includes(i)); if (z) return h('div', { class: 'fr-cel obra' }, ic(ICO[F.OBRAS[z.id].icone]), h('small', {}, dias(z.dias))); if (o) return UI.dica(h('button', { type: 'button', class: `fr-cel cheia ${o.dano ? 'dano' : ''}`, onclick: () => telaObra(k, i) }, ic(ICO[F.OBRAS[o.id].icone]), h('small', {}, F.OBRAS[o.id].nome), o.nivel > 1 ? h('i', { class: 'fr-nivel', 'aria-label': `Nível ${o.nivel}` }, ROM[o.nivel]) : null), dicaHTML(F.OBRAS[o.id].nome, textoObra(o.id), null, o.dano ? 'Danificada.' : null)); return h('button', { type: 'button', class: 'fr-cel vazia', 'aria-label': 'Espaço livre', onclick: () => telaConstruir(k, i) }, '+'); });
    return [h('div', { class: `fr-grade g${n}` }, cel), l.gere ? null : h('p', { class: 'nota' }, 'Falta autorização. Ajude quem governa este lugar.'), fila.length ? h('ul', { class: 'fr-fila' }, fila.map((z, i) => h('li', {}, h('span', {}, F.OBRAS[z.id].nome + (z.sobe ? ` ${ROM[z.sobe]}` : '')), UI.barra(z.total - z.dias, z.total, 'obra', dias(z.dias)), botao({ icone: 'cancelar', cls: 'redondo xis', rotulo: 'Cancelar obra', acao: () => { X.cancelarObra(c, k, i); JOGO.salvar(); pintar(); } })))) : null, h('p', { class: 'nota' }, p.grade >= 9 ? 'Cidade: nove espaços, duas obras por vez.' : p.grade >= 4 ? 'Forte: quatro espaços, uma obra por vez.' : 'Torre: um espaço.')];
  }
  function tropa(c, k, p, l, x, aqui) {
    const mov = (de, para, t, n) => { if (X.trocar(c, k, de, para, t, n)) { SOM.tocar('clique', .4); JOGO.salvar(); pintar(); } else UI.aviso(X.motivoTrocar(c, k, de, para, t, n) || 'Não dá.', 'cancelar', 'mau'); }, meu = x && !x.via && x.em === k ? x : aqui[0] || null, rec = X.recrutas(c, k), res = Object.keys(l.reserva).filter(t => l.reserva[t] > 0);
    /* Um exército não anda vazio: do último esquadrão, fica pelo menos um soldado */
    const linha = (e, de, para, sobe) => { const so = de !== 'lugar' && X.homens(X.exDe(c, de).esq) === e[1], max = so ? e[1] - 1 : e[1], quem = para === null ? '' : para === 'lugar' ? 'a guarnição' : X.nome(X.exDe(c, para)); return h('div', { class: 'fr-tr' }, UI.dica(UI.contado(e[0], e[1]), () => UI.fichaUnidade(e[0])), h('span', {}, U[e[0]].nome), para !== null ? h('span', { class: 'fr-tr-b' }, max < 1 ? h('small', {}, 'fica de escolta') : [Math.min(5, max), max].filter((n, i, a) => a.indexOf(n) === i).map(n => botao({ texto: `${sobe ? '↑' : '↓'} ${n === max ? 'tudo' : n}`, cls: 'mini', rotulo: `Passar ${n} ${U[e[0]].nome} para ${quem}`, dica: `Passa ${num(n)} para ${quem}.`, acao: () => mov(de, para, e[0], n) }))) : null); };
    /* Troca: a coluna da vez com a guarnição ou com outro exército parado no mesmo lugar */
    const outros = aqui.filter(y => y !== meu), ops = (l.dono === 0 ? ['lugar'] : []).concat(meu ? outros.map(y => y.id) : []); if (!ops.includes(comQuem)) comQuem = ops.length ? ops[0] : 'lugar'; const par = meu && ops.length ? comQuem : null, outro = par !== null && par !== 'lugar' ? X.exDe(c, par) : null, curto = y => X.nome(y).replace('Sor ', '').split(' ')[0];
    const topo = (y, extra) => h('h4', { class: 'fr-tr-topo' }, TELAS.retratoAbre(h('span', {}, UI.moldura(rostoG(y.general), 'mini')), true, y.general, () => fichaDe(c, y)), h('span', {}, X.nome(y), h('small', {}, ` ${y.esq.length} de ${X.esquadroes(c, y)} esquadrões`)), extra || null);
    return [meu && ops.length > 1 ? h('div', { class: 'fr-com', role: 'group', 'aria-label': `${curto(meu)} troca tropa com` }, h('small', {}, 'Trocar com'), ops.map(q => botao({ texto: q === 'lugar' ? 'Guarnição' : curto(X.exDe(c, q)), cls: `mini ${q === comQuem ? 'forte' : ''}`, acao: () => { comQuem = q; pintarPainel(); } }))) : null,
      meu ? h('section', {}, topo(meu), meu.esq.map(e => linha(e, meu.id, par, false))) : null,
      outro ? h('section', {}, topo(outro, botao({ texto: 'Juntar', cls: 'mini', dica: 'As duas tropas viram uma. O general vai para a reserva.', motivo: X.emMissao(c, outro) ? 'Responda à missão primeiro.' : null, acao: () => UI.confirmar('Juntar exércitos', `${X.nome(outro)} passa a tropa para ${X.nome(meu)} e fica na reserva.`, 'Juntar', () => { X.juntar(c, meu.id, outro.id); JOGO.salvar(); pintar(); }) })), outro.esq.map(e => linha(e, outro.id, meu.id, true))) : null,
      l.dono === 0 && !outro ? h('section', {}, h('h4', {}, 'Guarnição'), l.guarn.length ? l.guarn.map(e => linha(e, 'lugar', meu ? meu.id : null, true)) : h('p', { class: 'nota' }, 'Vazia. Sem guarnição, a primeira coluna que chegar toma o lugar.')) : null,
      Object.keys(rec).length || res.length ? h('section', {}, h('h4', {}, 'Recrutas', h('small', {}, ` nova leva em ${dias(10 - c.dia % 10)}`)), res.length ? res.map(t => { const n = l.reserva[t], pago = n; let q = pago; while (q > 0 && X.custoRecruta(c, k, t, q) > c.ouro) q--; const um = X.custoRecruta(c, k, t, 100) / 100; return h('div', { class: 'fr-tr' }, UI.dica(UI.contado(t, n), () => UI.fichaUnidade(t)), h('span', {}, U[t].nome, h('small', {}, `${String(Math.round(um * 10) / 10).replace('.', ',')} de ouro cada${um < U[t].ouro ? ' (com desconto)' : ''}`)), botao({ texto: q ? `Recrutar ${q}` : 'Recrutar', cls: 'mini forte', motivo: q ? X.motivoRecrutar(c, k, t, q) : 'Falta ouro.', som: 'ouro', acao: () => { X.recrutar(c, k, t, q, meu && meu.id); JOGO.salvar(); pintar(); } })); }) : h('p', { class: 'nota' }, 'Todos os que vieram já foram alistados.')) : null,
      meu && l.dono === 0 && c.exercitos.length > 1 ? h('p', { class: 'fr-diss' }, botao({ texto: 'Dissolver este exército', cls: 'mini', dica: 'A tropa vira guarnição e o general vai para a reserva.', motivo: X.emMissao(c, meu) ? 'Responda à missão primeiro.' : null, acao: () => UI.confirmar('Dissolver exército', `A tropa de ${X.nome(meu)} fica em ${p.nome} como guarnição.`, 'Dissolver', () => { X.dissolver(c, meu.id); exSel = E().exercitos[0].id; JOGO.salvar(); pintar(); }) })) : null];
  }

  /* ---------- Janelas ---------- */
  function telaConstruir(k, i) {
    const c = E(), p = X.LUG[k], tipo = p.grade >= 9 ? 'C' : p.grade >= 4 ? 'F' : 'T', l = Object.keys(F.OBRAS).filter(o => F.OBRAS[o].onde.includes(tipo) && !c.lugares[k].obras.some(z => z && z.id === o)); const j = abrir({ titulo: `Construir em ${p.nome}`, icone: 'oficina', cls: 'largo fr-cons', corpo: h('div', { class: 'fr-obras' }, l.map(o => { const q = F.OBRAS[o], z = X.custoObra(c, o), m = X.motivoObra(c, k, o, i) && X.motivoObra(c, k, o); return h('article', { class: 'k-linha' }, ic(ICO[q.icone], 'fr-oi'), h('div', {}, h('b', {}, q.nome), h('p', {}, textoObra(o)), h('span', { class: 'k-custos' }, custos(z), UI.custo('calendario', dias(z.dias)))), botao({ texto: 'Construir', cls: 'forte mini', motivo: m, som: 'maca', acao: () => { if (!X.construir(c, k, o, X.motivoObra(c, k, o, i) ? undefined : i)) return; j.fechar(); JOGO.salvar(); pintar(); } })); })) });
  }
  const ROM = ['', 'I', 'II', 'III'];
  /* Texto de obra com a tropa que ela treina hoje: depois da doutrina, "+10 Arqueiros" vira "+10 Besteiros" */
  const textoObra = id => { let s = F.OBRAS[id].texto; const d = E().doutrina || {}; for (const t in d) if (d[t] !== t) s = s.split(U[t].nome).join(U[d[t]].nome); return s; };
  function telaObra(k, i) {
    const c = E(), o = c.lugares[k].obras[i], q = F.OBRAS[o.id], n = o.nivel || 1, m = X.custoMelhora(c, k, i), d = q.doutrina, vira = d && c.doutrina[d.tipo], fez = (acao) => { acao(); j.fechar(); JOGO.salvar(); pintar(); };
    const ganho = m && [m.nivel === 2 ? 'Rende uma vez e meia o que a obra dá no nível 1.' : 'Rende o dobro do nível 1.', d && m.nivel === 2 && !vira ? `Os generais vão decidir o futuro dos ${U[d.tipo].nome}.` : d && m.nivel === 3 ? `${U[vira || d.tipo].nome}: +1 de Ataque e +1 de Defesa com qualquer general.` : ''].filter(Boolean).join(' ');
    const j = abrir({ titulo: `${q.nome}${n > 1 ? ' ' + ROM[n] : ''}`, moldura: 'papel', cls: 'estreito', corpo: [h('p', { class: 'texto' }, textoObra(o.id) + (n > 1 ? ` Nível ${n}: rende ${n === 2 ? 'uma vez e meia isso' : 'o dobro disso'}.` : '') + (o.dano ? ' Está danificada e não funciona.' : '')), vira ? h('p', { class: 'texto' }, `Daqui saem ${U[vira].nome}.`) : null, o.id === 'mercado' && !o.dano ? h('div', { class: 'fr-mis' }, ic('mercado'), h('div', {}, h('b', {}, 'Vender material'), h('small', {}, 'O mercado paga pouco: 40 de material por 10 de ouro.')), botao({ id: 'vender', texto: 'Vender', cls: 'mini', motivo: c.material < 40 ? 'Falta material.' : null, acao: () => { if (X.vender(c)) { SOM.tocar('ouro', .5); JOGO.salvar(); pintar(); j.fechar(); telaObra(k, i); } } })) : null, m && !o.dano ? h('div', { class: 'fr-mis' }, ic(ICO[q.icone]), h('div', {}, h('b', {}, `Nível ${m.nivel}`), h('small', {}, ganho), h('span', { class: 'k-custos' }, custos(m), UI.custo('calendario', dias(m.dias))))) : null],
      pe: [botao({ texto: 'Demolir', dica: 'Devolve um quinto do material.', acao: () => { j.fechar(); UI.confirmar('Demolir', `${q.nome} some de ${nomeL(k)}.`, 'Demolir', () => { X.demolir(c, k, i); JOGO.salvar(); pintar(); }, true); } }),
        o.dano ? botao({ texto: `Reparar: ${X.custoReparo(c, k)} de material`, cls: 'forte', motivo: c.material < X.custoReparo(c, k) ? 'Falta material.' : null, acao: () => fez(() => X.reparar(c, k, i)) }) : m ? botao({ id: 'melhorar', texto: 'Melhorar', cls: 'forte', som: 'maca', motivo: X.motivoMelhorar(c, k, i), acao: () => fez(() => X.melhorar(c, k, i)) }) : botao({ texto: 'Voltar', cls: 'forte', acao: () => j.fechar() })] });
  }
  /* Quem pode sair da reserva, e de onde. Usado pela central Exército */
  function formarLista(depois) {
    const c = E(), livres = X.emReserva(c); if (!livres.length) return h('p', { class: 'nota' }, 'Nenhum general na reserva.');
    return h('div', { class: 'pilha' }, livres.map(g => { const l = X.IDS.filter(k => !X.motivoFormar(c, g, k)).sort((a, b) => X.valorDe(c.lugares[b].guarn) - X.valorDe(c.lugares[a].guarn)).slice(0, 6), porque = X.IDS.map(k => X.motivoFormar(c, g, k)).find(m => m && /limite|autoriza|recupera/.test(m)); return h('article', { class: 'k-linha fr-form' }, UI.moldura(rostoG(g), 'mini'), h('div', {}, h('b', {}, `${D.GENERAIS[g].nome}, nível ${c.generais[g].nivel}`), h('small', {}, c.generais[g].ferido ? `Ferido por mais ${dias(c.generais[g].ferido)}.` : D.GENERAIS[g].passiva.texto), h('span', { class: 'fr-onde' }, l.length ? l.map(k => botao({ texto: `${nomeL(k)} (${X.homens(c.lugares[k].guarn)})`, cls: 'mini', dica: 'A guarnição do lugar vira o exército dele.', acao: () => { const x = X.formar(c, g, k); if (!x) return; exSel = x.id; sel = k; aba = 'tropa'; JOGO.salvar(); pintar(); UI.aviso(`${X.nome(x)} comanda em ${nomeL(k)}.`, 'bandeira', 'bom'); if (depois) depois(x); } })) : h('small', {}, porque || 'Nenhum lugar tem guarnição para formar um exército agora.')))); }));
  }
  /* ---------- O Livro das Leis ----------
     À esquerda, as cinco áreas; no meio, a árvore de questões, com duas respostas cada; à direita, a página da lei escolhida. Os efeitos vêm do motor, nunca de texto solto. */
  let areaLei = 'pao', leiSel = null;
  function telaLeis() {
    const c = E(); if (!X.vale(c, F.COMECO.leis)) return abrir({ titulo: 'Livro das Leis', icone: 'decreto', cls: 'medio', corpo: h('p', { class: 'texto' }, 'O livro está fechado e lacrado. A Coroa ainda não autorizou leis de emergência. Isso muda quando a guerra ficar clara para o rei.') });
    const L = F.LEIS, topo = h('div', { class: 'lz-topo' }), nav = h('nav', { class: 'lz-areas', 'aria-label': 'Áreas' }), arvore = h('div', { class: 'lz-arvore' }), pagina = h('article', { class: 'lz-pagina' }), corpo = h('div', { class: 'lz' }, CENTRAIS.barra('leis'), topo, h('div', { class: 'lz-corpo' }, nav, arvore, pagina));
    const fichas = l => h('ul', { class: 'lz-ef' }, l.map(e => { const el = h('li', { class: e.tom }, ic(e.icone), h('span', {}, e.t)); return e.u ? UI.dica(el, () => UI.fichaUnidade(e.u)) : el; })), bloco = (t, ...f) => h('section', {}, h('h4', {}, t), f), S = n => (n > 0 ? '+' : '−') + String(Math.abs(n)).replace('.', ','), foto = l => ({ backgroundImage: `url(${arte(l.arte)})`, backgroundPosition: (D.FOCOS || {})[l.arte] || '50% 30%' });
    const estado = id => (c.leis[id] ? 'vigor' : X.motivoLei(c, id) && /^Antes|^Só a partir|^Lei Maior/.test(X.motivoLei(c, id)) ? 'trancada' : c.leis[X.trocaLei(id)] ? 'rival' : 'livre');
    const questoes = a => F.QUESTOES.filter(q => q.area === a), acoes = () => Object.keys(c.leis).filter(l => L[l] && L[l].acao);
    const mudou = () => { JOGO.salvar(); pintar(); pinta(); };
    function pintaTopo() {
      const n = X.viasDe(c), espera = Math.max(0, (c.proxLei || 0) - c.dia), braco = v => { const V = F.VIAS[v], max = V.graus[V.graus.length - 1].n, prox = V.graus.find(g => !X.grausDe(c,v).includes(g)); return UI.dica(h('div', { class: `lz-braco ${v}` }, h('span', { class: 'lz-via-n' }, ic(V.icone), h('b', {}, V.nome), h('small', {}, `${n[v]}`)), h('i', { class: 'lz-trilho' }, Array.from({ length: max }, (_, i) => h('em', { class: `${i < n[v] ? 'cheio' : ''} ${V.graus.some(g => g.n === i + 1) ? 'grau' : ''}` })))), dicaHTML(V.nome, V.texto, V.graus.map(g => [`${g.n} leis: ${g.nome}`, X.fichasVia(g).map(e => e.t).join('; ')]), prox ? `Exige ${prox.n} leis${prox.n>3?" e vantagem de "+(prox.n===6?3:6):""} para “${prox.nome}”` : 'Todos os degraus alcançados')); };
      topo.replaceChildren(braco('voz'), h('div', { class: 'lz-meio' }, UI.dica(h('span', { class: `lz-pena ${espera ? '' : 'pronta'}` }, ic(espera ? 'esperar' : 'escrever'), h('b', {}, espera ? `Próxima lei em ${dias(espera)}` : 'A pena está pronta')), dicaHTML('Tempo entre as leis', `Hoje, cada lei pede ${dias(X.esperaLei(c))} até a próxima. Com 65 ou mais de Legitimidade, um dia a menos; abaixo de 40, dois a mais.`)), h('small', {}, ic('coroa'), `Legitimidade ${num(c.legit)} · vantagem ${Math.abs(n.voz-n.ferro)}`)), braco('ferro'));
    }
    function pintaNav() {
      const bt = (id, icone, nome, sub, sel) => h('button', { type: 'button', class: `lz-area ${sel ? 'sel' : ''}`, 'data-area': id, 'aria-pressed': String(sel), onclick: () => { SOM.tocar('clique', .4); areaLei = id; leiSel = null; pinta(); } }, h('span', { class: 'lz-medalha' }, ic(icone)), h('b', {}, nome), sub);
      const pronta = acoes().filter(l => !X.motivoAcaoLei(c, l)).length;
      nav.replaceChildren(...Object.keys(F.AREAS_LEI).map(a => { const A = F.AREAS_LEI[a]; return bt(a, A.icone, A.nome, h('i', { class: 'lz-pontos', 'aria-label': `${questoes(a).filter(q => q.leis.some(l => c.leis[l])).length} de ${questoes(a).length} decididas` }, questoes(a).map(q => h('em', { class: q.leis.some(l => c.leis[l]) ? 'cheio' : '' }))), areaLei === a); }), bt('vigor', 'decreto', 'Em vigor', h('small', {}, pronta ? `${pronta} ${pronta > 1 ? 'habilidades' : 'habilidade'}` : `${Object.keys(c.leis).length} leis`), areaLei === 'vigor'));
    }
    const medalhao = id => { const l = L[id], e = estado(id), m = X.motivoLei(c, id); return h('button', { type: 'button', class: `lz-lei ${e} ${leiSel === id ? 'sel' : ''}`, 'data-lei': id, 'aria-pressed': String(leiSel === id), 'aria-label': `${l.nome}${e === 'vigor' ? ', em vigor' : m ? `. ${m}` : ''}`, onclick: () => { SOM.tocar('selecionar', .4); leiSel = id; pinta(); if (innerWidth < 900) pagina.scrollIntoView({ block: 'start', behavior: UI.reduzido() ? 'auto' : 'smooth' }); } }, h('span', { class: 'lz-foto', style: foto(l) }), h('span', { class: 'lz-ic' }, ic(e === 'trancada' ? 'portao' : l.icone)), e === 'vigor' ? h('span', { class: 'lz-lacre', 'aria-hidden': 'true' }) : null, h('b', {}, l.nome+(c.crises?.[id]?' · suspensa':''))); };
    function pintaArvore() {
      if (areaLei === 'vigor') return pintaVigor(); const A = F.AREAS_LEI[areaLei], Q = questoes(areaLei);
      arvore.replaceChildren(h('p', { class: 'lz-sobre' }, A.texto), ...Q.map((q, i) => { const val = q.leis.find(l => c.leis[l]); return h('div', { class: `lz-no ${q.maior ? 'maior' : ''} ${val ? 'decidida' : ''} ${i && Q[i - 1].leis.some(l => c.leis[l]) ? 'ligada' : ''}` }, medalhao(q.leis[0]), h('div', { class: `lz-q ${val === q.leis[0] ? 'esq' : val === q.leis[1] ? 'dir' : ''}` }, q.maior ? h('span', { class: 'lz-faixa' }, 'Lei Maior') : h('span', { class: 'lz-passo' }, ['I', 'II', 'III', 'IV'][i]), h('b', {}, q.nome), h('p', {}, q.pergunta), val ? null : h('small', {}, `Hoje: ${q.hoje}`)), medalhao(q.leis[1])); }));
    }
    function pintaVigor() {
      const l = Object.keys(c.leis).filter(z => L[z]), soma = {}; l.forEach(z => { for (const k in L[z].vale || {}) if (k !== 'consumo') soma[k] = X.L(c, k); }); const T = acoes();
      arvore.replaceChildren(h('p', { class: 'lz-sobre' }, l.length ? 'O que a sua assinatura mudou até hoje.' : 'Nenhuma lei em vigor. Escolha uma área e decida a primeira questão.'),
        T.length ? h('h4', { class: 'k-titulo' }, 'Habilidades') : null, h('div', { class: 'lz-acoes' }, T.map(z => acaoEl(z))),
        l.length ? h('h4', { class: 'k-titulo' }, 'Leis assinadas') : null, h('div', { class: 'lz-lista' }, l.map(z => medalhao(z))));
    }
    const alvos={};
    const acaoEl = z => { const a = L[z].acao, cidades=X.IDS.filter(k=>c.lugares[k].dono===0&&c.lugares[k].pop&&!c.lugares[k].evacuados), alvo=alvos[z]||cidades.find(k=>!X.motivoAcaoLei(c,z,k))||cidades[0]||'arabel', m=X.motivoAcaoLei(c,z,alvo); return h('div', { class: `lz-acao ${m ? '' : 'pronta'}` }, h('span', { class: 'lz-medalha' }, ic(L[z].icone)), h('div', {}, h('b', {}, a.nome), h('p', {}, a.texto), h('select',{'aria-label':'Local de '+a.nome,onchange:e=>{alvos[z]=e.target.value;pinta();}},cidades.map(k=>h('option',{value:k,...(k===alvo?{selected:true}:{})},X.LUG[k].nome))),fichas(X.fichasAcao(c,z,alvo)), h('small', {}, `Pode ser usada a cada ${dias(a.espera)}.`)), botao({ id: 'usar-' + z, texto: 'Usar', cls: 'mini forte', motivo: m, som: 'trompa-batalha', acao: () => { const ev = []; if (!X.usarLei(c, z, ev,alvo)) return; UI.aviso(`${a.nome}: feito.`, L[z].icone, 'bom'); mudou(); } })); };
    function pintaPagina() {
      if (areaLei === 'vigor' && !(leiSel && c.leis[leiSel])) { const f = {}; Object.keys(c.leis).forEach(z => { for (const k in (L[z] || {}).vale || {}) f[k] = 1; }); for (const v in F.VIAS) X.grausDe(c, v).forEach(g => { for (const k in g.vale) f[k] = 1; }); const graus = Object.keys(F.VIAS).flatMap(v => X.grausDe(c, v).map(g => [v, g])); pagina.className = 'lz-pagina resumo'; pagina.replaceChildren(h('div', { class: 'lz-texto' }, h('p', { class: 'k-sub' }, 'Somadas'), h('h3', { class: 'k-titulo' }, 'O peso das leis'),
        h('p',{},'Soldo diário × '+(1+X.L(c,'soldo')/100).toFixed(2)+' · '+(-X.economia(c).soldo).toFixed(2)+' de ouro · atrasados '+(c.atrasados||0).toFixed(2)+' · antecipações '+(c.adiantamento||0).toFixed(2)), Object.keys(f).length ? fichas(X.fichasVia({ vale: Object.fromEntries(Object.keys(f).filter(k => X.L(c, k)).map(k => [k, Math.round(X.L(c, k) * 100) / 100])) })) : h('p', {}, 'Por enquanto, a cidade vive do costume.'), (b => bloco('Hoje, na conta do dia', Object.keys(b).length ? fichas(Object.keys(b).map(k => ({ icone: ICR[k], t: `${S(b[k])} de ${F.RECURSOS[k].nome} por dia`, tom: b[k] > 0 ? 'ganho' : 'perda' }))) : h('p', { class: 'lz-nota' }, 'As leis em vigor não mudam a conta de hoje.'), h('p', { class: 'lz-nota' }, 'É a economia com as leis menos a economia sem elas.')))(X.balancoLeis(c)), graus.map(([v, g]) => bloco(`${F.VIAS[v].nome}: ${g.nome}`, fichas(X.fichasVia(g)))), (l => l.length ? bloco('Histórico', h('ul', { class: 'lz-ef' }, l.slice(0, 14).map(d => h('li', {}, h('span', {}, `Dia ${d.dia}. ${d.texto}`))))) : null)(X.historicoLeis(c)))); return; }
      if (!leiSel) { const q = areaLei === 'vigor' ? null : questoes(areaLei).find(z => !z.leis.some(l => c.leis[l])) || questoes(areaLei)[0]; leiSel = q ? q.leis.find(l => c.leis[l]) || q.leis[0] : null; if (leiSel) { const b = arvore.querySelector(`[data-lei="${leiSel}"]`); if (b) b.classList.add('sel'); } }
      const id = leiSel, l = L[id], e = estado(id), m = X.motivoLei(c, id), f = X.fichasLei(c, id), r = X.trocaLei(id), q = F.QUESTOES.find(z => z.leis.includes(id)), hoje = e === 'vigor' ? {} : X.previsaoLei(c, id), V = l.via && F.VIAS[l.via], desde = c.leis[id], agora = e === 'vigor' ? X.fichasLei(Object.assign({}, c, { marcas: Object.assign({}, c.marcas, { ['lei:' + id]: 0 }) }), id).agora : f.agora;
      pagina.className = `lz-pagina ${e}`; pagina.dataset.lei = id;
      pagina.replaceChildren(h('div', { class: 'lz-arte', style: foto(l) }, h('span', { class: 'lz-selo', 'aria-hidden': 'true' }), V ? UI.dica(h('span', { class: `lz-tag ${l.via}` }, ic(V.icone), V.nome), dicaHTML(V.nome, `Conta como um passo nesta direção. ${V.texto}`)) : null),
        h('div', { class: 'lz-texto' }, h('p', { class: 'k-sub' }, q.maior ? `Lei Maior ${q.area === 'ordem' ? 'da' : 'do'} ${F.AREAS_LEI[q.area].nome}` : q.nome), h('h3', { class: 'k-titulo' }, l.nome), h('p', { class: 'lz-fala' }, l.texto),
          agora.length ? bloco(e === 'vigor' ? 'Ao assinar, trouxe' : c.marcas['lei:' + id] ? 'Ao assinar de novo' : 'Ao assinar', fichas(agora)) : null, c.crises?.[id]?bloco('Sem sustentação',h('p',{},c.crises[id]>c.dia?'Recupere o apoio em '+dias(c.crises[id]-c.dia)+'. Bônus e habilidade suspensos.':'Lei suspensa. Recupere o apoio e regularize.'),c.crises[id]<=c.dia?botao({id:'regularizar',texto:'Regularizar',motivo:m,acao:()=>{if(X.decretar(c,id))mudou();}}):null):bloco('Enquanto valer', fichas(f.sempre), l.promete ? h('p', { class: 'lz-nota' }, l.promete) : null),
          Object.keys(hoje).length ? h('p', { class: 'lz-hoje' }, h('b', {}, 'Na sua situação de hoje: '), Object.keys(hoje).map(k => `${S(hoje[k])} de ${F.RECURSOS[k].nome} por dia`).join(', ') + '.') : null,
          l.acao ? (e === 'vigor' ? acaoEl(id) : bloco(`Libera a habilidade ${l.acao.nome}`, h('p', { class: 'lz-nota' }, l.acao.texto), fichas(f.acao), h('p', { class: 'lz-nota' }, `Pode ser usada a cada ${dias(l.acao.espera)}.`))) : null),
        h('footer', { class: 'lz-pe' }, e === 'vigor' ? [h('p', {}, `Em vigor há ${dias(Math.max(1, c.dia - desde))}. Revogar volta ao costume e custa ${F.REGRAS.trocaLei} de Legitimidade.`), botao({ id: 'revogar-lei', texto: 'Revogar', motivo: c.fim?'A campanha terminou.':c.dia - desde < F.REGRAS.revogar ? `Uma lei precisa de ${dias(F.REGRAS.revogar)} antes de cair.` : null, acao: () => UI.confirmar('Revogar a lei', `${l.nome} deixa de valer e volta o costume: ${q.hoje}`, 'Revogar', () => { X.revogar(c, id); SOM.tocar('erro-golpe', .4); mudou(); }) })]
          : [h('p', { class: m ? 'perda' : '' }, m || (c.leis[r] ? `Entra no lugar de ${L[r].nome}. Custa ${F.REGRAS.trocaLei} de Legitimidade.` : `Depois desta, ${dias(X.esperaLei(c))} até a próxima.`)), botao({ id: 'assinar-lei', texto: c.leis[r] ? 'Trocar a lei' : 'Assinar', icone: 'escrever', cls: 'forte grande', motivo: m, acao: () => assina(id) })]));
      pagina.scrollTop = 0;
    }
    let assinando = false;
    async function assina(id) { if (assinando || !X.decretar(c, id)) return; assinando = true; SOM.tocar('magia-sagrada', .3); pagina.classList.add('assinando'); await UI.espera(UI.reduzido() ? 0 : 330); SOM.tocar('maca', .7); await UI.espera(UI.reduzido() ? 0 : 520); assinando = false; leiSel = id; mudou(); const g = arvore.querySelector(`[data-lei="${id}"]`); if (g) g.classList.add('nova'); }
    function pinta() { const y = arvore.scrollTop; pintaTopo(); pintaNav(); pintaArvore(); arvore.scrollTop = y; pintaPagina(); }
    pinta(); abrir({ titulo: 'Livro das Leis', icone: 'decreto', cls: 'enorme leis-p', corpo });
  }
  function conselho(c) {
    const caixa=h('section',{class:'fr-pista'});
    let quem; // a coluna escolhida na expedição de Grodd
    const redesenhar=()=>{
      const r=X.cronica(c),g=r.groddMapa,m=c.marcas;
      const titulo=t=>h('h3',{class:'k-titulo'},t);
      const tropas=X.noLugar(c,'porta');
      if(!tropas.some(x=>x.id===quem))quem=(tropas.find(x=>!x.preso)||tropas[0]||{}).id;
      const coluna=tropas.find(x=>x.id===quem),pos=X.posGrodd(coluna);
      const painel=h('div',{},titulo('Conselho de guerra'),h('p',{},'Arabel · '+r.arabel+'   |   Grodd · '+r.grodd),
        Object.entries(r.destinos).map(([k,d])=>h('p',{},nomeL(k)+' · '+num(d.pessoas)+(d.volta?' de volta':' em '+d.destino+' ('+d.via+')'),!d.volta&&botao({texto:k==='arabel'&&m['caiu:arabel']&&!m.reconstruiu?'Reparar e receber moradores (45 materiais)':'Autorizar regresso',acao:()=>{
          if(!X.regresso(c,k))return UI.aviso('Conclua as decisões pendentes, libere a rota e assegure o controle do destino. Em Arabel, conclua a recuperação dos bairros e reserve material para as obras.');
          JOGO.salvar();pintar();redesenhar();
        }}))),
        Object.keys(c.generais).map(k=>h('p',{},D.GENERAIS[k].nome+' · '+r.comandos[k]+' · Lealdade '+sinal(c.laco[k]||0))));
      const pr=X.promessas(c);
      if(pr.length)painel.append(titulo('O que você prometeu'),...pr.map(p=>h('p',{},p.nome+' · '+(p.falta?'faltam '+dias(p.falta):'vence hoje')+'. '+p.texto)));
      if(m.profecia){
        painel.append(titulo('Os sete flagelos'));
        F.FLAGELOS.forEach(([nome,em,,recurso,n],i)=>{
          const id='flagelo'+i;
          if(m['inicio-'+id]||c.abertas[id]) painel.append(h('p',{},nome+' · '+nomeL(em)+' · '+(m['venceu-'+id]?'derrotado':m['op-nome']?'disperso':'−'+n+' de '+(F.RECURSOS[recurso]?.nome||{legit:'legitimidade',esperanca:'esperança'}[recurso])+' a cada dez dias sob nosso controle')));
        });
      }
      if(m['achou:porta']){
        painel.append(titulo('Expedição de Grodd'));
        const aviso=h('p',{role:'status'},r.grodd!=='em guerra'?'A fronteira foi fechada pelo desfecho da operação.':c.ato<4?'Disponível a partir do Ato IV.':!coluna?'Posicione uma coluna livre na Porta de Grodd.':coluna.preso?X.nome(coluna)+'. Posição: '+X.distritos[pos][0]+'. Ocupado por mais '+dias(coluna.preso)+'.':X.nome(coluna)+'. Posição: '+X.distritos[pos][0]+'. Cada passo leva um dia. Os custos valem só na primeira visita. Quem deixa a Porta volta a começar no Arco.');
        painel.append(aviso);
        if(tropas.length>1)painel.append(h('div',{class:'fr-colunas'},tropas.map(x=>botao({texto:X.nome(x),cls:x.id===quem?'forte':'',rotulo:'Coluna de '+X.nome(x)+' em '+X.distritos[X.posGrodd(x)][0],acao:()=>{quem=x.id;redesenhar();}}))));
        const mapa=h('div',{class:'fr-distritos'});
        const depois=()=>{JOGO.salvar();pintar();if(X.pendencia(c)){UI.fecharTudo();JOGO.seguir();}else redesenhar();};
        const acao=i=>{const falta=X.motivoGrodd(c,i,quem);if(falta||!X.ordemGrodd(c,i,quem)){aviso.textContent=falta||'A ordem não pôde ser cumprida.';return;} depois();};
        X.distritos.forEach(([nome,desc,rotas,ef],i)=>{
          const aqui=!!coluna&&pos===i,perto=!!coluna&&X.distritos[pos][2].includes(i);
          const preco=Object.keys(ef).filter(k=>ef[k]<0).map(k=>-ef[k]+' de '+F.RECURSOS[k].nome).join(', ');
          const cel=h('div',{class:'fr-distrito'+(aqui?' aqui':'')},
            h('b',{},(i+1)+' · '+nome),h('p',{},'Passagens '+rotas.map(x=>x+1).join(' / ')),
            h('small',{},aqui?'Posição atual':g.visitados.includes(i)?'Visitado':preco||'Inexplorado'));
          if(aqui||perto)cel.append(h('p',{},desc));
          if(perto&&r.grodd==='em guerra'&&c.ato>=4)cel.append(botao({texto:'Avançar',motivo:X.motivoGrodd(c,i,quem),acao:()=>acao(i)}));
          mapa.append(cel);
        });
        painel.append(mapa);
        if(pos===7&&!m.sucessao&&r.grodd==='em guerra')painel.append(m['coroa-ferro']?botao({texto:'Reunir o conselho dos generais',motivo:coluna.preso?'A coluna está ocupada hoje.':null,acao:()=>{if(X.conselhoGrodd(c,quem))depois();}}):h('p',{},'Sem a Coroa de Ferro, os generais não se sentam à mesma mesa.'));
        if(m.sucessao)painel.append(h('p',{},m['sucessao-civil']?'Assembleia civil de Sana e Urm.':m['sucessao-militar']?'Governo militar de Pake e Rord. A Porta está fechada por dentro.':'O conselho de Grodd ainda discute quem governa.'));
      }
      caixa.replaceChildren(painel);
    };
    redesenhar();return caixa;
  }
  window.MESAFRENTE = { pintar: () => pintar(), ver: k => { sel = k; aba = 'resumo'; pintar(); centrar(k); }, leis: () => telaLeis(), conselho: c => conselho(c), pista: NOMEP, icone: ICR, ordem: ordemTxt, ficha: fichaDe, tropaEl, formar: formarLista, grade: obras, textoObra: id => textoObra(id), iconeObra: o => ICO[F.OBRAS[o].icone] };
  // A reprodução só controla a ilustração. A carta continua aberta até a decisão.
  const imagemBosque = n => `assets/helmlands/lorelei-${n}.webp`;
  const arteFrente = id => /^helmlands\/lorelei-\d+$/.test(id) ? 'assets/'+id+'.webp' : arte(id);
  function ritual() {
    if(typeof HTMLDialogElement==='undefined'||!HTMLDialogElement.prototype.showModal)return;
    const cenas = [
      [3,'Thatoryl queria construir a casa junto ao riacho. Lorelei pediu seis degraus para os dias de cheia.'],
      [5,'Os caçadores da Coroa voltaram da floresta. Thatoryl ficou para trás.'],
      [8,'Anos depois, ferida e sem forças, Lorelei apertou a aliança. “Posso levá-la comigo?”'],
      [9,'Os elfos traçaram o círculo de Alta Magia. “Podemos salvar sua vida. Sua forma, não.”'],
      [10,'A primeira escama nasceu junto ao olho. Ela ainda via a mão do mago tremer.'],
      [11,'Quando tentou respirar, as asas se abriram. As copas das Sequoias se curvaram.'],
      [12,'A aliança caiu. Lorelei tentou apanhá-la. As garras de Nalavara eram grandes demais.']
    ];
    const quieto=UI.reduzido();
    let pos=0, timer, espera, geracao=0, auto=!quieto;
    const descricoes=['Lorelei e Thatoryl à margem do riacho','Lorelei junto ao corpo de Thatoryl','Lorelei ferida entre as raízes','Magos em torno de Lorelei','Escamas no rosto da elfa','As asas se abrem entre as árvores','A dragoa diante da aliança'];
    const quadros=cenas.map(([n],i)=>{
      const foto=h('img',{alt:descricoes[i],'data-quadro':n,style:{position:'absolute',inset:'0',width:'100%',height:'100%',objectFit:'contain',background:'#100e0b'}});
      const pronto=new Promise(resolve=>{
        foto.onload=async()=>{
          try{await foto.decode?.();}catch{/* A imagem carregada ainda pode ser exibida. */}
          resolve(foto.naturalWidth>0);
        };
        foto.onerror=()=>resolve(false);
        foto.src=imagemBosque(n);
      });
      return {foto,pronto};
    });
    const cancelar=()=>{geracao++;clearTimeout(timer);clearTimeout(espera);};
    const palco=h('div',{style:{position:'relative',height:'min(49vh,60vw)',background:'#100e0b'}});
    const legenda=h('p',{'aria-live':'polite',style:{margin:'12px 18px',font:'clamp(16px,2vw,19px)/1.4 Georgia,serif'}});
    const bot=(texto,onclick)=>h('button',{type:'button',onclick,style:{padding:'10px',background:'#30251e',color:'#ffe5b4',border:'1px solid #886e46',cursor:'pointer'}},texto);
    const sair=()=>{cancelar();d.close();d.remove();};
    const ant=bot('Voltar',()=>{auto=false;mostrar(pos-1);});
    const pausa=bot('',()=>{auto=!auto;mostrar(pos===cenas.length-1?0:pos);});
    const prox=bot('Avançar',()=>{auto=false;pos===cenas.length-1?sair():mostrar(pos+1);});
    const pular=bot('Pular',sair);
    const d=h('dialog',{'aria-label':'O último dia de Lorelei',style:{width:'min(92vw,850px)',maxHeight:'94vh',margin:'auto',padding:'0',background:'#17130f',color:'#fff3d6',border:'1px solid #977645',overflow:'auto'}},
      palco,legenda,h('div',{style:{display:'flex',flexWrap:'wrap',justifyContent:'center',gap:'6px',padding:'10px',position:'sticky',bottom:'0',background:'#17130f'}},ant,pausa,prox,pular));
    function mostrar(i) {
      cancelar();
      const atual=geracao;
      pos=i;
      const {foto,pronto}=quadros[i];
      const texto=(i+1)+' / '+cenas.length+'   ·   '+cenas[i][1];
      legenda.textContent='Carregando a lembrança…';
      const exibir=ok=>{
        if(!d.open||geracao!==atual)return;
        clearTimeout(espera);
        if(!ok){
          palco.replaceChildren();
          palco.hidden=true;
        }else if(palco.lastChild!==foto){
          palco.hidden=false;
          if(palco.children.length>1)palco.firstChild.remove();
          palco.lastChild?.setAttribute('aria-hidden','true');
          foto.removeAttribute('aria-hidden');
          palco.append(foto);
          if(!quieto)foto.animate?.([{opacity:0},{opacity:1}],{duration:850,easing:'ease-out'});
        }
        legenda.textContent=texto;
        if(auto)timer=setTimeout(()=>{if(d.open&&geracao===atual)mostrar(i+1);},6200);
      };
      // Um quadro ausente não impede a leitura ou o avanço manual.
      espera=setTimeout(()=>{if(atual===geracao)exibir(false);},8000);
      pronto.then(ok=>{
        if(geracao!==atual)return;
        clearTimeout(timer);
        exibir(ok);
      });
      ant.disabled=!i;
      if(i===cenas.length-1)auto=false;
      pausa.textContent=i===cenas.length-1?'Rever':auto?'Pausar':'Reproduzir';
      prox.textContent=i===cenas.length-1?'Continuar':'Avançar';
      pular.hidden=i===cenas.length-1;
    }
    const ocultou=()=>{if(document.hidden && auto){auto=false;mostrar(pos);}};
    document.addEventListener('visibilitychange',ocultou);
    d.addEventListener('close',()=>{cancelar();document.removeEventListener('visibilitychange',ocultou);},{once:true});
    d.oncancel=e=>{e.preventDefault();sair();};
    d.onkeydown=e=>e.stopPropagation();
    document.body.append(d);
    d.showModal();
    mostrar(0);
    prox.focus({preventScroll:true});
  }
  function memorias(c) {
    if(!F.SEQUOIAS)return null;
    const m=c.marcas, sabe=m['viu-ritual']||c.ato>=4;
    const capitulos=F.CAPITULOS;
    const requisitos=[];
    if(sabe && !m['op-nome']&&!m['op-dragoa']&&!m['op-prisao']){
      const linha=(ok,t)=>h('li',{},(ok?'✓ ':'○ ')+t);
      requisitos.push(h('h3',{},'Ouvir Lorelei nas Sequoias'),h('ul',{},
        linha(m['guardou-pagina'],m['queimou-pagina']?'A página foi queimada. A reconciliação ficou indisponível.':'Guardar ou publicar a página de Tanalasta'),
        linha(m['deixou-flores'],'Preservar ou restaurar o memorial'),
        linha(m['perguntou-nome'],'Ouvir Lorelei em Arabel ou na clareira')));
      if(m['circulo-elfo']||m['limite-plano']||m['selo-pronto']){
        requisitos.push(h('h3',{},'A segunda prisão'),m['recusou-selo']?h('p',{},'Os magos foram dispensados.'):h('ul',{},
          linha(m['circulo-elfo'],'Obter o desenho do círculo com os magos ou em Grodd'),
          linha(m['limite-plano'],'Estudar os limites da prisão em Mil anos de silêncio'),
          linha(m['selo-pronto'],'Preparar o selo com os magos ou na Caçada'),
          linha(c.arcano>=35,'Reservar 35 de arcano. Disponível agora: '+Math.floor(c.arcano))));
      }
    }
    return h('details',{style:{margin:'1em'}},h('summary',{style:{cursor:'pointer',fontWeight:'bold'}},sabe?'A memória de Lorelei':'As Sequoias'),
      sabe&&typeof HTMLDialogElement!=='undefined'&&HTMLDialogElement.prototype.showModal?botao({texto:'Rever a transformação',icone:'livro',acao:ritual}):null,
      requisitos,
      capitulos.map(([nome,central,...extras],i)=>{
        const ids=[central,...extras].sort((a,b)=>a-b);
        const lidas=ids.map(n=>'bosque'+n).filter(id=>m[id+':buscar']||m[id+':seguir']);
        const comprovado=lidas.includes('bosque'+central);
        if(!lidas.length)return h('p',{},(i+1)+' · Desconhecido');
        return h('details',{},h('summary',{style:{cursor:'pointer',padding:'6px'}},(i+1)+' · '+nome+' · '+(lidas.length===ids.length?'Arquivo completo':comprovado?'Documentado':lidas.length>1?'Investigado':'Rumor')),
          lidas.map(id=>{
            const k=F.CARTAS[id], o=k.opcoes.find(o=>m[id+':'+o.id]);
            return h('article',{},h('h3',{},k.titulo),h('img',{loading:'lazy',src:arteFrente(k.arte),alt:'',style:{width:'100%'}}),h('p',{},c.memoriaSequoias?.[id]||k.texto),h('strong',{},o.rotulo),h('p',{},o.texto));
          }));
      }));
  }
  function telaDiario() { const c = E(); abrir({ titulo: 'Diário da frente', icone: 'livro', moldura: 'papel', cls: 'medio', corpo: [memorias(c),h('ol', { class: 'fr-diario' }, c.diario.slice().reverse().map(d => h('li', {}, h('small', {}, X.dataDe(c, d.dia).texto), h('span', {}, d.texto))))] }); }

  /* ---------- O tempo ---------- */
  const AVISO = { parado: e => { const x = X.exDe(E(), e.ex); return [`O exército${x ? ' de ' + X.nome(x) : ''} fica parado em ${nomeL(e.em)} por ${dias(e.n)}.`, 'esperar', '']; }, companhia: e => [`${U[e.id].nome}: ${e.ex && X.exDe(E(), e.ex) ? 'com ' + X.nome(X.exDe(E(), e.ex)) : 'à espera em ' + (e.em ? nomeL(e.em) : 'nosso campo') + ', na aba Tropa'}.`, 'medalha', 'bom'], perdeu: e => [U[e.id].adeus || `${U[e.id].nome}: ninguém voltou.`, 'caveira', 'mau'], fonte: e => { const f = (E().fontes || []).find(z => z.id === e.id); return [f ? `${f.nome}: chegaram ${f.n} ${U[f.tropa].nome} em ${nomeL(e.em)}.` : 'Chegou reforço.', 'recrutas', 'bom']; }, pressao: e => [`Movimento em ${F.FRENTES[e.frente].nome}. Uma coluna se junta.`, 'espiar', 'mau'], avistada: e => [`Coluna inimiga perto de ${nomeL(e.em)}.`, 'espiar', 'mau'], cerco: e => [`${nomeL(e.em)} está cercada.`, 'cerco', 'mau'], caiu: e => [`${nomeL(e.em)} caiu.`, 'caveira', 'mau'], tomou: e => [`${nomeL(e.em)} é nossa.`, 'bandeira', 'bom'], resistiu: e => [`A guarnição de ${nomeL(e.em)} resistiu.`, 'defesa', 'bom'], obra: e => [`${F.OBRAS[e.id].nome} pronta em ${nomeL(e.em)}.`, 'oficina', 'bom'], missao: e => [`Pedido de socorro: ${F.CARTAS[e.id].titulo}, em ${nomeL(e.em)}.`, 'pergaminho', ''], leva: () => ['Chegou uma nova leva de recrutas.', 'recrutas', ''], fome: () => ['Acabou a comida da frente.', 'comida', 'mau'], semProvisao: e => [`${X.nome(X.exDe(E(), e.ex) || { general: E().primeiro })} está sem provisões.`, 'comida', 'mau'], pista: e => [`Pista: ${F.PISTAS[e.id].nome}.`, 'espiar', 'bom'], gere: e => [`Agora dá para construir em ${nomeL(e.em)}.`, 'oficina', 'bom'], general: e => [`${D.GENERAIS[e.id].nome} ${e.ex ? 'entrou em campo' : 'está na reserva'}.`, 'general', 'bom'], curado: e => [`${D.GENERAIS[e.general].nome} voltou ao serviço.`, 'hospital', 'bom'], promessa: e => [e.ok ? 'Você cumpriu o que prometeu.' : 'O prazo da sua promessa passou.', 'justica', e.ok ? 'bom' : 'mau'], desfeito: e => [`O exército de ${D.GENERAIS[e.general].nome} foi desfeito.`, 'caveira', 'mau'] };
  Object.assign(AVISO, { nivel: e => [`${D.GENERAIS[e.general].nome} chegou ao nível ${e.nivel}${e.passo ? `: ${e.passo}` : ''}.`, 'nivel', 'bom'] });
  Object.assign(AVISO, { acordo: e => [e.porque || `${X.DIP.nomeCasa(e.casa)}: ${e.nome}. Acertado.`, 'estandarte', 'bom'], recusa: e => [`${X.DIP.nomeCasa(e.casa)}: ${e.nome}. ${e.porque}`, 'estandarte', 'mau'], remessa: e => [`${e.nome}: entrega ${e.n} de ${e.de}.`, 'suprimentos', 'bom'], demanda: e => [`${X.DIP.nomeCasa(e.casa)} pede: ${e.nome}.`, 'pergaminho', ''], pedido: e => [`${e.nome}: ${e.ok ? 'cumprido' : 'o prazo passou'}.`, 'estandarte', e.ok ? 'bom' : 'mau'] });
  const contar = ev => ev.filter(e => AVISO[e.t]).slice(0, 4).forEach(e => { const [t, i, cls] = AVISO[e.t](e); UI.aviso(t, i, cls, e.em && X.LUG[e.em] ? { rotulo: 'Ver', acao: () => { if (!raiz) return; sel = e.em; aba = 'resumo'; pintar(); centrar(e.em); }, tempo: 6000 } : e.casa ? { rotulo: 'Ver', acao: () => { if (raiz && !UI.topo()) CENTRAIS.abrir('diplomacia', e.casa); }, tempo: 6000 } : null); });
  async function passar(n) {
    if (andando) { andando = 'para'; return; } if (!raiz || UI.topo()) return; const c = E(); if (X.pendencia(c)) return JOGO.seguir(); andando = true; raiz.classList.add('passando');
    try { for (let i = 0; i < n; i++) { const pronta = X.leiPronta(c), l = X.avancar(c, 1); if (!l.length) break; const ev = l[0]; JOGO.salvar(); pintar(); contar(ev); arauto(c, pronta); if (E() !== c || !raiz || X.pendencia(c) || andando === 'para' || ev.some(e => ['cerco', 'caiu', 'chegou', 'avistada', 'missao', 'obra', 'fome', 'semProvisao', 'ato', 'general', 'fim', 'leva', 'companhia', 'perdeu'].includes(e.t))) break; await UI.espera(UI.reduzido() ? 0 : 210); if (E() !== c || !raiz) return; } } finally { andando = false; if (raiz) raiz.classList.remove('passando'); }
    if (E() === c && X.pendencia(c)) JOGO.seguir();
  }
  /* A voz do arauto: uma vez a cada prazo, no dia em que a pena fica pronta */
  function arauto(c, antes) { if (antes || !X.leiPronta(c) || c.avisoLei===(c.proxLei||0)) return; c.avisoLei=c.proxLei||0; SOM.tocar('voz-nova-lei', 1.25); UI.aviso('Uma nova lei pode ser promulgada.', 'decreto', 'bom', { rotulo: 'Abrir o livro', acao: () => { if (raiz && !UI.topo()) telaLeis(); }, tempo: 7000 }); }

  /* ---------- O que pede decisão ---------- */
  /* Minimizar: a carta vira uma faixa, o mapa fica livre para olhar, e o dia só anda depois da resposta */
  function largar() { guardada = null; const f = raiz && raiz.querySelector('.fr-volta'); if (f) f.remove(); }
  function minimizar(k, j) {
    j.fechar(); largar(); if (!raiz) return; guardada = { em: k.em || null }; const x = k.ex && X.exDe(E(), k.ex); if (x) exSel = x.id; sel = null; aba = 'resumo';
    raiz.append(h('div', { class: 'fr-volta k-painel', role: 'status' }, ic('pergaminho'), h('div', {}, h('b', {}, k.titulo), h('small', {}, [k.em && nomeL(k.em), x && `exército de ${X.nome(x)}`].filter(Boolean).join(', ') || 'Esperando a sua resposta')), botao({ id: 'voltar-missao', texto: 'Responder', cls: 'forte', acao: () => JOGO.seguir() })));
    pintar(); if (k.em) centrar(k.em, Math.max(cam.z, .8));
  }
  function telaCarta() {
    largar(); if (raiz) pintarMapa();
    const c = E(), k = X.lerCarta(c), par = t => (t || '').split('\n\n').map(p => h('p', {}, p)); const depois = q => { JOGO.salvar(); pintar(); if (q && q.ev) contar(q.ev); JOGO.seguir(); }; const ops = k.opcoes; let s = -1;
    const nota = o => [o.nota, Object.keys(o.custo).length ? REC.filter(r => o.custo[r]).map(r => `${num(o.custo[r])} de ${F.RECURSOS[r].nome.toLowerCase()}`).concat(o.custo.dias && !/dia/.test(o.nota || '') ? dias(o.custo.dias) : []).filter(t => !(o.nota || '').includes(t)).map(t => t + '.').join(' ') : ''].filter(Boolean).join(' ');
    /* Troca de tropa: quem se contrata daqui em diante, e por quanto */
    const preco = o => { const q = F.CARTAS[k.id] && (F.CARTAS[k.id].opcoes || [])[o.i], v = q && q.ef && q.ef.vira; return v ? Object.keys(v).filter(t => v[t] !== t).map(t => `Daqui em diante só se recrutam ${U[v[t]].nome}, por ${U[v[t]].ouro} de ouro cada (${U[t].nome} custavam ${U[t].ouro}).`).join(' ') : ''; };
    /* Consequências à vista (opção da partida): as mesmas fichas do tutorial, separadas em vitória, derrota e sorte */
    const fichas = l => h('span', { class: 'fr-efeitos' }, l.map(g => h('span', { class: `k-custos ${g.rot ? 'com-rot' : ''}` }, g.rot ? h('b', { class: 'fr-rot' }, g.rot) : null, h('span', { class: 'fr-itens' }, g.itens.map(e => { const el = UI.custo(e.icone, e.t, e.tom); return e.u ? UI.dica(el, () => UI.fichaUnidade(e.u)) : el; })))));
    const lin = ops.map((o, i) => h('button', { type: 'button', class: 'k-opcao', role: 'radio', 'aria-checked': 'false', 'aria-disabled': o.motivo ? 'true' : null, 'data-op': o.i, onclick: () => { if (o.motivo) { SOM.tocar('erro-golpe', .5); return; } s = i; SOM.tocar('selecionar', .5); lin.forEach((b, z) => b.setAttribute('aria-checked', String(z === i))); pe(); }, ondblclick: () => { if (!o.motivo) { s = i; vai(); } } }, h('span', { class: 'op-n' }, o.rotulo), (o.efeitos ? o.nota : nota(o)) ? h('span', { class: 'op-t' }, o.efeitos ? o.nota : nota(o)) : null, o.para && !o.efeitos ? h('span', { class: 'op-t fr-para' }, ic('esperar'), `O exército de ${o.para.nome} fica parado em ${nomeL(o.para.em)} por ${dias(o.para.dias)}.`) : null, o.efeitos ? fichas(o.efeitos) : null, preco(o) ? h('span', { class: 'op-t' }, preco(o)) : null, o.motivo ? h('small', {}, o.motivo) : null));
    const vai = () => { const q = X.decidir(c, ops.length ? ops[s].i : 0); if (!q) return; j.fechar(); depois(q); }, cx = h('div', { class: 'pe-carta' }), pe = () => cx.replaceChildren(ops.length ? botao({ id: 'ver-mapa', texto: 'Ver no mapa', icone: 'mapa', dica: 'Guarda a missão e mostra o mapa. O dia espera a sua resposta.', acao: () => minimizar(k, j) }) : '', botao({ id: ops.length ? 'assinar' : 'seguir', texto: ops.length ? 'Decidir' : 'Continuar', cls: 'forte', motivo: ops.length && s < 0 ? 'Escolha uma das linhas.' : null, acao: vai })); pe(); const src = k.arte && arteFrente(k.arte);
    /* Onde é a missão e qual exército responde por ela */
    const onde = () => { const x = k.ex && X.exDe(c, k.ex), l = [k.em ? h('span', {}, ic('marcador'), nomeL(k.em)) : null, x ? h('span', {}, ic('general'), `Exército de ${X.nome(x)}`) : null].filter(Boolean); return l.length && ops.length ? h('p', { class: 'fr-onde' }, l) : null; };
    const j = abrir({ fixo: true, moldura: 'cartao', veu: 'escuro', rotulo: k.titulo, cls: `carta decisao fr-carta ${src ? 'com-arte' : ''} ${k.resposta || k.aviso ? 'resposta' : ''}`, corpo: [src ? h('div', { class: 'k-cartao-arte', style: { '--foco': (D.FOCOS || {})[k.arte] || '50% 35%' } }, h('img', { src, alt: '' })) : null, h('div', { class: 'carta-t' }, k.quem || k.em ? h('p', { class: 'k-sub' }, k.quem || nomeL(k.em)) : k.aviso ? h('p', { class: 'k-sub' }, 'Ninguém chegou a tempo') : null, h('h2', { class: 'k-titulo' }, k.titulo), onde(), h('hr', { class: 'k-divisor' }), par(k.texto), k.resposta && k.efeitos ? fichas(k.efeitos) : null, k.fala ? h('blockquote', { class: 'fr-fala' }, k.fala) : null, ops.length ? h('div', { class: 'k-opcoes', role: 'radiogroup', 'aria-label': 'Escolhas' }, lin) : null)], pe: [cx] }); if(k.id==='bosque12'&&!k.resposta&&typeof HTMLDialogElement!=='undefined'&&HTMLDialogElement.prototype.showModal)ritual(); if (!k.resposta) SOM.tocar(k.aviso ? 'turno-sino' : 'selecionar', .4);
  }
  function telaNivel() {
    const c = E(), p = X.melhoriaPendente(c), g = D.GENERAIS[p.general], esp = p.tipo === 'espec';
    TELAS.decisao({ solta: true, depois: () => { X.adiarNivel(c, 5); JOGO.salvar(); pintar(); JOGO.seguir(); }, cls: `nivel ${esp ? 'espec' : ''}`, arte: g.retrato, alt: 210, foco: g.foco, rot: `Nível ${p.n}`, titulo: g.nome, texto: esp ? 'Chegou a hora de escolher uma especialização. Ela vale até o fim da campanha.' : 'Escolha um talento. A escolha vale até o fim da campanha.', opcoes: p.opcoes.map(o => ({ nome: o.nome, texto: esp ? [o.texto, ...o.passos.flatMap(z => [h('br'), h('b', {}, `Nível ${z.n}: `), z.texto])] : o.texto, icone: o.icone })), botao: esp ? 'Seguir este caminho' : 'Aprender', acao: i => { X.escolherMelhoria(c, i); return null; }, fim: () => { JOGO.salvar(); pintar(); JOGO.seguir(); } });
  }
  const TIPO = { campo: 'Batalha em campo', assalto: 'Assalto', muralha: 'Defesa das muralhas', carta: 'Batalha' }, VER = s => s.vitoria >= .95 ? ['Vitória provável', 'bom'] : s.vitoria >= .7 ? ['Vitória possível', 'bom'] : s.vitoria >= .4 ? ['Resultado incerto', 'medio'] : s.vitoria > .05 ? ['Derrota provável', 'ruim'] : ['Derrota quase certa', 'ruim'];
  function prepara(cfg, p) { const l = X.LUG[p.em]; D.NOS[0].nome = l.nome; D.NOS[0].fundo = [p.fundo || (p.tipo === 'muralha' && l.muro >= 60 && F.REGRAS.fundoCerco) || l.fundo || 'batalha-campo']; return Object.assign(cfg, { no: 0 }); }
  function telaBatalha() {
    const c = E(), p = c.batalhas[0], cfg = prepara(X.cfgBatalha(c, p), p), s = B.simular(cfg, 20), v = VER(s), g = cfg.lados[0].general, inim = cfg.lados[1].esq, forte = inim.slice().sort((a, b) => (U[b[0]].chefe ? 1e6 : U[b[0]].ouro * b[1]) - (U[a[0]].chefe ? 1e6 : U[a[0]].ouro * a[1]))[0], ops = X.opcoesBatalha(c), junta = l => { const r = []; l.forEach(e => { const o = r.find(q => q[0] === e[0]); if (o) o[1] += e[1]; else r.push([e[0], e[1]]); }); return r; };
    const lado = (cls, foto, nome, sub, esq) => h('section', { class: cls }, foto, h('h3', { class: 'k-titulo' }, nome), sub, tropaEl(junta(esq))), quem = p.ex.map(i => X.exDe(c, i)).filter(Boolean);
    const j = abrir({ fixo: true, cls: 'pre', veu: 'escuro', rotulo: 'Batalha', corpo: [h('div', { class: 'pre-fundo', style: { backgroundImage: `url(${UI.fundoDe(0, cfg.inverno)})` } }), h('header', { class: 'pre-topo' }, h('p', { class: 'k-sub' }, p.nome ? nomeL(p.em) : TIPO[p.tipo]), h('h2', { class: 'k-titulo' }, p.nome || nomeL(p.em))), h('div', { class: 'pre-lados' }, lado('vig', g ? UI.moldura(rostoG(g.id), 'aliado') : UI.retrato('mil', 'redondo'), g ? D.GENERAIS[g.id].nome : 'Guarnição', g ? UI.barra(g.vigor, g.vigorMax, 'vigor', `Vigor ${Math.floor(g.vigor)} / ${g.vigorMax}`) : h('p', { class: 'nota' }, 'Sem general em campo'), cfg.lados[0].esq), h('div', { class: 'versus' }, ic('combate')), lado('breu', UI.retrato(forte[0], 'redondo'), U[forte[0]].chefe ? U[forte[0]].nome : D.AMBIENTE.inimigo, h('p', { class: 'nota' }, quem.length > 1 ? `Contra ${plural(quem.length, 'exército', 'exércitos')} nossos` : plural(inim.length, 'esquadrão', 'esquadrões')), inim))],
      pe: [UI.dica(h('div', { class: `veredito ${v[1]}` }, h('b', {}, v[0]), h('span', {}, s.vitoria > 0 ? `Perdas de ${pct(s.perdaMin)} a ${pct(s.perdaMax)}%, antes dos curativos` : 'Nenhuma simulação venceu')), dicaHTML('20 batalhas simuladas', 'Jogando bem, dá para fazer melhor.', [['Vitórias', `${Math.round(s.vitoria * 20)} de 20`]])), botao({ id: 'evitar', texto: p.tipo === 'muralha' ? 'Segurar' : 'Recuar', motivo: ops.includes('evitar') ? null : p.tipo === 'carta' ? 'Você já se comprometeu.' : 'Não há para onde recuar.', dicaTitulo: 'Sem lutar', dica: 'O exército volta ao lugar amigo mais perto, cansado. O inimigo segue adiante.', acao: () => { const q = X.evitar(c); j.fechar(); JOGO.salvar(); pintar(); if (q) contar(q.ev); JOGO.seguir(); } }), botao({ id: 'auto', texto: 'Automático', dica: 'Resolve na hora. Se não gostar, ainda pode lutar à mão.', acao: () => { j.fechar(); automatico(cfg); } }), botao({ id: 'lutar', texto: 'Lutar', icone: 'combate', cls: 'forte', som: 'trompa-batalha', acao: () => { j.fechar(); UI.transicao(() => JOGO.abrirBatalha(cfg)); } })] });
  }
  function automatico(cfg) { const b = B.resolver(B.criar(cfg)), copia = JSON.parse(JSON.stringify(E())), rel = X.concluirBatalha(copia, b); resultado(rel, () => { const e = E(); Object.keys(e).forEach(k => { delete e[k]; }); Object.assign(e, copia); depoisBat(rel); }, () => UI.transicao(() => JOGO.abrirBatalha(cfg))); }
  const depoisBat = rel => { JOGO.salvar(); pintar(); contar(rel.eventos.filter(e => e.t !== 'batalha')); JOGO.seguir(); };
  function resultado(rel, aceitar, manual) {
    const v = rel.venceu, c = {}; rel.esq.forEach(e => { const q = c[e.tipo] = c[e.tipo] || { antes: 0, perdeu: 0, volta: 0, fica: 0 }; for (const k in q) q[k] += e[k]; }); const caidos = rel.esq.reduce((t, e) => t + e.perdeu, 0), volta = rel.esq.reduce((t, e) => t + e.volta, 0), mort = rel.inim.reduce((t, e) => t + e.perdeu, 0), tipos = Object.keys(c); SOM.tocar(v ? 'trompa-vitoria' : 'derrota', .8);
    const j = abrir({ fixo: true, moldura: 'cartao', veu: 'escuro', cls: `carta resultado ${v ? 'vit' : 'der'} ${tipos.length > 2 ? 'cheia' : ''}`, rotulo: v ? 'Vitória' : 'Derrota', corpo: [h('div', { class: 'carta-t' }, h('header', { class: 'res-topo' }, h('span', { class: `k-selo ${v ? 'vitoria' : 'derrota'}` }), h('h2', { class: 'k-titulo' }, v ? 'Vitória' : rel.recuo ? 'Retirada' : 'Derrota'), h('p', {}, `${rel.nome || nomeL(rel.em)}. ${plural(rel.rodadas, 'rodada', 'rodadas')}, ${plural(mort, 'inimigo abatido', 'inimigos abatidos')}.`)), h('hr', { class: 'k-divisor' }), h('div', { class: 'k-custos centro' }, rel.saque ? UI.custo('ouro', `+${num(rel.saque)} de Ouro`, 'ganho') : null, ...(rel.xps || []).filter(z => z[1]).map(z => UI.custo('experiencia', `+${num(z[1])} de experiência${rel.xps.length > 1 ? ` para ${D.GENERAIS[z[0]].nome.replace('Sor ', '').split(' ')[0]}` : ''}`, 'ganho')), rel.material ? UI.custo('materiais', `+${rel.material} de Material`, 'ganho') : null, caidos ? UI.custo('hospital', `${num(volta)} de ${num(caidos)} ${volta === 1 ? 'volta' : 'voltam'}`) : null),
      h('div', { class: 'res-esq' }, tipos.map(t => h('div', { class: 'res-l' }, UI.retrato(t), h('div', { class: 'res-t' }, h('b', {}, U[t].nome), h('span', { class: 'k-barra fina res-b', style: { '--v': c[t].fica / c[t].antes, '--w': (c[t].fica - c[t].volta) / c[t].antes } }, h('i', {}))), h('span', { class: 'res-n' }, h('b', {}, num(c[t].fica)), h('small', {}, c[t].perdeu ? `${num(c[t].perdeu)} ${c[t].perdeu === 1 ? 'caiu' : 'caíram'}${c[t].volta ? `, ${num(c[t].volta)} ${c[t].volta === 1 ? 'volta' : 'voltam'}` : ''}` : 'sem baixas')))))) ], pe: [h('div', { class: 'pe-carta' }, manual ? botao({ id: 'manual', texto: 'Lutar à mão', dica: 'Descarta este resultado e joga a mesma batalha. Só uma vez.', acao: () => { j.fechar(); manual(); } }) : null, botao({ id: 'aceitar', texto: 'Continuar', cls: 'forte', acao: () => { j.fechar(); aceitar(); } }))] });
  }
  function despedida(c,e){
    const cena=e.despedida;
    const rever=c.marcas['viu-ritual']&&typeof HTMLDialogElement!=='undefined'&&HTMLDialogElement.prototype.showModal;
    if(!cena&&!rever)return null;
    return h('section',{style:{margin:'1.4em auto',maxWidth:'38em',textAlign:'center'}},
      cena?h('figure',{style:{margin:'0 0 1em'}},
        h('h2',{class:'k-titulo'},cena.titulo),
        h('img',{src:arteFrente(cena.arte),alt:'Lorelei contempla a aliança de Thatoryl',onerror:e=>e.target.hidden=true,
          style:{display:'block',width:'100%',maxHeight:'38vh',objectFit:'contain',margin:'1em auto'}}),
        h('figcaption',{},cena.texto)):null,
      rever?botao({texto:'Rever a transformação',icone:'livro',acao:ritual}):null);
  }
  function telaFim() {
    const c = E(), e = X.epilogo(c), n = e.numeros, cv = h('canvas', { class: 'brasas' }), par = t => t.split('\n\n').map(p => h('p', {}, p)); const el = h('section', { class: `k-cena ${e.venceu ? 'fim-v' : 'fim-d'} fr-fim` }, h('img', { class: 'k-cena-fundo', src: arteFrente(e.arte), alt: '' }), cv, h('article', { class: 'k-cartao fim-cx' }, h('div', { class: 'carta-t' }, h('header', { class: 'res-topo' }, h('p', { class: 'k-sub' }, `${D.GENERAIS[c.primeiro].nome}, ${D.DIFICULDADES[c.dif].nome}, ${X.dataDe(c).texto}`), h('h1', { class: 'k-titulo' }, e.nome)), h('hr', { class: 'k-divisor' }), h('div', { class: 'fr-epi' }, par(e.texto)), despedida(c,e), e.legados.length ? h('div', { class: 'fr-legs' }, e.legados.map(l => h('div', {}, ic('medalha'), h('b', {}, l.nome), h('p', {}, l.texto)))) : null, h('h2', { class: 'k-titulo' }, 'O que ficou'), h('div', { class: 'fr-ecos' }, e.ecos.map(q => h('article', {}, h('h4', {}, q.titulo), h('p', {}, q.texto)))),
      h('dl', { class: 'fichas' }, [['Dias de guerra', num(n.dias)], ['Lugares de pé', `${n.lugares} de ${n.total}`], ['Gente a salvo', `${n.sobrevivencia}%`], ['Batalhas vencidas', `${n.vitorias} de ${n.batalhas}`], ['Obras', num(n.obras)], ['Nomes na lista', num(n.baixas)]].map(([a, b]) => h('div', {}, h('dt', {}, a), h('dd', {}, b)))), h('p', { class: 'nota centro' }, `Há ${F.FINAIS.principais.length} finais e ${F.FINAIS.ecos.length} histórias pequenas. Você viu ${e.ecos.length}.`)), h('div', { class: 'k-cartao-rodape' }, botao({ id: 'titulo', texto: 'Voltar ao título', acao: () => { JOGO.apagarAuto(); UI.transicao(() => TELAS.titulo()); } }), botao({ id: 'outra', texto: 'Outra guerra', cls: 'forte', acao: () => { JOGO.apagarAuto(); UI.transicao(() => TELAS.mundo()); } }))));
    UI.tela('fim', el); TELAS.statusHall?.(el.querySelector('.carta-t'), c); UI.avisarMais(el.querySelector('.fim-cx'), el.querySelector('.carta-t')); TELAS.brasas(cv, { max: 60, roxo: e.venceu ? 0 : .3 }); SOM.tema(null); SOM.tocar(e.venceu ? 'vitoria' : 'derrota', .9);
  }

  /* ---------- Encaixe nas telas comuns: só age quando a campanha da vez tem motor próprio ---------- */
  const velho = {}; const troca = (o, k, f) => { velho[k] = o[k]; o[k] = function (...a) { return ativa() ? f(...a) : velho[k].apply(o, a); }; };
  troca(JOGO, 'usar', c => { JOGO.estado = c; JOGO.batalha = null; exSel = null; sel = null; JOGO.salvar(); abrirMapa(); JOGO.seguir(); });
  troca(JOGO, 'mudou', () => { JOGO.salvar(); pintar(); });
  troca(JOGO, 'seguir', () => { const c = E(); if (!c || UI.topo()) return; const p = X.pendencia(c); if (p === 'fim') return JOGO.fimDeFrente(); if (p === 'carta') telaCarta(); else if (p === 'batalha') telaBatalha(); else if (p === 'nivel') telaNivel(); });
  JOGO.fimDeFrente = () => { const c = E(); JOGO.concluir(c); UI.transicao(() => TELAS.fim()); };
  troca(TELAS, 'fim', () => TELAS.fimCartao()); troca(TELAS, 'fimCartao', telaFim); troca(TELAS, 'ajuda', () => abrir({ titulo: 'Como jogar', icone: 'ajuda', moldura: 'papel', cls: 'medio', corpo: h('div', { class: 'texto fr-ajuda', html: '<p><b>Marchar.</b> Toque num exército, depois num lugar, e em “Marchar”. No computador, o botão direito dá a ordem direto.</p><p><b>Guardar.</b> Um exército parado segura o lugar: coluna que chegar tem de lutar com ele. Dois exércitos no mesmo lugar lutam juntos e podem trocar tropa: escolha um deles, abra a aba Tropa e diga com quem ele troca.</p><p><b>Comandantes.</b> Eles vão do nível 1 ao 20. A experiência vem das batalhas e das missões em que estiveram; quando dois exércitos lutam juntos, ela é dividida. Quase todo nível traz uma habilidade. Nos níveis 4, 8, 12, 16 e 19 você escolhe um talento, e no 10, uma especialização. Toque no retrato para ver a ficha, trocar os poderes que ele leva para a batalha e dar ordens. No celular, toque de novo no exército já escolhido.</p><p><b>Ataque de Oportunidade.</b> Na batalha, quem sai a pé do lado de um inimigo leva um golpe dele, com metade do dano. Vale para fugir e para passar na frente. Cada esquadrão faz um por rodada. Atiradores não fazem, e quem voa não sofre.</p><p><b>Centrais.</b> Os cinco atalhos abrem Leis, Diplomacia, Construções, Exército e Missões (teclas L, C, B, E e M). Em Missões, você compara em quantos dias cada exército chega e manda um deles dali mesmo. Abrir uma central não gasta tempo.</p><p><b>Diplomacia.</b> Você tem duas delegações. O que elas levam sai na hora e volta inteiro se a conversa falhar. Cada casa pede uma confiança mínima e tem um número limitado de soldados para mandar. Atender aos pedidos dela faz a confiança subir. O general certo em campo abre portas.</p><p><b>Leis.</b> Cada área é uma linha. Uma questão decidida abre a seguinte, e no fim está a Lei Maior, que pede a linha inteira e quatro leis do mesmo rumo. A página diz o que acontece ao assinar, o que vale todos os dias e que habilidade a lei libera. Quanto maior a Legitimidade, menor a espera entre as leis.</p><p><b>Pedidos.</b> Os pergaminhos no mapa esperam alguns dias. Você não vai chegar a todos. O que ficar para trás também faz parte da história. Quando a missão abre, <b>Ver no mapa</b> a guarda numa faixa: olhe à vontade e toque em Responder. O dia só passa depois da resposta.</p><p><b>Comida.</b> Um exército reabastece em lugar nosso com estrada livre até Arabel ou Eveningstar. Longe disso, come o que leva.</p><p><b>Construir.</b> Primeiro ganhe a confiança de quem governa. Cidades têm nove espaços, fortes têm quatro, torres têm um.</p><p><b>Melhorar.</b> Toque numa obra pronta para subir o nível, até o 3. No Quartel, no Campo de Arqueiros, no Estábulo e na Academia, o nível 2 faz os generais discutirem que tropa sairá dali. A escolha muda toda a tropa daquele tipo até o fim da guerra.</p><p><b>Companhias.</b> Alguns aliados são únicos e só surgem conforme o que você faz. Não se recrutam. Se todos caírem, não voltam.</p><p><b>Lugares que mandam reforço.</b> Certos lugares enviam tropa ou comida enquanto o inimigo não os tomar.</p><p><b>Cerco.</b> Cidade com muralha não cai no primeiro dia. Quem está dentro pode sair e lutar; quem está fora pode vir ajudar.</p><p><b>Atalhos.</b> Espaço encerra o dia. S segue até algo acontecer. 1 a 6 escolhem o exército. L leis, C casas, J diário, H ajuda.</p>' }) }));
  troca(JOGO, 'abrirBatalha', cfg => { JOGO.batalha = B.criar(cfg); E().est.batalhasAMao = (E().est.batalhasAMao || 0) + 1; return BATALHA_UI.abrir(JOGO.batalha, cfg, fim => { const rel = X.concluirBatalha(E(), fim); JOGO.batalha = null; JOGO.salvar(); UI.transicao(() => { abrirMapa(); resultado(rel, () => depoisBat(rel)); }); }); });
  addEventListener('keydown', ev => { if (!ativa() || !raiz || UI.cedo() || ev.ctrlKey || ev.metaKey || ev.altKey || UI.topo() || ev.target.matches('input,select,textarea')) return; const k = ev.key.toLowerCase(), noBotao = ev.target.matches('button') && ev.target.matches(':focus-visible'), c = E(); if (/^[1-6]$/.test(k)) { const x = c.exercitos[+k - 1]; if (x) escolherEx(x.id, true); return; } const m = { ' ': () => passar(1), s: () => passar(10), l: telaLeis, c: () => CENTRAIS.abrir('diplomacia'), b: () => CENTRAIS.abrir('construcoes'), e: () => CENTRAIS.abrir('exercito'), m: () => CENTRAIS.abrir('missoes'), h: () => TELAS.ajuda(), j: telaDiario, escape: () => { if (sel) { sel = null; pintar(); } else TELAS.menu(); }, '+': () => zoom(1.2, innerWidth / 2, innerHeight / 2), '-': () => zoom(1 / 1.2, innerWidth / 2, innerHeight / 2) }[k]; if (m && !(noBotao && k === ' ')) { ev.preventDefault(); m(); } });
  window.FRENTE_UI = { get ativa() { return !!raiz; }, pintar, centrar, tocarLugar, escolherEx, passar };
})();
