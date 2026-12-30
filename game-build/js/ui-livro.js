/* O livro da Marcha: toda cena é uma página aberta, com a pintura de um lado e o texto do outro.
   Cenas do roteiro, salto do calendário, página de 1522, vala do cerco, montagem final e "Ler o livro inteiro". */
(function () {
  'use strict';
  const { h, ic, num, botao, abrir } = UI, D = DADOS, C = CAMPANHA, arte = UI.arte;
  let P, ATO1, ATOF; JOGOS.aoTrocar(() => { P = D.PESSOAS; const n = Object.keys(D.ATOS).map(Number).sort((a, b) => a - b); ATO1 = n[0]; ATOF = n[n.length - 1]; }); // o primeiro ato e o último
  const quemE = nome => nome ? Object.keys(P).find(k => nome.startsWith(P[k].nome) || (P[k].nome.split(' ').length > 1 && nome.includes(P[k].nome))) : null;
  /* Rosto de quem fala: retrato, emblema da casa ou iniciais */
  function rosto(id, src) { const p = P[id]; if (!src && p && !p.rosto) return h('span', { class: 'k-retrato aliado lv-ini' }, /^(O|A|Um|Uma) /.test(p.nome) ? h('b', {}, ic('recrutas')) : h('b', {}, p.iniciais)) /* quem não tem nome próprio ganha um símbolo, não iniciais */; const a = p && p.rosto && (!src || /^portraits/.test(src)) ? p.rosto : src; return a ? h('span', { class: `k-retrato aliado ${/emblema/.test(a) ? 'emb' : ''}` }, h('img', { src: arte(a), alt: '', draggable: 'false' })) : null; }
  const fala = (nome, texto, src) => { const id = quemE(nome), r = rosto(id, src); return h('blockquote', { class: `lv-fala ${r ? '' : 'so'}` }, r, h('div', {}, h('cite', {}, nome), h('p', { class: 'k-fala' }, texto))); };
  TELAS.rosto = rosto;

  /* Uma tela por vez. Clique, Enter ou o botão viram a página. */
  function folhear(telas, o) {
    let i = -1, saiu = false; const fundo = h('div', { class: 'lv-fundo' }), figura = h('figure', { class: 'lv-arte' }), folha = h('div', { class: 'lv-folha' }), pontos = h('span', { class: 'lv-pontos', 'aria-hidden': 'true' }), pe = h('footer', { class: 'lv-pe' }), livro = h('div', { class: 'lv' }, figura, h('article', { class: 'lv-pagina' }, folha, pe));
    const p = abrir({ fixo: true, moldura: 'cena', cls: `cena livro ${o.cls || ''}`, veu: 'cheio', rotulo: o.rotulo || 'Cena', corpo: [fundo, livro] });
    const vira = () => { if (saiu) return; if (++i >= telas.length) { saiu = true; p.fechar(); if (o.ao) o.ao(); return; } pintar(telas[i]); };
    function pintar(t) {
      UI.marcarTroca();
      const semArte = t.pintura === null || (t.pintura === undefined && !t.no), src = t.pintura ? arte(t.pintura) : null, mudou = figura.dataset.src !== (src || ''); livro.classList.toggle('escuro', semArte && !t.mapa); livro.classList.toggle('com-mapa', !!t.mapa);
      if (mudou || t.mapa) { figura.dataset.src = src || ''; figura.replaceChildren(...(t.mapa ? [t.mapa] : src ? [h('img', { src, alt: '', draggable: 'false', style: /^olivier/.test(t.pintura) || !TELAS.focos[t.pintura] ? null : { objectPosition: TELAS.focos[t.pintura] } })] : [])); fundo.style.backgroundImage = src ? `url(${src})` : 'none'; if (t.estandarte) figura.append(h('div', { class: 'k-estandarte' }, h('img', { src: t.estandarte, alt: '' }))); }
      const corpo = []; if (t.data) corpo.push(h('p', { class: 'lv-data' }, t.data)); if (t.titulo) corpo.push(h('h2', { class: 'k-titulo' }, t.titulo)); const id = quemE(t.quem); if (t.quem && !t.fala) corpo.push(h('p', { class: 'k-sub' }, t.quem));
      if (t.antes) corpo.push(h('p', { class: 'lv-antes' }, t.antes)); [].concat(t.texto || []).forEach((x, k) => corpo.push(h('p', { class: `lv-t ${k || t.antes ? '' : 'cap'}` }, x))); if (t.fala) corpo.push(fala(t.quem || '', t.fala, t.retrato)); if (t.extra) corpo.push(t.extra); if (t.margem) corpo.push(h('p', { class: 'lv-margem' }, t.margem, t.margemAssina || D.txt('margemAssina') ? h('small', {}, t.margemAssina || D.txt('margemAssina')) : null)); void id;
      folha.replaceChildren(...corpo); folha.scrollTop = 0; folha.classList.remove('vira'); void folha.offsetWidth; folha.classList.add('vira'); if (i) SOM.tocar('selecionar', 0.25);
      const fim = i === telas.length - 1, b = botao({ id: 'seguir', texto: t.botao || (fim ? o.botao || 'Continuar' : 'Virar a página'), cls: 'forte', som: fim ? o.som : null, acao: vira });
      pontos.replaceChildren(...(telas.length > 1 ? telas.map((_, k) => h('i', { class: k === i ? 'at' : k < i ? 'foi' : '' })) : [])); pe.replaceChildren(pontos, b); if (t.ao) t.ao(b);
    }
    p.el.addEventListener('click', e => { if (!e.target.closest('button,a,details') && getSelection().isCollapsed) { const b = pe.querySelector('.k-botao'); if (b && b.getAttribute('aria-disabled') !== 'true') b.click(); } });
    vira(); return p;
  }
  TELAS.folhear = folhear;

  /* ---------- Abertura ---------- */
  TELAS.prologo = ao => { if (!D.ABERTURA.length) return ao(); SOM.tema('musica-mapa'); const mes = C.nomeData({ mes: D.CALENDARIO.inicio.mes, ano: D.ABERTURA[0].ano || D.CALENDARIO.inicio.ano }), so = mes.split(' ')[0]; // "Lugar, mês de Ches" e a data viram uma linha só; "A ordem" é título
    folhear(D.ABERTURA.map(t => { const x = Object.assign({ data: mes }, t); if (t.fala || !t.quem) return x; delete x.quem; if (t.quem.endsWith(so)) x.data = t.quem.replace(/mês de \S+$/, mes); else x.titulo = t.quem; return x; }), { rotulo: 'Prólogo', cls: 'prologo', botao: 'Escolher o general', ao }); };
  /* Depois da escolha: a fala do general e a revista da coluna */
  TELAS.abertura = ao => {
    const c = JOGO.estado, id = C.geralDe(c), g = D.GENERAIS[id], data = C.nomeData(C.dataDe(c));
    folhear([{ data, pintura: g.retratoCena || D.AMBIENTE.cenaGeneral, quem: g.nome, fala: g.falas.escolha, retrato: g.rosto }].concat((D.ATOS[ATO1] || {}).entrada ? C.telasDe(c, { ref: `ATOS.${ATO1}.entrada` }).map(t => Object.assign({ data, titulo: null }, t)) : []).map((t, i) => i === 1 ? Object.assign(t, { titulo: D.ATOS[ATO1].titulo }) : t), { rotulo: (D.ATOS[ATO1] || {}).titulo || D.MANIFESTO.nome, botao: D.txt('aberturaBotao'), som: 'trompa-batalha', ao });
  };

  /* ---------- Cenas da fila ---------- */
  const passa = f => { const c = JOGO.estado, ev = C.passarCena(c); JOGO.salvar(); JOGO.assistir(async () => { if (f) await f(); await MAPA.animar(ev); }); };
  TELAS.telas = () => {
    const c = JOGO.estado, it = c.fila[0], p = it.ref.split('.'), a = p[0] === 'ATOS' ? D.ATOS[p[1]] : null, t = C.telasDe(c, it), data = C.nomeData(C.dataDoItem(c, it)); if (!t.length) return passa();
    t.forEach((x, i) => { x.data = x.ano ? String(x.ano) : data; if (a && !i && p[2] === 'entrada') x.titulo = a.titulo; }); if (a && p[2] === 'entrada') SOM.tocar('trompa-batalha', 0.5);
    folhear(t, { rotulo: a ? a.titulo : 'Cena', cls: it.ref === 'MOLDURA' ? 'c1522' : '', ao: () => passa() });
  };
  const recrutados = n => { const l = Object.entries(n || {}); return l.length ? h('div', { class: 'tropas-n' }, l.map(([t, q]) => h('span', { class: 'tropa-n' }, UI.contado(t, `+${q}`), h('small', {}, D.UNIDADES[t].nome)))) : null; };
  TELAS.salto = () => {
    const c = JOGO.estado, it = c.fila[0], S = D.CALENDARIO.salto, q = { mes: it.mes, ano: it.ano }, texto = D.lacunas(S.porta[it.porta] || S.texto, { meses: C.meses(it.meses), mes: C.infoMes(q).nome, ano: it.ano });
    folhear([{ data: C.nomeData(q), titulo: S.titulo, pintura: D.PORTAS[it.porta].pinturaSalto || D.AMBIENTE.pinturaSalto, texto, extra: recrutados(it.novos) }], { rotulo: S.titulo, ao: () => passa() });
  };
  /* A página do futuro: o castelo pintado, a bandeira e o senhor que mora ali depois */
  TELAS.pagina = () => {
    const c = JOGO.estado, it = c.fila[0], n = D.NOS[it.no], id = n.casaDepois, k = D.CASAS[id], l = (D.EPILOGOS.lugares || {})[it.no] || { nome: n.nome, texto: n.depois }; SOM.tocar('fanfarra', 0.5);
    const ganhos = Object.entries(n.renda || {}).map(([r, v]) => UI.custo(D.RECURSOS[r].icone, `+${v} de ${D.RECURSOS[r].nome} ${r === 'graca' ? 'a cada 3 meses' : 'por mês'}`, 'ganho')).concat(n.recruta ? [UI.custo('recrutas', 'Recrutas na hora', 'ganho')] : [], Object.keys(D.EDIFICIOS).filter(e => D.EDIFICIOS[e].exigeNo === it.no).map(e => UI.custo(D.EDIFICIOS[e].icone, D.EDIFICIOS[e].nome, 'ganho')));
    folhear([{ data: D.txt('casaLibertada', { sede: k.sede }), titulo: l.nome, pintura: `casas/${id}-castelo`, estandarte: UI.casa(id, 'bandeira'), texto: it.revelada ? D.txt('casaRevelada') : l.texto, quem: k.lorde, fala: C.falaDaCasa(c, id), retrato: `casas/${id}-rosto`, extra: ganhos.length && !it.revelada ? h('div', { class: 'k-custos lv-ganhos' }, h('small', {}, String(D.CALENDARIO.inicio.ano)), ganhos) : null }], { rotulo: l.nome, cls: 'c1522 p1522', botao: D.txt('casaBotao'), ao: () => passa(it.revelada ? null : () => MAPA.libertar(it.no)) });
  };
  TELAS.vala = () => {
    const VALAS = D.CERCO.pinturas || [], c = JOGO.estado, it = c.fila[0], f = C.falaDaVala(c, it.n), l = C.textosDaVala(c, it.n), pct = Math.round(C.perdaDaVala(c) * 100);
    folhear([{ data: C.nomeData(C.dataDoItem(c, it)), titulo: D.CERCO.titulo, pintura: VALAS.length ? VALAS[Math.min(it.n, VALAS.length) - 1] : D.AMBIENTE.pinturaSalto, texto: it.n === 1 && D.CERCO.comandante ? l.concat(D.CERCO.comandante) : l, quem: f ? P[f.quem].nome : null, fala: f ? f.texto : null, extra: h('div', { class: 'k-custos lv-ganhos' }, UI.custo('oficina', `vala ${it.n} de ${D.MECANICA.cerco.maximo}`), UI.custo('cerco', `guarnição do rei −${pct}%`, 'ganho'), UI.custo('moral', `${C.moralDaVala(c)} de moral`.replace('-', '−'), 'perda')) }], { rotulo: D.CERCO.titulo, cls: it.n === 1 ? 'longa' : '', ao: () => passa() });
  };

  /* ---------- Fim ---------- */
  function mapaQueMuda() { // os lugares ganham cor um a um, com o nome que têm no fim
    const cx = MAPA.miniatura(), nomes = D.NOS.map((n, i) => h('span', { class: 'mn-n', style: { '--x': n.x, left: n.x + '%', top: n.y + n.rotulo / D.MAPA.altura * 100 + '%' } }, ((D.EPILOGOS.lugares || {})[i] || n).nome)); cx.append(...nomes); return { cx, toca(seg) { const passo = UI.reduzido() ? 0 : seg * 1000 / (D.NOS.length + 1); D.NOS.forEach((_, i) => setTimeout(() => { if (!cx.isConnected) return; MAPA.acender(cx, i); nomes[i].classList.add('ver'); if (passo) SOM.tocar('selecionar', 0.3); }, passo * (i + 0.4))); } };
  }
  function historiaFinal(c, ao) {
    const A = D.ATOS[ATOF] || {}, saida = (A.saida ? C.telasDe(c, { ref: `ATOS.${ATOF}.saida`, geral: c.fim.geral }) : []).map(t => Object.assign({ data: C.nomeData(C.dataDe(c)) }, t)), m = C.montagem(c).map(p => { const t = { data: p.data, pintura: p.pintura, quem: p.quem, fala: p.fala, antes: p.antes, texto: p.pessoas || p.texto }; if (p.mapa) { const q = mapaQueMuda(); t.mapa = q.cx; t.ao = () => q.toca(p.segundos || 9); } return t; }).filter(t => t.mapa || t.fala || [].concat(t.texto || []).length);
    const depois = () => (m.length ? folhear(m, { rotulo: D.EPILOGOS.titulo, cls: 'montagem', ao }) : ao()); if (saida.length) folhear(saida, { rotulo: A.titulo, ao: depois }); else depois();
  }
  TELAS.fim = () => {
    const c = JOGO.estado; if (!c.fim.venceu || c.fim.contado) return TELAS.fimCartao(); SOM.tema('musica-mapa'); if (!MAPA.ativo) MAPA.abrir(); historiaFinal(c, () => { c.fim.contado = true; JOGO.salvar(); UI.transicao(() => TELAS.fimCartao()); });
  };
  TELAS.fimCartao = () => {
    if (JOGO.estado.fim.venceu) return TELAS.vitoria();
    const c = JOGO.estado, v = c.fim.venceu, bl = C.balanco(c), k = v ? 'vitoria' : c.fim.motivo === 'moral' ? 'derrotaMoral' : 'derrotaCapital', cv = h('canvas', { class: 'brasas' }), e = c.est, A = D.AMBIENTE;
    const st = [['Meses de marcha', num(bl.dias)], ['Lugares tomados', `${bl.nos} de ${bl.total}`], ['Batalhas vencidas', `${e.vitorias} de ${e.batalhas}`], ['Incursões destruídas', num(e.incursoes)], ['Inimigos abatidos', num(e.abatidos)], ['Nomes na lista', num(bl.nomes)], ['Salvos nos curativos', num(e.recuperados)], ['Recrutas alistados', num(e.recrutas)]];
    const el = h('section', { class: `k-cena ${v ? 'fim-v' : 'fim-d'}` }, h('img', { class: 'k-cena-fundo', src: arte(v ? A.pinturaVitoria : A.pinturaDerrota), alt: '' }), cv, h('article', { class: 'k-cartao medio fim-cx' }, h('div', { class: 'carta-t' }, h('header', { class: 'res-topo' }, h('span', { class: `k-selo ${v ? 'vitoria' : 'derrota'}` }), h('p', { class: 'k-sub' }, `${D.GENERAIS[c.exercitos[0].general].nome}, ${D.DIFICULDADES[c.dif].nome}`), h('h1', { class: 'k-titulo' }, D.txt(k))), v ? h('p', { class: 'fim-t' }, D.txt(k + 'Texto')) : h('div', { class: 'fim-k' }, rosto(D.NARRADOR), h('p', { class: 'fim-t' }, D.txt(k + 'Texto'))), h('hr', { class: 'k-divisor' }), h('p', { class: 'fim-tit' }, 'Como o livro chama você: ', h('b', {}, bl.titulo)), h('dl', { class: 'fichas' }, st.map(([a, b]) => h('div', {}, h('dt', {}, a), h('dd', {}, b))))),
      h('div', { class: 'k-cartao-rodape' }, v ? botao({ id: 'livro', icone: 'livro', texto: D.txt('livroBotao'), acao: () => TELAS.livroInteiro() }) : null, botao({ id: 'titulo', texto: 'Voltar ao título', acao: () => { JOGO.apagarAuto(); UI.transicao(() => TELAS.titulo()); } }), botao({ id: 'outra', texto: v ? 'Nova campanha' : D.txt('derrotaBotao'), cls: 'forte', acao: () => { JOGO.apagarAuto(); UI.transicao(() => TELAS.mundo()); } }))));
    UI.tela('fim', el); UI.avisarMais(el.querySelector('.fim-cx'), el.querySelector('.carta-t')); TELAS.brasas(cv, { max: 70, roxo: v ? 0 : 0.3 }); SOM.tema(null); SOM.tocar(v ? 'vitoria' : 'derrota', 0.9);
  };
  /* Lugares no futuro, escolhas do jogador e quem não coube na montagem */
  TELAS.livroInteiro = guardado => {
    const c = guardado || JOGO.estado, L = C.livro(c), lug = l => h('article', { class: `lvi ${l.tomado ? '' : 'falta'}` }, l.casa && UI.casa(l.casa, 'emblema') ? h('img', { src: UI.casa(l.casa, 'emblema'), alt: `Casa ${D.CASAS[l.casa].nome}` }) : h('span', { class: 'lvi-s' }, ic('torre')), h('div', {}, h('h4', { class: 'k-titulo' }, l.nome), h('p', {}, l.texto), l.fala ? h('p', { class: 'lvi-f' }, h('b', {}, `${l.lorde}: `), `“${l.fala}”`) : null, l.tomado ? null : h('small', {}, 'A nossa coluna não passou por aqui.')));
    abrir({ titulo: D.txt('livroTitulo'), moldura: 'papel', cls: 'enorme livro-todo', corpo: [...(c.fim && c.fim.venceu && D.VITORIA && D.VITORIA.texto ? [h('h3', { class: 'k-titulo' }, D.VITORIA.titulo), h('p', { class: 'lvi-terra' }, (F => F && (C.dataDe(c).ano > F.ano || (C.dataDe(c).ano === F.ano && C.dataDe(c).mes > F.mes)) && D.VITORIA.textoAtraso || D.VITORIA.texto)(D.EPILOGOS.fim))] : []), h('h3', { class: 'k-titulo' }, D.txt('livroLugares')), h('div', { class: 'lvi-l' }, L.lugares.map(lug)), h('h3', { class: 'k-titulo' }, 'O que você escolheu'), h('ol', { class: 'lvi-e' }, L.escolhas.map(e => h('li', {}, h('b', {}, `${e.de}. `), h('i', {}, e.nome + '. '), e.eco || ''))), L.pessoas.length ? h('h3', { class: 'k-titulo' }, 'As outras pessoas') : null, ...L.pessoas.map(t => h('p', { class: 'lvi-p' }, t))] });
  };

  /* ---------- Fala solta: um balão com rosto, sobre o mapa. Nunca cobre a ficha de um lugar nem a plaqueta de ordem: espera elas saírem e então aparece pelo tempo que falta ---------- */
  let calarFala = null; const PASSO = 150;
  const estorva = e => { const b = e.getBoundingClientRect(); return [...document.querySelectorAll('.no-cx.k-painel, .mapa .ordem')].some(q => { const r = q.getBoundingClientRect(), z = getComputedStyle(q); return r.width > 1 && r.height > 1 && z.visibility !== 'hidden' && +z.opacity > 0.05 && Math.min(r.right, b.right) - Math.max(r.left, b.left) > 2 && Math.min(r.bottom, b.bottom) - Math.max(r.top, b.top) > 2; }); };
  TELAS.falar = (quem, texto) => {
    if (calarFala) calarFala(); document.querySelectorAll('.falador').forEach(e => e.remove());
    const p = P[quem] || { nome: '' }, e = h('div', { class: 'falador k-painel papel', role: 'status' }, rosto(quem), h('span', {}, h('b', {}, p.nome), h('i', {}, texto))), app = document.getElementById('app'), dura = 4200 + texto.length * 55, onde = UI.tela_; let visto = 0, passo = 0;
    const sai = () => { clearInterval(passo); removeEventListener('pointerdown', tocou, true); calarFala = null; e.classList.remove('ver'); setTimeout(() => e.remove(), 300); }, tocou = () => { if (visto > 2500 && e.classList.contains('ver')) sai(); };
    const bate = () => { if (UI.tela_ !== onde || visto >= dura) return sai(); if (!e.isConnected) { if (visto > 2500) return sai(); if (UI.topo()) return; app.append(e); } const pode = !UI.topo() && !estorva(e); e.classList.toggle('ver', pode); if (pode) visto += PASSO; };
    calarFala = sai; addEventListener('pointerdown', tocou, true); app.append(e); passo = setInterval(bate, PASSO); requestAnimationFrame(bate);
  };
})();
