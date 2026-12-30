/* Mapa estratégico: carta pintada, estradas, poeira da horda, bandeiras, medalhões de exército, HUD. */
(function () {
  'use strict';
  const { h, ic, num, sinal, plural, botao, dicaHTML } = UI, D = DADOS, C = CAMPANHA, RC = D.RECURSOS, MP = D.MAPA, MW = MP.largura, MH = MP.altura, P = i => ({ x: D.NOS[i].x / 100 * MW, y: D.NOS[i].y / 100 * MH });
  const NW = 512, NH = Math.round(NW * MH / MW), NOMES = { ouro: RC.ouro.nome, material: RC.material.nome, graca: RC.graca.nome, moral: RC.moral.nome };
  let raiz = null, palco, janela, fog, svg, nosEl = [], fumos = [], abrindo = {}, fichas = {}, sel = null, exSel = 0, quadroId = 0, luzes = null, tile = null, ocupado = false, relogio = 0;
  const cam = { x: 0, y: 0, z: 1 }; let mira = null; // câmera e destino da câmera
  const est = () => JOGO.estado;

  /* ---------- Estradas ---------- */
  const estrada = (a, b) => D.ESTRADAS.findIndex(e => (e[0] === a && e[1] === b) || (e[0] === b && e[1] === a));
  const svgEl = (t, at) => { const e = document.createElementNS('http://www.w3.org/2000/svg', t); for (const k in at) e.setAttribute(k, at[k]); return e; };

  /* ---------- Bandeiras: o mastro da arte fica parado, o pano ondula em tiras, cada uma com sua fase ---------- */
  const TIRAS = 9;
  function pano(src) { const im = `url(${src})`; return h('span', { class: 'pano' }, h('b', { style: { backgroundImage: im } }), Array.from({ length: TIRAS }, (_, k) => h('i', { style: { backgroundImage: im, '--k': k } }))); }

  /* A carta de 1522 aparece aos pedaços: um recorte macio por lugar livre, e outro para a ponte de Hawkhar */
  const PONTE_XY = [830, 775, 92, 74];
  function pedaco(x, y, rx, ry, cls) { const e = h('span', { class: `pedaco ${cls || ''}`, style: { left: x - rx + 'px', top: y - ry + 'px', width: 2 * rx + 'px', height: 2 * ry + 'px' } }, h('i', { style: { backgroundImage: `url(${UI.arte(MP.imagem)})`, backgroundSize: `${MW}px ${MH}px`, backgroundPosition: `${rx - x}px ${ry - y}px` } })); return e; }
  let peds = [], pedPonte = null;
  function pedacos() {
    peds = D.NOS.map((n, i) => { if (!i) return null; const e = pedaco(n.centro[0] / 100 * MW, n.centro[1] / 100 * MH, n.area[0] / 100 * MW * 1.62, n.area[1] / 100 * MH * 1.66); if (n.chefe === 2) { e.firstChild.style.cssText = `background:url(${UI.arte('map/covil-vidro')}) ${585 - parseFloat(e.style.left)}px ${145 - parseFloat(e.style.top)}px / 245px 195px no-repeat`; } return e; });
    pedPonte = pedaco(...PONTE_XY, 'ponte'); return peds.filter(Boolean).concat(pedPonte);
  }
  /* Miniatura para a montagem final: a carta de 1455 que vai ganhando cor */
  function miniatura() {
    const cx = h('div', { class: 'mini-mapa', style: { aspectRatio: `${MW} / ${MH}` } }, h('img', { src: UI.arte(MP.antes), alt: 'As Stonelands, em 1455' })); D.NOS.forEach((n, i) => { const w = n.area[0] * 3.3, a = n.area[1] * 3.4, x = n.centro[0] - w / 2, y = n.centro[1] - a / 2; cx.append(h('span', { class: 'pedaco', 'data-p': i, style: { left: x + '%', top: y + '%', width: w + '%', height: a + '%' } }, h('i', { style: n.chefe === 2 ? { backgroundImage: `url(${UI.arte('map/covil-vidro')})`, backgroundSize: '100% 100%' } : { backgroundImage: `url(${UI.arte(MP.imagem)})`, backgroundSize: `${10000 / w}% ${10000 / a}%`, backgroundPosition: `${x / (100 - w) * 100}% ${y / (100 - a) * 100}%` } }))); }); return cx;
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
        h('span', { class: 'marca-n', style: { left: p.x - cx + rx + 'px', top: p.y + n.rotulo - cy + ry + 'px' } }, h('span', { class: 'lugar-pano' }), h('span', { class: 'placa k-placa' }, h('img', { class: 'casa-n', alt: '', draggable: 'false' }), n.nome), h('em', { class: 'risco' })));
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
  const livreNaTela = i => est().nos[i].dono === 0 && !est().fila.some(f => f.k === 'pagina' && f.no === i && !f.revelada); // o lugar só muda de cor depois da página de 1522
  /* A casa que mora ali em 1522, se a página dela já abriu */
  const larDe = i => { const k = D.NOS[i].casa1522, a = k && D.CASAS[k].aguarda; return k && livreNaTela(i) && !(a && !est().cartasUsadas.includes(a)) ? k : null; };
  const luzDe = i => (livreNaTela(i) ? Math.max(170, D.NOS[i].area[0] / 100 * MW * 1.75) : 0); let terra = null, noite = 0;
  function desenharNevoa(t) {
    const x = fog.getContext('2d'), k = NW / MW, w = NW, a = NH; tile = tile || criarTile(); if (!terra) { terra = new Path2D(); MP.terra.forEach(d => terra.addPath(new Path2D(d))); }
    const livres = est().nos.filter(s => s.dono === 0).length / D.NOS.length, alvo = 0.24 - 0.12 * livres, q = UI.reduzido() ? 1 : 0.05; if (!luzes) { luzes = D.NOS.map((_, i) => luzDe(i)); noite = alvo; } noite += (alvo - noite) * q;
    x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, w, a); x.setTransform(k, 0, 0, k, 0, 0); x.fillStyle = `rgba(34,16,34,${noite})`; x.fill(terra); if (C.inverno(C.dataDe(est()))) { x.fillStyle = 'rgba(226,234,250,.30)'; x.fill(terra); } x.setTransform(1, 0, 0, 1, 0, 0);
    x.globalCompositeOperation = 'source-atop'; x.setTransform(1.1, 0, 0, 0.75, (t / 70) % 282 - 282, (t / 260) % 192 - 192); x.fillStyle = x.createPattern(tile, 'repeat'); x.globalAlpha = 0.42; x.fillRect(0, 0, 1200, 1200); x.globalAlpha = 1; x.setTransform(1, 0, 0, 1, 0, 0);
    x.globalCompositeOperation = 'destination-out'; D.NOS.forEach((n, i) => { const ab = abrindo[i]; if (ab) { const z = Math.min(1, (performance.now() - ab) / 1200); luzes[i] = luzDe(i) * (1 - Math.pow(1 - z, 3)); if (z >= 1) delete abrindo[i]; } else luzes[i] += (luzDe(i) - luzes[i]) * q; const r = luzes[i] * k; if (r < 2) return; const px = n.centro[0] / 100 * w, py = n.centro[1] / 100 * a, g = x.createRadialGradient(px, py, r * 0.45, px, py, r); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(px - r, py - r, r * 2, r * 2); });
    x.globalCompositeOperation = 'source-over'; D.NOS.forEach((n, i) => { if (!n.chefe || est().nos[i].dono === 0) return; const px = n.centro[0] / 100 * w, py = n.centro[1] / 100 * a, r = (n.chefe === 3 ? 190 : 150) * k, g = x.createRadialGradient(px, py, 0, px, py, r), f = 0.22 + 0.1 * Math.sin(t / 620 + i); const cor = n.chefe === 2 ? '96,180,255' : '255,84,30'; g.addColorStop(0, `rgba(${cor},${f})`); g.addColorStop(1, `rgba(${cor},0)`); x.fillStyle = g; x.fillRect(px - r, py - r, r * 2, r * 2); });
  }
  let ultimo = 0;
  function laco(t) {
    quadroId = requestAnimationFrame(laco); if (document.hidden) return; relogio = t;
    if (mira) { const v = UI.reduzido() ? 1 : 0.14; cam.x += (mira.x - cam.x) * v; cam.y += (mira.y - cam.y) * v; cam.z += (mira.z - cam.z) * v; if (Math.abs(mira.x - cam.x) + Math.abs(mira.y - cam.y) < 0.6 && Math.abs(mira.z - cam.z) < 0.002) { Object.assign(cam, mira); mira = null; } aplicar(); }
    if (t - ultimo > (UI.reduzido() ? 400 : 45)) { ultimo = t; desenharNevoa(UI.reduzido() ? 0 : t); }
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
  function recurso(id, icone, v, extra, dica) { return h('li', {}, UI.dica(h('button', { type: 'button', class: `k-recurso rec-${id}` }, ic(icone), h('b', { 'data-v': id }, num(v)), h('small', { class: 'ganho' }, extra)), dica)); }
  function pintarHud() {
    const c = est(), r = C.renda(c), f = C.faixaMoral(c), par = C.marchaParada(c), tab = l => l.map(x => [x[0], '+' + x[1]]);
    hudRec.replaceChildren(
      recurso('ouro', 'ouro', c.ouro, `+${num(r.ouro)} por mês`, dicaHTML('Ouro', 'Paga tropas e obras.', tab(r.itens.ouro).concat([['<b>Por mês</b>', `<b>+${r.ouro}</b>`]]), 'Tropas não cobram manutenção.')),
      recurso('material', 'materiais', c.material, `+${num(r.material)} por mês`, dicaHTML('Material', 'Pedra e madeira para as obras de Hawkhar.', tab(r.itens.material).concat([['<b>Por mês</b>', `<b>+${r.material}</b>`]]))),
      recurso('graca', RC.graca.icone, c.graca, RC.graca.nome, dicaHTML(RC.graca.nome, `${RC.graca.dica} Próxima leva em ${C.meses(D.REGRAS.gracaDias - c.contaGraca)}.`, tab(r.itens.graca).concat([['<b>A cada 3 meses</b>', `<b>+${r.graca}</b>`]]))),
      h('li', {}, UI.dica(h('button', { type: 'button', class: 'k-recurso rec-moral' }, ic('moral'), h('b', { 'data-v': 'moral' }, num(c.moral)), h('small', { class: f.id === 'abatida' ? 'perda' : f.id === 'inspirada' ? 'ganho' : '' }, f.nome)),
        dicaHTML('Moral', `Sobe com vitórias, cai com derrotas e lugares perdidos. Volta aos poucos para 50. ${par.perda ? `<b class="perda">Marcha parada há ${C.meses(par.dias)}: −${par.perda} por mês.</b>` : `Sem tomar um lugar em ${C.meses(par.falta + 1)}, começa a cair.`}<span class="faixas-m">${[['abatida', 'Abatida', '0 a 24', 'recrutas −20%<br>combate −1'], ['firme', 'Firme', '25 a 74', 'sem efeito'], ['inspirada', 'Inspirada', '75 a 100', 'recrutas +15%<br>combate +1']].map(q => `<span class="fx ${q[0]} ${f.id === q[0] ? 'at' : ''}"><b>${q[1]}</b><i>${q[2]}</i>${q[3]}</span>`).join('')}</span>`, null, 'Moral 0 por 3 meses seguidos encerra a campanha.'))));
    const dt = C.dataDe(c), im = C.infoMes(dt), q = C.mesesAteLeva(c); raiz.classList.toggle('inverno', C.inverno(dt)); hudDia.replaceChildren(h('b', {}, im.nome), h('span', { class: 'pinos' }, D.CALENDARIO.meses.map((m, i) => h('i', { class: `${i + 1 < dt.mes ? 'foi' : i + 1 === dt.mes ? 'hoje' : ''} ${m.leva ? 'leva' : ''}` }))), h('small', {}, `Ano de ${dt.ano}`));
    UI.dica(hudDia, dicaHTML(C.nomeData(dt), im.texto, [['Estação', im.estacao], ['Próxima leva em', C.meses(q)], ['Meses de marcha', num(c.dia)]]));
    pintarExercitos(); pintarObjetivo(); pintarNo(); pintarAvancos();
    const nav = (id, icone, texto, acao, dica, selo) => { const b = botao({ id, icone, texto, cls: 'atalho largo', dica, motivo: ocupado ? 'O mês está passando.' : null, dicaTitulo: texto, acao }); if (selo) b.append(h('em', { class: 'selo' }, selo)); return b; };
    const temRec = Object.keys(c.reserva).some(t => c.reserva[t] > 0 && c.ouro >= D.UNIDADES[t].ouro), podeObra = !c.obra && Object.keys(D.EDIFICIOS).some(e => !D.EDIFICIOS[e].inicial && !C.motivoObra(c, e)), podeBen = c.bencaoDia !== c.dia && c.graca >= 2;
    hudLado.replaceChildren(nav('cidadela', 'castelo', D.txt('cidadela'), () => TELAS.cidadela(), 'Obras e adjacências. Atalho: C', podeObra ? '!' : c.obra ? c.obra.dias + 'm' : ''), nav('recrutar', 'recrutas', 'Recrutar', () => TELAS.recrutar(), 'Reserva da leva. Atalho: R', temRec ? '!' : ''), nav('exercitos', 'exercito', 'Exércitos', () => TELAS.exercitos(), 'Esquadrões, generais e transferências. Atalho: E'), nav('decretos', 'pergaminho', 'Decretos', () => TELAS.decretos(), 'Uma ordem por vez, por alguns meses. Atalho: D', C.decretoAtivo(c) ? C.decretoAtivo(c).dias + 'm' : Object.keys(D.DECRETOS).some(k => !C.motivoDecreto(c, k)) ? '!' : ''), nav('bencaos', 'coroa', D.txt('bencaosTitulo'), () => TELAS.bencaos(), D.txt('bencaosDica'), podeBen ? '!' : ''));
  }
  function pintarExercitos() {
    const c = est(), cards = c.exercitos.map((ex, i) => {
      const g = D.GENERAIS[ex.general], gs = c.generais[ex.general], vm = C.vigorMax(c, ex.general), dest = ex.rota[ex.rota.length - 1];
      const st = gs.ferido ? `Ferido: ${C.meses(gs.ferido)}` : ex.parado ? `Parado: ${C.meses(ex.parado)}` : dest !== undefined ? `Rumo a ${D.NOS[dest].nome}: ${C.meses(C.diasRota(c, ex))}` : `Em ${D.NOS[ex.no].nome}`;
      const b = h('div', { class: `ex-card k-painel ${i === exSel ? 'sel' : ''}`, style: { '--cor': g.cor }, role: 'button', tabindex: '0', 'data-ex': i, onclick: () => { exSel = i; SOM.tocar('selecionar', 0.5); centrar(ex.no); pintarHud(); }, onkeydown: e => { if (e.key === 'Enter') e.currentTarget.click(); } },
        h('div', { class: 'ex-ret' }, UI.moldura(UI.retratoGeneral(ex.general), 'aliado', null, g.nome), UI.dica(h('em', {}, gs.nivel), dicaHTML(`Nível ${gs.nivel}`, `+${gs.nivel - 1} de Ataque e Defesa para o exército.`, [['Experiência', gs.nivel < 6 ? `${num(gs.xp)} de ${num(D.NIVEIS.xp[gs.nivel])}` : 'nível máximo'], ['Vagas de esquadrão', C.vagas(c, ex.general)]]))),
        h('div', { class: 'ex-inf' }, h('b', {}, g.nome.split(' ')[0], h('small', {}, `Exército ${i ? 'II' : 'I'}`)), UI.dica(UI.barra(gs.vigor, vm, 'vigor'), dicaHTML('Vigor', 'Paga os poderes do general em batalha.', [['Recupera por mês', '+5'], [D.txt('noForteVigor'), 'recupera tudo']])), h('small', { class: 'st' }, st)),
        h('div', { class: 'ex-tropas' }, ex.esq.map(e => UI.dica(UI.contado(e[0], e[1]), () => UI.fichaUnidade(e[0]))), c.comboios.filter(k => k.ex === i).map(k => UI.dica(UI.contado(k.tipo, '+' + k.n, 'indo'), dicaHTML('Reforço a caminho', `${plural(k.n, D.UNIDADES[k.tipo].um, D.UNIDADES[k.tipo].nome)} em ${C.meses(k.dias)}.`)))));
      return b;
    });
    if (cards.length < 2) cards.push(UI.dica(h('div', { class: 'ex-card vazio k-painel' }, h('small', {}, D.txt('segundoBloqueado'))), dicaHTML('Segundo exército', D.txt('segundoDica'))));
    hudExs.replaceChildren(...cards);
  }
  function pintarObjetivo() { const c = est(), o = C.objetivo(c); hudObj.className = 'objetivo-cx k-painel' + (o.perigo ? ' perigo' : ''); hudObj.replaceChildren(h('p', { class: 'k-sub' }, o.perigo ? 'Perigo' : 'Próximo objetivo'), h('button', { type: 'button', class: 'objetivo', onclick: () => { if (o.no !== undefined) { selecionar(o.no); centrar(o.no); } } }, ic(o.perigo ? 'medo' : 'objetivo'), h('span', {}, o.texto))); }
  function forca(sim) { return sim.vitoria >= 0.95 && sim.perdaMed < 0.12 ? ['Fácil', 'bom'] : sim.vitoria >= 0.9 && sim.perdaMed < 0.35 ? ['Favorável', 'bom'] : sim.vitoria >= 0.7 ? ['Custosa', 'medio'] : sim.vitoria >= 0.35 ? ['Arriscada', 'ruim'] : ['Quase perdida', 'ruim']; }
  function pintarNo() {
    hudNo.replaceChildren(); hudNo.classList.toggle('ver', sel !== null); if (sel === null) { hudNo.append(h('p', { class: 'vazio-no' }, 'Escolha um lugar no mapa para ver quem o ocupa e marchar.')); return; }
    const c = est(), i = sel, n = D.NOS[i], s = c.nos[i], v = C.visao(c, i), ex = c.exercitos[exSel] || c.exercitos[0], meu = s.dono === 0, inc = c.incursoes.filter(x => x.no === i), lar = i ? larDe(i) : n.casa;
    const cx = h('div', { class: 'no-ficha' }), itens = [];
    itens.push(h('header', { class: `no-topo ${meu ? 'nosso' : 'deles'} ${lar ? '' : 'sem-casa'}`, style: { backgroundImage: `url(${lar ? UI.casa(lar, 'castelo') : UI.fundoDe(i)})` } }, h('i', { class: 'veuzinho' }), lar ? h('img', { class: 'no-emb', src: UI.casa(lar, 'emblema'), alt: `Casa ${D.CASAS[lar].nome}` }) : h('img', { class: 'no-marco', src: UI.arte('map/' + n.marco), alt: '' }), h('div', {}, h('h3', { class: 'k-titulo' }, n.nome), h('small', {}, `${lar ? `Casa ${D.CASAS[lar].nome}` : n.tipoNome || D.TIPOS_NO[n.tipo]}, ${n.livre && meu ? 'cidade livre' : D.txt(meu ? 'noMeu' : 'noInimigo')}`)), botao({ id: 'fechar-lugar', icone: 'cancelar', cls: 'redondo mini-t', rotulo: 'Fechar', acao: () => selecionar(null) })), h('p', { class: 'fala' }, n.texto));
    if (!meu) {
      if (!s.tropa.length) itens.push(h('p', { class: 'nota' }, 'Abandonado pela incursão. Basta chegar para retomar.'));
      else if (!v) itens.push(h('p', { class: 'nota' }, 'Os batedores ainda não chegam perto. Tome um lugar vizinho para ver a guarnição.'));
      else itens.push(h('div', { class: 'guarn' }, s.tropa.map(e => UI.dica(h('span', { class: 'tropa-n' }, UI.contado(e[0], v === 2 ? e[1] : C.faixaCurta(e[1])), h('small', {}, D.UNIDADES[e[0]][e[1] === 1 ? 'um' : 'nome'])), () => (v === 2 ? '' : `<p>Os batedores contam ${C.faixaNumero(e[1])}.</p>`) + UI.fichaUnidade(e[0])))));
      const cm = C.comandante(c, i); if (cm) itens.push(UI.dica(h('p', { class: 'comando' }, UI.retrato(cm.tipo, 'redondo'), h('span', {}, h('b', {}, cm.nome), h('small', {}, `${cm.passiva}: ${cm.texto}`))), dicaHTML(cm.nome, `Comanda a guarnição. ${cm.texto}`, null, 'O efeito acaba se o comandante cair.')));
      const fu = C.furia(i), fa = fu + C.dif(c).ataque; if (fa && v) itens.push(UI.dica(h('p', { class: 'furia' }, ic('demonio'), `${D.txt('furia')}: +${fa} de Ataque${fu ? `, +${fu} de Defesa` : ''}`), dicaHTML(D.txt('furia'), D.txt('furiaDica'), [['Dificuldade ' + C.dif(c).nome, `+${C.dif(c).ataque} de Ataque`]].concat(fu ? [['Região', `+${fu} de Ataque e Defesa`]] : []))));
      const sq = s.jaTomado ? [] : Object.entries(n.saque), rd = Object.entries(n.renda);
      if (sq.length || rd.length) itens.push(h('ul', { class: 'ganhos' }, sq.length ? h('li', {}, h('small', {}, 'Saque'), sq.map(([k, x]) => h('span', {}, ic(ICO[k]), `${num(x)} de ${NOMES[k]}`))) : null, rd.length ? h('li', {}, h('small', {}, 'Renda'), rd.map(([k, x]) => h('span', {}, ic(ICO[k]), `+${x} de ${NOMES[k]} ${k === 'graca' ? 'a cada 3 meses' : 'por mês'}`))) : null, n.recruta ? h('li', {}, h('small', {}, 'Além disso'), 'recrutas se juntam aqui na hora') : null, n.chefe && n.chefe < 3 ? h('li', {}, h('small', {}, 'Além disso'), n.chefe === 1 ? 'conselho e segundo exército' : 'conselho') : null));
    } else {
      const rd = Object.entries(n.renda || {}); if (rd.length) itens.push(h('ul', { class: 'ganhos' }, h('li', {}, h('small', {}, 'Rende'), rd.map(([k, x]) => h('span', {}, ic(ICO[k]), `+${x} de ${NOMES[k]} ${k === 'graca' ? 'a cada 3 meses' : 'por mês'}`)))));
      if (i === 0) { const df = C.defensoresCapital(c); itens.push(h('p', { class: 'k-sub' }, 'Guarnição de Hawkhar'), h('div', { class: 'guarn' }, df.map(e => UI.dica(h('span', { class: 'tropa-n' }, UI.contado(e[0], e[1]), h('small', {}, e[2].origem === 'milicia' ? 'Milícia' : D.UNIDADES[e[0]].nome)), () => UI.fichaUnidade(e[0]))))); }
    }
    inc.forEach(x => itens.push(h('div', { class: 'guarn inc' }, h('p', { class: 'k-sub' }, `Incursão rumo a Hawkhar: ${C.meses(C.etaIncursao(c, x))}`), x.esq.map(e => UI.dica(h('span', { class: 'tropa-n' }, UI.contado(e[0], e[1]), h('small', {}, D.UNIDADES[e[0]].nome)), () => UI.fichaUnidade(e[0]))))));
    const mot = C.motivoMarchar(c, ex, i), luta = !meu && s.tropa.length > 0, dias = mot ? 0 : C.diasPara(c, ex, i); let prev = null;
    if (luta && v && !mot) { const sim = BATALHA.simular(C.cfgHipotetica(c, exSel, i), 12), f = forca(sim); prev = UI.dica(h('p', { class: `previsao ${f[1]}` }, h('small', {}, `Para ${D.GENERAIS[ex.general].nome.split(' ')[0]}`), h('b', {}, f[0])), dicaHTML('Estimativa dos batedores', '12 batalhas simuladas com as mesmas regras do combate e o exército como está agora.', v === 2 ? [['Vitórias', `${Math.round(sim.vitoria * 12)} de 12`], ['Perdas típicas', sim.vitoria ? `${Math.round(sim.perdaMin * 100)} a ${Math.round(sim.perdaMax * 100)}%` : 'totais']] : [])); }
    const mc = i === D.FINAL && !meu ? C.motivoCavar(c) : null, ck = D.MECANICA.cerco, vl = c.cerco ? c.cerco.valas : 0, sitia = i === D.FINAL && !meu && (vl || !mc);
    if (sitia) itens.splice(1, 1, UI.dica(h('div', { class: 'cerco-cx' }, h('p', { class: 'k-sub' }, `Cerco: vala ${vl} de ${ck.maximo}`), h('span', { class: 'valas' }, Array.from({ length: ck.maximo }, (_, k) => h('i', { class: k < vl ? 'foi' : '' }))), h('p', { class: 'nota' }, vl < ck.maximo ? `Cada vala: guarnição −${Math.round(C.perdaDaVala(c) * 100)}%, moral ${sinal(C.moralDaVala(c))}` : 'As seis valas estão prontas.')), dicaHTML('O cerco', D.CERCO.dica)));
    cx.append(...itens.filter(Boolean)); const pe = h('div', { class: 'no-acoes' });
    if (sitia) pe.append(botao({ id: 'cavar', icone: 'oficina', texto: D.CERCO.botao.split(' ')[0], extra: h('span', { class: 'longo', style: { marginLeft: '-3px' } }, D.CERCO.botao.split(' ').slice(1).join(' ')), rotulo: D.CERCO.botao, motivo: ocupado ? 'Aguarde.' : mc, dicaTitulo: D.CERCO.botao, dica: `Passa um mês. A guarnição perde ${Math.round(C.perdaDaVala(c) * 100)}%, o rei não. Moral ${sinal(C.moralDaVala(c))}.`, som: 'pedra-arremesso', acao: () => JOGO.acoes.cavar() }));
    if (i === 0) pe.append(botao({ icone: 'castelo', texto: `Abrir ${D.NOS[0].nome}`, cls: ex.no === 0 ? 'forte' : '', acao: () => TELAS.cidadela() }));
    if (i !== ex.no || luta) pe.append(botao({ id: 'marchar', icone: luta ? 'combate' : 'bota', texto: mot ? 'Marchar' : `${luta ? 'Atacar' : 'Marchar'} (${C.meses(dias)})`, cls: 'forte', motivo: ocupado ? 'Aguarde.' : mot, dica: 'Traça a rota e avança até chegar ou algo acontecer.', som: 'cavalo-galope', acao: () => JOGO.acoes.marchar(exSel, i) }), botao({ icone: 'marcador', cls: 'redondo', rotulo: 'Só traçar a rota', dica: 'Define o destino sem passar o mês.', motivo: mot, acao: () => { C.definirRota(c, exSel, i); atualizar(); } }));
    hudNo.append(...[cx, prev, pe].filter(Boolean)); UI.avisarMais(hudNo, hudNo);
  }
  const ICO = { ouro: RC.ouro.icone, material: RC.material.icone, graca: RC.graca.icone, moral: RC.moral.icone };
  function pintarAvancos() {
    const c = est(), al = c.exercitos.some(e => e.rota.length), m = ocupado ? 'O mês está passando.' : null;
    hudAv.replaceChildren(botao({ id: 'dia', icone: 'avancar', texto: 'Avançar 1 mês', cls: 'av largo', motivo: m, dica: `Renda, obras, marchas e incursões andam um mês.${al ? '' : ' Nenhum exército tem rota.'} Atalho: Espaço`, dicaTitulo: 'Avançar 1 mês', acao: () => JOGO.acoes.avancar() }), botao({ id: 'ate', icone: 'proximo', texto: 'Até algo acontecer', cls: 'av forte grande largo', motivo: m, dica: 'Para em chegada, obra pronta, carta, incursão, reforço ou nova leva. Atalho: Enter', dicaTitulo: 'Avançar até algo acontecer', acao: () => JOGO.acoes.avancarAte() }));
  }

  /* ---------- Marcadores e fichas ---------- */
  function pintarNos() {
    const c = est(), obj = C.objetivo(c).no; c.nos.forEach((s, i) => {
      const n = D.NOS[i], e = nosEl[i], meu = livreNaTela(i), viz = !meu && C.viz(c, i).some(v => c.nos[v].dono === 0), lp = e.querySelector('.lugar-pano'), casa = i ? larDe(i) : null, bras = e.querySelector('.casa-n'), bd = UI.arte(meu ? n.livre ? D.AMBIENTE.estandarteLivre : D.AMBIENTE.estandarte : D.AMBIENTE.estandarteInimigo);
      if (peds[i]) peds[i].classList.toggle('ver', meu); bras.classList.toggle('ver', !!casa); if (casa && !bras.src) bras.src = UI.casa(casa, 'emblema'); // o brasão de quem mora ali em 1522
      if (lp.dataset.src !== bd) { lp.dataset.src = bd; lp.replaceChildren(pano(bd)); }
      e.classList.toggle('meu', meu); e.classList.toggle('breu', !meu); fumos[i].classList.toggle('ver', !meu && n.chefe !== 2); e.classList.toggle('viz', viz); e.classList.toggle('longe', !meu && !viz); e.classList.toggle('sel', sel === i); e.classList.toggle('obj', obj === i && !meu); e.classList.toggle('chefe', !!n.chefe);
    });
    pesarRiscos(); const pt = C.ponteAberta(c); pedPonte.classList.toggle('ver', pt);
    D.ESTRADAS.forEach((e, i) => svg.querySelectorAll(`[data-e="${i}"]`).forEach(p => { const a = c.nos[e[0]].dono === 0, b = c.nos[e[1]].dono === 0; p.classList.toggle('livre', a && b); p.classList.toggle('frente', a !== b); p.classList.toggle('partida', !pt && D.naPonte(e[0], e[1])); }));
    const g = svg.rotas; g.replaceChildren(); const risca = (de, rota, cls) => { let a = de; rota.forEach(b => { const k = estrada(a, b); if (k >= 0) { const d = svg.querySelector('#est' + k).getAttribute('d'), v = D.ESTRADAS[k][0] === a ? '' : 'volta'; g.append(svgEl('path', { d, class: `rota-f ${cls}` }), svgEl('path', { d, class: `rota ${cls} ${v}` })); } a = b; }); };
    c.incursoes.forEach(x => risca(x.no, C.rotaIncursao(c, x), 'r-breu')); c.exercitos.forEach((x, i) => risca(x.no, x.rota, 'r-vig' + (i === exSel ? ' at' : '')));
  }
  /* Selo de risco nas bandeiras vizinhas: a mesma previsão do painel, uma por vez para não travar a tela */
  const RISCO = { bom: ['baixo', 'Risco baixo'], medio: ['medio', 'Risco médio'], ruim: ['alto', 'Risco alto'] }, pesos = {}; let filaRisco = 0;
  function pesarRiscos() {
    clearTimeout(filaRisco); const c = est(), ex = c.exercitos[exSel] || c.exercitos[0], alvos = c.nos.map((s, i) => i).filter(i => c.nos[i].dono === 1 && c.nos[i].tropa.length && C.viz(c, i).some(v => c.nos[v].dono === 0));
    nosEl.forEach((e, i) => { if (!alvos.includes(i)) e.querySelector('.risco').className = 'risco'; });
    const um = () => { const i = alvos.shift(); if (i === undefined || !raiz || !raiz.isConnected) return; const cfg = C.cfgHipotetica(c, exSel, i), k = JSON.stringify([i, cfg.lados]), f = pesos[k] || (pesos[k] = forca(BATALHA.simular(cfg, 12))), r = RISCO[f[1]], e = nosEl[i].querySelector('.risco'); e.className = 'risco ' + r[0]; e.textContent = r[1]; filaRisco = setTimeout(um, 30); };
    if (!ocupado && !c.generais[ex.general].ferido) filaRisco = setTimeout(um, 120);
  }
  /* A bandeira nova sobe pela haste */
  function hastear(i) { const p = nosEl[i].querySelector('.lugar-pano'); p.classList.remove('sobe'); void p.offsetWidth; p.classList.add('sobe'); nosEl[i].classList.add('clarao'); setTimeout(() => { p.classList.remove('sobe'); nosEl[i].classList.remove('clarao'); }, 2200); }
  /* Um lugar volta a ser nosso: a cor se espalha a partir dele, a bandeira troca, a renda sobe */
  async function libertar(i, retomado) {
    if (!raiz || !raiz.isConnected) return; UI.calar(); const r = Object.entries(D.NOS[i].renda || {}); centrar(i); await UI.espera(UI.reduzido() ? 0 : 380); if (!raiz.isConnected) return;
    if (luzes) { luzes[i] = 0; abrindo[i] = performance.now(); } pintarNos(); hastear(i); SOM.tocar('fanfarra', 0.6); flutuar(i, retomado ? 'Retomado' : D.NOS[i].livre ? 'Cidade livre' : 'Libertado', 'bom');
    if (r.length) { await UI.espera(UI.reduzido() ? 0 : 520); if (raiz.isConnected) flutuar(i, r.map(([k, x]) => `+${x} ${NOMES[k]}${k === 'graca' ? ' a cada 3 meses' : ' por mês'}`).join(', '), 'ouro', 30); } await UI.espera(UI.reduzido() ? 0 : 820);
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
  function pintarFichas() {
    const c = est(), vivas = new Set(); const faz = (k, img, cls, no, tipo, i) => {
      vivas.add(k); let f = fichas[k]; if (!f) { const e = h('div', { class: `ficha ${cls}` }, h('span', { class: 'med' }, img), h('b', { class: 'eti k-num' })); if (tipo === 'inc') e.addEventListener('click', () => tocarNo(est().incursoes.find(x => 'inc' + x.id === k).no)); else e.addEventListener('click', () => { exSel = i; SOM.tocar('selecionar', 0.5); pintarHud(); pintarNos(); pintarFichas(); }); f = fichas[k] = { el: e }; palco.append(e); }
      const p = lugar(tipo, i, no); if (!f.andando) { f.el.style.left = p.x + 'px'; f.el.style.top = p.y + 'px'; } return f;
    };
    c.exercitos.forEach((x, i) => { const g = D.GENERAIS[x.general], f = faz('ex' + i, UI.moldura(UI.retratoGeneral(x.general), 'aliado', null, g.nome), 'f-vig', x.no, 'ex', i); f.el.querySelector('.eti').textContent = i ? 'II' : 'I'; f.el.classList.toggle('sel', i === exSel); f.el.classList.toggle('ferido', c.generais[x.general].ferido > 0); UI.dica(f.el, () => dicaHTML(g.nome, `Exército ${i ? 'II' : 'I'}, em ${D.NOS[est().exercitos[i].no].nome}.`, est().exercitos[i].esq.map(e => [D.UNIDADES[e[0]].nome, num(e[1])]))); });
    c.incursoes.forEach(x => { const m = x.esq.slice().sort((a, b) => b[1] * D.UNIDADES[b[0]].ouro - a[1] * D.UNIDADES[a[0]].ouro)[0], f = faz('inc' + x.id, UI.retrato(m[0], 'redondo'), 'f-breu', x.no, 'inc', 0), d = C.etaIncursao(c, x); f.el.querySelector('.eti').textContent = d + 'm'; UI.dica(f.el, dicaHTML(D.txt('incursao'), D.txt('incursaoDica', { dias: C.meses(d) }), x.esq.map(e => [D.UNIDADES[e[0]].nome, num(e[1])]), 'Leve um exército até ela para interceptar.')); });
    for (const k in fichas) if (!vivas.has(k)) { fichas[k].el.remove(); delete fichas[k]; }
  }
  /* Anda com a ficha pelas estradas: sai de onde está, segue o traçado e para ao lado do destino */
  function andar(k, trilha, ms, tipo, i) {
    const f = fichas[k]; if (!f) return Promise.resolve(); f.andando = true; const fim = lugar(tipo, i, trilha[trilha.length - 1]), de = lugar(tipo, i, trilha[0]), pts = [[de.x, de.y]]; let dias = 0;
    for (let j = 0; j < trilha.length - 1; j++) { const e = estrada(trilha[j], trilha[j + 1]), p = svg.querySelector('#est' + e); if (!p) continue; dias++; const L = p.getTotalLength(), n = Math.max(6, Math.round(L / 14)), inv = D.ESTRADAS[e][0] !== trilha[j]; for (let q = 0; q <= n; q++) { const z = p.getPointAtLength(L * (inv ? n - q : q) / n); pts.push([z.x, z.y]); } }
    pts.push([fim.x, fim.y]); const ac = [0]; for (let j = 1; j < pts.length; j++) ac.push(ac[j - 1] + Math.hypot(pts[j][0] - pts[j - 1][0], pts[j][1] - pts[j - 1][1]));
    const T = UI.reduzido() ? 1 : ms * 1.5 * Math.max(1, dias), total = ac[ac.length - 1] || 1, ini = performance.now(); let j = 1; f.el.classList.add('anda');
    return new Promise(ok => { const passo = t => {
      const q = Math.max(0, Math.min(1, (t - ini) / T)), d = total * (q < 0.5 ? 2 * q * q : 1 - 2 * (1 - q) * (1 - q)); while (j < pts.length - 1 && ac[j] < d) j++; const u = Math.min(1, (d - ac[j - 1]) / (ac[j] - ac[j - 1] || 1)), a = pts[j - 1], b = pts[j];
      f.el.style.left = a[0] + (b[0] - a[0]) * u + 'px'; f.el.style.top = a[1] + (b[1] - a[1]) * u - Math.abs(Math.sin(t / 95)) * 5 + 'px';
      if (q < 1 && f.el.isConnected) requestAnimationFrame(passo); else { f.andando = false; f.el.classList.remove('anda'); f.el.style.left = fim.x + 'px'; f.el.style.top = fim.y + 'px'; ok(); }
    }; requestAnimationFrame(passo); });
  }
  function tocarNo(i) { SOM.tocar('selecionar', 0.5); if (i === 0 && sel === 0) return TELAS.cidadela(); selecionar(i); GUIA.evento('no', i); }
  function selecionar(i) { sel = i; raiz.classList.toggle('tem-sel', i !== null); pintarNo(); pintarNos(); medirRotulos(); if (i !== null) requestAnimationFrame(() => { if (sel !== i || !raiz.isConnected) return; const f = livre(), c = mira || cam, x = c.x + P(i).x * c.z; if (innerWidth < 900 || x > f.r - 90 || x < f.l + 50) centrar(i); }); }

  /* ---------- Câmera: arrastar, roda, pinça ---------- */
  function livre() { // parte da janela que o HUD deixa à mostra
    const W = janela.clientWidth, H = janela.clientHeight, q = s => raiz.querySelector(s).getBoundingClientRect(), t = q('.barra').bottom, largo = getComputedStyle(raiz).getPropertyValue('--trilhos').trim() !== '0'; if (largo) return { l: q('.esq').right, t, r: sel === null ? W : q('.dir').left, b: H }; // sem lugar escolhido, a coluna da direita fica recolhida
    return { l: 0, t, r: W, b: Math.max(t + 120, q('.dir').top) };
  }
  function limites() { const f = livre(), w = f.r - f.l, a = f.b - f.t, toda = Math.min(w / MW, a / MH), cheia = Math.max(janela.clientWidth / MW, (janela.clientHeight - f.t) / MH); return { f, w, a, toda, cheia, max: Math.max(1.5, cheia * 1.9) }; }
  function prender(c, L) { const { f, w, a } = L || limites(), mw = MW * c.z, mh = MH * c.z; c.x = mw <= w ? f.l + (w - mw) / 2 : Math.min(f.l, Math.max(f.r - mw, c.x)); c.y = mh <= a ? f.t + (a - mh) / 2 : Math.min(f.t, Math.max(f.b - mh, c.y)); return c; }
  function aplicar() { const inv = Math.min(2.4, Math.pow(1 / cam.z, 0.86)); palco.style.transform = `translate(${cam.x}px,${cam.y}px) scale(${cam.z})`; palco.style.setProperty('--inv', inv.toFixed(3)); ajeitarRotulos(inv * cam.z); }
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
    if (seco || UI.reduzido()) { mira = null; Object.assign(cam, d); aplicar(); } else mira = d;
  }
  function medir(primeira) { if (!janela) return; const L = limites(); if (primeira) centrar(est().exercitos[exSel].no, true, L.cheia); else { mira = null; cam.z = Math.min(L.max, Math.max(L.toda, cam.z)); prender(cam, L); aplicar(); } }
  function gestos() {
    const pts = new Map(); let base = null, moveu = false;
    janela.addEventListener('pointerdown', e => { if (e.button) return; if (!pts.size) moveu = false; pts.set(e.pointerId, [e.clientX, e.clientY]); mira = null; base = guarda(); });
    const guarda = () => { const p = [...pts.values()]; return p.length < 2 ? { x: p[0][0], y: p[0][1], cx: cam.x, cy: cam.y } : { d: Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]), mx: (p[0][0] + p[1][0]) / 2, my: (p[0][1] + p[1][1]) / 2, cx: cam.x, cy: cam.y, z: cam.z }; };
    const anda = e => {
      if (!pts.has(e.pointerId) || !janela.isConnected) return; pts.set(e.pointerId, [e.clientX, e.clientY]); const p = [...pts.values()];
      if (p.length < 2) { const dx = p[0][0] - base.x, dy = p[0][1] - base.y; if (!moveu && Math.hypot(dx, dy) < 7) return; moveu = true; janela.classList.add('pega'); UI.esconderDica(); Object.assign(cam, prender({ x: base.cx + dx, y: base.cy + dy, z: cam.z })); aplicar(); }
      else { moveu = true; const L = limites(), z = Math.min(L.max, Math.max(L.toda, base.z * Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]) / Math.max(1, base.d))), mx = (p[0][0] + p[1][0]) / 2, my = (p[0][1] + p[1][1]) / 2; Object.assign(cam, prender({ z, x: mx - (base.mx - base.cx) * z / base.z, y: my - (base.my - base.cy) * z / base.z }, L)); aplicar(); }
    };
    const solta = e => { if (!pts.delete(e.pointerId)) return; if (pts.size) base = guarda(); else janela.classList.remove('pega'); };
    addEventListener('pointermove', anda); addEventListener('pointerup', solta); addEventListener('pointercancel', solta);
    janela.addEventListener('click', e => { if (moveu) { e.stopPropagation(); e.preventDefault(); moveu = false; } }, true);
    janela.addEventListener('wheel', e => { e.preventDefault(); const r = janela.getBoundingClientRect(); zoom((mira || cam).z * Math.exp(-e.deltaY * (e.deltaMode ? 0.05 : 0.0016)), e.clientX - r.left, e.clientY - r.top, false); }, { passive: false });
    return () => { removeEventListener('pointermove', anda); removeEventListener('pointerup', solta); removeEventListener('pointercancel', solta); };
  }
  const passoZoom = f => { const L = limites(); zoom((mira || cam).z * f, (L.f.l + L.f.r) / 2, (L.f.t + L.f.b) / 2); };

  /* ---------- Vida da tela ---------- */
  function abrir() {
    cancelAnimationFrame(quadroId); fichas = {}; luzes = null; sel = null; mira = null; exSel = Math.min(exSel, est().exercitos.length - 1);
    const jan = criarPalco(); raiz = h('section', { class: 'mapa' }, jan, h('div', { class: 'vinheta' }), ...criarHud(), h('div', { class: 'zoom' }, botao({ texto: '+', cls: 'redondo mini-t', rotulo: 'Aproximar', dica: 'Também pela roda do mouse ou com dois dedos.', acao: () => passoZoom(1.35) }), botao({ texto: '−', cls: 'redondo mini-t', rotulo: 'Afastar', acao: () => passoZoom(1 / 1.35) }), botao({ icone: 'bussola', cls: 'redondo mini-t', rotulo: 'Ir ao exército', dica: 'Centra o mapa no exército selecionado.', acao: () => centrar(est().exercitos[exSel].no) })));
    let soltar = () => {}; UI.tela('mapa', raiz, () => { cancelAnimationFrame(quadroId); soltar(); SOM.ambiente(null); }); atualizar(); medir(true); soltar = gestos(); if (C.objetivo(est()).no !== undefined && innerWidth > 1000 && est().dia > 1) selecionar(C.objetivo(est()).no); quadroId = requestAnimationFrame(laco); SOM.tema('musica-deserto'); SOM.ambiente('vento-deserto', 0.35);
  }
  function atualizar() { if (!raiz || !raiz.isConnected) return; pintarNos(); pintarFichas(); pintarHud(); medirRotulos(); }
  function travar(v) { ocupado = v; if (raiz && raiz.isConnected) { pintarHud(); raiz.classList.toggle('ocupado', v); } }
  function flutuar(no, texto, cls, desce) { const n = P(no), e = h('div', { class: `flutua ${cls || ''}`, style: { left: n.x + 'px', top: n.y - D.NOS[no].area[1] / 100 * MH * 0.6 + 'px', '--desce': (desce || 0) + 'px' } }, texto); palco.append(e); setTimeout(() => e.remove(), 1900); }
  /* Mostra os acontecimentos de um dia */
  async function animar(ev, rapido) {
    if (!raiz || !raiz.isConnected) return; const c = est(), ms = rapido ? 420 : 620; pintarHud();
    for (const e of ev) {
      if (e.t === 'marcha') { SOM.tocar('cavalo-galope', 0.35); centrar(e.trilha[e.trilha.length - 1]); await andar('ex' + e.ex, e.trilha, ms, 'ex', e.ex); }
      else if (e.t === 'incursao') { pintarFichas(); pintarNos(); SOM.tocar('trompa-batalha', 0.7); const x = c.incursoes.find(q => q.id === e.id); UI.aviso(`Uma incursão deixou ${D.NOS[x.origem].nome}. Chega em ${C.meses(e.dias)}.`, 'medo', 'mau'); }
      else if (e.t === 'incursaoAnda') await andar('inc' + e.id, [e.de, e.para], ms, 'inc', 0);
      else if (e.t === 'perdido') { UI.aviso(`${D.NOS[e.no].nome} caiu. Moral ${sinal(e.moral)}.`, 'ruinas', 'mau'); pintarNos(); hastear(e.no); flutuar(e.no, 'Perdido', 'mau'); SOM.tocar('besta', 0.6); }
      else if (e.t === 'tomado') { if (c.fila.some(f => f.k === 'pagina' && f.no === e.no)) centrar(e.no); else await libertar(e.no, !e.primeiro); }
      else if (e.t === 'fala') TELAS.falar(e.quem, e.texto);
      else if (e.t === 'comboio') { SOM.tocar('besta', 0.6); raiz.classList.add('raio'); setTimeout(() => raiz && raiz.classList.remove('raio'), 700); UI.aviso(e.texto, 'voar', 'mau'); await UI.espera(UI.reduzido() ? 0 : 500); }
      else if (e.t === 'ponte') { pintarNos(); UI.aviso(D.txt('ponteAberta'), 'bandeira', 'bom'); SOM.tocar('machado', 0.6); }
      else if (e.t === 'captura') UI.aviso(`${e.n} dos nossos não voltaram da cisterna.`, 'caveira', 'mau');
      else if (e.t === 'obra') { UI.aviso(`${D.EDIFICIOS[e.id].nome}: ${e.melhoria ? 'melhoria concluída' : 'obra concluída'}.`, D.EDIFICIOS[e.id].icone, 'bom'); SOM.tocar('machado', 0.6); }
      else if (e.t === 'reforco') UI.aviso(`${plural(e.n, D.UNIDADES[e.tipo].um, D.UNIDADES[e.tipo].nome)} ${e.n === 1 ? 'chegou' : 'chegaram'} ao Exército ${e.ex ? 'II' : 'I'}.`, 'recrutas', 'bom');
      else if (e.t === 'recuperado') UI.aviso(`${D.GENERAIS[e.general].nome} volta ao comando.`, 'general', 'bom');
      else if (e.t === 'revelado') UI.aviso(`Guarnição revelada: ${D.NOS[e.no].nome}.`, 'espiar', 'bom');
      else if (e.t === 'decretoFim') UI.aviso(`${D.DECRETOS[e.id].nome}: o decreto terminou.`, 'pergaminho');
      else if (e.t === 'parada') UI.aviso(D.txt('parada', { v: e.perda }), 'medo', 'mau');
      else if (e.t === 'graca') flutuar(0, `+${e.v} ${RC.graca.nome}`, 'bom');
      else if (e.t === 'moralZero' && e.dias > 0) UI.aviso(D.txt('moralFim', { dias: C.meses(e.dias) }), 'medo', 'mau');
      else if (e.t === 'dia') { flutuar(0, `+${e.ouro} Ouro`, 'ouro'); if (!rapido) SOM.tocar('ouro', 0.25); await UI.espera(UI.reduzido() ? 0 : rapido ? 120 : 220); }
    }
    pintarNos(); pintarFichas(); pintarHud();
  }
  addEventListener('resize', () => { if (raiz && raiz.isConnected) medir(); });

  window.MAPA = { miniatura, acender, libertar, panorama, abrir, atualizar, animar, travar, selecionar, centrar, get selecionado() { return sel; }, get exercito() { return exSel; }, set exercito(v) { exSel = v; }, get ativo() { return !!(raiz && raiz.isConnected); }, no: i => nosEl[i], camera: cam };
})();
