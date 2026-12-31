/* Batalha: campo de 9 por 7 casas quadradas num canvas, comandos em DOM. As regras moram em batalha.js; aqui só se mostra e se escolhe. */
(function () {
  'use strict';
  const C = CAMPANHA, { h, ic, num, sinal, plural, botao, dicaHTML } = UI, D = DADOS, B = BATALHA, A = window.ASSETS;
  let U, W, H; JOGOS.aoTrocar(() => { U = D.UNIDADES; W = D.REGRAS.largura; H = D.REGRAS.altura; });
  const COR = [{ c: '#6B2FA0', e: '#3A1C5C', b: '#E8C36A', l: '#D3B4F0' }, { c: '#A8392B', e: '#6E2119', b: '#F0936A', l: '#FF8A66' }];
  /* Sons de um esquadrão, pelos dados dele: som: [golpe, voz] */
  const sonsDe = t => { const [g, v] = U[t].som || ['espada-1', 'humano'], f = D.SONS[v] || D.SONS.humano; return { golpe: g, dor: f[0], morte: f[1] }; };
  /* Chegada, golpe anunciado e queda de um chefe voador: raio, se a campanha não disser outra coisa em UNIDADES[id].bravo */
  const BRAVO = { efeitos: ['raio-1', 'raio-2'], som: 'raio', estrondo: 'trovao', rugido: 'dragao-rugido', dor: 'dragao-dor' }, bravo = t => Object.assign({}, BRAVO, U[t].bravo), colosso = t => U[t].gigante && U[t].voa;
  const um = l => l[Math.floor(Math.random() * l.length)], SOM_T = { flecha: 'arco', acido: 'arco', luz: 'magia-sagrada', 'bola-de-fogo': 'fogo', 'missil-sombrio': 'magia-negra' };
  const EF = { muralha: ['defender', '#F6D27A'], veu: ['escudo-magico', '#9ED2FF'], presa: ['objetivo', '#FF9A6A'], nevoa: ['atordoado', '#E2C49A'], acido: ['escudo-quebrado', '#FFB08A'], pavor: ['medo', '#E3B6FF'], defende: ['defesa', '#FFF0C0'], esperou: ['esperar', '#D9CFE8'] };
  const efDe = (s, k) => EF[k] || (s.ef[k] && s.ef[k].nome ? [s.ef[k].queima && !s.ef[k].de ? 'bola-de-fogo' : (D.PODERES[s.ef[k].de] || {}).icone || 'velocidade', s.ef[k].mau ? '#FF9A6A' : '#F6D27A'] : null); // efeitos dos poderes por dados
  let b, cfg, aoFim, raiz = null, cv, x, V, G, fundo, rodando = 0, vez = 0, auto = false, tocando = false, humano = false, alc = null, alv = [], guardados = [], cura = [], mira = null, foco = null, mirado = null, poder = null, deitada = false, ultimo = null, trem = 0, forcaTrem = 1, fxs = [], nums = [], fila, painel, acoes, info, registro, cabeca, prev, arrasto = null, pendente = null, tabela, casasPod = [], acabou = false, tec = null;
  const T = () => { const v = UI.pref.velocidade || 1; return (UI.reduzido() ? 0.45 : 1) / v / (auto && v < 4 ? 1.35 : 1); }, dorme = ms => UI.espera(ms * T()), agora = () => performance.now(), vivo = () => !!(raiz && raiz.isConnected);
  const sprite = t => A.sprites[UI.folhaDe(t)], tremer = (ms, f) => { trem = agora() + ms; forcaTrem = f || 1; };

  /* ---------- Geometria: quadrados vistos de frente e um pouco de cima ----------
     Tudo passa por px(): do tabuleiro (u, v) para a tela, com a escala k da fila e o tamanho w por h da casa.
     Em tela larga, a fila de trás é um pouco menor que a da frente. Em tela em pé, o tabuleiro gira: os nossos ficam embaixo e cada casa ganha espaço. */
  const emPe = () => raiz.clientHeight > raiz.clientWidth * 1.05;
  function medir() {
    const w = raiz.clientWidth, a = raiz.clientHeight, dpr = Math.min(2, devicePixelRatio || 1), ret = emPe(), gira = ret, cols = gira ? H : W, lins = gira ? W : H;
    cv.width = w * dpr; cv.height = a * dpr; cv.style.width = w + 'px'; cv.style.height = a + 'px';
    const q = s => { const e = raiz.querySelector(s); return e ? e.getBoundingClientRect() : { width: 0, height: 0, top: a, bottom: 0 }; }, rr = raiz.getBoundingClientRect();
    const lados = ret ? 6 : Math.max(8, q('.b-esq').width + 14), dir = ret ? 6 : Math.max(8, q('.b-dir').width + 14), ac = q('.b-acoes'), aoLado = !ret && ac.left > rr.right - dir - 20, topo = q('.b-topo').bottom - rr.top + 6, pe = ret ? a - (Math.min(q('.b-esq').top, q('.b-dir').top) - rr.top) + 6 : aoLado ? 8 : a - (ac.top - rr.top) + 6;
    const lw = w - lados - dir, la = a - topo - pe, folga = 0.46; let ch = Math.min(la / (lins + folga), lw / cols * (ret ? 1 : 0.84)), cw = Math.min(lw / cols, ch / (ret ? 0.86 : 0.64)); // folga: a cabeça de quem está na fila de trás
    const k0 = ret || ch < 42 ? 1 : ch < 50 ? 0.94 : 0.88, alt = ch * lins, sobra = la - alt - ch * folga, y1 = topo + ch * folga + alt + sobra * (ret ? 0.4 : 0.55), cx = lados + lw / 2;
    G = { w, a, dpr, ret, gira, cols, lins, cw, ch, k0, kb: (1 / k0 - 1) / lins, alt, cx, y1, y0: y1 - alt, S: Math.min(cw / 1.7, ch / 1.2, 100) }; regs = {};
  }
  const escala = l => 1 / (1 + G.kb * (G.lins - l)), alturaDe = l => G.y1 - G.alt * (G.k0 === 1 ? (G.lins - l) / G.lins : (1 - escala(l)) / (1 - G.k0));
  const uv = (cx, cy) => ({ u: cx, v: cy }), grade = (a, z) => (G.gira ? [z, W - a] : [a, z]);
  const ponto = (a, z) => { const [c, l] = grade(a, z), k = escala(l); return { x: G.cx + (c - G.cols / 2) * G.cw * k, y: alturaDe(l), k }; };
  const px = p => { const l = grade(p.u + 0.5, p.v + 0.5)[1], q = ponto(p.u + 0.5, p.v + 0.5); q.w = G.cw * q.k; q.h = alturaDe(l + 0.5) - alturaDe(l - 0.5); return q; }, ctr = (cx, cy) => px(uv(cx, cy));
  const prof = p => (G.gira ? W - 1 - p.u : p.v); // quem está mais perto de quem olha
  const desloca = (v, o, dc, dl) => Object.assign(v, G.gira ? { u: o.u - dl, v: o.v + dc } : { u: o.u + dc, v: o.v + dl }); // tantas casas para o lado e para baixo, na tela
  /* Da tela para o tabuleiro, com fração */
  function noTabuleiro(mx, my) { const f = (G.y1 - my) / G.alt, l = G.k0 === 1 ? G.lins - f * G.lins : G.lins - (1 / Math.max(0.05, 1 - f * (1 - G.k0)) - 1) / G.kb, c = G.cols / 2 + (mx - G.cx) / (G.cw * escala(l)); return G.gira ? [W - l, c] : [c, l]; }
  function casaEm(mx, my) { const [a, z] = noTabuleiro(mx, my), t = 0.12; if (a < -t || z < -t || a > W + t || z > H + t) return null; return { x: Math.max(0, Math.min(W - 1, Math.floor(a))), y: Math.max(0, Math.min(H - 1, Math.floor(z))) }; }
  const CANTOS = [[0, 0], [1, 0], [1, 1], [0, 1]], cantos = (c, r) => { const f = (1 - (r === undefined ? 1 : r)) / 2, p = c.u !== undefined ? c : uv(c.x, c.y); return CANTOS.map(([i, j]) => ponto(p.u + (i ? 1 - f : f), p.v + (j ? 1 - f : f))); };
  function tracar(c, l) { c.beginPath(); l.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y))); c.closePath(); }
  /* Um conjunto de casas vira uma mancha só, com contorno apenas por fora */
  let regs = {};
  function regiao(nome, chave, cels) {
    if (regs[nome] && regs[nome].chave === chave) return regs[nome]; const tem_ = new Set(cels.map(c => B.K(c.x, c.y))), cheio = new Path2D(), borda = new Path2D();
    cels.forEach(c => { const q = cantos(c); q.forEach((p, i) => (i ? cheio.lineTo(p.x, p.y) : cheio.moveTo(p.x, p.y))); cheio.closePath(); [[0, -1], [1, 0], [0, 1], [-1, 0]].forEach(([dx, dy], i) => { const nx = c.x + dx, ny = c.y + dy; if (nx >= 0 && ny >= 0 && nx < W && ny < H && tem_.has(B.K(nx, ny))) return; const o = q[i], d = q[(i + 1) % 4]; borda.moveTo(o.x, o.y); borda.lineTo(d.x, d.y); }); }); return (regs[nome] = { chave, cheio, borda });
  }
  function mancha(g, dentro, fora, lw) { x.fillStyle = dentro; x.fill(g.cheio); x.lineWidth = 0.9; x.strokeStyle = 'rgba(255,240,205,.3)'; x.stroke(g.cheio); x.lineCap = 'round'; x.lineWidth = lw + 2.4; x.strokeStyle = 'rgba(20,10,8,.5)'; x.stroke(g.borda); x.lineWidth = lw; x.strokeStyle = fora; x.stroke(g.borda); x.lineCap = 'butt'; }
  const esqEm = c => c ? b.esq.find(s => s.n > 0 && s.x === c.x && s.y === c.y) || null : null;
  /* O corpo do sprite é mais alto que a casa: casa ocupada, depois corpo, depois chão */
  function alvoEm(mx, my) {
    const c = casaEm(mx, my); if (esqEm(c)) return c; const tp = poder && D.PODERES[poder].alvo; if (tp === 'casa') return c;
    const l = V.filter(v => !v.morto && v.alfa > 0.5).sort((p, q) => prof(q) - prof(p)).find(v => { const p = px(v), d = dim(v.s.tipo, p.k); return Math.abs(mx - p.x) < d.w * 0.34 && my < p.y && my > p.y - d.h * 0.85; }), q = c && alc && alc[B.K(c.x, c.y)];
    return l && !(humano && q && q.d && !q.bloq && (l.s.lado === 0 || !alv.some(z => z.alvo === l.s.id) || U[l.s.tipo].chefe)) ? { x: l.s.x, y: l.s.y } : c;
  }
  function dim(t, k) { const q = sprite(t).corpo, bw = q[2] - q[0], bh = q[3] - q[1], ee = U[t].escala || 1, e = G.S * (k || 1) * (G.ret ? 1.72 : 1.6) * (U[t].gigante || ee <= 1 ? ee : 1 + (ee - 1) * 0.6) / Math.max(bh, bw * 0.82); return { esc: e, w: bw * e, h: bh * e }; }

  /* ---------- Desenho ---------- */
  const tintas = {}; function icone(n, cor) { const k = n + cor; if (tintas[k]) return tintas[k]; const im = UI.imagem(`assets/icons/${n}.svg`); if (!im.complete || !im.naturalWidth) return null; const c = document.createElement('canvas'); c.width = c.height = 48; const z = c.getContext('2d'); z.drawImage(im, 0, 0, 48, 48); z.globalCompositeOperation = 'source-in'; z.fillStyle = cor; z.fillRect(0, 0, 48, 48); return (tintas[k] = c); }
  function pintarFundo() { // fundo e grade ficam prontos num canvas à parte
    const im = UI.imagem(UI.fundoDe(cfg.no, cfg.inverno)); if (!im.complete || !im.naturalWidth) return false; tabela = document.createElement('canvas'); tabela.width = cv.width; tabela.height = cv.height; const c = tabela.getContext('2d'); c.scale(G.dpr, G.dpr); const e = Math.max(G.w / im.naturalWidth, G.a / im.naturalHeight), fw = im.naturalWidth * e, fh = im.naturalHeight * e; c.drawImage(im, (G.w - fw) / 2, (G.a - fh) / 2, fw, fh);
    const my = (G.y0 + G.y1) / 2, v = c.createRadialGradient(G.cx, my, G.alt * 0.5, G.cx, my, Math.max(G.w, G.a) * 0.74); v.addColorStop(0, 'rgba(23,19,31,.02)'); v.addColorStop(1, 'rgba(23,19,31,.8)'); c.fillStyle = v; c.fillRect(0, 0, G.w, G.a);
    for (let y = 0; y < H; y++) for (let q = 0; q < W; q++) { tracar(c, cantos({ x: q, y })); c.fillStyle = (q + y) % 2 ? 'rgba(255,240,210,.055)' : 'rgba(20,10,6,.09)'; c.fill(); }
    const linha = (a, b, cor, lw, dy) => { c.beginPath(); c.moveTo(a.x, a.y + dy); c.lineTo(b.x, b.y + dy); c.lineWidth = lw; c.strokeStyle = cor; c.stroke(); };
    for (const [cor, lw, dy] of [['rgba(20,10,8,.55)', 1.8, 0], ['rgba(255,238,204,.3)', 0.9, 1.2]]) { for (let i = 1; i < W; i++) linha(ponto(i, 0), ponto(i, H), cor, lw, dy); for (let j = 1; j < H; j++) linha(ponto(0, j), ponto(W, j), cor, lw, dy); }
    const todo = [ponto(0, 0), ponto(W, 0), ponto(W, H), ponto(0, H)]; tracar(c, todo); c.lineJoin = 'round'; c.lineWidth = 4; c.strokeStyle = 'rgba(18,9,8,.6)'; c.stroke(); c.lineWidth = 1.4; c.strokeStyle = 'rgba(232,195,106,.6)'; c.stroke();
    fundo = true; return true;
  }
  function pinta(cel, r, dentro, borda, lw) { tracar(x, cantos(cel, r)); if (dentro) { x.fillStyle = dentro; x.fill(); } if (borda) { x.lineWidth = lw || 1.6; x.strokeStyle = borda; x.stroke(); } }
  /* Quatro cantoneiras: marcam em quem se pode agir */
  function mirar4(cel, r, dentro, cor, lw) {
    const q = cantos(cel, r); if (dentro) { tracar(x, q); x.fillStyle = dentro; x.fill(); } x.lineCap = x.lineJoin = 'round';
    for (const [c, l] of [['rgba(20,8,6,.75)', lw + 2.6], [cor, lw]]) { x.strokeStyle = c; x.lineWidth = l; x.beginPath(); q.forEach((p, i) => { const a = q[(i + 3) % 4], d = q[(i + 1) % 4], f = 0.27; x.moveTo(p.x + (a.x - p.x) * f, p.y + (a.y - p.y) * f); x.lineTo(p.x, p.y); x.lineTo(p.x + (d.x - p.x) * f, p.y + (d.y - p.y) * f); }); x.stroke(); } x.lineCap = 'butt'; x.lineJoin = 'miter';
  }
  /* De onde sai o golpe: a casa cheia, com moldura dupla e uma seta para o alvo */
  function marcarGolpe(cel, alvo) {
    pinta(cel, 0.94, 'rgba(255,216,107,.42)', 'rgba(20,10,6,.7)', 5); pinta(cel, 0.94, null, '#FFF3C4', 2.4); if (alvo) flecha = [cel, alvo];
  }
  let flecha = null;
  function setaGolpe() { // por cima das tropas, para a diagonal não sumir atrás delas
    if (!flecha) return; const [cel, alvo] = flecha; flecha = null;
    const p = ctr(cel.x, cel.y), q = ctr(alvo.x, alvo.y), m = { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 }, z = G.S * p.k * 0.3; x.save(); x.translate(m.x, m.y); x.rotate(Math.atan2(q.y - p.y, q.x - p.x)); x.beginPath(); x.moveTo(z * 1.15, 0); x.lineTo(-z * 0.7, -z * 0.85); x.lineTo(-z * 0.3, 0); x.lineTo(-z * 0.7, z * 0.85); x.closePath(); x.lineJoin = 'round'; x.lineWidth = 4; x.strokeStyle = 'rgba(20,10,6,.85)'; x.stroke(); x.fillStyle = '#FFE08A'; x.fill(); x.restore();
  }
  function quadroDe(v, t) {
    const s = sprite(v.s.tipo), an = v.anim; if (an) { const d = s.anims[an.n] || s.anims.idle, k = Math.floor((t - an.t0) / (d.ms * an.f)); if (an.laco) return d.frames[Math.max(0, k) % d.frames.length]; if (k < d.frames.length) return d.frames[Math.max(0, k)]; if (an.fica) return d.frames[d.frames.length - 1]; v.anim = null; }
    if (v.s.defende && s.anims.defend) return s.anims.defend.frames[0]; const d = s.anims.idle; return d.frames[Math.floor(t / d.ms + v.s.id * 3) % d.frames.length];
  }
  function desenharBase(v, t) {
    const s = v.s, c = COR[s.lado], p = px(v), S = G.S * p.k, vez_ = b.atual === s.id, gr = U[s.tipo].gigante ? 1.75 : 1, by = p.y + p.h * 0.17; if (v.morto || v.entra || v.alfa <= 0) return; x.globalAlpha = v.alfa * 0.88;
    const rx = Math.min(S * 0.74, p.w * 0.43) * gr, ry = Math.min(S * 0.4, p.h * 0.31) * gr, g = x.createLinearGradient(p.x, by - ry, p.x, by + ry); g.addColorStop(0, c.c); g.addColorStop(1, c.e); x.beginPath(); // aliados: disco dourado; horda: lâmina dentada
    if (s.lado) { for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, k = i % 2 ? 0.84 : 1.04; x.lineTo(p.x + Math.cos(a) * rx * k, by + Math.sin(a) * ry * k); } x.closePath(); } else x.ellipse(p.x, by, rx, ry, 0, 0, 7);
    x.fillStyle = g; x.fill(); x.globalAlpha = v.alfa; x.lineWidth = Math.max(1.5, S * 0.05); x.strokeStyle = vez_ ? '#FFF3C4' : c.b; x.stroke();
    if (vez_) { x.save(); x.setLineDash([S * 0.22, S * 0.13]); x.lineDashOffset = -t / 40; x.lineWidth = Math.max(2, S * 0.06); x.strokeStyle = s.lado ? '#FF8A66' : '#FFD86B'; x.beginPath(); x.ellipse(p.x, by, rx * 1.2, ry * 1.28, 0, 0, 7); x.stroke(); x.restore(); }
    x.globalAlpha = 1;
  }
  function desenharEsq(v, t, alfa, halo) {
    const s = v.s, u = U[s.tipo], p = px(v), S = G.S * p.k, d = dim(s.tipo, p.k), sp = sprite(s.tipo), voa = u.voa && !v.morto && !u.chefe ? Math.sin(t / 420 + s.id) * S * 0.05 + S * 0.12 : 0, dx = v.dx * S, dy = v.dy * S, al = v.alfa * (alfa || 1), by = p.y + p.h * 0.27; if (al <= 0) return; x.globalAlpha = al;
    if (b.eclipse && b.eclipse.alvo === s.id && !v.morto) { const im = UI.imagem(A.efeitos['aura-sombria'].src); x.globalAlpha = 0.55 + 0.35 * Math.sin(t / 180); if (im.complete) x.drawImage(im, p.x - S * 1.2, by - S * 0.85, S * 2.4, S * 1.7); x.globalAlpha = al; const ii = icone('anel-de-fogo', '#FF7A3C'); if (ii) x.drawImage(ii, p.x - S * 0.24, p.y - d.h - S * 0.5 + Math.sin(t / 200) * 3, S * 0.48, S * 0.48); }
    const vira = sp.esq ? !v.vira : v.vira, resp = 1 + (sp.anims.idle.frames.length === 1 && !v.anim ? Math.sin(t / (u.chefe ? 900 : 520) + s.id * 1.3) * 0.014 : 0), f = quadroDe(v, t);
    x.save(); x.translate(p.x + dx, by + dy - voa); x.scale(1, resp * (v.cai ? 1 - v.cai * 0.55 : 1)); if (halo) { x.shadowColor = halo; x.shadowBlur = S * 0.22 * G.dpr; for (let k = 0; k < 3; k++) UI.quadro(x, UI.folhaDe(s.tipo), f, 0, 0, d.esc, vira); x.shadowBlur = 0; } UI.quadro(x, UI.folhaDe(s.tipo), f, 0, 0, d.esc, vira); const pisca = Math.max(0, 1 - (t - v.pisca) / 170); if (pisca > 0) { x.globalCompositeOperation = 'lighter'; UI.quadro(x, UI.folhaDe(s.tipo), f, 0, 0, d.esc, vira, pisca * 0.8); x.globalCompositeOperation = 'source-over'; } x.restore();
    if (s.ef.veu && !v.morto) { x.save(); x.globalAlpha = 0.3 + 0.12 * Math.sin(t / 300); const g = x.createRadialGradient(p.x, p.y - d.h * 0.4, S * 0.2, p.x, p.y - d.h * 0.4, S * 0.95); g.addColorStop(0, 'rgba(120,180,255,0)'); g.addColorStop(0.8, 'rgba(150,200,255,.5)'); g.addColorStop(1, 'rgba(180,220,255,0)'); x.fillStyle = g; x.beginPath(); x.ellipse(p.x, p.y - d.h * 0.4, S * 0.92, S * 1.05, 0, 0, 7); x.fill(); x.restore(); }
    x.globalAlpha = 1;
  }
  function desenharPlaca(v) { // no canto da casa, do lado das costas: a cabeça de quem está na frente não a cobre
    if (v.morto || v.alfa < 0.6 || v.entra) return; const s = v.s, chefe = U[s.tipo].chefe, c = COR[s.lado], p = px(v), S = G.S * p.k, fs = Math.max(13, S * 0.32 * (chefe ? 0.86 : 1)), txt = chefe ? U[s.tipo].nome : num(v.n); x.font = `700 ${fs}px "Alegreya Sans", sans-serif`; const w = Math.max(p.w * (chefe ? 0.9 : 0.36), x.measureText(txt).width + fs * 0.76), a = fs * 1.16, hh = Math.max(3, S * (chefe ? 0.1 : 0.065)), l = p.x + v.dx * S * 0.4 + (chefe ? -w / 2 : s.lado ? p.w / 2 - w - 4 : 4 - p.w / 2), y = p.y + p.h / 2 - a - hh - 3 + (chefe ? 3 : 0);
    x.fillStyle = 'rgba(8,5,12,.55)'; x.fillRect(l + 1, y + 2, w, a + 3); const g = x.createLinearGradient(0, y, 0, y + a); g.addColorStop(0, c.c); g.addColorStop(1, c.e); x.fillStyle = g; x.strokeStyle = c.b; x.lineWidth = 1.2; x.beginPath(); if (chefe) { x.moveTo(l - 4, y); x.lineTo(l + w + 4, y); x.lineTo(l + w, y + a / 2); x.lineTo(l + w + 4, y + a); x.lineTo(l - 4, y + a); x.lineTo(l, y + a / 2); } else x.rect(l, y, w, a); x.closePath(); x.fill(); x.stroke();
    x.fillStyle = '#FFF8E6'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, l + w / 2, y + a / 2 + 0.5);
    if (B.revidaria && B.revidaria(s)) { const ap = s.ret > 0 && !U[s.tipo].tracos.includes('revide'), im = icone('contra-ataque', ap ? '#8D8A9C' : '#FFE08A'), z = a * 1.08, sx = s.lado && !chefe ? l - z * 0.62 : l + w + z * 0.62; x.fillStyle = 'rgba(16,10,22,.9)'; x.beginPath(); x.arc(sx, y + a / 2, z * 0.56, 0, 7); x.fill(); x.lineWidth = 1.2; x.strokeStyle = ap ? '#8D8A9C' : '#FFE08A'; x.stroke(); if (im) x.drawImage(im, sx - z * 0.38, y + a / 2 - z * 0.38, z * 0.76, z * 0.76); } // escudo: esta tropa revida; apagado, já revidou
    const q = Math.max(0, Math.min(1, v.vida / (s.n0 * U[s.tipo].pv))); x.fillStyle = '#17131F'; x.fillRect(l, y + a + 1, w, hh + 1); x.fillStyle = q > 0.6 ? '#8CCB6B' : q > 0.3 ? '#F0C04A' : '#F0693C'; x.fillRect(l + 0.5, y + a + 1.5, (w - 1) * q, hh);
  }
  function desenharEfeitos(v) { // ícones de estado, sempre por baixo das placas
    if (v.morto || v.alfa < 0.6 || v.entra) return; const s = v.s, p = px(v), S = G.S * p.k;
    const es = []; for (const k in s.ef) if (efDe(s, k)) es.push(k); if (s.acido) es.push('acido'); if (s.pavor) es.push('pavor'); if (s.defende) es.push('defende'); if (s.esperou && !s.agiu) es.push('esperou');
    es.slice(0, 4).forEach((k, i) => { const E1 = efDe(s, k), im = icone(E1[0], E1[1]), z = Math.max(13, S * 0.31), ex = p.x + p.w * 0.38, ey = p.y - p.h * 0.12 - i * (z + 3); x.fillStyle = 'rgba(16,10,22,.86)'; x.beginPath(); x.arc(ex, ey, z * 0.62, 0, 7); x.fill(); x.lineWidth = 1; x.strokeStyle = E1[1]; x.stroke(); if (im) x.drawImage(im, ex - z * 0.42, ey - z * 0.42, z * 0.84, z * 0.84); });
  }
  function etiqueta(p, alt, txt, pul) { const fs = Math.max(13, G.S * 0.27); x.font = `700 ${fs}px "Alegreya Sans", sans-serif`; const w = x.measureText(txt).width + fs * 1.4, a = fs * 1.7, l = Math.max(4, Math.min(G.w - w - 4, p.x - w / 2)), y = Math.max(G.y0 - G.S * 0.5, p.y - alt - a - G.S * 0.12); x.fillStyle = 'rgba(70,20,8,.94)'; x.strokeStyle = `rgba(255,176,84,${0.65 + pul * 0.35})`; x.lineWidth = 2; x.beginPath(); x.rect(l, y, w, a); x.fill(); x.stroke(); x.fillStyle = '#FFE3B0'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, l + w / 2, y + a / 2 + 1); }
  function setas(cam) { // caminho até a casa escolhida
    if (!cam || cam.length < 2) return; x.save(); x.lineCap = x.lineJoin = 'round'; for (const [cor, w] of [['rgba(23,19,31,.75)', 0.16], ['#FFE08A', 0.08]]) { x.strokeStyle = cor; x.lineWidth = G.S * w; x.setLineDash(w < 0.1 ? [G.S * 0.2, G.S * 0.16] : []); x.lineDashOffset = -agora() / 30; x.beginPath(); cam.forEach((c, i) => { const p = ctr(c.x, c.y); if (i) x.lineTo(p.x, p.y); else x.moveTo(p.x, p.y); }); x.stroke(); } x.restore();
  }
  function obstaculo(o) { const l = D.PEDRAS[(UI.fundoDe(cfg.no, cfg.inverno) || '').replace(/^.*\/|\.\w+$/g, '')] || D.PEDRAS.padrao, src = UI.arte(['terrain/' + l[o.v % l.length], 'terrain/pedra-1']), im = UI.imagem(src), p = ctr(o.x, o.y), S = G.S * p.k; if (!im.complete || !im.naturalWidth) return; const e = S * 1.46 / Math.max(im.naturalWidth, im.naturalHeight * 0.75), w = im.naturalWidth * e, a = im.naturalHeight * e; x.fillStyle = 'rgba(10,6,10,.35)'; x.beginPath(); x.ellipse(p.x, p.y + p.h * 0.24, w * 0.42, S * 0.2, 0, 0, 7); x.fill(); x.drawImage(im, p.x - w / 2, p.y + p.h * 0.36 - a, w, a); }
  /* Casas barradas pelas lanças. Na formação, as nossas, se houver montado do outro lado; na luta, as do inimigo de quem está agindo, ou as de quem está sob o cursor */
  function lancas(s) {
    const temMontado = l => b.esq.some(z => z.n > 0 && z.lado === l && B.montada(z.tipo)), f = foco && esqEm(foco); let lado = null, so = null;
    if (b.fase === 'posicao') { if (temMontado(1)) lado = 0; } else if (tocando || !humano) return; else if (f && U[f.tipo].tracos.includes('parede') && temMontado(1 - f.lado)) { lado = f.lado; so = f; } else if (f && f.lado === 1 && B.montada(f.tipo)) lado = 0; else if (s && B.montada(s.tipo)) lado = 1;
    if (lado === null) return; const z = Object.keys(so ? Object.fromEntries(B.vizinhos(so.x, so.y).map(p => [B.K(p.x, p.y), 1])) : B.zonaDe(b, lado)).map(k => ({ x: k % W, y: Math.floor(k / W) })); if (!z.length) return;
    const g = regiao('lancas', b.rodada + '.' + b.fase + '.' + z.map(c => c.x + '.' + c.y).join(), z); mancha(g, lado ? 'rgba(150,30,30,.2)' : 'rgba(70,120,200,.2)', lado ? '#E0674A' : '#8FB8F2', 2);
    x.save(); x.clip(g.cheio); x.lineWidth = 1.4; x.strokeStyle = lado ? 'rgba(255,150,120,.5)' : 'rgba(170,205,255,.5)'; x.beginPath(); for (let k = -G.a; k < G.w; k += Math.max(10, G.S * 0.24)) { x.moveTo(k, G.a); x.lineTo(k + G.a, 0); } x.stroke(); x.restore(); // hachura: não depende só da cor
  }
  function desenhar(t) {
    x.setTransform(1, 0, 0, 1, 0, 0); if (!fundo && !pintarFundo()) { x.fillStyle = '#17131F'; x.fillRect(0, 0, cv.width, cv.height); return; }
    x.drawImage(tabela, 0, 0); x.setTransform(G.dpr, 0, 0, G.dpr, 0, 0); if (trem > t && !UI.reduzido()) { const k = Math.min(1, (trem - t) / 160) * G.S * 0.085 * forcaTrem; x.translate(Math.sin(t / 9) * k, Math.cos(t / 11) * k); }
    const s = b.atual !== null ? b.esq[b.atual] : null, pul = 0.5 + 0.5 * Math.sin(t / 380);
    const casas = r => Object.keys(r).filter(k => r[k].d && !r[k].bloq).map(k => ({ x: k % W, y: Math.floor(k / W) }));
    if (b.fase === 'posicao') { const z = []; for (let y = 0; y < H; y++) for (let x = 0; x < B.colunas(b); x++) z.push({ x, y }); mancha(regiao('inicio', String(B.colunas(b)), z), 'rgba(107,47,160,.3)', 'rgba(240,206,130,.95)', 2); if (foco && foco.x < B.colunas(b)) pinta(foco, 0.94, 'rgba(232,184,74,.38)', '#FFE7A8', 1.6); }
    lancas(s);
    if (pendente !== null) pinta(b.esq[pendente], 0.94, 'rgba(255,216,107,.3)', '#FFF0B8', 2.4);
    b.armadilhas.forEach(a => { if (a.lado === 0) { pinta(a, 0.78, 'rgba(60,34,16,.55)', 'rgba(232,184,74,.7)', 1.2); const im = icone('flanquear', '#F0CE8C'), p = ctr(a.x, a.y); if (im) x.drawImage(im, p.x - G.S * 0.25, p.y - G.S * 0.25, G.S * 0.5, G.S * 0.5); } });
    if (humano && !tocando && s) {
      if (poder) { const tp = D.PODERES[poder].alvo; if (tp !== 'casa') B.alvosPoder(b, 0, poder).forEach(i => mirar4(b.esq[i], 0.93, tp === 'aliado' ? `rgba(120,200,120,${0.2 + pul * 0.16})` : `rgba(230,90,50,${0.2 + pul * 0.16})`, tp === 'aliado' ? '#BFE8A0' : '#FF8A5C', 2.6)); if (casasPod.length) mancha(regiao('poder', casasPod.map(c => c.x + '.' + c.y).join(), casasPod), 'rgba(255,190,80,.4)', '#FFE7A8', 2.4); }
      else {
        if (alc && mira !== 'cura') { const l = casas(alc); if (l.length) mancha(regiao('alcance', b.rodada + '.' + s.id + '.' + s.x + '.' + s.y + '.' + l.length, l), 'rgba(255,246,220,.2)', '#F0CB6E', 2); }
        alv.forEach(a => mirar4(b.esq[a.alvo], 0.93, `rgba(200,50,26,${0.16 + pul * 0.16})`, '#FF6B45', 2.8)); cura.forEach(i => mirar4(b.esq[i], 0.93, `rgba(120,200,120,${0.12 + pul * 0.12})`, '#BFE8A0', 2.2));
      }
      pinta(s, 0.95, null, 'rgba(20,10,6,.6)', 5); pinta(s, 0.95, null, '#FFE08A', 2.6);
    }
    if (mirado && humano && !tocando) { if (mirado.casa) { setas(B.caminho(alc, mirado.casa.x, mirado.casa.y)); marcarGolpe(mirado.casa, mirado.alvo !== undefined ? b.esq[mirado.alvo] : null); } if (mirado.alvo !== undefined) mirar4(b.esq[mirado.alvo], 0.96, null, '#FFF0B8', 3.4); const op = mirado.casa && alc[B.K(mirado.casa.x, mirado.casa.y)]; if (op && op.op) op.op.forEach(i => mirar4(b.esq[i], 0.9, `rgba(255,150,40,${0.2 + pul * 0.2})`, '#FFB347', 3)); }
    else if (foco && b.fase === 'luta') { const f = esqEm(foco); if (f) { if (f.lado === 1 && humano && !tocando) { const l = casas(B.alcance(b, f)); if (l.length) mancha(regiao('ameaca', b.rodada + '.' + f.id + '.' + f.x + '.' + f.y + '.' + l.length, l), 'rgba(184,57,37,.17)', 'rgba(255,128,92,.7)', 1.6); } pinta(f, 0.95, null, COR[f.lado].l, 2.2); } }
    const queima = b.eclipse && b.eclipse.alvo !== null && b.esq[b.eclipse.alvo].n > 0 ? b.esq[b.eclipse.alvo] : null; if (queima) pinta(queima, 0.98, `rgba(110,180,255,${0.26 + pul * 0.34})`, `rgba(200,230,255,${0.6 + pul * 0.4})`, 3.4);
    V.forEach(v => desenharBase(v, t));
    // o esquadrão sob o cursor ganha contorno, e quem estiver na frente dele fica translúcido
    const alvoF = mirado && mirado.alvo !== undefined ? b.esq[mirado.alvo] : foco && !tocando ? esqEm(foco) : null, df = alvoF && V[alvoF.id], pf = df && px(df), hf = df && dim(alvoF.tipo, pf.k).h, tapa = v => df && v !== df && !v.morto && prof(v) > prof(df) && px(v).y - pf.y < hf && Math.abs(px(v).x - pf.x) < G.S * 1.15;
    const it = V.map(v => ({ y: prof(v) + (v.morto ? -0.4 : 0), f: () => desenharEsq(v, t, tapa(v) ? 0.42 : 1, v === df ? COR[v.s.lado].l : null) })).concat(b.obst.map(o => ({ y: prof(uv(o.x, o.y)) - 0.01, f: () => obstaculo(o) }))).sort((p, q) => p.y - q.y); it.forEach(i => i.f());
    V.filter(v => U[v.s.tipo].gigante && !v.morto).forEach(g => { const p = px(g), d = dim(g.s.tipo, p.k); V.forEach(v => { if (v === g || v.morto || prof(v) >= prof(g)) return; const q = px(v); if (Math.abs(q.x - p.x) < d.w * 0.5 && q.y > p.y - d.h) desenharEsq(v, t, 0.5); }); }); // quem está atrás do gigante continua à vista
    setaGolpe(); V.forEach(desenharEfeitos); V.slice().sort((p, q) => (p === df) - (q === df) || prof(p) - prof(q)).forEach(desenharPlaca);
    if (queima && !tocando) etiqueta(px(V[queima.id]), dim(queima.tipo, px(V[queima.id]).k).h, queima.defende ? 'Sopro no próximo turno: em defesa' : 'Sopro no próximo turno: Defender', pul);
    if (humano && !tocando && foco && !queima) { const e = esqEm(foco); if (e && guardados.includes(e.id)) etiqueta(px(V[e.id]), dim(e.tipo, px(V[e.id]).k).h, 'As lanças barram a passagem', pul); }
    if (tec && b.fase !== 'fim') { x.save(); x.setLineDash([G.S * 0.3, G.S * 0.16]); x.lineDashOffset = -t / 50; pinta(tec, 0.99, null, '#FFFFFF', 3); x.restore(); }
    fxs = fxs.filter(f => t - f.t0 < f.dur); fxs.forEach(f => { if (t < f.t0) return; const e = A.efeitos[f.n], im = UI.imagem(e.src); if (!im.complete || !im.naturalWidth) return; const k = f.voa ? 0 : Math.min(e.n - 1, Math.floor((t - f.t0) / f.dur * e.n)), z = f.esc * G.S * (f.p && f.p.k || 1) / 72, q = f.voa ? (t - f.t0) / f.dur : 0, p = f.voa ? { x: f.a.x + (f.b.x - f.a.x) * q, y: f.a.y + (f.b.y - f.a.y) * q - Math.sin(q * Math.PI) * f.arco } : f.p; x.save(); x.translate(p.x, p.y); if (f.brilho) x.globalCompositeOperation = 'lighter'; if (f.voa) x.rotate(Math.atan2(f.b.y - f.a.y - Math.cos(q * Math.PI) * Math.PI * f.arco, f.b.x - f.a.x) + Math.PI / 2); else if (f.giro !== undefined) x.rotate(f.giro); x.drawImage(im, k * e.w, 0, e.w, e.h, -e.w * z * (f.ax === undefined ? 0.5 : f.ax), -e.h * z * (f.ay === undefined ? 0.5 : f.ay), e.w * z, e.h * z); x.restore(); });
    nums = nums.filter(n => t - n.t0 < n.dur); nums.forEach(n => { const q = (t - n.t0) / n.dur; if (q < 0) return; const y = n.y - (UI.reduzido() ? 0.4 : Math.pow(q, 0.55)) * G.S * 0.8, k = q < 0.12 ? 0.6 + q / 0.12 * 0.5 : 1; x.globalAlpha = q > 0.72 ? (1 - q) / 0.28 : 1; x.font = `800 ${Math.max(13, G.S * n.tam * k)}px "Cinzel", serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = Math.max(3, G.S * 0.075); x.lineJoin = 'round'; x.strokeStyle = 'rgba(16,8,18,.92)'; x.strokeText(n.txt, n.x, y); x.fillStyle = n.cor; x.fillText(n.txt, n.x, y); if (n.sub) { x.font = `700 ${Math.max(13, G.S * 0.25)}px "Alegreya Sans", sans-serif`; x.strokeText(n.sub, n.x, y + G.S * n.tam * 0.85); x.fillStyle = '#FFE9C8'; x.fillText(n.sub, n.x, y + G.S * n.tam * 0.85); } x.globalAlpha = 1; });
  }
  function laco(t) { if (!vivo()) return; rodando = requestAnimationFrame(laco); if (!document.hidden) desenhar(t); }

  /* ---------- Animação dos eventos ---------- */
  function anima(v, nomes, o) { const s = sprite(v.s.tipo), n = nomes.find(k => s.anims[k]); if (!n) return { dur: 260 * T(), hit: 130 * T() }; const d = s.anims[n], f = Math.max(0.12, T()); v.anim = Object.assign({ n, t0: agora(), f }, o); return { dur: d.frames.length * d.ms * f, hit: (d.hit === undefined || d.hit === null ? Math.floor(d.frames.length / 2) : d.hit) * d.ms * f }; }
  function tween(ms, f) { ms *= T(); if (ms < 12) { f(1); return Promise.resolve(); } const i = agora(); return new Promise(ok => { const p = () => { if (!vivo()) return ok(); const q = Math.min(1, (agora() - i) / ms); f(q); if (q < 1) requestAnimationFrame(p); else ok(); }; p(); }); }
  const peito = v => { const p = px(v), d = dim(v.s.tipo, p.k); return { x: p.x, k: p.k, y: p.y - d.h * (U[v.s.tipo].gigante ? 0.3 : 0.42) }; }, boca = v => { const p = px(v), d = dim(v.s.tipo, p.k); return U[v.s.tipo].gigante ? { x: p.x + (v.vira ? -1 : 1) * d.w * 0.42, y: p.y - d.h * 0.42 } : peito(v); };
  function efeito(n, p, esc, o) { const e = A.efeitos[n]; if (e) fxs.push(Object.assign({ n, p, esc, t0: agora(), dur: e.n * e.ms * Math.max(0.35, T()), brilho: true }, o)); }
  function numero(v, txt, cor, tam, sub) { const p = px(v), d = dim(v.s.tipo, p.k), t = agora(), perto = nums.filter(n => Math.abs(n.x - p.x) < G.S * 1.3 && t - n.t0 < 700).length; nums.push({ v, x: p.x, y: p.y - Math.min(d.h, G.S * 3) * 0.8 - perto * Math.max(22, G.S * 0.36), txt, cor, tam: tam || 0.46, sub, t0: t, dur: Math.max(620, 1150 * T()) }); }
  const cn = s => `<span class="${s.lado ? 'n1' : 'n0'}">${U[s.tipo].nome}</span>`;
  function anotar(html, cls) { const l = h('li', { class: cls || '', html }); registro.lista.append(l); while (registro.lista.children.length > 140) registro.lista.firstChild.remove(); registro.lista.scrollTop = 1e6; registro.ult.innerHTML = html; }
  const vigia = (v, w) => { const d = px(w).x - px(v).x; if (Math.abs(d) > 3) v.vira = d < 0; }; // olha para onde vai
  async function tocar(evs) {
    const meuV = V; for (let i = V.length; i < b.esq.length; i++) { const s = b.esq[i]; V.push(Object.assign({ s, n: s.n, vida: B.pvTotal(s), alfa: 0, morto: false, vira: s.lado === 1, dx: 0, dy: 0, pisca: -1e4, anim: null, cai: 0 }, uv(s.x, s.y))); }
    tocando = true; mirado = null; mostrarPrevia(null); pintarAcoes(); pintarPainel(); cv.style.cursor = 'default';
    for (let i = 0; i < evs.length && vivo() && V === meuV; i++) {
      const e = evs[i], v = e.id !== undefined ? V[e.id] : null, w = e.alvo !== undefined && e.alvo !== null ? V[e.alvo] : null;
      try { switch (e.t) {
        case 'rodada': cabecalho(); anotar(`Rodada ${e.n}${e.exaustao ? '. A exaustão aumenta todo o dano.' : ''}`, 'rod'); faixa(`Rodada ${e.n}`, e.exaustao ? 'Exaustão: todos ferem mais' : ''); SOM.tocar('turno-sino', 0.35); await dorme(480); break;
        case 'turno': pintarFila(); foco = null; await dorme(b.esq[e.id].lado || auto ? 170 : 60); break;
        case 'mover': {
          const c = e.caminho.map(q => uv(q.x, q.y)); if (c.length < 2) break; vigia(v, c[c.length - 1]); anima(v, ['move', 'idle'], { laco: true }); SOM.tocar(U[v.s.tipo].voa ? 'asas' : U[v.s.tipo].vel >= 7 && !v.s.lado ? 'cavalo-galope' : 'selecionar', 0.25);
          const ms = Math.min(U[v.s.tipo].chefe ? 1100 : 720, (e.voo ? 85 : 125) * (c.length - 1) + 60); await tween(ms, q => { const z = q * (c.length - 1), k = Math.min(c.length - 2, Math.floor(z)), f = z - k; v.u = c[k].u + (c[k + 1].u - c[k].u) * f; v.v = c[k].v + (c[k + 1].v - c[k].v) * f; v.dy = -Math.abs(Math.sin(z * Math.PI)) * (e.voo ? 0.12 : 0.07); }); v.dy = 0; v.anim = null; if (U[v.s.tipo].gigante) { tremer(160); SOM.tocar('pedra-arremesso', 0.5); } break; }
        case 'atacar': {
          if (e.reacao) await dorme(230); vigia(v, w); const a = anima(v, ['attack', 'slam', 'magic', 'ranged']), pv = px(v), pw = px(w), dd = Math.hypot(pw.x - pv.x, pw.y - pv.y) || 1, lx = (pw.x - pv.x) / dd * 0.42, ly = (pw.y - pv.y) / dd * 0.3, t0 = agora();
          SOM.tocar(sonsDe(v.s.tipo).golpe, 0.55, 0.94 + Math.random() * 0.12); (async () => { while (vivo()) { const q = (agora() - t0) / Math.max(60, a.dur); if (q >= 1) break; const k = Math.sin(Math.min(1, q * 1.15) * Math.PI); v.dx = lx * k; v.dy = ly * k; await new Promise(r => requestAnimationFrame(r)); } v.dx = v.dy = 0; })(); if (e.parede || e.oport) numero(v, e.oport ? 'Oportunidade' : D.TRACOS.parede.nome, '#FFE08A', 0.28); await UI.espera(a.hit); if (U[v.s.tipo].gigante) tremer(220, 1.6); break; }
        case 'atirar': {
          vigia(v, w); const pj = U[v.s.tipo].projetil || 'flecha', a = anima(v, ['ranged', 'magic', 'attack']); await UI.espera(a.hit); SOM.tocar(SOM_T[pj] || 'arco', 0.5, 0.95 + Math.random() * 0.1); const p = boca(v), q = peito(w), dist = Math.hypot(q.x - p.x, q.y - p.y), dur = Math.max(70, dist / G.S * 62 * T());
          if (pj === 'luz') { const pw = px(w); efeito('luz-sagrada', { x: pw.x, y: pw.y + G.S * 0.25 }, 0.62, { ay: 0.97 }); await UI.espera(260 * Math.min(1, T())); }
          else { const n = pj === 'acido' ? 'flecha-osso' : pj, tres = /flecha|osso/.test(n), arco = /flecha/.test(n) ? G.S * 0.75 : G.S * 0.25; for (let k = 0; k < (tres ? 3 : 1); k++) fxs.push({ n, voa: true, a: { x: p.x, y: p.y + (tres ? (k - 1) * G.S * 0.12 : 0) }, b: { x: q.x + (tres ? (k - 1) * G.S * 0.16 : 0), y: q.y }, arco, esc: tres ? 1.35 : 1.15, t0: agora() + k * 45 * T(), dur, brilho: !tres }); await UI.espera(dur + (tres ? 60 * T() : 0)); if (n === 'bola-de-fogo') { efeito('explosao-fogo', peito(w), 1.35); SOM.tocar('explosao', 0.5); tremer(160); } else if (n === 'missil-sombrio') efeito('magia-sombria', peito(w), 1.5); } break; }
        case 'dano': {
          const s = w.s, u = U[s.tipo], cheio = e.dano - (e.absorvido || 0); w.n = e.n; w.vida = e.n > 0 ? (e.n - 1) * u.pv + e.topo : 0; w.pisca = agora(); anima(w, ['defend']); const forte = e.baixas >= Math.max(1, s.n0 * 0.3) || (u.chefe && cheio > u.pv * 0.12); numero(w, cheio > 0 ? `−${num(cheio)}` : 'Absorvido', cheio > 0 ? (s.lado ? '#FFF0C8' : '#FF9C86') : '#9ED2FF', forte ? 0.6 : 0.46, e.baixas && !u.chefe ? plural(e.baixas, 'caiu', 'caíram') : ''); if (forte) tremer(90);
          const por = e.chamas ? 'O fogo' : e.armadilha ? 'A armadilha' : e.poder ? D.PODERES[e.poder].nome : e.eclipse ? D.TRACOS.eclipse.nome : e.de !== undefined ? cn(b.esq[e.de]) : ''; anotar(`${por}${e.oport ? ' (oportunidade)' : e.reacao ? ' (revide)' : ''}: ${num(e.dano)} em ${cn(s)}${e.baixas ? `, ${plural(e.baixas, 'baixa', 'baixas')}` : ''}.`); if (!e.area) SOM.tocar(um(sonsDe(s.tipo).dor), 0.32, 0.92 + Math.random() * 0.16);
          falaMeio(s); pintarInfo(); pintarEnf(); const prox = evs[i + 1]; if (!(prox && prox.t === 'dano' && (prox.area || prox.poder))) await dorme(210); break; }
        case 'rufo': { anotar(`${cn(v.s)} manda tocar os tambores. Eles ferem 20% mais até o fim da próxima rodada.`, 'mau'); faixa(D.TRACOS.tambores.nome, 'Eles ferem 20% mais até o fim da próxima rodada', 'mau'); SOM.tocar('tambores-guerra', 0.9); SOM.tocar('orc-dor', 0.4); anima(v, ['magic', 'attack']); V.forEach(z => { if (z.s.lado && z.s.n > 0 && !z.morto) { z.pisca = agora(); efeito('labareda', { x: px(z).x, y: px(z).y + G.S * 0.25 }, 0.8, { ay: 0.86 }); } }); tremer(420, 1.2); await dorme(1000); break; }
        case 'debandada': { anotar('Sem quem mande, eles largam as armas e correm.', 'bom'); faixa('Debandada', 'O inimigo larga as armas e corre', 'pod'); SOM.tocar('trompa-vitoria', 0.6); const l = e.ids.map(i => V[i]); l.forEach(z => { z.vira = false; anima(z, ['move', 'idle'], { laco: true }); z.u0 = z.u; }); await tween(1500, q => l.forEach((z, k) => { const f = Math.max(0, Math.min(1, q * 1.25 - k * 0.05)); z.u = z.u0 + f * f * 6; z.dy = -Math.abs(Math.sin(f * 14)) * 0.07; z.alfa = 1 - f; })); l.forEach(z => { z.alfa = 0; z.morto = true; }); break; }
        case 'morrer': { const s = v.s; if (colosso(s.tipo)) { await queda(v); break; } anotar(e.some ? `${cn(s)} volta para o chão.` : `${cn(s)}: esquadrão destruído.`, e.some ? 'pod' : 'morte'); SOM.tocar(um(sonsDe(s.tipo).morte), 0.5); const tem = sprite(s.tipo).anims.death, a = tem ? anima(v, ['death'], { fica: true }) : { dur: 0 }; v.morto = true; if (U[s.tipo].chefe) { tremer(1200, 2); for (let k = 0; k < 5; k++) efeito('explosao-fogo', { x: peito(v).x + (k - 2) * G.S * 0.8, y: peito(v).y - (k % 2) * G.S }, 2, { t0: agora() + k * 160 }); SOM.tocar('explosao', 0.8); await dorme(900); } else await UI.espera(a.dur * 0.7); (async () => { await tween(U[s.tipo].chefe ? 1100 : 520, q => { v.alfa = 1 - q; if (!tem) v.cai = q; }); v.alfa = 0; })(); pintarFila(); break; }
        case 'curar': { const a = anima(v, ['magic', 'attack']); SOM.tocar('cura', 0.6); await UI.espera(a.hit); break; }
        case 'cura': w.n = e.n; w.vida = (e.n - 1) * U[w.s.tipo].pv + e.topo; efeito('cura', peito(w), 1.5); numero(w, `+${num(e.cura)}`, '#BFF0A0', 0.46, e.volta ? plural(e.volta, 'volta', 'voltam') : ''); anotar(`${cn(w.s)}: ${num(e.cura)} PV recuperados${e.volta ? `, ${plural(e.volta, 'volta à luta', 'voltam à luta')}` : ''}.`, 'bom'); await dorme(420); break;
        case 'surge': efeito('teleporte', ctr(e.de.x, e.de.y), 1.8); SOM.tocar('rajada-vento', 0.6); v.alfa = 0; await dorme(220); Object.assign(v, uv(e.x, e.y)); v.alfa = 1; efeito('teleporte', ctr(e.x, e.y), 1.8); await dorme(260); break;
        case 'invoca': Object.assign(v, uv(e.x, e.y)); efeito('teleporte', ctr(e.x, e.y), 2.2); SOM.tocar('pedra-arremesso', 0.7); tremer(220); await tween(420, q => { v.alfa = q; }); v.alfa = 1; anotar(`${cn(v.s)} se levanta do chão.`, 'pod'); pintarFila(); break;
        case 'ultima': numero(v, 'Última Fileira', '#FFE08A', 0.34); anotar(`${cn(v.s)}: um ficou de pé.`, 'bom'); await dorme(320); break;
        case 'efeito': { if (e.nome) { numero(v, e.nome, e.mau ? '#FF9A6A' : '#F6D27A', 0.28); await dorme(180); break; } const nm = { muralha: D.PODERES.muralha.nome, presa: D.PODERES.presa.nome, nevoa: D.PODERES.nevoa.nome, veu: D.PODERES.veu.nome, acido: `Defesa −${e.v}`, pavor: `Moral −${e.v}` }[e.ef]; if (nm) numero(v, nm, (EF[e.ef] || [0, '#fff'])[1], 0.28); await dorme(e.ef === 'acido' || e.ef === 'pavor' ? 60 : 320); break; }
        case 'moral': numero(v, e.bom ? 'Ímpeto' : 'Hesita', e.bom ? '#FFE08A' : '#D9B6FF', 0.36, e.bom ? 'age de novo' : 'perde a vez'); anotar(`${cn(v.s)}: ${e.bom ? 'moral alta, agem de novo.' : 'moral baixa, perdem a vez.'}`, e.bom ? 'bom' : 'mau'); SOM.tocar(e.bom ? 'fanfarra' : 'lamento-espectro', 0.3); await dorme(520); break;
        case 'poder': await animarPoder(e); break;
        case 'armadilha': efeito('teleporte', ctr(e.x, e.y), 1.6); SOM.tocar('pedra-arremesso', 0.6); await dorme(180); break;
        case 'eclipse-marca': { pintarAcoes(); const o = V[e.alvo]; anotar(`${cn(b.esq[e.id])} mira em ${cn(o.s)}. Defender corta o dano pela metade.`, 'mau'); faixa(D.TRACOS.eclipse.nome, `${U[o.s.tipo].nome} na mira. Defender corta o dano pela metade.`, 'mau'); SOM.tocar(bravo(b.esq[e.id].tipo).rugido, 0.6); anima(V[e.id], ['rest', 'idle']); await dorme(950); break; }
        case 'eclipse': { // o golpe corre do chefe ao alvo
          const o = V[e.alvo], de = V[e.id], z = bravo(de.s.tipo); vigia(de, o); const a = anima(de, ['ranged', 'magic', 'attack']); SOM.tocar(z.rugido, 0.8); await UI.espera(a.hit); const p = boca(de), q = { x: px(o).x, y: px(o).y + G.S * 0.2 }; for (let k = 1; k <= 5; k++) efeito(z.efeitos[k % 2 ? 0 : 1], { x: p.x + (q.x - p.x) * k / 5, y: p.y + G.S + (q.y - p.y - G.S) * k / 5 }, 0.6 + k * 0.13, { ay: 0.98, t0: agora() + k * 70 * T() });
          SOM.tocar(z.estrondo, 0.9); tremer(620, 1.8); await dorme(420); efeito(z.efeitos[0], q, 1.5, { ay: 0.98 }); SOM.tocar(z.som, 0.9); efeito('labareda', q, 1.3, { ay: 0.86 }); await dorme(200); break; }
        case 'desperta': numero(v, 'Acordam', '#FFE08A', 0.34); anotar(`${cn(v.s)}: a pedra se mexe.`, 'mau'); efeito('teleporte', { x: px(v).x, y: px(v).y - G.S * 0.2 }, 1.5); SOM.tocar('pedra-arremesso', 0.6); await dorme(360); break;
        case 'fecha': v.n = e.n; v.vida = (e.n - 1) * U[v.s.tipo].pv + e.topo; numero(v, `+${num(e.cura)}`, '#BFF0A0', 0.34, 'a ferida fecha'); anotar(`${cn(v.s)}: a ferida fechou, ${num(e.cura)} PV de volta.`, 'mau'); await dorme(260); break;
        case 'cauteriza': numero(v, 'Queimado', '#FFB07A', 0.34, 'a ferida não fecha'); anotar(`${cn(v.s)}: o fogo de ontem não deixa a ferida fechar.`, 'bom'); await dorme(240); break;
        case 'esperar': numero(v, 'Espera', '#D9CFE8', 0.3); await dorme(200); break;
        case 'defender': numero(v, 'Defende', '#FFF0C0', 0.3); await dorme(220); break;
        case 'fim': pintarFila(); faixa(e.vencedor === 0 ? 'Vitória' : e.motivo === 'recuo' ? 'Retirada' : e.motivo === 'tempo' ? 'A noite caiu' : 'Derrota', '', e.vencedor === 0 ? 'bom' : 'mau'); await UI.espera(1100 * Math.max(0.5, T())); break;
      } } catch (x) { console.error(x); } // um efeito que falhe não pode prender a batalha
    }
    if (V !== meuV) return; V.forEach(v => { const s = v.s; v.n = s.n; v.vida = B.pvTotal(s); if (s.n > 0 && !v.morto) Object.assign(v, uv(s.x, s.y)); }); tocando = false;
  }
  async function queda(v) { // o chefe voador tenta subir, perde o ar e cai
    const z = bravo(v.s.tipo);
    anotar(`${cn(v.s)} caiu.`, 'morte'); SOM.tocar(z.dor, 1); v.entra = true; const o = { u: v.u, v: v.v }; anima(v, ['move', 'idle'], { laco: true }); SOM.tocar('asas', 0.9); for (let k = 0; k < 4; k++) efeito(z.efeitos[k % 2 ? 0 : 1], { x: peito(v).x + (k - 1.5) * G.S * 0.9, y: peito(v).y + G.S * 0.6 }, 1.1, { t0: agora() + k * 170, ay: 0.9 });
    await tween(1100, q => desloca(v, o, Math.sin(q * 16) * 0.1, -Math.sin(q * Math.PI * 0.5) * 1.1)); await tween(380, q => { desloca(v, o, 0, -1.1 * (1 - q * q)); v.cai = q * 0.5; }); SOM.tocar('explosao', 0.9); tremer(1300, 2.6); for (let k = 0; k < 5; k++) efeito('teleporte', { x: px(v).x + (k - 2) * G.S * 0.8, y: px(v).y }, 1.8, { t0: agora() + k * 40 });
    const tem = sprite(v.s.tipo).anims.death; if (tem) anima(v, ['death'], { fica: true }); await dorme(900); v.morto = true; await tween(1300, q => { v.alfa = 1 - q; }); v.alfa = 0; v.entra = false; pintarFila();
  }
  /* Balão de quem comanda o outro lado */
  let falou = false;
  function balao(texto) {
    if (!texto || !raiz) return; raiz.querySelectorAll('.b-balao').forEach(e => e.remove()); const m = D.COMANDANTES[cfg.comandante], e = h('div', { class: 'b-balao k-painel papel', role: 'status' }, UI.retrato(m.tipo, 'redondo'), h('span', {}, h('b', {}, m.nome), h('i', {}, texto))); raiz.querySelector('.b-baixo').prepend(e); anotar(`<b>${m.nome}:</b> “${texto}”`, 'voz'); setTimeout(() => { e.classList.add('sai'); setTimeout(() => e.remove(), 400); }, 3200 + texto.length * 45);
  }
  const cmd = () => (cfg.comandante !== null && cfg.comandante !== undefined ? D.COMANDANTES[cfg.comandante] : null);
  function falaEntrada() { const m = cmd(); if (!m) return; const f = m.falas, k = f.entradaSe && JOGO.estado && Object.keys(f.entradaSe).find(q => C.temMarca(JOGO.estado, q)); balao(k ? f.entradaSe[k] : f.entrada); }
  /* O comandante perdeu metade da vida, ou metade da tropa que leva o nome dele */
  function falaMeio(s) { const m = cmd(); if (!m || falou || s.tipo !== m.tipo || !s.lado) return; const l = b.esq.filter(e => e.lado && e.tipo === m.tipo), tem = l.reduce((t, e) => t + B.pvTotal(e), 0), era = l.reduce((t, e) => t + e.n0 * U[e.tipo].pv, 0); if (tem > era / 2 || tem <= 0) return; falou = true; balao(m.falas.meio); }
  /* Cada magia com o desenho e o som dela. Só aparência: dano, área e Vigor vêm prontos do motor */
  const noCampo = c => c.x >= 0 && c.y >= 0 && c.x < W && c.y < H;
  async function lanca(n, q, o) { // projétil que desce sobre um ponto, vindo do lado de quem lança
    const s = o.lado ? 1 : -1, dur = Math.max(120, (o.dur || 380) * T()); fxs.push({ n, voa: true, a: { x: q.x + s * G.S * (o.de || 3.4), y: q.y - G.S * (o.alto || 3.2) }, b: q, arco: 0, esc: o.esc || 1.4, t0: agora() + (o.atraso || 0), dur, brilho: true }); await UI.espera(dur + (o.atraso || 0)); }
  const MAGIA = {
    estrela: async e => { const q = ctr(e.x, e.y); for (let k = 0; k < 3; k++) efeito(k % 2 ? 'raio-2' : 'raio-1', { x: q.x + (k - 1) * G.S * 0.9, y: q.y + G.S * 0.2 }, 1, { ay: 0.98, t0: agora() + k * 90 }); SOM.tocar('trovao', 0.9); SOM.tocar('raio', 0.6); tremer(480, 1.6); await dorme(360); }, // Devolver a Tempestade, no tutorial
    lanca: async (e, w) => { const q = px(w); efeito('raio-1', { x: q.x, y: q.y + G.S * 0.2 }, 0.85, { ay: 0.98 }); SOM.tocar('raio', 0.8); tremer(180); await dorme(200); }, // Lança Condutora, no tutorial
    fogo: async e => { const q = ctr(e.x, e.y); SOM.tocar('fogo', 0.7); await lanca('bola-de-fogo', q, { lado: e.lado, esc: 2 }); e.casas.filter(noCampo).forEach((c, k) => { const z = ctr(c.x, c.y); efeito('explosao-fogo', { x: z.x, y: z.y - G.S * 0.15 }, c.x === e.x && c.y === e.y ? 1.7 : 1.05, { t0: agora() + (c.x === e.x && c.y === e.y ? 0 : 60 + k * 14) }); }); SOM.tocar('explosao', 0.9); tremer(480, 1.6); await dorme(420); },
    misseis: async (e, w) => { const q = peito(w); SOM.tocar('missil-magico', 0.7); await Promise.all([0, 1, 2].map(k => lanca('missil-arcano', { x: q.x + (k - 1) * G.S * 0.16, y: q.y }, { lado: e.lado, alto: 1 + k, atraso: k * 70, esc: 0.9 }))); efeito('missil-arcano-impacto', q, 1.2); await dorme(200); },
    arcano: async (e, w) => { const q = peito(w); SOM.tocar('missil-magico', 0.8); await lanca('missil-arcano', q, { lado: e.lado, esc: 1.7, dur: 300 }); efeito('missil-arcano-impacto', q, 1.7); tremer(180); await dorme(220); },
    relampago: async e => { e.alvos.forEach((i, k) => { const q = px(V[i]); efeito(k % 2 ? 'raio-2' : 'raio-1', { x: q.x, y: q.y + G.S * 0.2 }, 0.85, { ay: 0.98, t0: agora() + k * 110 }); }); SOM.tocar('raio', 0.8); tremer(180); await dorme(320); },
    'tempestade-gelo': async e => { const l = e.casas.filter(noCampo); SOM.tocar('rajada-vento', 0.8); await Promise.all(l.map((c, k) => lanca('missil-gelo', ctr(c.x, c.y), { lado: e.lado, de: 1.2, dur: 300, atraso: (k * 37) % 120, esc: 1 }))); l.forEach(c => efeito('gelo-impacto', ctr(c.x, c.y), 1.2)); tremer(260); await dorme(320); },
    'tempestade-arcana': async e => { const l = e.casas.filter(noCampo); SOM.tocar('missil-magico', 0.8); l.forEach((c, k) => efeito(k % 3 ? 'missil-arcano-impacto' : 'magia-sombria', ctr(c.x, c.y), 1.35, { t0: agora() + (k * 53) % 260 })); await dorme(220); SOM.tocar('explosao', 0.5); tremer(380, 1.4); await dorme(260); }
  };
  async function animarPoder(e) {
    const p = D.PODERES[e.poder], w = e.alvo !== undefined ? V[e.alvo] : null; pintarPainel(); if (e.trilha) { anotar(`${p.nome}: os inimigos agem por último nesta rodada.`, 'pod'); faixa(p.nome, 'O inimigo age por último'); await dorme(700); return; }
    anotar(`${D.GENERAIS[b.lados[e.lado].general.id].nome.split(' ')[0]} usa ${p.nome}.`, 'pod'); faixa(p.nome, '', 'pod'); await dorme(380);
    const vis = MAGIA[p.visual || e.poder]; if (vis) return vis(e, w);
    const rg = p.regra; if (rg && !['chuva', 'fosso'].includes(e.poder)) { // o desenho sai do tipo do poder
      if (rg.tipo === 'dano') { // sem desenho próprio em MAGIA: um clarão neutro, nunca raio nem fogo
        (e.casas ? e.casas.map(c => ctr(c.x, c.y)) : e.alvos.map(i => peito(V[i]))).forEach(q => efeito('teleporte', q, 1.8)); SOM.tocar(rg.magia ? 'missil-magico' : 'arco', 0.6); await dorme(260); }
      else if (rg.tipo === 'invoca' || rg.tipo === 'porta') { SOM.tocar('magia-sagrada', 0.5); await dorme(160); }
      else { const mau = p.alvo === 'inimigo', l = w ? [w] : V.filter(v => v.s.lado === e.lado && v.s.n > 0 && (!rg.so || B.grupo(v.s.tipo) === rg.so)); SOM.tocar(mau ? 'rajada-vento' : rg.tipo === 'cura' ? 'cura' : 'magia-sagrada', 0.6); l.forEach(v => efeito(mau ? 'teleporte' : 'halo-sagrado', mau ? peito(v) : { x: px(v).x, y: px(v).y - G.S * 0.3 }, mau ? 2 : 1.5)); await dorme(300); }
      return;
    }
    if (e.poder === 'chuva') { SOM.tocar('arco', 0.7); e.alvos.forEach((i, k) => { const q = peito(V[i]); for (let j = 0; j < 5; j++) fxs.push({ n: 'flecha', voa: true, a: { x: q.x - G.S * 3 + j * 7, y: q.y - G.S * 5 }, b: { x: q.x + (j - 2) * G.S * 0.17, y: q.y + (j % 2) * G.S * 0.2 }, arco: 0, esc: 1.4, t0: agora() + k * 60 + j * 38, dur: Math.max(120, 300 * T()) }); }); await dorme(420); }
    else if (e.poder === 'emboscada' || e.poder === 'nevoa') { SOM.tocar('rajada-vento', 0.8); if (w) efeito('teleporte', peito(w), 2.2); await dorme(260); }
    else if (e.poder === 'fosso') { SOM.tocar('pedra-arremesso', 0.6); e.casas.forEach(c => efeito('teleporte', ctr(c.x, c.y), 1.3)); await dorme(260); }
    else { SOM.tocar(e.poder === 'reserva' ? 'cura' : 'magia-sagrada', 0.6); (w ? [w] : V.filter(v => v.s.lado === e.lado && v.s.n > 0)).forEach(v => efeito('halo-sagrado', { x: px(v).x, y: px(v).y - G.S * 0.3 }, 1.5)); await dorme(320); }
  }
  function faixa(t, sub, cls) { raiz.querySelectorAll('.b-faixa').forEach(z => z.remove()); const e = h('div', { class: `b-faixa ${cls || ''}` }, h('b', {}, t), sub ? h('span', {}, sub) : null); raiz.append(e); const ms = (sub || cls === 'mau' ? 1500 : 700) * Math.max(0.6, UI.reduzido() ? 1 : T()); e.style.setProperty('--dur', ms + 'ms'); setTimeout(() => e.remove(), ms); }

  /* ---------- Painéis ---------- */
  function pintarFila() {
    if (b.fase !== 'luta') { fila.replaceChildren(); return; } const f = B.fila(b), max = G && G.w < 560 ? 7 : G && G.w < 900 ? 9 : 13, el = []; const chip = (id, k) => { const s = b.esq[id]; return UI.dica(h('button', { type: 'button', class: `q-chip ${k === 0 ? 'atual' : ''}`, 'data-esq': id, 'aria-label': `${U[s.tipo].nome}, ${s.n}`, onpointerenter: () => { foco = { x: s.x, y: s.y }; pintarInfo(); }, onpointerleave: () => { foco = null; pintarInfo(); } }, UI.contado(s.tipo, U[s.tipo].chefe ? null : s.n, k === 0 ? 'vez' : '')), dicaHTML(U[s.tipo].nome, k === 0 ? 'Age agora.' : null, [['Iniciativa', B.inicDe(b, s) < -50 ? 'por último' : B.inicDe(b, s)]])); };
    f.agora.slice(0, max).forEach((id, i) => el.push(chip(id, i))); if (el.length < max) { el.push(h('span', { class: 'q-rod' }, b.rodada + 1)); f.prox.slice(0, max - el.length + 1).forEach(id => el.push(chip(id, -1))); } fila.replaceChildren(...el);
  }
  function cabecalho() { cabeca.replaceChildren(h('h2', { class: 'k-titulo' }, b.fase === 'posicao' ? 'Formação' : `Rodada ${Math.max(1, b.rodada)}`), h('small', {}, D.NOS[cfg.no].nome)); }
  /* Enfermaria ao vivo: quantos voltam se a batalha terminar em vitória agora */
  function pintarEnf() {
    const e = raiz && raiz.querySelector('.g-enf'); if (!e) return; let volta = 0, perd = 0; b.esq.forEach(s => { if (s.lado) return; const c = s.n0 - s.n, r = Math.floor(c * (cfg.enfermaria || 0) / 100 + 0.5); volta += r; perd += c - r; });
    e.replaceChildren(h('span', { class: 'e-ic' }, ic('hospital')), h('span', {}, volta + perd ? [h('b', { class: 'ganho' }, `${volta === 1 ? 'volta' : 'voltam'} ${num(volta)}`), h('b', { class: 'perda' }, `${perd === 1 ? 'perdido' : 'perdidos'} ${num(perd)}`)] : 'sem baixas'));
  }
  const enfermaria = () => UI.dica(h('p', { class: 'g-enf' }), dicaHTML('Enfermaria', `Se vencer, ${cfg.enfermaria || 0}% das baixas de cada esquadrão voltam ao exército. Numa derrota, só ${cfg.retirada || 20}%.`));
  function pintarPainel() {
    const l = b.lados[0], g = l.general; if (!g) { painel.replaceChildren(UI.moldura(UI.casa(D.NOS[0].casa, 'emblema'), 'aliado'), h('div', { class: 'g-inf' }, h('b', {}, 'Guarnição'), ' ', h('small', {}, 'Sem general em campo'), enfermaria())); pintarEnf(); return; } const d = D.GENERAIS[g.id];
    painel.replaceChildren((r => { r.append(h('span', { class: 'k-num' }, g.nivel)); return r; })(TELAS.retratoAbre(UI.moldura(UI.retratoGeneral(g.id), 'aliado g-ret', null, d.nome), true, g.id, { onde: 'Em batalha.' })), h('div', { class: 'g-inf' }, h('b', {}, d.nome.split(' ')[0]), UI.dica(UI.barra(g.vigor, g.vigorMax || 20, 'vigor'), dicaHTML('Vigor', 'Paga os poderes. Um poder por rodada.')), enfermaria()),
      h('div', { class: `g-pod ${B.listaPoderes(g).length > 4 ? 'seis' : ''}` }, B.listaPoderes(g).map((p, i) => { const m = b.fase === 'posicao' ? 'Comece a batalha primeiro.' : humano && !tocando ? B.motivoPoder(b, 0, p) : 'Espere a vez de um esquadrão seu.', q = D.PODERES[p]; return botao({ id: 'poder-' + (i + 1), icone: q.icone, cls: `redondo poder ${poder === p ? 'sel' : ''}`, rotulo: q.nome, motivo: m, dicaTitulo: q.nome, dica: `${B.textoPoder(g, p)} <br><b>${B.custoPoder(b, 0, p)} de Vigor.</b> Tecla ${i + 1}.`, extra: h('span', { class: 'k-num' }, B.custoPoder(b, 0, p)), acao: () => escolherPoder(p) }); }))); pintarEnf();
  }
  const capital = () => { const q = JOGO.estado && JOGO.estado.batalhas[0]; return !!q && q.tipo === 'capital'; };
  function pintarAcoes() {
    if (b.fase === 'posicao') { const n3 = B.colunas(b) > 2 ? 'três' : 'duas', onde = emPe() ? `${n3} fileiras de baixo` : `${n3} primeiras colunas`; acoes.replaceChildren(h('span', { class: 'b-dica' }, UI.toque ? `Toque num esquadrão e depois numa casa das ${onde}.` : `Arraste os esquadrões nas ${onde}.`), botao({ id: 'comecar', icone: 'combate', texto: 'Começar', cls: 'forte grande', som: 'trompa-batalha', acao: comecar })); return; }
    const s = b.atual !== null ? b.esq[b.atual] : null, m = auto ? 'O automático está no comando.' : !humano || tocando ? 'Espere a sua vez.' : null, md = s && !s.lado ? s : null, temCura = md && U[md.tipo].cura, usosC = md ? md.usosCura : 0;
    acoes.replaceChildren(...[poder === 'fosso' && humano ? botao({ id: 'girar', texto: naTela(), cls: 'sel', rotulo: `Linha das estacas: ${naTela()}. Girar`, dica: 'Muda a linha das estacas: de pé ou deitada. Tecla R.', dicaTitulo: 'Girar', acao: girar }) : null, botao({ id: 'esperar', icone: 'esperar', texto: 'Esperar', motivo: m || (s && s.esperou ? 'Já esperou nesta rodada.' : null), dica: 'Age no fim da rodada. Tecla W.', dicaTitulo: 'Esperar', acao: () => fazer({ t: 'esperar' }) }), botao({ id: 'defender', icone: 'defender', texto: 'Defender', cls: b.eclipse && md && b.eclipse.alvo === md.id ? 'alerta' : '', motivo: m, dica: '+3 de Defesa até o próximo turno deste esquadrão. Tecla D.', dicaTitulo: 'Defender', acao: () => fazer({ t: 'defender' }) }),
      temCura ? botao({ id: 'socorro', icone: 'cura', texto: `Socorro (${usosC})`, cls: mira === 'cura' ? 'sel' : '', motivo: m || (usosC ? B.alvosCura(b, md).length ? null : 'Ninguém ferido.' : 'Sem usos nesta batalha.'), dica: 'Escolha um aliado ferido. Tecla S.', dicaTitulo: D.TRACOS.socorro.nome, acao: () => { mira = mira === 'cura' ? null : 'cura'; poder = null; preparar(); } }) : null,
      botao({ id: 'b-auto', icone: 'automatico', texto: 'Auto', cls: auto ? 'sel' : '', dica: 'A mesma inteligência da previsão joga por você. Tecla A.', dicaTitulo: 'Automático', acao: alternarAuto }), botao({ id: 'b-vel', texto: `${UI.pref.velocidade}×`, cls: 'vel', rotulo: 'Velocidade', dica: 'Velocidade das animações. Tecla V.', dicaTitulo: 'Velocidade', acao: mudarVel }), botao({ id: 'recuar', icone: 'retirada', cls: 'so-ic', rotulo: 'Recuar', motivo: capital() ? 'Não há para onde recuar: esta é a base.' : m, dica: 'Encerra a batalha como derrota e salva 80% de quem está de pé.', dicaTitulo: 'Recuar', acao: () => UI.confirmar('Recuar?', 'A batalha termina em derrota. Um em cada cinco soldados de pé fica para trás.', 'Recuar', () => fazer({ t: 'recuar' })) })].filter(Boolean));
  }
  function pintarInfo() {
    const f = foco && esqEm(foco), s = f || (b.atual !== null ? b.esq[b.atual] : null); if (!s) { info.replaceChildren(); info.className = 'b-info k-painel'; return; } const u = U[s.tipo], mo = B.moralDe(b, s), dd = B.defDe(s), tr = u.tracos.map(k => D.TRACOS[k]);
    info.className = `b-info k-painel ver ${s.lado ? 'breu' : 'vig'}`; const cor = (v, ba) => v > ba ? 'ganho' : v < ba ? 'perda' : '';
    info.replaceChildren(h('header', {}, UI.retrato(s.tipo, 'quadrado'), h('div', {}, h('h3', { class: 'k-titulo' }, u.nome), h('small', {}, u.chefe ? u.papel : `${num(s.n)} de ${num(s.n0)}`))), UI.barra(B.pvTotal(s), s.n0 * u.pv, s.lado ? 'fina' : 'fina nossa', false), h('div', { class: 'nums' }, [['ataque', s.atq, u.atq, 'Ataque'], ['defesa', dd, u.def, 'Defesa'], ['dano', `${u.min} a ${u.max}`, null, 'Dano por soldado'], ['vida', `${num(s.topo)}/${u.pv}`, null, 'Vida do primeiro da fila e vida máxima'], ['velocidade', B.velDe(s), u.vel, 'Casas por turno'], ['moral', mo ? sinal(mo) : '0', null, `Moral de combate: ${Math.abs(mo) * D.REGRAS.moralPct}% de chance de ${mo >= 0 ? 'agir de novo' : 'perder a vez'}`]].map(([i, v, ba, t]) => UI.dica(h('span', { class: ba === null ? '' : cor(v, ba) }, ic(i), v), t))),
      h('ul', { class: 'tr' }, tr.map(t => UI.dica(h('li', {}, t.nome), dicaHTML(t.nome, t.texto)))), ...(Object.keys(s.ef).length ? [h('ul', { class: 'tr efs-b' }, Object.keys(s.ef).filter(k => D.PODERES[k] || s.ef[k].nome).map(k => h('li', {}, `${s.ef[k].nome || D.PODERES[k].nome}${s.ef[k].r ? `, ${plural(s.ef[k].r, 'rodada', 'rodadas')}` : s.ef[k].pv ? `, ${num(s.ef[k].pv)} PV` : ''}`)))] : []));
  }
  const fx = (a, c) => a === c ? num(a) : `${num(a)} a ${num(c)}`, mult = v => '×' + v.toFixed(2).replace('.', ',');
  const oportunidade = (p, curto) => [curto ? null : h('div', { class: 'pv-l' }, h('span', {}, 'Quem golpeia'), h('b', {}, p.quem.map(i => U[b.esq[i].tipo].nome).join(', '))), h('div', { class: 'pv-l perda' }, h('span', {}, curto ? 'Oportunidade' : 'Custa'), h('b', {}, p.bMax ? `perde ${fx(p.bMin, p.bMax)}` : `${fx(p.min, p.max)} de dano`))];
  function mostrarPrevia(m) {
    if (!m) { prev.classList.remove('ver'); return; } const s = b.esq[b.atual], a = m.alvo !== undefined ? b.esq[m.alvo] : null; let corpo;
    if (m.cura) { const v = s.n * U[s.tipo].cura, f = a.n0 * U[a.tipo].pv - B.pvTotal(a); corpo = [h('b', { class: 'k-titulo pv-t' }, `${D.TRACOS.socorro.nome}: ${U[a.tipo].nome}`), h('div', { class: 'pv-l ganho' }, h('span', {}, 'Recupera'), h('b', {}, `${num(Math.min(v, f))} PV`))]; }
    else if (m.poder) { const g = b.lados[0].general, v = B.valorPoder(g, m.poder), q = D.PODERES[m.poder]; corpo = [h('b', { class: 'k-titulo pv-t' }, `${q.nome}${a ? `: ${U[a.tipo].nome}` : ''}`)]; if (q.regra) { const al = q.regra.tipo === 'dano' ? B.atingidos(b, 0, m.poder, q.alvo === 'casa' ? { x: m.cel.x, y: m.cel.y } : { alvo: m.alvo }) : []; if (m.poder === 'fosso') { const n = casasPod.length, t = b.armadilhas.filter(z => !z.lado).length; corpo.push(h('div', { class: `pv-l ${n < 3 ? 'perda' : ''}` }, h('span', {}, 'Estacas novas'), h('b', {}, `${n} de 3`)), h('div', { class: 'pv-l' }, h('span', {}, 'No campo'), h('b', {}, num(t + n))), h('div', { class: 'pv-l' }, h('span', {}, 'Dano de cada'), h('b', {}, num(v))), h('small', { class: 'pv-n' }, `Linha ${naTela().toLowerCase()}.${m.toque ? '' : ' R gira.'}`)); if (m.toque) corpo.push(botao({ id: 'girar-previa', texto: 'Girar', acao: girar })); } else if (al.length) al.forEach(z => { const u = U[z.s.tipo], t = B.pvTotal(z.s) - z.d, n = t <= 0 ? z.s.n : z.s.n - Math.ceil(t / u.pv); corpo.push(h('div', { class: `pv-l ${z.s.lado ? '' : 'perda'}` }, h('span', {}, `${u.nome}${z.s.lado ? '' : ' (nosso)'}`), h('b', {}, `${num(z.d)}, ${n === 1 ? 'cai' : 'caem'} ${num(n)}`))); }); else corpo.push(h('small', { class: 'pv-n' }, B.textoPoder(g, m.poder))); } else if (['lanca', 'chuva', 'estrela'].includes(m.poder) && a) { const t = B.pvTotal(a) - Math.max(0, v - (a.ef.veu ? a.ef.veu.pv : 0)), n = t <= 0 ? a.n : a.n - Math.ceil(t / U[a.tipo].pv); corpo.push(h('div', { class: 'pv-l' }, h('span', {}, 'Dano'), h('b', {}, num(v))), h('div', { class: 'pv-l' }, h('span', {}, 'Caem'), h('b', {}, `${num(n)} de ${num(a.n)}`))); } }
    else if (m.mover) { const p = B.passagem(b, s, m.casa); if (!p) { prev.classList.remove('ver'); return; } corpo = [h('b', { class: 'k-titulo pv-t' }, 'Ataque de Oportunidade'), ...oportunidade(p), h('small', { class: 'pv-n' }, 'Sair do lado do inimigo dá um golpe a ele, com metade do dano.')]; }
    else {
      const p = B.prever(b, s, a, m.casa || null); corpo = [h('b', { class: 'k-titulo pv-t' }, `${U[s.tipo].nome} ${p.tiro ? 'atiram em' : 'atacam'} ${U[a.tipo].nome}`)];
      if (p.passa) corpo.push(...oportunidade(p.passa, true));
      if (p.antes) corpo.push(h('div', { class: 'pv-l perda' }, h('span', {}, D.TRACOS.parede.nome), h('b', {}, `perde ${fx(p.antes.bMin, p.antes.bMax)}`)));
      corpo.push(h('div', { class: 'pv-l' }, h('span', {}, 'Dano'), h('b', {}, fx(p.min, p.max))), U[a.tipo].chefe ? h('div', { class: 'pv-l' }, h('span', {}, 'Vida do chefe'), h('b', {}, num(B.pvTotal(a)))) : h('div', { class: `pv-l ${p.bMin >= a.n ? 'ganho' : ''}` }, h('span', {}, 'Caem'), h('b', {}, p.bMin >= a.n ? 'todos' : `${fx(p.bMin, p.bMax)} de ${num(a.n)}`)), p.ret ? h('div', { class: 'pv-l perda' }, h('span', {}, 'Revide'), h('b', {}, p.ret.bMax ? `perde ${fx(p.ret.bMin, p.ret.bMax)}` : `${fx(p.ret.min, p.ret.max)} de dano`)) : p.semRet ? h('small', { class: 'pv-n' }, p.semRet) : null, h('ul', { class: 'pv-c' }, p.itens.filter(i => Math.abs(i[1] - 1) > 0.004).map(i => h('li', { class: i[1] > 1 ? 'ganho' : 'perda' }, h('span', {}, i[0]), h('b', {}, mult(i[1]))))));
    }
    if (m.toque) corpo.push(botao({ id: 'confirmar', texto: m.cura ? 'Socorrer' : m.poder ? 'Usar' : m.mover ? 'Mover assim mesmo' : 'Atacar', cls: 'forte', acao: () => confirmar() })); prev.replaceChildren(...corpo.filter(Boolean)); prev.classList.add('ver'); prev.classList.toggle('com-bt', !!m.toque);
    const p = a ? px(V[a.id]) : ctr((m.cel || m.casa).x, (m.cel || m.casa).y), w = prev.offsetWidth, al = prev.offsetHeight; if (G.ret) { prev.style.left = (G.w - w) / 2 + 'px'; prev.style.top = Math.min(G.a - al - 6, G.y1 + 8) + 'px'; } else { let l = p.x + G.S * 1.1; if (l + w > G.w - 8) l = p.x - G.S * 1.1 - w; prev.style.left = Math.max(6, l) + 'px'; prev.style.top = Math.max(6, Math.min(G.a - al - 8, p.y - al * 0.6)) + 'px'; }
  }

  /* ---------- Vez do jogador ---------- */
  function preparar() { // calcula o que o esquadrão da vez pode fazer
    casasPod = []; const s = b.esq[b.atual]; alc = B.alcance(b, s); alv = mira === 'cura' ? [] : B.alvos(b, s, alc); cura = B.alvosCura(b, s); guardados = mira === 'cura' ? [] : B.protegidos(b, s); mirado = null; mostrarPrevia(null); pintarPainel(); pintarAcoes(); pintarInfo(); guia();
  }
  async function correr() { // laço da batalha: inimigo e automático jogam sozinhos; na vez do jogador, para e espera
    const meu = ++vez; while (vivo() && meu === vez && b.fase === 'luta') {
      const s = b.esq[b.atual]; if (s.lado === 0 && !auto) { humano = true; poder = mira = null; preparar(); return; } humano = false; pintarPainel(); pintarAcoes(); pintarInfo(); await dorme(s.lado ? 240 : 120); if (!vivo() || meu !== vez) return; await tocar(B.autoTurno(b));
    }
    if (vivo() && meu === vez && b.fase === 'fim' && !acabou) { acabou = true; GUIA.esconder(); aoFim(b); }
  }
  async function fazer(ac) { if (!humano || tocando || !vivo()) return; const ev = B.agir(b, ac); if (!ev) { SOM.tocar('erro-golpe', 0.4); return; } humano = false; poder = mira = null; casasPod = []; GUIA.esconder(); await tocar(ev); if (vivo()) correr(); }
  function comecar() { if (b.fase !== 'posicao') return; if (cortar) cortar(); if (tocando) return; GUIA.esconder(); arrasto = pendente = null; const ev = B.iniciar(b); cabecalho(); (async () => { await tocar(ev); correr(); })(); }
  function alternarAuto() { auto = !auto; if (b.fase === 'posicao') { if (auto) comecar(); return; } pintarAcoes(); if (auto && humano && !tocando) { humano = false; correr(); } }
  function mudarVel() { const l = [1, 2, 4]; UI.pref.velocidade = l[(l.indexOf(UI.pref.velocidade) + 1) % 3]; JOGO.guardarPref(); pintarAcoes(); }
  function escolherPoder(p) { if (!humano || tocando) return; if (D.PODERES[p].alvo === 'nenhum') { fazer({ t: 'poder', poder: p }); return; } poder = poder === p ? null : p; mira = null; preparar(); }

  /* No celular em pé o campo aparece girado: o motor recebe o eixo dele, a tela fala do que se vê */
  const eixo = () => (deitada ? 'horizontal' : 'vertical'), naTela = () => (deitada !== emPe() ? 'Deitada' : 'De pé');
  function girar() { // Estacas Ocultas: troca o eixo e refaz a prévia no mesmo ponto. Não gasta nada
    if (poder !== 'fosso' || !humano || tocando) return; deitada = !deitada; SOM.tocar('selecionar', 0.4); pintarAcoes(); if (ultimo && ultimo.cel) { mirado = mirar(ultimo.cel, ultimo.mx, ultimo.my, ultimo.tocou); mostrarPrevia(mirado); }
  }
  /* O que o ponteiro está mirando */
  function mirar(cel, mx, my, tocou) {
    ultimo = { cel, mx, my, tocou };
    if (!cel) { casasPod = []; return null; } const s = b.esq[b.atual], e = esqEm(cel);
    if (poder) { const tp = D.PODERES[poder].alvo; if (tp === 'casa') { casasPod = B.casasPoder(b, poder, cel.x, cel.y, eixo()); return casasPod.length ? { poder, cel, alvo: e ? e.id : undefined, toque: tocou } : null; } if (e && B.alvosPoder(b, 0, poder).includes(e.id)) { const rg = D.PODERES[poder].regra; casasPod = (rg ? (rg.tipo === 'dano' ? B.atingidos(b, 0, poder, { alvo: e.id }).map(z => z.s) : rg.tipo === 'efeito' ? B.quemRecebe(b, 0, poder, e) : []) : poder === 'chuva' ? B.alvosChuva(b, e, 3 + ((b.lados[0].general.mods || {}).alvosChuva || 0)) : []).map(z => ({ x: z.x, y: z.y })); return { poder, alvo: e.id, toque: tocou }; } casasPod = []; return null; }
    if (e) {
      if (e.lado === 0) return mira === 'cura' && cura.includes(e.id) ? { cura: true, alvo: e.id, toque: tocou } : null; const t = alv.find(z => z.alvo === e.id); if (!t) return null; if (t.tiro) return { alvo: e.id, toque: tocou };
      // de que lado atacar: a direção do ponteiro dentro da casa do alvo escolhe a vizinha; no meio da casa, vale a mais perto
      const [ta, tz] = noTabuleiro(mx, my), dx = ta - e.x - 0.5, dy = tz - e.y - 0.5, perto = Math.max(Math.abs(dx), Math.abs(dy)) < 0.2, fd = Math.hypot(dx, dy) || 1; let m = null, md = 1e9; t.casas.forEach(q => { const vx = q.x - e.x, vy = q.y - e.y, d = perto ? q.d * 10 + Math.hypot(q.x - s.x, q.y - s.y) : -(vx * dx + vy * dy) / (Math.hypot(vx, vy) * fd); if (d < md) { md = d; m = q; } }); return { alvo: e.id, casa: m, toque: tocou };
    }
    const q = alc && alc[B.K(cel.x, cel.y)]; if (!q || !q.d || q.bloq || mira === 'cura') return null;
    if (tocou && mirado && mirado.casa && mirado.alvo !== undefined) { const t = alv.find(z => z.alvo === mirado.alvo), k = t && t.casas.find(z => z.x === cel.x && z.y === cel.y); if (k) return { alvo: mirado.alvo, casa: k, toque: true }; } // com o alvo mirado, tocar numa vizinha escolhe de onde atacar
    return { casa: { x: cel.x, y: cel.y, d: q.d }, mover: true, toque: tocou };
  }
  const mesma = (p, q) => !p === !q && (!p || (p.x === q.x && p.y === q.y)), igual = (p, q) => !p === !q && (!p || (p.alvo === q.alvo && p.poder === q.poder && !!p.mover === !!q.mover && mesma(p.casa, q.casa) && mesma(p.cel, q.cel)));
  function confirmar() { const m = mirado; if (!m) return; if (m.poder) fazer(Object.assign({ t: 'poder', poder: m.poder }, D.PODERES[m.poder].alvo === 'casa' ? Object.assign({ x: m.cel.x, y: m.cel.y }, m.poder === 'fosso' ? { orientacao: eixo() } : null) : { alvo: m.alvo })); else if (m.cura) fazer({ t: 'curar', alvo: m.alvo }); else if (m.mover) fazer({ t: 'mover', x: m.casa.x, y: m.casa.y }); else if (m.casa) fazer({ t: 'atacar', alvo: m.alvo, x: m.casa.x, y: m.casa.y }); else fazer({ t: 'atirar', alvo: m.alvo }); }
  function por(id, c) { if (B.posicionar(b, id, c.x, c.y)) SOM.tocar('selecionar', 0.6); V.forEach(v => Object.assign(v, uv(v.s.x, v.s.y))); }
  function ponteiros() {
    const pos = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    cv.addEventListener('pointermove', e => {
      tec = null;
      const [mx, my] = pos(e), c = b.fase === 'posicao' ? casaEm(mx, my) : alvoEm(mx, my), mudou = !mesma(foco, c); foco = c;
      if (b.fase === 'posicao') { if (arrasto) { const v = V[arrasto.id]; if (!arrasto.andou && Math.hypot(mx - arrasto.x, my - arrasto.y) < 8) return; const [ta, tz] = noTabuleiro(mx, my); v.u = ta - 0.5; v.v = tz - 0.5; arrasto.andou = true; } const s = esqEm(c); cv.style.cursor = s && !s.lado ? 'grab' : 'default'; if (mudou) pintarInfo(); return; }
      if (e.pointerType !== 'mouse' || !humano || tocando) { if (mudou) pintarInfo(); return; } const m = mirar(c, mx, my, false); if (!igual(m, mirado)) { mirado = m; mostrarPrevia(m); } if (mudou) pintarInfo(); cv.style.cursor = m ? 'pointer' : 'default';
    });
    cv.addEventListener('pointerleave', () => { foco = null; if (!tocando && !(mirado && mirado.toque)) { mirado = null; casasPod = []; mostrarPrevia(null); } pintarInfo(); });
    cv.addEventListener('pointerdown', e => { if (e.button) return; if (cortar) cortar(); if (tocando || (b.fase === 'luta' && !humano)) { if (!auto && agora() - pediuVez > 2500) { pediuVez = agora(); UI.aviso('Espere a sua vez.', 'esperar'); } return; } const [mx, my] = pos(e), c = b.fase === 'posicao' ? casaEm(mx, my) : alvoEm(mx, my); foco = c; pintarInfo(); if (b.fase !== 'posicao') return; const s = esqEm(c); if (pendente !== null && c && c.x < B.colunas(b) && (!s || s.id !== pendente)) { por(pendente, c); pendente = null; return; } if (s && !s.lado) { arrasto = { id: s.id, x: mx, y: my }; cv.setPointerCapture(e.pointerId); } }); // colocação por toque: primeiro o esquadrão, depois a casa
    cv.addEventListener('pointerup', e => {
      const [mx, my] = pos(e); if (b.fase === 'posicao') { if (!arrasto) return; const a = arrasto, c = casaEm(mx, my), s = b.esq[a.id]; arrasto = null; if (a.andou) { if (c && c.x < B.colunas(b)) por(a.id, c); else Object.assign(V[a.id], uv(s.x, s.y)); pendente = null; } else { pendente = pendente === a.id ? null : a.id; if (pendente !== null) SOM.tocar('selecionar', 0.4); } return; }
      if (e.button || !humano || tocando) return; const c = alvoEm(mx, my), tq = e.pointerType !== 'mouse', m = mirar(c, mx, my, tq); if (!m) { mirado = null; casasPod = []; mostrarPrevia(null); const s = esqEm(c); const z = b.esq[b.atual]; if (s && s.lado === 1) UI.aviso(poder ? 'Este poder não serve para esse alvo.' : U[z.tipo].tiro && !B.podeAtirar(b, z) ? `Com inimigo ao lado, ${U[z.tipo].nome} não atiram.` : 'Fora de alcance neste turno.', 'alcance'); return; }
      if (tq && !igual(m, mirado)) { mirado = m; SOM.tocar('selecionar', 0.4); mostrarPrevia(m); return; } mirado = m; confirmar();
    });
    cv.addEventListener('contextmenu', e => { e.preventDefault(); if (poder || mira) { poder = mira = null; if (humano && !tocando) preparar(); } });
  }

  /* ---------- Dicas do primeiro combate ---------- */
  function guia() {
    const c = JOGO.estado; if (!c) return; const cel = q => ({ getBoundingClientRect: () => { const p = ctr(q.x, q.y), r = cv.getBoundingClientRect(); return { left: r.left + p.x - p.w / 2, right: r.left + p.x + p.w / 2, top: r.top + p.y - p.h, bottom: r.top + p.y + p.h / 2, width: p.w, height: p.h * 1.5 }; } }), tq = UI.toque;
    /* regra que muda o jeito de jogar: a dica vale uma vez em qualquer partida, mesmo antiga */
    if (b.fase === 'luta' && b.atual !== null && B.montada(b.esq[b.atual].tipo) && guardados.length && !c.guiaLanca) { c.guiaLanca = true; return GUIA.mostrar('b-lanca', cel(b.esq[guardados[0]]), 'As lanças do inimigo barram a sua cavalaria nas casas riscadas. Dali, ela só golpeia as lanças. Contorne, abra o caminho com outra tropa ou mande quem voa.', { ok: 'Certo' }); }
    const op = b.fase === 'luta' && b.atual !== null && !c.guiaOport && alc && Object.values(alc).find(q => q.op); if (op) { c.guiaOport = true; return GUIA.mostrar('b-oport', cel(b.esq[op.op[0]]), 'Este inimigo está colado na sua tropa. Se ela sair do lado dele a pé, leva um golpe com metade do dano. A regra vale para os dois lados, uma vez por rodada para cada esquadrão. Quem voa não sofre.', { ok: 'Certo' }); }
    if (c.guia < 0 || c.est.batalhas > 0) return;
    if (b.fase === 'posicao') return GUIA.mostrar('b-pos', acoes.querySelector('[data-id=comecar]'), 'Lanceiros na frente, arqueiros atrás. As casas riscadas são as que as suas lanças barram à cavalaria inimiga. Se a formação serve, comece.');
    const s = b.esq[b.atual], g = b.lados[0].general; if (b.rodada >= 2 && g && !c.guiaPoder) { const i = B.listaPoderes(g).findIndex(p => !B.motivoPoder(b, 0, p)); if (i >= 0) { c.guiaPoder = true; return GUIA.mostrar('b-pod', painel.querySelector(`[data-id=poder-${i + 1}]`), 'O general age uma vez por rodada, na vez de um esquadrão seu. O poder não gasta o turno.', { ok: 'Certo' }); } }
    if (alv.length && !c.guiaAlvo) { c.guiaAlvo = true; return GUIA.mostrar('b-alvo', cel(b.esq[alv[0].alvo]), alv[0].tiro ? `${tq ? 'Toque' : 'Passe o mouse'} neste inimigo para ver dano, baixas e a conta inteira. ${tq ? 'Toque de novo' : 'Clique'} para atirar.` : `${tq ? 'Toque' : 'Passe o mouse'} no inimigo para ver a previsão. O lado escolhido define de onde a tropa ataca.`, { ok: 'Certo' }); }
    if (!alv.length && !c.guiaMover) { c.guiaMover = true; return GUIA.mostrar('b-mov', cel(s), 'Casas claras: onde este esquadrão chega. Avance, ou defenda e deixe que venham.', { ok: 'Certo' }); }
  }

  /* ---------- Vida da tela ---------- */
  const imagens = c => [UI.fundoDe(c.no, c.inverno)].concat(c.lados.flatMap(l => l.esq.map(e => sprite(e[0]).src)), Object.values(A.efeitos).map(e => e.src));
  function comando() { // comandante inimigo, à frente do general do jogador
    const m = cfg.comandante !== null && cfg.comandante !== undefined ? D.COMANDANTES[cfg.comandante] : null; if (!m) return null;
    return UI.dica(h('div', { class: 'b-com k-painel' }, UI.retrato(m.tipo, 'redondo'), h('div', {}, h('b', {}, m.nome), h('small', {}, m.passiva))), dicaHTML(m.passiva, m.texto, null, 'Efeito do comandante inimigo, vale a batalha inteira.'));
  }
  async function abrir(bat, conf, fim) {
    await UI.precarregar(imagens(conf), null, 6000);
    b = bat; cfg = conf; aoFim = fim; cancelAnimationFrame(rodando); vez++; auto = tocando = humano = acabou = falou = false; alc = null; alv = []; cura = []; mira = foco = mirado = poder = arrasto = pendente = cortar = null; casasPod = []; tec = null; fxs = []; nums = []; fundo = false; trem = 0; GUIA.esconder();
    V = b.esq.map(s => Object.assign({ s, n: s.n, vida: B.pvTotal(s), alfa: s.n > 0 ? 1 : 0, morto: false, vira: s.lado === 1, dx: 0, dy: 0, pisca: -1e4, anim: null, cai: 0 }, uv(s.x, s.y)));
    cv = h('canvas', { class: 'campo', 'aria-label': 'Campo de batalha' }); x = cv.getContext('2d'); fila = h('div', { class: 'b-fila' }); cabeca = h('div', { class: 'b-cab' }); painel = h('div', { class: 'b-general k-painel' }); acoes = h('div', { class: 'b-acoes' }); info = h('div', { class: 'b-info' }); prev = h('div', { class: 'b-prev k-dica', role: 'status' });
    const lista = h('ol', {}), ult = h('span', {}), reg = h('div', { class: 'b-reg k-painel' }, h('button', { type: 'button', class: 'reg-t', 'data-id': 'registro', 'aria-expanded': 'false', onclick: () => abrirReg() }, ic('livro'), ult), lista); registro = { lista, ult, el: reg };
    raiz = h('section', { class: 'batalha' }, cv, h('div', { class: 'b-topo' }, cabeca, fila, h('div', { class: 'b-menu' }, botao({ icone: 'engrenagem', cls: 'redondo', rotulo: 'Ajustes', acao: () => TELAS.ajustes() }), botao({ icone: 'ajuda', cls: 'redondo', rotulo: 'Ajuda', acao: () => TELAS.ajuda(4) }))), h('div', { class: 'b-esq' }, painel), h('div', { class: 'b-dir' }, info, h('div', { class: 'b-baixo' }, comando(), reg)), acoes, prev, h('p', { class: 'b-voz', 'aria-live': 'polite' })); const minha = raiz;
    UI.tela('batalha', raiz, () => { vez++; cancelAnimationFrame(rodando); if (raiz === minha) raiz = null; }); cabecalho(); pintarPainel(); pintarAcoes(); medir(); ponteiros(); Object.values(EF).forEach(e => UI.imagem(`assets/icons/${e[0]}.svg`)); ['flanquear', 'anel-de-fogo'].forEach(n => UI.imagem(`assets/icons/${n}.svg`)); b.obst.forEach(obstaculo); rodando = requestAnimationFrame(laco); SOM.tema('musica-batalha'); anotar('As tropas se alinham.', 'rod');
    const chefao = V.find(v => colosso(v.s.tipo) && v.s.n > 0); const rei = !chefao && V.find(v => U[v.s.tipo].chefe && v.s.n > 0); if (chefao) entrada(chefao); else if (rei) { setTimeout(() => { if (!vivo()) return; faixa(U[rei.s.tipo].nome, U[rei.s.tipo].papel, 'mau'); SOM.tocar('tambores-guerra', 0.9); anima(rei, ['attack']); tremer(500, 1.2); falaEntrada(); }, 500); setTimeout(() => { if (vivo()) guia(); }, 2400); } else setTimeout(() => { if (vivo()) { falaEntrada(); guia(); } }, 700);
  }
  /* O chefe voador chega pelo alto. "Começar", Enter, Auto ou um toque no campo cortam a chegada: nenhum clique fica sem resposta. */
  let cortar = null, pediuVez = 0;
  async function entrada(v) {
    const meuV = V, o = { u: v.u, v: v.v }, z = bravo(v.s.tipo); let fora = false, falada = false; tocando = true; v.entra = true; desloca(v, o, 6, -3.4);
    const falar1 = () => { if (!falada) { falada = true; falaEntrada(); } }, fim = () => { if (fora) return; fora = true; if (V !== meuV) return; cortar = null; Object.assign(v, o); v.entra = false; tocando = false; if (vivo()) falar1(); }; cortar = fim;
    await UI.espera(UI.reduzido() ? 0 : 500); if (fora || !vivo()) return; SOM.tocar('asas', 0.9); const g = Math.max(0.3, T()) / T(); await tween(1300 * g, q => { if (fora) return; const k = 1 - Math.pow(1 - q, 3); desloca(v, o, 6 * (1 - k), -3.4 * (1 - k)); }); if (fora || !vivo() || V !== meuV) return;
    tremer(1100, 2.4); SOM.tocar(z.rugido, 1); SOM.tocar(z.estrondo, 0.7); anima(v, ['ranged']); faixa(U[v.s.tipo].nome, U[v.s.tipo].papel, 'mau'); falar1(); for (let k = 0; k < 4; k++) efeito(z.efeitos[k % 2 ? 0 : 1], { x: px(v).x - G.S * (1.6 - k * 0.9), y: px(v).y + G.S * 0.4 }, 0.9, { ay: 0.98, t0: agora() + k * 110 }); await UI.espera(900); fim();
  }
  /* Teclado: setas movem o cursor, Tab passa pelos alvos, Enter confirma */
  function cursor(c) {
    tec = c; foco = c; if (document.activeElement && raiz.contains(document.activeElement)) document.activeElement.blur(); if (b.fase === 'luta' && humano && !tocando) { const p = ctr(c.x, c.y), m = mirar(c, p.x, p.y, false); mirado = m; mostrarPrevia(m); } pintarInfo();
    const s = esqEm(c); raiz.querySelector('.b-voz').textContent = `Coluna ${c.x + 1}, linha ${c.y + 1}. ${s ? `${U[s.tipo].nome}, ${s.n}, ${s.lado ? 'inimigo' : 'aliado'}.` : b.obst.some(o => o.x === c.x && o.y === c.y) ? 'Pedra.' : 'Vazia.'}${mirado && mirado.alvo !== undefined ? ' Alvo possível.' : mirado && mirado.mover ? ' Dá para mover.' : ''}`;
  }
  function teclaCampo(k, ev) {
    const d = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1] }[k], s = b.atual !== null ? b.esq[b.atual] : null;
    if (d) { const c = tec || (s ? { x: s.x, y: s.y } : { x: 0, y: 3 }); cursor({ x: Math.max(0, Math.min(W - 1, c.x + d[0])), y: Math.max(0, Math.min(H - 1, c.y + d[1])) }); return true; }
    if (k === 'tab') {
      const l = b.fase === 'posicao' ? b.esq.filter(q => !q.lado).map(q => q.id) : !humano || tocando ? [] : poder ? (D.PODERES[poder].alvo === 'casa' ? B.vivos(b, 1).map(q => q.id) : B.alvosPoder(b, 0, poder)) : mira === 'cura' ? cura : alv.map(a => a.alvo); if (!l.length) return false;
      const at = tec ? l.findIndex(i => b.esq[i].x === tec.x && b.esq[i].y === tec.y) : -1, q = b.esq[l[(at + (ev && ev.shiftKey ? -1 + (at < 0 ? 1 : 0) : 1) + l.length) % l.length]]; cursor({ x: q.x, y: q.y }); return true;
    }
    if (k !== 'enter' || !tec || (document.activeElement && document.activeElement.matches('button') && raiz.contains(document.activeElement))) return false;
    if (b.fase === 'posicao') { const q = esqEm(tec); if (pendente !== null && tec.x < B.colunas(b)) { por(pendente, tec); pendente = null; } else if (q && !q.lado) { pendente = q.id; SOM.tocar('selecionar', 0.4); } return true; }
    if (!humano || tocando) return true; if (mirado) { tec = null; confirmar(); } else { SOM.tocar('erro-golpe', 0.4); UI.aviso('Nada a fazer nesta casa.', 'alcance'); } return true;
  }
  function abrirReg() { const v = registro.el.classList.toggle('ver'); registro.el.firstChild.setAttribute('aria-expanded', String(v)); registro.lista.scrollTop = 1e6; }
  addEventListener('resize', () => { if (vivo()) { if (b.fase === 'posicao') pintarAcoes(); medir(); fundo = false; pintarFila(); mostrarPrevia(null); } });
  function tecla(k, ev) {
    if (!vivo()) return false; if (teclaCampo(k, ev)) return true; const cl = id => { const e = raiz.querySelector(`[data-id="${id}"]`); if (e) e.click(); return true; };
    if (/^[1-6]$/.test(k)) return cl('poder-' + k); if (k === 'escape') { if (poder || mira) { poder = mira = null; if (humano && !tocando) preparar(); } else TELAS.ajustes(); return true; } if ((k === 'enter' || k === ' ') && b.fase === 'posicao') { comecar(); return true; } if (k === 'l') { abrirReg(); return true; }
    const m = { w: 'esperar', d: 'defender', s: 'socorro', a: 'b-auto', v: 'b-vel', r: 'girar' }[k]; return m ? cl(m) : false;
  }
  window.BATALHA_UI = { abrir, tecla, get ativa() { return vivo(); }, get auto() { return auto; }, get livre() { return vivo() && humano && !tocando; }, casa: (cx, cy) => { const p = ctr(cx, cy), r = cv.getBoundingClientRect(); return { x: r.left + p.x, y: r.top + p.y }; }, get geometria() { return G; }, get mira() { return mirado; } };
})();
