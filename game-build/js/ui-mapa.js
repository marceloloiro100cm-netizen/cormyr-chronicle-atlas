/* Mapa estratégico: carta pintada, estradas, poeira da horda, bandeiras, medalhões de exército, HUD. */
(function () {
  'use strict';
  const { h, ic, num, sinal, plural, botao, dicaHTML } = UI, D = DADOS, C = CAMPANHA, NW = 512, P = i => ({ x: D.NOS[i].x / 100 * MW, y: D.NOS[i].y / 100 * MH });
  let RC, MP, MW, MH, NH, NOMES, ICO; // o mapa e os recursos da campanha em jogo
  JOGOS.aoTrocar(() => { RC = D.RECURSOS; MP = D.MAPA; MW = MP.largura; MH = MP.altura; NH = Math.round(NW * MH / MW); const de = k => Object.fromEntries(Object.keys(RC).map(r => [r, RC[r][k]])); NOMES = de('nome'); ICO = de('icone'); terra = null; exSel = 0; });
  let raiz = null, palco, janela, fog, svg, nosEl = [], fumos = [], abrindo = {}, fichas = {}, sel = null, exSel = 0, quadroId = 0, luzes = null, tile = null, relogio = 0;
  let andamento = null; // o que a tela está mostrando: null, 'mes', 'seguindo' ou 'cena'. Nada trava: só o botão do mês muda de nome
  const cam = { x: 0, y: 0, z: 1 }; let mira = null, viagem = null, solta = false; // câmera, destino, o tempo da viagem, e se o jogador arrastou o mapa neste mês
  const est = () => JOGO.estado;

  /* ---------- Estradas ---------- */
  const estrada = (a, b) => D.ESTRADAS.findIndex(e => (e[0] === a && e[1] === b) || (e[0] === b && e[1] === a));
  const svgEl = (t, at) => { const e = document.createElementNS('http://www.w3.org/2000/svg', t); for (const k in at) e.setAttribute(k, at[k]); return e; };

  /* ---------- Bandeiras: o mastro da arte fica parado, o pano ondula em tiras, cada uma com sua fase ---------- */
  const TIRAS = 9;
  function pano(src) { const im = `url(${src})`; return h('span', { class: 'pano' }, h('b', { style: { backgroundImage: im } }), Array.from({ length: TIRAS }, (_, k) => h('i', { style: { backgroundImage: im, '--k': k } }))); }

  /* A carta do fim aparece aos pedaços: um recorte macio por lugar livre, e outro para a ponte, se houver. Um lugar pode ter desenho próprio (NOS[i].pedaco) */
  function pedaco(x, y, rx, ry, cls) { const e = h('span', { class: `pedaco ${cls || ''}`, style: { left: x - rx + 'px', top: y - ry + 'px', width: 2 * rx + 'px', height: 2 * ry + 'px' } }, h('i', { style: { backgroundImage: `url(${UI.arte(MP.imagem)})`, backgroundSize: `${MW}px ${MH}px`, backgroundPosition: `${rx - x}px ${ry - y}px` } })); return e; }
  let peds = [], pedPonte = null;
  function pedacos() {
    peds = D.NOS.map((n, i) => { if (!i) return null; const e = pedaco(n.centro[0] / 100 * MW, n.centro[1] / 100 * MH, n.area[0] / 100 * MW * 1.62, n.area[1] / 100 * MH * 1.66); const q = n.pedaco; if (q) { e.firstChild.style.cssText = `background:url(${UI.arte(q.arte)}) ${q.x - parseFloat(e.style.left)}px ${q.y - parseFloat(e.style.top)}px / ${q.largura}px ${q.altura}px no-repeat`; } return e; });
    const pt = (D.MECANICA.ponte || {}).pedaco; pedPonte = pt ? pedaco(...pt, 'ponte') : null; return peds.concat(pedPonte).filter(Boolean);
  }
  /* Miniatura para a montagem final: a carta do começo que vai ganhando cor */
  function miniatura() {
    const cx = h('div', { class: 'mini-mapa', style: { aspectRatio: `${MW} / ${MH}` } }, h('img', { src: UI.arte(MP.antes), alt: MP.alt || '' })); D.NOS.forEach((n, i) => { const w = n.area[0] * 3.3, a = n.area[1] * 3.4, x = n.centro[0] - w / 2, y = n.centro[1] - a / 2; cx.append(h('span', { class: 'pedaco', 'data-p': i, style: { left: x + '%', top: y + '%', width: w + '%', height: a + '%' } }, h('i', { style: n.pedaco ? { backgroundImage: `url(${UI.arte(n.pedaco.arte)})`, backgroundSize: '100% 100%' } : { backgroundImage: `url(${UI.arte(MP.imagem)})`, backgroundSize: `${10000 / w}% ${10000 / a}%`, backgroundPosition: `${x / (100 - w) * 100}% ${y / (100 - a) * 100}%` } }))); }); return cx;
  }
  const acender = (cx, i) => cx.querySelector(`[data-p="${i}"]`).classList.add('ver');

  function criarPalco() {
    palco = h('div', { class: 'palco', style: { width: MW + 'px', height: MH + 'px' } });
    palco.append(h('img', { class: 'pergaminho', src: UI.arte(MP.antes), alt: '', draggable: 'false' }), ...pedacos());
    svg = svgEl('svg', { viewBox: `0 0 ${MW} ${MH}`, class: 'riscos', width: MW, height: MH });
    const g = svgEl('g', { class: 'estradas' }); svg.append(g); D.ESTRADAS.forEach((e, i) => g.append(svgEl('path', { d: e[2], class: 'est-luz', 'data-e': i }), svgEl('path', { d: e[2], class: 'est', id: 'est' + i, 'data-e': i })));
    fog = h('canvas', { class: 'nevoa', width: NW, height: NH }); palco.append(fog, h('img', { class: 'pergaminho', src: UI.arte(MP.sombra), alt: '', draggable: 'false' }), svg);
    const geo = r => palco.append(h('span', { class: `geo ${r.cls || ''}`, style: { left: r.x + '%', top: r.y + '%', fontSize: Math.max(15, r.tam * 1.15) + 'px', '--giro': (r.giro || 0) + 'deg' } }, r.texto)); MP.rotulos.forEach(geo);
    const rotas = svgEl('svg', { viewBox: `0 0 ${MW} ${MH}`, class: 'riscos rotas', width: MW, height: MH }); palco.append(rotas); svg.rotas = rotas;
    const fumaca = UI.arte(D.AMBIENTE.fumaca); fumos = D.NOS.map(n => { const f = h('img', { class: 'fumaca', src: fumaca, alt: '', draggable: 'false', style: { left: n.centro[0] + '%', top: n.centro[1] + n.area[1] * 0.88 + '%', width: n.area[0] * 1.92 + '%' } }); palco.append(f); return f; }); // fica abaixo de todas as placas
    nosEl = D.NOS.map((n, i) => { // a área clicável segue o desenho; placa e bandeira ficam presas ao ponto do rótulo
      const [rx, ry] = [n.area[0] / 100 * MW, n.area[1] / 100 * MH], [cx, cy] = [n.centro[0] / 100 * MW, n.centro[1] / 100 * MH], p = P(i);
      const b = h('button', { type: 'button', class: `no no-${n.tipo}`, 'data-no': i, 'aria-label': n.nome, style: { left: cx + 'px', top: cy + 'px', width: 2 * rx + 'px', height: 2 * ry + 'px' }, onclick: () => tocarNo(i) }, h('span', { class: 'anel' }),
        h('span', { class: 'marca-n', style: { left: p.x - cx + rx + 'px', top: p.y + n.rotulo - cy + ry + 'px' } }, h('span', { class: 'lugar-pano' }), h('span', { class: 'placa k-placa' }, h('img', { class: 'casa-n', alt: '', draggable: 'false' }), n.nome), h('span', { class: 'sinais' }, h('em', { class: 'alc' }), h('em', { class: 'risco' }))));
      UI.dica(b, () => dicaNo(i)); palco.append(b); return b;
    });
    // terras vizinhas: selo de cera e aviso; o que não vai virar campanha recebe só o nome
    MP.vizinhas.forEach(b => { const r = D.MUNDO.regioes[b.id]; if (!r) return geo({ texto: b.nome, x: b.x, y: b.y, giro: b.giro, tam: 27, cls: 'sombra' }); palco.append(UI.dica(h('button', { type: 'button', class: 'fechada', 'data-fechada': b.id, style: { left: b.x + '%', top: b.y + '%' }, onclick: () => SOM.tocar('erro-golpe', 0.4) }, h('span', { class: 'k-selo' }), h('b', {}, b.nome), h('small', {}, D.MUNDO.fechada)), dicaHTML(b.nome, r.texto, null, D.MUNDO.fechada))); });
    janela = h('div', { class: 'janela' }, palco); return janela;
  }
  function dicaNo(i) {
    const c = est(), n = D.NOS[i], v = C.visao(c, i), meu = c.nos[i].dono === 0; if (i === 0) return dicaHTML(n.nome, D.txt('capitalDica'));
    const r = Object.entries(n.renda).map(([k, x]) => `+${x} ${NOMES[k]}${k === 'graca' ? ' a cada 3 meses' : '/mês'}`).join(', ');
    return dicaHTML(n.nome, `${D.TIPOS_NO[n.tipo]}${n.casa ? `, casa ${D.CASAS[n.casa].nome}` : ''}. ${meu ? n.livre ? D.txt('livreDica') : D.txt('deMeu') : c.nos[i].jaTomado ? 'Perdemos para uma incursão.' : n.estado || D.txt('deInimigo')}`, [[meu ? 'Rende' : 'Renda ao tomar', r || 'nenhuma']], meu ? '' : v ? 'Clique para ver a guarnição.' : 'Longe demais: os batedores só veem lugares vizinhos.');
  }

  /* ---------- Sombra do inimigo: escurece a terra ocupada e recua a cada conquista ---------- */
  function criarTile() { // nuvem de fuligem que se repete
    const t = document.createElement('canvas'); t.width = t.height = 256; const x = t.getContext('2d'); let s = 77; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 64; i++) { const px = r() * 256, py = r() * 256, rr = 20 + r() * 50, c = ['24,12,26', '58,22,20', '96,40,26'][i % 3]; for (const dx of [-256, 0, 256]) for (const dy of [-256, 0, 256]) { const g = x.createRadialGradient(px + dx, py + dy, 0, px + dx, py + dy, rr); g.addColorStop(0, `rgba(${c},.2)`); g.addColorStop(1, `rgba(${c},0)`); x.fillStyle = g; x.fillRect(px + dx - rr, py + dy - rr, rr * 2, rr * 2); } } return t;
  }
  const livreNaTela = i => est().nos[i].dono === 0 && !est().fila.some(f => f.k === 'pagina' && f.no === i && !f.revelada); // o lugar só muda de cor depois da página do futuro
  /* A casa que mora ali no futuro, se a página dela já abriu */
  const larDe = i => { const k = D.NOS[i].casaDepois, a = k && D.CASAS[k].aguarda; return k && livreNaTela(i) && !(a && !est().cartasUsadas.includes(a)) ? k : null; };
  const luzDe = i => (livreNaTela(i) ? Math.max(170, D.NOS[i].area[0] / 100 * MW * 1.75) : 0); let terra = null, noite = 0;
  function desenharNevoa(t) {
    const x = fog.getContext('2d'), k = NW / MW, w = NW, a = NH; tile = tile || criarTile(); if (!terra) { terra = new Path2D(); MP.terra.forEach(d => terra.addPath(new Path2D(d))); }
    const livres = est().nos.filter(s => s.dono === 0).length / D.NOS.length, alvo = 0.24 - 0.12 * livres, q = UI.reduzido() ? 1 : 0.05; if (!luzes) { luzes = D.NOS.map((_, i) => luzDe(i)); noite = alvo; } noite += (alvo - noite) * q;
    x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, w, a); x.setTransform(k, 0, 0, k, 0, 0); x.fillStyle = `rgba(34,16,34,${noite})`; x.fill(terra); if (C.inverno(C.dataDe(est()))) { x.fillStyle = 'rgba(226,234,250,.30)'; x.fill(terra); } x.setTransform(1, 0, 0, 1, 0, 0);
    x.globalCompositeOperation = 'source-atop'; x.setTransform(1.1, 0, 0, 0.75, (t / 70) % 282 - 282, (t / 260) % 192 - 192); x.fillStyle = x.createPattern(tile, 'repeat'); x.globalAlpha = 0.42; x.fillRect(0, 0, 1200, 1200); x.globalAlpha = 1; x.setTransform(1, 0, 0, 1, 0, 0);
    x.globalCompositeOperation = 'destination-out'; D.NOS.forEach((n, i) => { const ab = abrindo[i]; if (ab) { const z = Math.min(1, (performance.now() - ab) / 1200); luzes[i] = luzDe(i) * (1 - Math.pow(1 - z, 3)); if (z >= 1) delete abrindo[i]; } else luzes[i] += (luzDe(i) - luzes[i]) * q; const r = luzes[i] * k; if (r < 2) return; const px = n.centro[0] / 100 * w, py = n.centro[1] / 100 * a, g = x.createRadialGradient(px, py, r * 0.45, px, py, r); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(px - r, py - r, r * 2, r * 2); });
    x.globalCompositeOperation = 'source-over'; D.NOS.forEach((n, i) => { if (!n.chefe || est().nos[i].dono === 0) return; const px = n.centro[0] / 100 * w, py = n.centro[1] / 100 * a, r = (i === D.FINAL ? 190 : 150) * k, g = x.createRadialGradient(px, py, 0, px, py, r), f = 0.22 + 0.1 * Math.sin(t / 620 + i); const cor = n.brilho || '255,84,30'; g.addColorStop(0, `rgba(${cor},${f})`); g.addColorStop(1, `rgba(${cor},0)`); x.fillStyle = g; x.fillRect(px - r, py - r, r * 2, r * 2); });
  }
  let ultimo = 0;
  function laco(t) {
    quadroId = requestAnimationFrame(laco); if (document.hidden) return; relogio = t;
    if (mira) { // 320 ms pelo relógio, em qualquer máquina
      if (!viagem || viagem.para !== mira) viagem = { para: mira, de: { x: cam.x, y: cam.y, z: cam.z }, t0: mira.inicio ?? t, ms: mira.ms || 320 }; const q = UI.reduzido() ? 1 : Math.max(0, Math.min(1, (performance.now() - viagem.t0) / viagem.ms)), k = viagem.para.reto ? q : 1 - Math.pow(1 - q, 3), a = viagem.de; cam.x = a.x + (mira.x - a.x) * k; cam.y = a.y + (mira.y - a.y) * k; cam.z = a.z + (mira.z - a.z) * k; if (q >= 1) mira = viagem = null; aplicar();
    }
    ORDENS.quadro(t);
    if (!UI.topo() && t - ultimo > (UI.reduzido() ? 400 : andamento ? 150 : 45)) { ultimo = t; desenharNevoa(UI.reduzido() ? 0 : t); }
  }

  /* ---------- HUD ---------- */
  let hudRec, hudDia, hudExs, hudObj, hudNo, hudAv, hudLado;
  function criarHud() {
    hudRec = h('ul', { class: 'recursos k-recursos' }); hudDia = h('div', { class: 'dia' }); hudExs = h('div', { class: 'exercitos' }); hudObj = h('div', { class: 'objetivo-cx k-painel' }); hudNo = h('div', { class: 'no-cx k-painel' }); hudAv = h('div', { class: 'avancos' }); hudLado = h('nav', { class: 'atalhos', 'aria-label': 'Telas' });
    const topo = h('header', { class: 'barra k-hud cantos' }, hudRec, h('span', { class: 'k-espaco' }), hudDia, h('div', { class: 'menu' },
      botao({ icone: 'livro', cls: 'redondo', rotulo: 'Diário', dica: 'O que aconteceu na campanha. Atalho: J', acao: () => TELAS.diario() }),
      botao({ icone: 'ajuda', cls: 'redondo', rotulo: 'Ajuda', dica: 'Como tudo funciona. Atalho: H', acao: () => TELAS.ajuda() }),
      botao({ icone: 'engrenagem', cls: 'redondo', rotulo: 'Menu', dica: 'Salvar, carregar e ajustes. Atalho: Esc', acao: () => TELAS.menu() })));
    return [topo, h('aside', { class: 'esq' }, hudExs, hudLado), h('aside', { class: 'dir' }, hudObj, hudNo, hudAv)];
  }
  /* O que entrou ou saiu aparece por dois segundos junto do próprio contador, venha de onde vier */
  let visto = null; const mudou = {};
  function variou(k, v) { if (!visto || visto.c !== est()) visto = { c: est() }; const d = visto[k] === undefined ? 0 : v - visto[k], agora = performance.now(); visto[k] = v; if (d) { const m = mudou[k]; mudou[k] = { d: d + (m && agora - m.t0 < 700 ? m.d : 0), t0: agora }; } const m = mudou[k]; return m && m.d && agora - m.t0 < 2200 ? h('em', { class: `variou ${m.d < 0 ? 'menos' : ''}`, style: { animationDelay: `-${Math.round(agora - m.t0)}ms` } }, sinal(m.d)) : null; }
  function recurso(id, icone, v, extra, dica) { return h('li', {}, UI.dica(h('button', { type: 'button', class: `k-recurso rec-${id}` }, ic(icone), h('b', { 'data-v': id }, num(v)), h('small', { class: 'ganho' }, extra), variou(id, v)), dica)); }
  /* As faixas de moral e o que cada uma faz, direto das regras */
  const faixas = () => D.REGRAS.faixasMoral || [{ id: 'abatida', nome: 'Abatida', ate: 24, recr: -20, comb: -1 }, { id: 'firme', nome: 'Firme', ate: 74, recr: 0, comb: 0 }, { id: 'inspirada', nome: 'Inspirada', ate: 100, recr: 15, comb: 1 }];
  const efeitosDaFaixa = f => [f.ouro ? `${sinal(f.ouro)}% de Ouro` : null, f.recr ? `${sinal(f.recr)}% de recrutas` : null, f.comb ? `${sinal(f.comb)} em batalha` : null].filter(Boolean);
  function pintarHud(leve) { // leve: durante a marcha, só contadores, data e cartões; as previsões, que simulam batalhas, esperam a chegada
    const c = est(), r = C.renda(c), f = C.faixaMoral(c), par = C.marchaParada(c), tab = l => l.map(x => [x[0], '+' + x[1]]);
    hudRec.replaceChildren(
      recurso('ouro', 'ouro', c.ouro, `+${num(r.ouro)} por mês`, dicaHTML('Ouro', 'Paga tropas e obras.', tab(r.itens.ouro).concat([['<b>Por mês</b>', `<b>+${r.ouro}</b>`]]), 'Tropas não cobram manutenção.')),
      recurso('material', 'materiais', c.material, `+${num(r.material)} por mês`, dicaHTML('Material', `Pedra e madeira para as obras de ${D.NOS[0].nome}.`, tab(r.itens.material).concat([['<b>Por mês</b>', `<b>+${r.material}</b>`]]))),
      recurso('graca', RC.graca.icone, c.graca, RC.graca.nome, dicaHTML(RC.graca.nome, `${RC.graca.dica} Próxima leva em ${C.meses(D.REGRAS.gracaDias - c.contaGraca)}.`, tab(r.itens.graca).concat([['<b>A cada 3 meses</b>', `<b>+${r.graca}</b>`]]))),
      h('li', {}, UI.dica(h('button', { type: 'button', class: 'k-recurso rec-moral' }, ic('moral'), h('b', { 'data-v': 'moral' }, num(c.moral)), h('small', { class: f.id === 'abatida' ? 'perda' : f.id === 'inspirada' ? 'ganho' : '' }, efeitosDaFaixa(f)[0] ? `${f.nome}: ${efeitosDaFaixa(f)[0]}` : f.nome), variou('moral', c.moral)),
        dicaHTML('Moral', `Sobe com vitórias, cai com derrotas e lugares perdidos. Volta aos poucos para 50. ${par.perda ? `<b class="perda">Marcha parada há ${C.meses(par.dias)}: −${par.perda} por mês.</b>` : `Sem tomar um lugar em ${C.meses(par.falta + 1)}, começa a cair.`}<span class="faixas-m">${faixas().map((q, i, l) => `<span class="fx ${q.id} ${f.id === q.id ? 'at' : ''}"><b>${q.nome}</b><i>${i ? l[i - 1].ate + 1 : 0} a ${q.ate}</i>${efeitosDaFaixa(q).join('<br>') || 'sem efeito'}</span>`).join('')}</span>`, null, 'Moral 0 por 3 meses seguidos encerra a campanha.'))));
    const dt = C.dataDe(c), im = C.infoMes(dt), q = C.mesesAteLeva(c); raiz.classList.toggle('inverno', C.inverno(dt)); hudDia.replaceChildren(h('b', {}, im.nome), h('span', { class: 'pinos' }, D.CALENDARIO.meses.map((m, i) => h('i', { class: `${i + 1 < dt.mes ? 'foi' : i + 1 === dt.mes ? 'hoje' : ''} ${m.leva ? 'leva' : ''}` }))), h('small', {}, `Ano de ${dt.ano}`));
    UI.dica(hudDia, dicaHTML(C.nomeData(dt), im.texto, [['Estação', im.estacao], ['Próxima leva em', C.meses(q)], ['Meses de marcha', num(c.dia)]]));
    pintarExercitos(); if (leve === true) return; pintarObjetivo(); pintarNo(); pintarAvancos(); ORDENS.pintar();
    const nav = (id, icone, texto, acao, dica, selo) => { const b = botao({ id, icone, texto, cls: 'atalho largo', dica, dicaTitulo: texto, acao }); if (selo) b.append(h('em', { class: 'selo' }, selo)); return b; };
    const temRec = Object.keys(c.reserva).some(t => c.reserva[t] > 0 && c.ouro >= D.UNIDADES[t].ouro), podeObra = !c.obra && Object.keys(D.EDIFICIOS).some(e => !D.EDIFICIOS[e].inicial && !C.motivoObra(c, e)), podeBen = c.bencaoDia !== c.dia && c.graca >= 2;
    const selos = JSON.stringify([est().exercitos.length, podeObra, c.obra && c.obra.dias, temRec, c.decreto && C.decretoAtivo(c).dias, Object.keys(D.DECRETOS).some(k => !C.motivoDecreto(c, k)), podeBen]); if (hudLado.selos !== selos) { hudLado.selos = selos; hudLado.replaceChildren(nav('cidadela', 'castelo', D.txt('cidadela'), () => TELAS.cidadela(), 'Obras e adjacências. Atalho: C', podeObra ? '!' : c.obra ? c.obra.dias + 'm' : ''), nav('recrutar', 'recrutas', 'Recrutar', () => TELAS.recrutar(), 'Reserva da leva. Atalho: R', temRec ? '!' : ''), nav('exercitos', 'exercito', 'Exércitos', () => TELAS.exercitos(), 'Esquadrões, generais e transferências. Atalho: E'), nav('decretos', 'pergaminho', 'Decretos', () => TELAS.decretos(), 'Uma ordem por vez, por alguns meses. Atalho: D', C.decretoAtivo(c) ? C.decretoAtivo(c).dias + 'm' : Object.keys(D.DECRETOS).some(k => !C.motivoDecreto(c, k)) ? '!' : ''), nav('bencaos', 'coroa', D.txt('bencaosTitulo'), () => TELAS.bencaos(), D.txt('bencaosDica'), podeBen ? '!' : '')); apertar(); }
  }
  function pintarExercitos() {
    const c = est(), cards = c.exercitos.map((ex, i) => {
      const g = D.GENERAIS[ex.general], gs = c.generais[ex.general], vm = C.vigorMax(c, ex.general), dest = ex.rota[ex.rota.length - 1];
      const st = ORDENS.situacao(i), acoes = ORDENS.acoesDoCartao(i);
      const b = h('div', { class: `ex-card k-painel ${i === exSel ? 'sel' : ''}`, style: { '--cor': g.cor }, role: 'button', tabindex: '0', 'data-ex': i, ondblclick: () => centrar(ex.no), onclick: e => { if (!e.target.closest('.ex-acoes, .st')) ORDENS.focar(i, { toque: true }); }, onkeydown: e => { if (e.key === 'Enter' && e.target === e.currentTarget) ORDENS.focar(i, { toque: true }); } },
        h('div', { class: 'ex-ret' }, UI.moldura(UI.retratoGeneral(ex.general), 'aliado', null, g.nome), UI.dica(h('em', {}, gs.nivel), dicaHTML(`Nível ${gs.nivel}`, `+${gs.nivel - 1} de Ataque e Defesa para o exército.`, [['Experiência', gs.nivel < D.NIVEIS.max ? `${num(gs.xp)} de ${num(D.NIVEIS.xp[gs.nivel])}` : 'nível máximo'], ['Vagas de esquadrão', C.vagas(c, ex.general)]]))),
        h('div', { class: 'ex-inf' }, h('b', {}, g.nome.split(' ')[0], h('small', {}, `Exército ${i ? 'II' : 'I'}`)), UI.dica(UI.barra(gs.vigor, vm, 'vigor'), dicaHTML('Vigor', 'Paga os poderes do general em batalha.', [['Recupera por mês', '+5'], [D.txt('noForteVigor'), 'recupera tudo']]))), st,
        h('div', { class: 'ex-tropas' }, ex.esq.map(e => UI.dica(UI.contado(e[0], e[1]), () => UI.fichaUnidade(e[0]))), c.comboios.filter(k => k.ex === i).map(k => UI.dica(UI.contado(k.tipo, '+' + k.n, 'indo'), dicaHTML('Reforço a caminho', `${plural(k.n, D.UNIDADES[k.tipo].um, D.UNIDADES[k.tipo].nome)} em ${C.meses(k.dias)}.`)))), acoes);
      return b;
    });
    if (cards.length < 2 && Object.values(D.ATOS).some(a => (a.aoVencer || {}).segundo)) cards.push(UI.dica(h('div', { class: 'ex-card vazio k-painel' }, h('small', {}, D.txt('segundoBloqueado'))), dicaHTML('Segundo exército', D.txt('segundoDica'))));
    hudExs.replaceChildren(...cards); apertar();
  }
  /* A coluna da esquerda nunca passa do pé da janela: aperta um passo de cada vez até caber */
  function apertar() { const e = hudExs.parentElement; if (!e) return; e.classList.remove('aperta1', 'aperta2'); if (innerWidth < 900 || innerHeight <= 520) return; for (const k of ['aperta1', 'aperta2']) { if (hudLado.offsetTop + hudLado.offsetHeight <= e.clientHeight - 4 && hudExs.offsetTop + hudExs.offsetHeight <= hudLado.offsetTop) return; e.classList.add(k); } }
  /* ---------- Incursões: quando chega e como a luta deve acabar ---------- */
  const contas = {};
  function simular(p) { const c = est(), cfg = C.cfgBatalha(c, Object.assign({ semente: 700 + c.dia }, p)), k = JSON.stringify([p.tipo, p.no, cfg.lados]); return contas[k] || (contas[k] = BATALHA.simular(cfg, 12)); }
  /* A base contra ela, com quem estiver lá no dia; e cada exército, se for ao encontro */
  function previsaoDa(x) {
    const c = est(), casa = c.exercitos.findIndex(e => e.no === 0 && e.esq.length), l = [{ nome: `Defesa de ${D.NOS[0].nome}`, sim: simular({ tipo: 'capital', no: 0, ex: casa < 0 ? null : casa, inc: x.id }) }];
    c.exercitos.forEach((e, i) => { if (e.esq.length && !c.generais[e.general].ferido) l.push({ nome: `${D.GENERAIS[e.general].nome.split(' ')[0]} contra ela`, sim: simular({ tipo: 'incursao', no: x.no, ex: i, inc: x.id }), ex: i }); }); return l;
  }
  const previsaoEl = l => l.map(q => { const f = forca(q.sim); return UI.dica(h('p', { class: `previsao ${f[1]}` }, h('small', {}, q.nome), h('b', {}, f[0])), dicaHTML('Estimativa dos batedores', '12 batalhas simuladas com as tropas de hoje.', [['Vitórias', `${Math.round(q.sim.vitoria * 12)} de 12`], ['Perdas típicas', q.sim.vitoria ? `${Math.round(q.sim.perdaMin * 100)} a ${Math.round(q.sim.perdaMax * 100)}%` : 'totais']])); });
  function pintarAmeaca() {
    const c = est(), x = c.incursoes.filter(q => q.esq.length).map(q => [C.etaIncursao(c, q), q]).sort((a, b) => a[0] - b[0])[0]; if (!x) return hudObj.querySelectorAll('.ameaca').forEach(e => e.remove());
    const f = forca(previsaoDa(x[1])[0].sim); hudObj.append(UI.dica(h('button', { type: 'button', class: 'ameaca ' + f[1], onclick: () => { selecionar(x[1].no); centrar(x[1].no); } }, ic('cerco'), h('span', {}, `Incursão chega em ${C.meses(x[0])}. `, h('b', {}, `Defesa: ${f[0].toLowerCase()}`))), dicaHTML('Incursão a caminho', `Está em ${D.NOS[x[1].no].nome} e vai a ${D.NOS[0].nome}. Dá para interceptá-la com um exército, ou esperar com tropa na guarnição.`)));
  }
  function pintarObjetivo() { const c = est(), o = C.objetivo(c); hudObj.className = 'objetivo-cx k-painel' + (o.perigo ? ' perigo' : ''); hudObj.replaceChildren(h('p', { class: 'k-sub' }, o.perigo ? 'Perigo' : 'Próximo objetivo'), h('button', { type: 'button', class: 'objetivo', onclick: () => { if (o.no !== undefined) { selecionar(o.no); centrar(o.no); } } }, ic(o.perigo ? 'medo' : 'objetivo'), h('span', {}, o.texto))); if (!o.perigo || c.incursoes.length) pintarAmeaca(); }
  function forca(sim) { return sim.vitoria >= 0.95 && sim.perdaMed < 0.12 ? ['Fácil', 'bom'] : sim.vitoria >= 0.9 && sim.perdaMed < 0.35 ? ['Favorável', 'bom'] : sim.vitoria >= 0.7 ? ['Custosa', 'medio'] : sim.vitoria >= 0.35 ? ['Arriscada', 'ruim'] : ['Quase perdida', 'ruim']; }
  function pintarNo() {
    hudNo.replaceChildren(); hudNo.classList.toggle('ver', sel !== null); if (sel === null) { hudNo.append(h('p', { class: 'vazio-no' }, 'Escolha um lugar no mapa para ver quem o ocupa e dar a ordem.')); return; }
    const c = est(), i = sel, n = D.NOS[i], s = c.nos[i], v = C.visao(c, i), ex = c.exercitos[exSel] || c.exercitos[0], meu = s.dono === 0, inc = c.incursoes.filter(x => x.no === i), lar = i ? larDe(i) : n.casa;
    const cx = h('div', { class: 'no-ficha' }), itens = [];
    itens.push(h('header', { class: `no-topo ${meu ? 'nosso' : 'deles'} ${lar ? '' : 'sem-casa'}`, style: { backgroundImage: `url(${lar ? UI.casa(lar, 'castelo') : UI.fundoDe(i)})` } }, h('i', { class: 'veuzinho' }), lar && UI.casa(lar, 'emblema') ? h('img', { class: 'no-emb', src: UI.casa(lar, 'emblema'), alt: `Casa ${D.CASAS[lar].nome}` }) : n.marco ? h('img', { class: 'no-marco', src: UI.arte('map/' + n.marco), alt: '' }) : null, h('div', {}, h('h3', { class: 'k-titulo' }, n.nome), h('small', {}, `${lar ? `Casa ${D.CASAS[lar].nome}` : n.tipoNome || D.TIPOS_NO[n.tipo]}, ${n.livre && meu ? 'cidade livre' : D.txt(meu ? 'noMeu' : 'noInimigo')}`)), botao({ id: 'fechar-lugar', icone: 'cancelar', cls: 'redondo mini-t', rotulo: 'Fechar', acao: () => selecionar(null) })), h('p', { class: 'fala' }, n.texto));
    if (!meu) {
      if (!s.tropa.length) itens.push(h('p', { class: 'nota' }, 'Abandonado pela incursão. Basta chegar para retomar.'));
      else if (!v) itens.push(h('p', { class: 'nota' }, 'Os batedores ainda não chegam perto. Tome um lugar vizinho para ver a guarnição.'));
      else itens.push(h('div', { class: 'guarn' }, s.tropa.map(e => UI.dica(h('span', { class: 'tropa-n' }, UI.contado(e[0], v === 2 ? e[1] : C.faixaCurta(e[1])), h('small', {}, D.UNIDADES[e[0]][e[1] === 1 ? 'um' : 'nome'])), () => (v === 2 ? '' : `<p>Os batedores contam ${C.faixaNumero(e[1])}.</p>`) + UI.fichaUnidade(e[0])))));
      const cm = C.comandante(c, i); if (cm) itens.push(UI.dica(h('p', { class: 'comando' }, UI.retrato(cm.tipo, 'redondo'), h('span', {}, h('b', {}, cm.nome), h('small', {}, `${cm.passiva}: ${cm.texto}`))), dicaHTML(cm.nome, `Comanda a guarnição. ${cm.texto}`, null, 'O efeito acaba se o comandante cair.')));
      const fu = C.furia(i), fa = fu + C.dif(c).ataque; if (fa && v) itens.push(UI.dica(h('p', { class: 'furia' }, ic('demonio'), `${D.txt('furia')}: +${fa} de Ataque${fu ? `, +${fu} de Defesa` : ''}`), dicaHTML(D.txt('furia'), D.txt('furiaDica'), [['Dificuldade ' + C.dif(c).nome, `+${C.dif(c).ataque} de Ataque`]].concat(fu ? [['Região', `+${fu} de Ataque e Defesa`]] : []))));
      const sq = s.jaTomado ? [] : Object.entries(n.saque), rd = Object.entries(n.renda);
      if (sq.length || rd.length) itens.push(h('ul', { class: 'ganhos' }, sq.length ? h('li', {}, h('small', {}, 'Saque'), sq.map(([k, x]) => h('span', {}, ic(ICO[k]), `${num(x)} de ${NOMES[k]}`))) : null, rd.length ? h('li', {}, h('small', {}, 'Renda'), rd.map(([k, x]) => h('span', {}, ic(ICO[k]), `+${x} de ${NOMES[k]} ${k === 'graca' ? 'a cada 3 meses' : 'por mês'}`))) : null, n.recruta ? h('li', {}, h('small', {}, 'Além disso'), 'recrutas se juntam aqui na hora') : null, (l => l.length ? h('li', {}, h('small', {}, 'Além disso'), l.join(' e ')) : null)([n.chefe && i !== D.FINAL && D.CONSELHOS[n.chefe] ? 'conselho' : '', n.chefe && ((D.ATOS[n.chefe] || {}).aoVencer || {}).segundo ? 'segundo exército' : ''].filter(Boolean))));
    } else {
      const rd = Object.entries(n.renda || {}); if (rd.length) itens.push(h('ul', { class: 'ganhos' }, h('li', {}, h('small', {}, 'Rende'), rd.map(([k, x]) => h('span', {}, ic(ICO[k]), `+${x} de ${NOMES[k]} ${k === 'graca' ? 'a cada 3 meses' : 'por mês'}`)))));
      if (i === 0) { const df = C.defensoresCapital(c); itens.push(h('p', { class: 'k-sub' }, `Guarnição de ${n.nome}`), h('div', { class: 'guarn' }, df.map(e => UI.dica(h('span', { class: 'tropa-n' }, UI.contado(e[0], e[1]), h('small', {}, e[2].origem === 'milicia' ? 'Milícia' : D.UNIDADES[e[0]].nome)), () => UI.fichaUnidade(e[0]))))); }
    }
    const cst = meu && livreNaTela(i) ? (D.COSTUME_DO_LUGAR || {})[i] : null; if (cst) { const m = cst.se && Object.keys(cst.se).find(k => C.temMarca(c, k)); itens.push(h('p', { class: 'costume' }, m ? cst.se[m] : cst.texto || cst)); }
    inc.forEach(x => itens.splice(1, 0, h('div', { class: 'guarn inc' }, h('p', { class: 'k-sub' }, `Incursão: chega a ${D.NOS[0].nome} em ${C.meses(C.etaIncursao(c, x))}`), x.esq.map(e => UI.dica(h('span', { class: 'tropa-n' }, UI.contado(e[0], e[1]), h('small', {}, D.UNIDADES[e[0]].nome)), () => UI.fichaUnidade(e[0])))), ...(x.esq.length ? previsaoEl(previsaoDa(x)) : [])));
    const mot = C.motivoMarchar(c, ex, i), luta = !meu && s.tropa.length > 0, dias = mot ? 0 : C.diasPara(c, ex, i); let prev = null;
    if (luta && v && !mot) { const sim = BATALHA.simular(C.cfgHipotetica(c, exSel, i), 12), f = forca(sim); prev = UI.dica(h('p', { class: `previsao ${f[1]}` }, h('small', {}, `Para ${D.GENERAIS[ex.general].nome.split(' ')[0]}`), h('b', {}, f[0])), dicaHTML('Estimativa dos batedores', '12 batalhas simuladas com as mesmas regras do combate e o exército como está agora.', v === 2 ? [['Vitórias', `${Math.round(sim.vitoria * 12)} de 12`], ['Perdas típicas', sim.vitoria ? `${Math.round(sim.perdaMin * 100)} a ${Math.round(sim.perdaMax * 100)}%` : 'totais']] : [])); }
    const alvoC = i === D.FINAL && !meu && C.comMecanica('cerco'), mc = alvoC ? C.motivoCavar(c) : null, ck = D.MECANICA.cerco, vl = c.cerco ? c.cerco.valas : 0, sitia = alvoC && (vl || !mc);
    if (sitia) itens.splice(1, 1, UI.dica(h('div', { class: 'cerco-cx' }, h('p', { class: 'k-sub' }, `Cerco: vala ${vl} de ${ck.maximo}`), h('span', { class: 'valas' }, Array.from({ length: ck.maximo }, (_, k) => h('i', { class: k < vl ? 'foi' : '' }))), h('p', { class: 'nota' }, vl < ck.maximo ? `Cada vala: guarnição −${Math.round(C.perdaDaVala(c) * 100)}%, moral ${sinal(C.moralDaVala(c))}` : D.txt('cercoPronto'))), dicaHTML('O cerco', D.CERCO.dica)));
    cx.append(...itens.filter(Boolean)); const pe = h('div', { class: 'no-acoes' });
    if (sitia) pe.append(botao({ id: 'cavar', icone: 'oficina', texto: D.CERCO.botao.split(' ')[0], extra: h('span', { class: 'longo', style: { marginLeft: '-3px' } }, D.CERCO.botao.split(' ').slice(1).join(' ')), rotulo: D.CERCO.botao, cls: ORDENS.cavando() ? 'sel' : '', motivo: ORDENS.cavando() ? null : mc, dicaTitulo: D.CERCO.botao, dica: `Uma ordem, como marchar: vale quando o mês encerrar. Cada vala elimina ${Math.round(C.perdaDaVala(c) * 100)}% do efetivo inicial de cada unidade, arredondando para cima. Resta ao menos um por unidade. O rei fica ileso. Moral ${sinal(C.moralDaVala(c))}.`, som: 'pedra-arremesso', acao: () => ORDENS.cavar() }));
    if (i === 0) pe.append(botao({ icone: 'castelo', texto: `Abrir ${D.NOS[0].nome}`, cls: ex.no === 0 ? 'forte' : '', acao: () => TELAS.cidadela() }));
    hudNo.append(...[cx, prev, pe].filter(Boolean)); UI.avisarMais(hudNo, hudNo);
    if (prev && D.UNICAS && ex.esq.some(e => D.UNICAS[e[0]])) { const vez = prev, a = exSel; setTimeout(() => { if (!vez.isConnected || sel !== i || exSel !== a) return; const p = TELAS.perigoDasUnicas(C.cfgHipotetica(c, a, i)); if (p) vez.after(p); }, 120); } // a conta leva até 110 ms: vem depois da ficha
  }
  /* Dois botões passam o tempo, e mais nada: encerrar o mês, ou seguir até algo pedir decisão */
  function pintarAvancos() {
    const seg = andamento === 'seguindo', oc = andamento ? [] : ORDENS.ociosos(), nomes = oc.map(i => D.GENERAIS[est().exercitos[i].general].nome.split(' ')[0]), falta = oc.length ? `${nomes.join(' e ')} ${oc.length > 1 ? 'estão' : 'está'} sem ordens` : '', manda = ORDENS.temRascunho();
    const dia = botao({ id: 'dia', icone: 'calendario', texto: 'Encerrar o mês', cls: `av grande largo ${manda || seg ? '' : 'forte'}`, dica: dicaHTML('', 'Os exércitos cumprem as ordens, as obras andam, a renda entra. Atalho: Espaço.', null, falta ? falta + '.' : andamento ? 'Apertar durante a marcha pula a animação.' : null), dicaTitulo: 'Encerrar o mês', acao: () => JOGO.acoes.avancar() }); dia.addEventListener('click', e => { if (e.detail > 1) { e.stopImmediatePropagation(); e.preventDefault(); } }, true); // clique duplo é um clique só
    const k = [andamento, falta, manda].join(); if (hudAv.chave === k) return; hudAv.chave = k;
    hudAv.replaceChildren(h('button', { type: 'button', class: `falta ${falta ? 'ver' : ''}`, tabindex: falta ? null : '-1', onclick: () => ORDENS.proximo() }, falta), dia, botao({ id: 'ate', icone: seg ? 'esperar' : 'proximo', texto: seg ? 'Parar' : 'Seguir', extra: h('span', { class: 'longo', style: { marginLeft: '-3px' } }, seg ? 'neste mês' : 'até algo acontecer'), rotulo: seg ? 'Parar neste mês' : 'Seguir até algo acontecer', cls: `av largo ${seg ? 'forte' : ''}`, dica: 'Passa os meses um atrás do outro. Para em batalha, carta, chegada, incursão perto, lugar tomado ou perdido. Obra, reforço e leva só avisam. Atalho: Enter', dicaTitulo: 'Seguir', acao: () => JOGO.acoes.avancarAte() }));
  }

  /* ---------- Marcadores e fichas ---------- */
  function pintarNos() {
    const c = est(), obj = C.objetivo(c).no; c.nos.forEach((s, i) => {
      const n = D.NOS[i], e = nosEl[i], meu = livreNaTela(i), viz = !meu && C.viz(c, i).some(v => c.nos[v].dono === 0), lp = e.querySelector('.lugar-pano'), casa = i ? larDe(i) : null, bras = e.querySelector('.casa-n'), bd = UI.arte(meu ? n.livre ? D.AMBIENTE.estandarteLivre : D.AMBIENTE.estandarte : D.AMBIENTE.estandarteInimigo);
      if (peds[i]) peds[i].classList.toggle('ver', meu); bras.classList.toggle('ver', !!casa); if (casa && !bras.src) bras.src = UI.casa(casa, 'emblema'); // o brasão de quem mora ali no futuro
      if (lp.dataset.src !== bd) { lp.dataset.src = bd; lp.replaceChildren(pano(bd)); }
      e.classList.toggle('meu', meu); e.classList.toggle('breu', !meu); fumos[i].classList.toggle('ver', !meu && !n.semFumaca); e.classList.toggle('viz', viz); e.classList.toggle('longe', !meu && !viz); e.classList.toggle('sel', sel === i); e.classList.toggle('obj', obj === i && !meu); e.classList.toggle('chefe', !!n.chefe);
    });
    pesarRiscos(); const pt = C.ponteAberta(c); if (pedPonte) pedPonte.classList.toggle('ver', pt);
    D.ESTRADAS.forEach((e, i) => svg.querySelectorAll(`[data-e="${i}"]`).forEach(p => { const a = c.nos[e[0]].dono === 0, b = c.nos[e[1]].dono === 0; p.classList.toggle('livre', a && b); p.classList.toggle('frente', a !== b); p.classList.toggle('partida', !pt && C.naPonte(e[0], e[1])); }));
    pintarRotas(); pintarAlcance();
  }
  /* Rotas: a de cada exército na cor do general, a incursão em vermelho, o rascunho tracejado. Dois no mesmo caminho andam lado a lado */
  function pintarRotas() {
    const c = est(), g = svg.rotas; g.replaceChildren(); const risca = (de, rota, cls, cor, lado) => { let a = de; rota.forEach(b => { const k = estrada(a, b); if (k >= 0) { const d = svg.querySelector('#est' + k).getAttribute('d'), v = D.ESTRADAS[k][0] === a ? '' : 'volta', at = { transform: lado ? `translate(${lado} ${lado})` : 'translate(0 0)', style: cor ? `--rota:${cor}` : '' }; g.append(svgEl('path', Object.assign({ d, class: `rota-f ${cls}` }, at)), svgEl('path', Object.assign({ d, class: `rota ${cls} ${v}` }, at))); } a = b; }); };
    c.incursoes.forEach(x => risca(x.no, C.rotaIncursao(c, x), 'r-breu')); const r = ORDENS.rascunho();
    c.exercitos.forEach((x, i) => { if (r && r.rota && i === exSel) return; risca(x.no, x.rota, 'r-vig' + (i === exSel ? ' at' : ''), D.GENERAIS[x.general].cor, i ? 5 : 0); }); if (r && r.rota) risca(c.exercitos[exSel].no, r.rota, 'r-vig r-rasc at', D.GENERAIS[c.exercitos[exSel].general].cor, 0);
    palco.querySelectorAll('.bandeirola').forEach(e => e.remove()); c.exercitos.forEach((x, i) => { const f = x.rota[x.rota.length - 1]; if (f === undefined) return; const p = P(f); palco.append(h('i', { class: 'bandeirola', style: { left: p.x + (i ? 26 : -26) + 'px', top: p.y - 6 + 'px', '--cor': D.GENERAIS[x.general].cor } }, ic('bandeira'))); });
  }
  /* Quantos meses até cada lugar, para o exército em foco: o custo da marcha fica escrito no mapa */
  function pintarAlcance() {
    const c = est(), ex = c.exercitos[exSel] || c.exercitos[0]; nosEl.forEach((e, i) => { const a = e.querySelector('.alc'), n = ex.no === i || !ex.esq.length ? null : C.diasPara(c, ex, i); a.classList.toggle('ver', !!n); if (n) a.replaceChildren(...h('b', {}, ic('bota'), String(n + c.generais[ex.general].ferido)).childNodes); });
  }
  /* Selo de risco nas bandeiras vizinhas: a mesma previsão do painel, uma por vez para não travar a tela */
  const RISCO = { bom: ['baixo', 'Risco baixo'], medio: ['medio', 'Risco médio'], ruim: ['alto', 'Risco alto'] }, pesos = {}; let filaRisco = 0;
  function pesarRiscos() {
    clearTimeout(filaRisco); const c = est(), ex = c.exercitos[exSel] || c.exercitos[0], alvos = c.nos.map((s, i) => i).filter(i => c.nos[i].dono === 1 && c.nos[i].tropa.length && C.viz(c, i).some(v => c.nos[v].dono === 0));
    nosEl.forEach((e, i) => { if (!alvos.includes(i)) e.querySelector('.risco').className = 'risco'; });
    const um = () => { const i = alvos.shift(); if (i === undefined || !raiz || !raiz.isConnected) return; const cfg = C.cfgHipotetica(c, exSel, i), k = JSON.stringify([i, cfg.lados]), f = pesos[k] || (pesos[k] = forca(BATALHA.simular(cfg, 12))), r = RISCO[f[1]], e = nosEl[i].querySelector('.risco'); e.className = 'risco ' + r[0]; e.textContent = r[1]; filaRisco = setTimeout(um, 30); };
    if (!c.generais[ex.general].ferido) filaRisco = setTimeout(um, 120);
  }
  /* A bandeira nova sobe pela haste */
  function hastear(i) { const p = nosEl[i].querySelector('.lugar-pano'); p.classList.remove('sobe'); void p.offsetWidth; p.classList.add('sobe'); nosEl[i].classList.add('clarao'); setTimeout(() => { p.classList.remove('sobe'); nosEl[i].classList.remove('clarao'); }, 2200); }
  /* Um lugar volta a ser nosso: a cor se espalha a partir dele, a bandeira troca, a renda sobe */
  async function libertar(i, retomado) {
    if (!raiz || !raiz.isConnected) return; UI.calar(); const r = Object.entries(D.NOS[i].renda || {}); centrar(i); await pausa(380); if (!raiz.isConnected) return;
    if (luzes) { luzes[i] = 0; abrindo[i] = performance.now(); } pintarNos(); hastear(i); SOM.tocar('fanfarra', 0.6); flutuar(i, retomado ? 'Retomado' : D.NOS[i].livre ? 'Cidade livre' : 'Libertado', 'bom');
    if (r.length) { await pausa(520); if (raiz.isConnected) flutuar(i, r.map(([k, x]) => `+${x} ${NOMES[k]}${k === 'graca' ? ' a cada 3 meses' : ' por mês'}`).join(', '), 'ouro', 30); } await pausa(820);
  }
  /* Começo da campanha: a região inteira por um instante, depois a câmera desce até a capital. Um clique pula. */
  function panorama() {
    if (!raiz || !raiz.isConnected || UI.reduzido()) return Promise.resolve(); const W = janela.clientWidth, H = janela.clientHeight, z0 = Math.min(W / MW, H / MH), a = { z: z0, x: (W - MW * z0) / 2, y: (H - MH * z0) / 2 }; centrar(0, true, limites().cheia); const b = { x: cam.x, y: cam.y, z: cam.z }; mira = null; Object.assign(cam, a); aplicar(); raiz.classList.add('panorama');
    return new Promise(ok => { const t0 = performance.now(), minha = raiz; let fora = false; const fim = () => { if (fora) return; fora = true; removeEventListener('pointerdown', fim, true); removeEventListener('keydown', fim, true); if (minha.isConnected) { Object.assign(cam, b); aplicar(); minha.classList.remove('panorama'); } ok(); }; addEventListener('pointerdown', fim, true); addEventListener('keydown', fim, true);
      const passo = t => { if (fora) return; if (!minha.isConnected) return fim(); const q = Math.max(0, Math.min(1, (t - t0 - 1500) / 1200)), k = q < 0.5 ? 4 * q * q * q : 1 - Math.pow(-2 * q + 2, 3) / 2, z = a.z * Math.pow(b.z / a.z, k), f = b.z === a.z ? k : (z - a.z) / (b.z - a.z); cam.z = z; cam.x = a.x + (b.x - a.x) * f; cam.y = a.y + (b.y - a.y) * f; aplicar(); if (q < 1) requestAnimationFrame(passo); else fim(); }; requestAnimationFrame(passo); });
  }
  function lugar(tipo, i, no) { // onde a ficha fica em relação ao lugar
    const a = D.NOS[no].area, ct = D.NOS[no].centro, n = { x: ct[0] / 100 * MW, y: ct[1] / 100 * MH }, juntos = tipo === 'ex' && i === 1 && est().exercitos[0].no === no, dx = a[0] / 100 * MW * 0.62, dy = a[1] / 100 * MH * 0.62; return { x: n.x + (tipo === 'inc' ? -dx : juntos ? dx * 0.15 : dx), y: n.y + dy + (juntos ? 12 : 0) };
  }
  const poe = (f, x, y) => { f.x = x; f.y = y; f.el.style.left = x + 'px'; f.el.style.top = y + 'px'; };
  function pintarFichas() {
    const c = est(), vivas = new Set(); const faz = (k, img, cls, no, tipo, i) => {
      vivas.add(k); let f = fichas[k]; if (!f) { const e = h('div', { class: `ficha ${cls}` }, h('span', { class: 'med' }, img), h('b', { class: 'eti k-num' })); if (tipo === 'inc') e.addEventListener('click', () => tocarNo(est().incursoes.find(x => 'inc' + x.id === k).no)); else { e.dataset.ex = i; ORDENS.pegavel(e, i); } f = fichas[k] = { el: e }; palco.append(e); }
      const p = lugar(tipo, i, no); if (!f.andando) poe(f, p.x, p.y); return f;
    };
    c.exercitos.forEach((x, i) => { const g = D.GENERAIS[x.general], f = faz('ex' + i, UI.moldura(UI.retratoGeneral(x.general), 'aliado', null, g.nome), 'f-vig', x.no, 'ex', i); f.el.querySelector('.eti').textContent = i ? 'II' : 'I'; f.el.classList.toggle('sel', i === exSel); f.el.style.setProperty('--cor', g.cor); f.el.classList.toggle('ferido', c.generais[x.general].ferido > 0); f.el.classList.toggle('acampado', !!x.acampado); UI.dica(f.el, () => dicaHTML(g.nome, `Exército ${i ? 'II' : 'I'}, em ${D.NOS[est().exercitos[i].no].nome}.`, est().exercitos[i].esq.map(e => [D.UNIDADES[e[0]].nome, num(e[1])]))); });
    c.incursoes.filter(x => x.esq.length).forEach(x => { const m = x.esq.slice().sort((a, b) => b[1] * D.UNIDADES[b[0]].ouro - a[1] * D.UNIDADES[a[0]].ouro)[0], f = faz('inc' + x.id, UI.retrato(m[0], 'redondo'), 'f-breu', x.no, 'inc', 0), d = C.etaIncursao(c, x); f.el.querySelector('.eti').textContent = C.meses(d); UI.dica(f.el, dicaHTML(D.txt('incursao'), D.txt('incursaoDica', { dias: C.meses(d) }), x.esq.map(e => [D.UNIDADES[e[0]].nome, num(e[1])]), 'Clique para ver a previsão. Um exército nosso no lugar dela a intercepta.')); });
    for (const k in fichas) if (!vivas.has(k)) { fichas[k].el.remove(); delete fichas[k]; }
  }
  /* ---------- A marcha ----------
     Todas as peças de um mês andam juntas e chegam juntas. Numa viagem de vários meses ninguém freia no meio: só acelera na saída e só freia na chegada. */
  const RAMPA = 0.25; let ritmo = 0;
  /* Quanto do caminho já foi andado no instante q (0 a 1) */
  const perfil = (q, sai, chega) => { const a = sai ? RAMPA : 0, b = chega ? RAMPA : 0, v = 1 / (1 - a / 2 - b / 2); if (q < a) return v * q * q / (2 * a); if (q > 1 - b) { const z = 1 - q; return 1 - v * z * z / (2 * b); } return v * (q - a / 2); };
  /* O traçado de um mês, a partir de onde a peça está: entra na estrada pelo ponto mais perto e só encosta ao lado do lugar na parada final */
  function tracado(k, trilha, tipo, i, continua) {
    const f = fichas[k], fim = lugar(tipo, i, trilha[trilha.length - 1]); let pts = [];
    for (let j = 0; j < trilha.length - 1; j++) { const e = estrada(trilha[j], trilha[j + 1]), p = svg.querySelector('#est' + e); if (!p) continue; const L = p.getTotalLength(), n = Math.max(6, Math.round(L / 14)), inv = D.ESTRADAS[e][0] !== trilha[j]; for (let q = 0; q <= n; q++) { const z = p.getPointAtLength(L * (inv ? n - q : q) / n); pts.push([z.x, z.y]); } }
    const perto = (x, y, l) => l.reduce((m, p, q) => { const d = Math.hypot(p[0] - x, p[1] - y); return d < m[0] ? [d, q] : m; }, [1e9, 0])[1], meio = Math.ceil(pts.length / 2);
    if (pts.length) { pts = pts.slice(perto(f.x, f.y, pts.slice(0, meio))); if (!continua) { const m = Math.floor(pts.length / 2); pts = pts.slice(0, m + perto(fim.x, fim.y, pts.slice(m)) + 1); } }
    pts.unshift([f.x, f.y]); if (!continua || pts.length < 2) pts.push([fim.x, fim.y]); const ac = [0]; for (let j = 1; j < pts.length; j++) ac.push(ac[j - 1] + Math.hypot(pts[j][0] - pts[j - 1][0], pts[j][1] - pts[j - 1][1])); return { f, pts, ac, L: ac[ac.length - 1] || 1 };
  }
  /* l: [{ k, trilha, tipo, i, vinha, continua }] */
  function andar(l) {
    l = l.filter(m => fichas[m.k]); if (!l.length) return Promise.resolve(); if (!ritmo) { const c = [...svg.querySelectorAll('.est')].map(p => p.getTotalLength()); ritmo = c.reduce((a, b) => a + b, 0) / Math.max(1, c.length) / 560; }
    l.forEach(m => { Object.assign(m, tracado(m.k, m.trilha, m.tipo, m.i, m.continua)); m.f.andando = true; m.f.el.classList.add('anda'); m.j = 1; }); const T = UI.reduzido() ? 1 : Math.max(480, Math.min(720, Math.max(...l.map(m => m.L / ritmo * (m.vinha || m.continua ? 1 : 1.15)))));
    return new Promise(ok => { let quadro; const concluir = () => { cancelAnimationFrame(quadro); passo(); };
      const ini = performance.now(), passo = () => { // o relógio, e não o quadro, manda: aba em segundo plano termina na hora
      const q = pulando || document.hidden ? 1 : Math.min(1, (performance.now() - ini) / T); let vivos = false;
      for (const m of l) { const d = m.L * perfil(q, !m.vinha, !m.continua); while (m.j < m.pts.length - 1 && m.ac[m.j] < d) m.j++; const u = Math.min(1, (d - m.ac[m.j - 1]) / (m.ac[m.j] - m.ac[m.j - 1] || 1)), a = m.pts[m.j - 1], b = m.pts[m.j]; vivos = vivos || m.f.el.isConnected; poe(m.f, a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u); m.f.el.style.setProperty('--pulo', UI.reduzido() ? '0px' : (-Math.abs(Math.sin(performance.now() / 95)) * 5).toFixed(1) + 'px'); }
      if (q < 1 && vivos) { quadro = requestAnimationFrame(passo); return; }
      pausas.delete(concluir); l.forEach(m => { m.f.andando = !!m.continua; if (!m.continua) { m.f.el.classList.remove('anda'); m.f.el.style.setProperty('--pulo', '0px'); } }); ok();
    }; pausas.add(concluir); if (document.hidden || pulando) passo(); else quadro = requestAnimationFrame(passo); });
  }
  /* Pausa que o jogador pode pular */
  let pulando = false; const pausas = new Set(), pausa = ms => pulando || !ms || UI.reduzido() ? Promise.resolve() : new Promise(ok => { const f = () => { clearTimeout(t); pausas.delete(f); ok(); }, t = setTimeout(f, ms); pausas.add(f); });
  const pular = () => { pulando = true; [...pausas].forEach(f => f()); };
  function tocarNo(i) { if (ORDENS.tocou(i)) return; if (i === 0 && sel === 0) return TELAS.cidadela(); SOM.tocar('selecionar', 0.5); selecionar(i); ORDENS.rascunhar(i); GUIA.evento('no', i); }
  function selecionar(i) { if (i === null) ORDENS.largar(); sel = i; raiz.classList.toggle('tem-sel', i !== null); pintarNo(); pintarNos(); medirRotulos(); if (i !== null) requestAnimationFrame(() => { if (sel !== i || !raiz.isConnected) return; if (foraDoMeio(i, 0.86)) centrar(i); }); }
  /* O lugar está fora da parte central da área livre? Só então a câmera anda */
  function foraDoMeio(i, parte) { const f = livre(), c = mira || cam, p = P(i), x = c.x + p.x * c.z, y = c.y + p.y * c.z, mx = (f.r - f.l) * (1 - parte) / 2, my = (f.b - f.t) * (1 - parte) / 2; return x < f.l + mx || x > f.r - mx || y < f.t + my || y > f.b - my; }

  /* ---------- Câmera: arrastar, roda, pinça ---------- */
  function livre() { // parte da janela que o HUD deixa à mostra
    const W = janela.clientWidth, H = janela.clientHeight, q = s => raiz.querySelector(s).getBoundingClientRect(), t = q('.barra').bottom, largo = getComputedStyle(raiz).getPropertyValue('--trilhos').trim() !== '0'; if (largo) return { l: q('.esq').right, t, r: sel === null ? W : q('.dir').left, b: H }; // sem lugar escolhido, a coluna da direita fica recolhida
    return { l: 0, t, r: W, b: Math.max(t + 120, q('.dir').top) };
  }
  function limites() { const f = livre(), w = f.r - f.l, a = f.b - f.t, toda = Math.min(w / MW, a / MH), cheia = Math.max(janela.clientWidth / MW, (janela.clientHeight - f.t) / MH); return { f, w, a, toda, cheia, max: Math.max(1.5, cheia * 1.9) }; }
  function prender(c, L) { const { f, w, a } = L || limites(), mw = MW * c.z, mh = MH * c.z; c.x = mw <= w ? f.l + (w - mw) / 2 : Math.min(f.l, Math.max(f.r - mw, c.x)); c.y = mh <= a ? f.t + (a - mh) / 2 : Math.min(f.t, Math.max(f.b - mh, c.y)); return c; }
  function aplicar() { const inv = Math.min(2.4, Math.pow(1 / cam.z, 0.86)); palco.style.transform = `translate(${cam.x}px,${cam.y}px) scale(${cam.z})`; palco.style.setProperty('--inv', inv.toFixed(3)); ajeitarRotulos(inv * cam.z); ORDENS.seguirCamera(); clearTimeout(folga); folga = setTimeout(abrirEspaco, UI.reduzido() ? 30 : 140); }
  /* Com o mapa parado: nome de rio ou estrada que cai em cima da placa de um lugar se apaga, e placa em cima de placa cede o menor tanto que resolve */
  let folga = 0, desceu = [];
  function abrirEspaco() {
    if (!raiz || !raiz.isConnected || raiz.classList.contains('panorama')) return; const cx = e => e.getBoundingClientRect(), toca = (a, b) => a.width && b.width && Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1, marcas = nosEl.map(e => e.querySelector('.marca-n'));
    marcas.forEach((m, i) => { if (desceu[i]) m.style.marginTop = m.style.marginLeft = ''; }); desceu = []; const partes = nosEl.map(e => [...e.querySelectorAll('.placa, .alc.ver, .risco:not([class$=risco])')].map(cx));
    const ordem = partes.map((p, i) => i).sort((a, b) => partes[a][0].top - partes[b][0].top); // de cima para baixo: quem está mais baixo cede
    ordem.forEach((i, k) => {
      const antes = ordem.slice(0, k).flatMap(j => partes[j]), vai = (x, y) => partes[i].map(r => new DOMRect(r.x + x, r.y + y, r.width, r.height)), livreEm = l => !l.some(b => antes.some(a => toca(a, b))); if (livreEm(partes[i])) return; let m = null;
      for (let y = 0; y <= 40; y += 2) for (let x = -84; x <= 84; x += 4) { const custo = y + Math.abs(x) * 0.7; if ((!m || custo < m.custo) && livreEm(vai(x, y))) m = { x, y, custo }; }
      if (m) { desceu[i] = m; marcas[i].style.marginTop = (m.y / cam.z).toFixed(1) + 'px'; marcas[i].style.marginLeft = (m.x / cam.z).toFixed(1) + 'px'; partes[i] = vai(m.x, m.y); }
    });
    const todas = partes.flat(), esc = Math.min(2.4, Math.pow(1 / cam.z, 0.86)) * cam.z; // o nome é inclinado: olha ponto a ponto da linha dele, e não a caixa em volta
    palco.querySelectorAll('.geo').forEach(g => { const r = cx(g), an = parseFloat(g.style.getPropertyValue('--giro')) * Math.PI / 180 || 0, L = g.offsetWidth * esc / 2, a = g.offsetHeight * esc * 0.36, x = r.left + r.width / 2, y = r.top + r.height / 2; g.classList.toggle('sumiu', [-1, -0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75, 1].some(k => { const px = x + Math.cos(an) * L * k, py = y + Math.sin(an) * L * k; return todas.some(p => p.width && px > p.left - 3 && px < p.right + 3 && py > p.top - a && py < p.bottom + a); })); });
  }
  /* Rótulo que ficaria cortado por um painel escorrega para a parte livre da tela, com a bandeira junto */
  let bordas = null, largs = [], deslocs = [];
  function medirRotulos() { largs = nosEl.map(e => e.querySelector('.placa').offsetWidth); const f = livre(); bordas = f.l > 0 ? { l: f.l + 6, r: f.r - 6 } : null; deslocs = []; aplicar(); }
  function ajeitarRotulos(esc) {
    nosEl.forEach((e, i) => { const x = cam.x + P(i).x * cam.z, m = (largs[i] || 0) * esc / 2; let d = 0; if (bordas && m) { const e1 = bordas.l - x + m, d1 = x + m - bordas.r; if (e1 > 0 && e1 < m * 1.35) d = e1; else if (d1 > 0 && d1 < m * 1.35) d = -d1; } if (deslocs[i] === d) return; deslocs[i] = d; e.querySelector('.marca-n').style.translate = d ? `${(d / cam.z).toFixed(1)}px` : ''; });
  }
  function zoom(z, px, py, seco) { const L = limites(); z = Math.min(L.max, Math.max(L.toda, z)); const o = mira || cam, c = prender({ z, x: px - (px - o.x) * z / o.z, y: py - (py - o.y) * z / o.z }, L); if (seco) { mira = null; Object.assign(cam, c); aplicar(); } else mira = c; }
  /* Leva o lugar para a parte livre da tela. Depois, enquanto couber: objetivo, vizinhos inimigos e a carta cobrindo a janela toda */
  function centrar(i, seco, z) {
    const L = limites(), f = L.f, k = z || (mira || cam).z, W = janela.clientWidth, H = janela.clientHeight, mw = MW * k, mh = MH * k, c = est(), inv = Math.min(2.4, Math.pow(1 / k, 0.86)) * k;
    const caixa = n => { const p = P(n), b = p.y + D.NOS[n].rotulo; return { x: [f.l - p.x * k + 88 * inv, f.r - p.x * k - 88 * inv], y: [f.t - Math.min(p.y, b) * k + (D.NOS[n].rotulo < 0 ? 78 : 24) * inv, f.b - Math.max(p.y, b) * k - 40 * inv] }; };
    const corta = (a, b) => { const r = [Math.max(a[0], b[0]), Math.min(a[1], b[1])]; return r[0] <= r[1] ? r : null; }, vis = [i, C.objetivo(c).no, ...C.viz(c, i).filter(v => c.nos[v].dono === 1), ...C.viz(c, i)].filter((v, q, l) => v !== undefined && l.indexOf(v) === q).map(caixa);
    const eixo = (e, borda, cheio, meio) => { let r = borda; const [este, ...outros] = vis.map(q => q[e]); for (const v of [este, cheio, ...outros]) { const n = corta(r, v); if (n) r = n; } return Math.max(r[0], Math.min(r[1], meio)); }, n = P(i);
    const x = mw <= L.w ? f.l + (L.w - mw) / 2 : eixo('x', [f.r - mw, f.l], [W - mw, 0], (f.l + f.r) / 2 - n.x * k), y = mh <= L.a ? f.t + (L.a - mh) / 2 : eixo('y', [f.b - mh, f.t], [H - mh, f.t], (f.t + f.b) / 2 - n.y * k), d = { z: k, x, y };
    // Um alvo atrás do painel lateral deve aceitar o primeiro clique mesmo com quadros atrasados.
    const alvoX = cam.x + n.x * cam.z, coberto = alvoX < f.l || alvoX > f.r;
    if (seco || coberto || UI.reduzido()) { mira = null; Object.assign(cam, d); aplicar(); } else mira = { ...d, inicio: performance.now() };
  }
  function medir(primeira) { if (!janela) return; const L = limites(); if (primeira) centrar(est().exercitos[exSel].no, true, L.cheia); else { mira = null; cam.z = Math.min(L.max, Math.max(L.toda, cam.z)); prender(cam, L); aplicar(); } }
  function gestos() {
    const pts = new Map(); let base = null, moveu = false;
    janela.addEventListener('pointerdown', e => { if (e.button || ORDENS.arrastando()) return; if (!pts.size) moveu = false; pts.set(e.pointerId, [e.clientX, e.clientY]); mira = null; base = guarda(); });
    const guarda = () => { const p = [...pts.values()]; return p.length < 2 ? { x: p[0][0], y: p[0][1], cx: cam.x, cy: cam.y } : { d: Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]), mx: (p[0][0] + p[1][0]) / 2, my: (p[0][1] + p[1][1]) / 2, cx: cam.x, cy: cam.y, z: cam.z }; };
    const anda = e => {
      if (!pts.has(e.pointerId) || !janela.isConnected) return; pts.set(e.pointerId, [e.clientX, e.clientY]); const p = [...pts.values()];
      if (p.length < 2) { const dx = p[0][0] - base.x, dy = p[0][1] - base.y; if (!moveu && Math.hypot(dx, dy) < 7) return; moveu = solta = true; janela.classList.add('pega'); UI.esconderDica(); Object.assign(cam, prender({ x: base.cx + dx, y: base.cy + dy, z: cam.z })); aplicar(); }
      else { moveu = true; const L = limites(), z = Math.min(L.max, Math.max(L.toda, base.z * Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]) / Math.max(1, base.d))), mx = (p[0][0] + p[1][0]) / 2, my = (p[0][1] + p[1][1]) / 2; Object.assign(cam, prender({ z, x: mx - (base.mx - base.cx) * z / base.z, y: my - (base.my - base.cy) * z / base.z }, L)); aplicar(); }
    };
    const larga = e => { if (!pts.delete(e.pointerId)) return; if (pts.size) base = guarda(); else janela.classList.remove('pega'); };
    addEventListener('pointermove', anda); addEventListener('pointerup', larga); addEventListener('pointercancel', larga);
    janela.addEventListener('click', e => { if (moveu) { e.stopPropagation(); e.preventDefault(); moveu = false; } }, true);
    janela.addEventListener('contextmenu', e => { e.preventDefault(); if (moveu) return; const f = e.target.closest('.ficha[data-ex]'), n = e.target.closest('.no'); if (f) ORDENS.direito('ex', +f.dataset.ex); else if (n) ORDENS.direito('no', +n.dataset.no); });
    janela.addEventListener('wheel', e => { e.preventDefault(); const r = janela.getBoundingClientRect(); zoom((mira || cam).z * Math.exp(-e.deltaY * (e.deltaMode ? 0.05 : 0.0016)), e.clientX - r.left, e.clientY - r.top, false); }, { passive: false });
    return () => { removeEventListener('pointermove', anda); removeEventListener('pointerup', larga); removeEventListener('pointercancel', larga); };
  }
  const passoZoom = f => { const L = limites(); zoom((mira || cam).z * f, (L.f.l + L.f.r) / 2, (L.f.t + L.f.b) / 2); };

  /* ---------- Vida da tela ---------- */
  function abrir() {
    cancelAnimationFrame(quadroId); fichas = {}; luzes = null; sel = null; mira = null; exSel = Math.min(exSel, est().exercitos.length - 1); andamento = null; ORDENS.zerar();
    const jan = criarPalco(); raiz = h('section', { class: 'mapa' }, jan, h('div', { class: 'vinheta' }), ...criarHud(), h('div', { class: 'zoom' }, botao({ texto: '+', cls: 'redondo mini-t', rotulo: 'Aproximar', dica: 'Também pela roda do mouse ou com dois dedos.', acao: () => passoZoom(1.35) }), botao({ texto: '−', cls: 'redondo mini-t', rotulo: 'Afastar', acao: () => passoZoom(1 / 1.35) }), botao({ icone: 'bussola', cls: 'redondo mini-t', rotulo: 'Ir ao exército', dica: 'Centra o mapa no exército selecionado. Atalho: o número dele duas vezes.', acao: () => centrar(est().exercitos[exSel].no) })));
    let soltar = () => {}; UI.tela('mapa', raiz, () => { cancelAnimationFrame(quadroId); soltar(); SOM.ambiente(null); }); atualizar(); medir(true); soltar = gestos(); if (C.objetivo(est()).no !== undefined && innerWidth > 1000 && est().dia > 1) selecionar(C.objetivo(est()).no); quadroId = requestAnimationFrame(laco); SOM.tema('musica-deserto'); SOM.ambiente('vento-deserto', 0.35);
  }
  function atualizar() { if (!raiz || !raiz.isConnected) return; pintarNos(); pintarFichas(); pintarHud(); medirRotulos(); }
  /* Diz o que está sendo mostrado. Não trava nada: painéis, seleção, câmera e ordens continuam valendo */
  function mostrar(v) { if (v && !andamento) solta = false; andamento = v || null; if (raiz && raiz.isConnected) { pintarAvancos(); raiz.classList.toggle('andando', !!v); } }
  function flutuar(no, texto, cls, desce) { const n = P(no), e = h('div', { class: `flutua ${cls || ''}`, style: { left: n.x + 'px', top: n.y - D.NOS[no].area[1] / 100 * MH * 0.6 + 'px', '--desce': (desce || 0) + 'px' } }, texto); palco.append(e); setTimeout(() => e.remove(), 1900); }
  /* Mostra o que aconteceu num mês. o.vinha: a coluna já vem andando do mês anterior; o.continua: segue no próximo */
  async function animar(ev, o) {
    if (!raiz || !raiz.isConnected) return; o = o || {}; pulando = false; const c = est(), vivo = () => est() === c && raiz.isConnected, dia = ev.find(e => e.t === 'dia'), de = x => ev.filter(e => e.t === x); pintarHud(true); if (dia && dia.ouro && !o.vinha) SOM.tocar('ouro', 0.25);
    // 1. todo mundo anda ao mesmo tempo, enquanto as notícias pequenas passam no alto
    const l = de('marcha').map(e => ({ k: 'ex' + e.ex, trilha: e.trilha, tipo: 'ex', i: e.ex })).concat(de('incursaoAnda').map(e => ({ k: 'inc' + e.id, trilha: [e.de, e.para], tipo: 'inc', i: 0 }))); noticias(ev, c);
    if (l.length) {
      l.forEach(m => { const x = m.tipo === 'ex' ? c.exercitos[m.i] : null; m.vinha = !!(o.vinha && fichas[m.k] && fichas[m.k].andando); m.continua = !!(o.continua && x && x.rota.length && !x.parado); }); pintarRotas(); if (de('marcha').length) SOM.tocar('cavalo-galope', o.vinha ? 0.18 : 0.35);
      const meu = l.find(m => m.k === 'ex' + exSel); if (meu && !solta && foraDoMeio(meu.trilha[meu.trilha.length - 1], 0.7)) { centrar(meu.trilha[meu.trilha.length - 1]); if (mira && o.continua) Object.assign(mira, { ms: 600, reto: true }); } await andar(l); if (!vivo()) return;
    } else await pausa(o.continua ? 160 : 250);
    // 2. o que muda o mapa, uma coisa por vez
    for (const e of ev) {
      if (!vivo()) return;
      if (e.t === 'incursao') { pintarFichas(); pintarNos(); SOM.tocar('trompa-batalha', 0.7); const x = c.incursoes.find(q => q.id === e.id); if (x) UI.aviso(`Uma incursão deixou ${D.NOS[x.origem].nome}. Chega em ${C.meses(e.dias)}.`, 'medo', 'mau'); }
      else if (e.t === 'perdido') { UI.aviso(`${D.NOS[e.no].nome} caiu. Moral ${sinal(e.moral)}.`, 'ruinas', 'mau'); pintarNos(); hastear(e.no); flutuar(e.no, 'Perdido', 'mau'); SOM.tocar('besta', 0.6); }
      else if (e.t === 'tomado') { if (c.fila.some(f => f.k === 'pagina' && f.no === e.no)) centrar(e.no); else await libertar(e.no, !e.primeiro); }
      else if (e.t === 'fala') TELAS.falar(e.quem, e.texto);
      else if (e.t === 'comboio') { SOM.tocar('besta', 0.6); raiz.classList.add('raio'); setTimeout(() => raiz && raiz.classList.remove('raio'), 700); UI.aviso(e.texto, 'voar', 'mau'); await pausa(500); }
      else if (e.t === 'ponte') { pintarNos(); UI.aviso(D.txt('ponteAberta'), 'bandeira', 'bom'); SOM.tocar('machado', 0.6); }
      else if (e.t === 'captura') UI.aviso(e.patrulha ? `${e.n} reféns da patrulha. Sua coluna mantém o efetivo.` : D.txt('capturaAviso', { n: e.n }), 'caveira', 'mau');
      else if (e.t === 'unica') { const x = D.UNICAS[e.id] || {}; UI.aviso(`${D.UNIDADES[e.id].nome} ${x.n > 1 ? 'se juntam' : 'se junta'} ${e.onde === 'guarnicao' ? `à guarnição de ${D.NOS[0].nome}: o exército não tem vaga` : 'ao exército'}.`, D.UNIDADES[e.id].icone, 'bom'); }
      else if (e.t === 'moralZero' && e.dias > 0) UI.aviso(D.txt('moralFim', { dias: C.meses(e.dias) }), 'medo', 'mau');
    }
    if (!o.continua) assentar();
  }
  /* Fim de uma sequência: cada peça encosta no seu lugar */
  function assentar() { Object.values(fichas).forEach(f => { f.andando = false; f.el.classList.remove('anda'); f.el.style.setProperty('--pulo', '0px'); }); pintarNos(); pintarFichas(); pintarHud(); }
  /* ---------- A faixa do mês: uma tira de pergaminho sob a data, com a frase do mês, a festa ou o boato ----------
     Passa sozinha e nunca segura a marcha. Um toque leva ao Diário. A frase de cada mês aparece uma vez por visita. */
  let faixaT = 0, faixaDesde = 0; const lidos = new Set();
  function faixa(titulo, texto, festa) {
    const agora = performance.now(); if (!festa && agora - faixaDesde < 2600) return; faixaDesde = agora; clearTimeout(faixaT); raiz.querySelectorAll('.faixa-mes').forEach(e => e.remove());
    const e = h('button', { type: 'button', class: `faixa-mes ${festa ? 'festa' : ''}`, onclick: () => { e.remove(); TELAS.diario(); } }, h('b', {}, titulo), h('i', {}, texto)); raiz.append(e); faixaT = setTimeout(() => { e.classList.add('sai'); setTimeout(() => e.remove(), 300); }, 4600 + Math.max(0, texto.length - 60) * 40);
  }
  /* Notícia que não pede decisão: passa no alto e a marcha segue */
  function noticias(ev, c) {
    const f = ev.find(e => e.t === 'festa'), r = ev.find(e => e.t === 'rumor' && !e.quem), im = C.infoMes(C.dataDe(c)), k = JOGOS.atual + im.nome; if (f) faixa(f.nome, f.texto, true); else if (r) faixa('Dizem por aí', r.texto); else if (im.texto && !lidos.has(k) && !ev.some(e => e.t === 'fala' || e.t === 'carta')) { lidos.add(k); faixa(C.nomeData(C.dataDe(c)), im.texto); }
    else if (!(c.dia % 3) && C.vozes && !ev.some(e => e.t === 'fala' || e.t === 'carta')) { const v = C.vozes(c); if (v.length) faixa('Ouvido na coluna', `“${v[(c.dia / 3) % Math.min(v.length, 12)]}”`); }
    for (const e of ev) {
      if (e.t === 'semVaga' && D.UNIDADES[e.tipo].unica && ev.some(q => q.t === 'unica' && q.id === e.tipo)) continue; /* o aviso da chegada já diz onde ela ficou */
      if (e.t === 'semVaga') UI.aviso(D.txt('semVaga', { n: plural(e.n, D.UNIDADES[e.tipo].um, D.UNIDADES[e.tipo].nome) }), 'portao', 'mau');
      else if (e.t === 'incursaoDesfeita') UI.aviso(`A incursão que esperava em ${D.NOS[e.no].nome} se desfez.`, 'bandeira', 'bom');
      else if (e.t === 'rumor' && e.quem) TELAS.falar(e.quem, e.texto);
      else if (e.t === 'obra') { UI.aviso(`${D.EDIFICIOS[e.id].nome}: ${e.melhoria ? 'melhoria concluída' : 'obra concluída'}.`, D.EDIFICIOS[e.id].icone, 'bom'); SOM.tocar('machado', 0.6); }
      else if (e.t === 'reforco') UI.aviso(`${plural(e.n, D.UNIDADES[e.tipo].um, D.UNIDADES[e.tipo].nome)} ${e.n === 1 ? 'chegou' : 'chegaram'} ao Exército ${e.ex ? 'II' : 'I'}.`, 'recrutas', 'bom');
      else if (e.t === 'recuperado') UI.aviso(`${D.GENERAIS[e.general].nome} volta ao comando.`, 'general', 'bom');
      else if (e.t === 'revelado') UI.aviso(`Guarnição revelada: ${D.NOS[e.no].nome}.`, 'espiar', 'bom');
      else if (e.t === 'unicaVolta') UI.aviso(`${D.UNIDADES[e.id].nome} voltou para ${D.NOS[0].nome} e espera na guarnição.`, 'recrutas', 'bom');
      else if (e.t === 'decretoFim') UI.aviso(`${D.DECRETOS[e.id].nome}: o decreto terminou.`, 'pergaminho');
      else if (e.t === 'parada') UI.aviso(D.txt('parada', { v: e.perda }), 'medo', 'mau');
      else if (e.t === 'leva') { const n = Object.values(e.novos).reduce((a, b) => a + b, 0), l = { dia: c.dia, ev: e }; UI.aviso(n ? `Chegou a leva: ${num(n)} recrutas esperam no pátio.` : 'A leva veio vazia.', 'recrutas', 'bom', n ? { rotulo: 'Ver', tempo: 7000, acao: () => { if (c.dia === l.dia && JOGO.estado === c) TELAS.leva(l.ev); else TELAS.recrutar(); } } : null); }
    }
  }
  addEventListener('resize', () => { if (raiz && raiz.isConnected) medir(); });

  window.MAPA = { miniatura, acender, libertar, panorama, abrir, atualizar, animar, assentar, mostrar, pular, selecionar, centrar, get selecionado() { return sel; }, get exercito() { return exSel; }, set exercito(v) { exSel = v; ORDENS.largar(); }, get andamento() { return andamento; }, ajustar: () => { if (!mira && janela) { prender(cam); aplicar(); } },
    /* para js/ui-ordens.js */
    P, livre, foraDoMeio, partes: () => ({ raiz, palco, janela, fichas }), lugarDaFicha: lugar, pintarHud, pintarNos, pintarRotas, pintarAvancos, pintarFichas, mover: (dx, dy) => { mira = null; Object.assign(cam, prender({ x: cam.x + dx, y: cam.y + dy, z: cam.z })); aplicar(); }, forca, get ativo() { return !!(raiz && raiz.isConnected); }, no: i => nosEl[i], camera: cam };
})();
