/* Guerras Cormyrianas: motor de batalha. PURO (sem DOM).
   Batalha manual, automática e previsão usam exatamente estas funções.
   O estado é JSON simples; toda sorte vem do gerador com semente em b.rng.
   Fábrica: motorDeBatalha(D) devolve as regras para os dados de uma campanha. Nenhum nome de lugar, pessoa ou história mora aqui. */
(function (raiz) {
  'use strict';
  function motorDeBatalha(D) {
  const U = D.UNIDADES, R = D.REGRAS, W = R.largura, H = R.altura;

  /* ---------- Sorte ---------- */
  function sorte(b) { // mulberry32
    b.rng = (b.rng + 0x6D2B79F5) | 0;
    let t = b.rng; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  const inteiro = (b, a, z) => a + Math.floor(sorte(b) * (z - a + 1));

  /* ---------- Grade quadrada, com diagonais ----------
     Oito vizinhos; o passo em diagonal custa 1, como os outros. q1 e q2 são as duas casas retas ao lado de um passo em diagonal:
     com as duas ocupadas, quem anda no chão não se espreme pela quina. */
  const K = (x, y) => y * W + x, LADOS8 = [[1, 0], [-1, 0], [0, -1], [0, 1], [1, -1], [1, 1], [-1, -1], [-1, 1]];
  const VIZ = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) VIZ.push(LADOS8.map(([a, c]) => ({ x: x + a, y: y + c, q1: a && c ? K(x + a, y) : -1, q2: a && c ? K(x, y + c) : -1 })).filter(p => p.x >= 0 && p.y >= 0 && p.x < W && p.y < H));
  const vizinhos = (x, y) => VIZ[K(x, y)];
  const distancia = (a, c) => Math.max(Math.abs(a.x - c.x), Math.abs(a.y - c.y));
  const aoLado = (a, c) => Math.abs(a.x - c.x) + Math.abs(a.y - c.y) === 1; // só em linha reta, sem as quinas

  /* Traços só de dados: TRACOS[id].regra = { lado: 'ataca' ou 'sofre', mult, modo: 'tiro' ou 'perto', contra: { voa, tiro, chefe, tribo, tipos: [] }, daRodada, ateRodada }.
     Assim uma campanha cria um traço novo sem tocar neste arquivo. */
  const POR_DADOS = {}; for (const t in U) { const l = U[t].tracos.filter(k => D.TRACOS[k] && D.TRACOS[k].regra); if (l.length) POR_DADOS[t] = l.map(k => Object.assign({ nome: D.TRACOS[k].nome }, D.TRACOS[k].regra)); }
  const vale = (g, lado, outro, tiro, rodada) => g.lado === lado && !(g.modo && g.modo !== (tiro ? 'tiro' : 'perto')) && !(g.daRodada && rodada < g.daRodada) && !(g.ateRodada && rodada > g.ateRodada) && (!g.contra || Object.keys(g.contra).some(k => k === 'tipos' ? g.contra.tipos.includes(outro.tipo) : !!U[outro.tipo][k] === g.contra[k]));
  /* Traços por código (js/mecanicas.js, MECANICAS.traco): só pesam na batalha em que alguém os tem */
  const LIVRO = (raiz.MECANICAS || {}).tracos || {}, CODIGO = {}, NADA = []; for (const t in U) U[t].tracos.forEach(k => { for (const g in LIVRO[k] || {}) { const c = CODIGO[t] = CODIGO[t] || {}; (c[g] = c[g] || []).push(LIVRO[k][g]); } });
  const codigo = (t, g) => (CODIGO[t] && CODIGO[t][g]) || NADA, temCodigo = t => !!CODIGO[t], aux = (ev, b) => ({ ev, curar, ferir, distancia, vivos, pvTotal, U, longe: R.tiroLongo, golpe: (s, e, o) => rolar(b, s, conta(b, s, e, o).mult), ganho: (s, e, o) => ganho(e, mediaDano(s, conta(b, s, e, o).mult)) });
  const MEL = {}; for (const g in D.GENERAIS) for (const m of D.GENERAIS[g].melhorias.flat()) for (const k in m.mods) MEL[k] = m.nome;

  /* ---------- Criação ---------- */
  const somaMods = (g, k) => (g && g.mods && g.mods[k]) || 0;
  const modTipo = (g, k, t) => (g && g.mods && g.mods[k] && g.mods[k][t]) || 0;
  /* ---------- Carreira dos comandantes (só nas campanhas com D.CARREIRA) ----------
     grupo: inf (a pé), mont (montada), tiro (flecha e virote), mago, cura, voa. "posto" é o que o nível soma de Ataque e Defesa à tropa. */
  const CR = D.CARREIRA || null, TETO = CR ? CR.tetos : null, GRUPO = {}; for (const t in U) { const u = U[t]; GRUPO[t] = u.voa ? 'voa' : u.tiro ? (u.cura ? 'cura' : u.tracos.includes('labareda') ? 'mago' : 'tiro') : u.vel >= R.velCarga ? 'mont' : 'inf'; }
  const posto = n => (CR ? Math.floor((n - 1) / CR.comando) : n - 1), grande = t => !!U[t].gigante || (!U[t].voa && !U[t].chefe && U[t].pv >= 48);
  const modGrupo = (g, k, t) => modTipo(g, k, GRUPO[t]);

  /* cfg = { semente, atacante, regiao, emboscada, lados:[ {general:{id,nivel,vigor,vigorMax,mods}, atq, def, moral, esq:[[tipo,n,{def}]]}, ... ] } */
  function criar(cfg) {
    const b = {
      rng: (cfg.semente | 0) || 1, rodada: 0, fase: 'posicao', atacante: cfg.atacante || 0, regiao: cfg.regiao || 1,
      tipo: cfg.tipo || null, dentro: !!(cfg.lados[0] && cfg.lados[0].dentro), lados: [], esq: [], obst: [], armadilhas: [], atual: null, fura: null, emboscada: null, eclipse: null, rei: null,
      vencedor: null, motivo: null, rufo: 0, chamadoEmboscada: !!cfg.emboscada, semRecuo: !!cfg.semRecuo, eclipseUsos: cfg.eclipseUsos || R.eclipseUsos
    };
    cfg.lados.forEach((l, i) => {
      const g = l.general ? Object.assign({ mods: {} }, l.general) : null;
      b.lados.push({ general: g, vigorInicial: g ? g.vigor : 0, poderUsado: false, usos: {}, brado: 0, dano: 0, feriu: 0, moral: (l.moral || 0) + somaMods(g, 'moral'), ferro: !!l.ferro });
      const nv = g ? posto(g.nivel) : 0, casa = l.dentro && g ? g : null;
      l.esq.filter(e => e[1] > 0).forEach(e => {
        const u = U[e[0]], ex = e[2] || {};
        b.esq.push({
          id: b.esq.length, tipo: e[0], lado: i, n: e[1], n0: e[1], topo: u.pv, x: -1, y: -1,
          atq: u.atq + nv + (l.atq || 0) + somaMods(g, 'atq') + modTipo(g, 'atqTipo', e[0]) + modGrupo(g, 'atqGrupo', e[0]) + ((l.atqTipo && l.atqTipo[e[0]]) || 0),
          def: u.def + nv + (l.def || 0) + somaMods(g, 'def') + modTipo(g, 'defTipo', e[0]) + modGrupo(g, 'defGrupo', e[0]) + modGrupo(casa, 'dentroDef', e[0]) + modTipo(casa, 'dentroDef', 'todos') + ((l.defTipo && l.defTipo[e[0]]) || 0) + (ex.def || 0),
          vel: u.vel + modTipo(g, 'velTipo', e[0]) + modGrupo(g, 'velGrupo', e[0]), inic: u.inic + somaMods(g, 'inic') + modTipo(g, 'inicTipo', e[0]),
          origem: ex.origem || null, acido: 0, pavor: 0, ret: 0, atingido: false, usosCura: u.usosCura || 0, ef: {}, defende: false,
          agiu: false, esperou: false, extra: false, queimado: -9, avanco: false, desempate: 0, vet: ex.vet || 0
        });
      });
    });
    b.esq.forEach(s => { s.desempate = sorte(b); if (tem(s, 'tambores')) b.rei = s.id; });
    // obstáculos: 3 a 5 nas colunas centrais, sem fechar passagem
    if (cfg.obst) cfg.obst.forEach(([x, y], i) => b.obst.push({ x, y, v: i % 4 }));
    const alvo = cfg.obst ? 0 : inteiro(b, 3, 5);
    for (let t = 0; t < 40 && b.obst.length < alvo; t++) {
      const x = inteiro(b, 3, 5), y = inteiro(b, 0, H - 1);
      if (b.obst.some(o => o.x === x && o.y === y)) continue;
      if (b.obst.filter(o => distancia(o, { x, y }) === 1).length > 1) continue;
      b.obst.push({ x, y, v: inteiro(b, 0, 3) });
    }
    if (b.esq.some(s => temCodigo(s.tipo))) b.codigo = true;
    [0, 1].forEach(l => arrumar(b, l));
    return b;
  }
  function arrumar(b, lado) {
    const frente = lado ? W - 2 : 1, tras = lado ? W - 1 : 0, extra = lado ? W - 3 : 2, ordem = [3, 2, 4, 1, 5, 0, 6], livre = (x, y) => !b.esq.some(s => s.x === x && s.y === y);
    let guarda = false; const poe = (s, cs) => { for (const folga of [guarda, false]) for (const c of cs) for (const y of ordem) if (livre(c, y) && !(folga && c === tras && Math.abs(y - 3) === 1)) { s.x = c; s.y = y; return; } };
    const meus = b.esq.filter(s => s.lado === lado); meus.forEach(s => { s.x = s.y = -1; });
    const peso = s => s.n * U[s.tipo].pv, gig = meus.find(s => U[s.tipo].gigante), rei = !gig && meus.find(s => U[s.tipo].chefe);
    if (rei) { rei.x = tras; rei.y = 3; guarda = true; } // o chefe fica atrás da linha, sem ninguém colado em cima nem embaixo: dá para ver quem manda
    if (gig) { // a criatura gigante toma o fundo do campo; os outros abrem espaço à frente e abaixo dela
      gig.x = tras; gig.y = 4; const resto = meus.filter(s => s !== gig).sort((a, c) => peso(c) - peso(a)), vao = l => l.map(([x, y]) => ({ x, y }));
      const perto = vao([[6, 3], [6, 4], [6, 2], [6, 5], [6, 1], [7, 6], [6, 6], [6, 0]]), longe = vao([[8, 6], [7, 5], [8, 5], [7, 6], [6, 6], [6, 0], [6, 1]]);
      resto.forEach(s => { const c = (U[s.tipo].tiro ? longe.concat(perto) : perto.concat(longe)).find(q => livre(q.x, q.y)); s.x = c.x; s.y = c.y; }); return;
    }
    meus.filter(s => s !== rei && !U[s.tipo].tiro).sort((a, c) => peso(c) - peso(a)).forEach(s => poe(s, lado && tem(s, 'bote') ? [tras, frente, extra] : [frente, tras, extra]));
    meus.filter(s => U[s.tipo].tiro).sort((a, c) => peso(c) - peso(a)).forEach(s => poe(s, [tras, frente, extra]));
  }
  const colunas = b => 2 + somaMods(b.lados[0].general, 'colunas'); // em quantas colunas a tropa pode ser posta antes da luta
  function posicionar(b, id, x, y) {
    const s = b.esq[id];
    if (b.fase !== 'posicao' || s.lado !== 0 || x >= colunas(b) || b.obst.some(o => o.x === x && o.y === y) || x < 0 || y < 0 || y >= H) return false;
    const o = b.esq.find(z => z.x === x && z.y === y);
    if (o) { o.x = s.x; o.y = s.y; }
    s.x = x; s.y = y; return true;
  }

  /* ---------- Consultas ---------- */
  const vivos = (b, lado) => b.esq.filter(s => s.n > 0 && (lado === undefined || s.lado === lado));
  const pvTotal = s => s.n > 0 ? (s.n - 1) * U[s.tipo].pv + s.topo : 0;
  const valor = s => pvTotal(s) / U[s.tipo].pv * U[s.tipo].ouro;
  const tem = (s, t) => U[s.tipo].tracos.includes(t);
  const emAtual = b => b.atual === null ? null : b.esq[b.atual];
  function moralDe(b, s) {
    const l = b.lados[s.lado]; let m = l.moral + (l.brado > 0 ? l.bradoV || 1 : 0) - (CR ? Math.max(0, s.pavor - somaMods(l.general, 'medo')) : s.pavor);
    if (CR) { let firme = false; for (const k in s.ef) { if (s.ef[k].moral) m += s.ef[k].moral; if (s.ef[k].firme) firme = true; } if (!U[s.tipo].chefe) m -= somaMods(b.lados[1 - s.lado].general, 'intimida'); if (firme) m = Math.max(0, m); }
    if (b.codigo) codigo(s.tipo, 'moral').forEach(f => { m = f(b, s, m); }); if (tem(s, 'vontade')) m = Math.max(0, m);
    return Math.max(-3, Math.min(3, m));
  }
  const velDe = s => { let v = Math.max(1, s.vel + (s.avanco ? 2 : 0) - (s.ef.nevoa ? 3 : 0)); if (s.ef.lento) v = Math.ceil(v * s.ef.lento.v); if (CR) { for (const k in s.ef) if (s.ef[k].vel) v += s.ef[k].vel; v = Math.max(1, v); } return CODIGO[s.tipo] ? codigo(s.tipo, 'velocidade').reduce((x, f) => Math.max(1, f(s, x)), v) : v; };
  const inicCR = (b, s) => { let v = 0; if (b.rodada <= 1) { const g = b.lados[s.lado].general; v += somaMods(g, 'inic1') + modGrupo(g, 'inic1Grupo', s.tipo); } for (const k in s.ef) if (s.ef[k].inic) v += s.ef[k].inic; return v; };
  const inicDe = (b, s) => codigo(s.tipo, 'iniciativa').reduce((v, f) => f(b, s, v), s.inic) + (CR ? inicCR(b, s) : 0) - (s.ef.nevoa ? 4 : 0) - (b.emboscada !== null && b.rodada === 1 && s.lado !== b.emboscada ? 100 : 0);
  const defDe = (s, b) => { let d = s.def - s.acido + (s.defende ? 3 : 0); if (CR) for (const k in s.ef) if (s.ef[k].def) d += s.ef[k].def; if (b && b.codigo) { codigo(s.tipo, 'defesa').forEach(f => { d = f(b, s, d); }); for (const z of b.esq) if (z !== s && z.n > 0) codigo(z.tipo, 'defesaDeOutro').forEach(f => { d = f(b, z, s, d); }); } return d; };
  const ocupado = (b, x, y, exceto) => b.obst.some(o => o.x === x && o.y === y) || b.esq.some(s => s.n > 0 && s.id !== exceto && s.x === x && s.y === y);
  const encostado = (b, s) => { for (const e of b.esq) if (e.n > 0 && e.lado !== s.lado && distancia(s, e) === 1) return true; return false; };

  /* ---------- Parede de Lanças: quem barra a passagem ----------
     Tropa montada (rápida e no chão) que encosta num esquadrão de lanças inimigo para ali, e dali só golpeia lanças. Quem voa passa por cima;
     quem anda devagar não é barrado. "barrada" responde se a regra vale para a tropa; "zona" dá as casas onde ela para. */
  const longeDe = s => R.tiroLongo + (tem(s, 'longo') ? 2 : 0); // até onde o tiro sai inteiro
  const montada = t => !U[t].voa && U[t].vel >= R.velCarga;
  const muralha = (b, s) => (montada(s.tipo) ? b.esq.filter(z => z.n > 0 && z.lado !== s.lado && tem(z, 'parede')) : []);
  const zonaDe = (b, lado) => { const r = {}; for (const z of b.esq) if (z.n > 0 && z.lado === lado && tem(z, 'parede')) for (const p of vizinhos(z.x, z.y)) r[K(p.x, p.y)] = true; return r; };
  /* ---------- Ataque de Oportunidade ----------
     Quem anda no chão e sai de uma casa encostada num inimigo leva um golpe dele antes de sair. Vale para fugir e para passar na frente.
     Cada esquadrão faz um por rodada. Atirador não faz, estátua não faz, e quem voa não sofre. */
  const guardas = (b, s) => (U[s.tipo].voa ? NADA : b.esq.filter(z => z.n > 0 && z.lado !== s.lado && !z.op && !U[z.tipo].tiro && !dePedra(b, z)));
  /* Os golpes que um caminho provoca, na ordem: [{ i: passo de onde sai, z }] */
  function oportunidades(b, s, c) {
    const r = [], ja = new Set(), g = c ? guardas(b, s) : NADA; if (!g.length) return r;
    for (let i = 0; i < c.length - 1; i++) for (const z of g) if (!ja.has(z.id) && distancia(z, c[i]) === 1 && distancia(z, c[i + 1]) > 1) { ja.add(z.id); r.push({ i, z }); }
    return r;
  }
  const conta1 = m => { let n = 0; while (m) { m &= m - 1; n++; } return n; };
  /* Casas alcançáveis: { k: {d, ant, op} }. "op" traz os inimigos que golpeiam no caminho; entre caminhos do mesmo tamanho, vale o que provoca menos. "limite" ignora a velocidade (uso da IA). */
  function alcance(b, s, limite) {
    const vel = limite || velDe(s), voa = !!U[s.tipo].voa, bloq = new Uint8Array(W * H);
    for (const o of b.obst) bloq[K(o.x, o.y)] = 1;
    for (const z of b.esq) if (z.n > 0 && z.id !== s.id) bloq[K(z.x, z.y)] = 1;
    const ini = K(s.x, s.y), r = { [ini]: { d: 0, ant: -1 } }, fila = [ini], para = montada(s.tipo) ? zonaDe(b, 1 - s.lado) : NADA, vig = guardas(b, s), perto = vig.length ? new Uint32Array(W * H) : null, leva = perto && new Uint32Array(W * H);
    if (perto) vig.forEach((z, i) => { for (const p of VIZ[K(z.x, z.y)]) perto[K(p.x, p.y)] |= 1 << i; });
    for (let i = 0; i < fila.length; i++) {
      const k = fila[i], d = r[k].d; if (d >= vel || (para[k] && k !== ini)) continue; // encostou nas lanças: dali não passa
      for (const p of VIZ[k]) {
        const q = K(p.x, p.y), tem1 = r[q] !== undefined; if ((tem1 && !(perto && r[q].d === d + 1)) || (!voa && (bloq[q] || (p.q1 >= 0 && bloq[p.q1] && bloq[p.q2])))) continue;
        const l = perto ? leva[k] | (perto[k] & ~perto[q]) : 0; if (tem1) { if (conta1(l) < conta1(leva[q])) { leva[q] = l; r[q].ant = k; } continue; }
        if (perto) leva[q] = l; r[q] = { d: d + 1, ant: k }; fila.push(q);
      }
    }
    if (voa) for (const k in r) if (bloq[k]) r[k].bloq = true;
    if (perto) for (const k in r) if (leva[k]) r[k].op = vig.filter((_, i) => leva[k] & (1 << i)).map(z => z.id);
    return r;
  }
  const livres = r => Object.keys(r).filter(k => !r[k].bloq).map(Number);
  function caminho(r, x, y) {
    let k = K(x, y); if (!r[k]) return null; const c = [];
    while (k !== -1) { c.unshift({ x: k % W, y: Math.floor(k / W) }); k = r[k].ant; }
    return c;
  }
  const podeAtirar = (b, s) => !!U[s.tipo].tiro && !encostado(b, s);

  /* De uma casa encostada em lanças, a tropa montada só golpeia lanças */
  const presoEm = (lancas, casa, a) => lancas.length > 0 && !tem(a, 'parede') && lancas.some(z => distancia(z, casa) === 1);
  /* Inimigos que ela alcançaria se não fossem as lanças: a tela explica por que não dá */
  function protegidos(b, s) {
    if (podeAtirar(b, s) || !muralha(b, s).length) return []; const pode = new Set(alvos(b, s).map(a => a.alvo)), vel = velDe(s);
    return vivos(b, 1 - s.lado).filter(e => !pode.has(e.id) && distancia(s, e) <= vel + 1).map(e => e.id);
  }
  /* Alvos do esquadrão: [{alvo, tiro, casas:[{x,y,d}]}] */
  function alvos(b, s, r) {
    const ini = vivos(b, 1 - s.lado);
    if (podeAtirar(b, s)) return ini.map(e => ({ alvo: e.id, tiro: true, casas: [] }));
    r = r || alcance(b, s); const saida = [], lancas = muralha(b, s);
    for (const e of ini) {
      const casas = [];
      for (const p of vizinhos(e.x, e.y)) { const q = r[K(p.x, p.y)]; if (q && !q.bloq && !presoEm(lancas, p, e)) casas.push(q.op ? { x: p.x, y: p.y, d: q.d, op: q.op } : { x: p.x, y: p.y, d: q.d }); }
      if (casas.length) saida.push({ alvo: e.id, tiro: false, casas });
    }
    return saida;
  }
  function alvosCura(b, s) {
    if (!U[s.tipo].cura || s.usosCura <= 0) return [];
    return b.esq.filter(z => z.lado === s.lado && z.n > 0 && pvTotal(z) < z.n0 * U[z.tipo].pv).map(z => z.id);
  }

  /* ---------- O que o comandante soma à conta ----------
     Os bônus se somam antes de multiplicar, até +60%; as proteções, até -50%. "carga" é o golpe de tropa montada depois de andar. */
  const emCarga = (s, o) => o.passos > 0 && !o.tiro && GRUPO[s.tipo] === 'mont', ladoDe = (b, z, lado, menos, g) => b.esq.some(e => e !== menos && e !== z && e.n > 0 && e.lado === lado && (!g || GRUPO[e.tipo] === g) && distancia(e, z) === 1);
  function furaDe(b, s, a, o) { let v = emCarga(s, o) ? somaMods(b.lados[s.lado].general, 'cargaFura') : 0; if (o.tiro && GRUPO[s.tipo] === 'tiro') for (const k in a.ef) v += a.ef[k].fura || 0; return v; }
  function comando(b, s, a, o, f) {
    const g = b.lados[s.lado].general, h = b.lados[a.lado].general, gs = GRUPO[s.tipo], ga = GRUPO[a.tipo], mago = gs === 'mago', ua = U[a.tipo]; let mais = 0, menos = 0;
    if (g) {
      const m = k => somaMods(g, k);
      if (o.reacao && gs === 'inf') mais += m('revide'); if (emCarga(s, o)) { mais += m('carga'); if (m('flanco') && ladoDe(b, a, s.lado, s)) mais += m('flanco'); }
      if (mago) mais += m('mago'); else {
        if (gs === 'tiro' && o.tiro) { mais += m('tiro'); if (ua.gigante && ua.voa) mais += m('tiroDragao'); } if (gs === 'inf' && montada(a.tipo)) mais += m('contraMontado');
        if (grande(a.tipo)) mais += m('contraGrande'); if (ua.voa) mais += m('contraVoa'); if (m('coordenado') && ladoDe(b, a, s.lado, s)) mais += m('coordenado');
      }
      if (gs === 'inf' && m('ombro') && ladoDe(b, s, s.lado, a)) mais += m('ombro'); if (b.tipo === 'assalto') mais += m('assalto');
    }
    for (const k in s.ef) { const e = s.ef[k]; if (e.causa && (!e.tipoGolpe || (e.tipoGolpe === 'tiro' && o.tiro)) && !(e.gasta && o.reacao)) mais += e.causa; }
    if (h) { const m = k => somaMods(h, k); if (mago) menos += m('magiaRed'); else { if (ga === 'inf' && m('formacao') && ladoDe(b, a, a.lado, s, 'inf')) menos += m('formacao'); if (b.dentro && a.lado === 0) menos += m('dentroRed'); } if (b.dentro && a.lado === 0 && b.rodada === 1) menos += m('primeira'); }
    for (const k in a.ef) { const e = a.ef[k]; if (!e.sofre) continue; const v = e.tipoDano === 'fisico' && mago ? 0 : e.tipoDano === 'tiro' ? (o.tiro && gs === 'tiro' ? e.sofre : e.outros || 0) : e.magiaDobra && mago ? e.sofre * 2 : e.sofre; if (v > 0) mais += v; else menos -= v; }
    if (mais) f('Comando', 1 + Math.min(TETO.causa, mais) / 100); if (menos) f('Proteção', 1 - Math.min(TETO.sofre, menos) / 100);
  }
  /* ---------- A conta do dano (única para previsão e golpe real) ---------- */
  function conta(b, s, a, o) {
    o = o || {}; const nS = o.n === undefined ? s.n : o.n, us = U[s.tipo], da = defDe(a, b) - (CR ? furaDe(b, s, a, o) : 0), dif = s.atq - da, itens = [];
    let m = 1; const f = (rot, v) => { m *= v; itens.push([rot, v]); };
    f(`Ataque ${s.atq} contra Defesa ${da}`, Math.max(0.3, Math.min(2.5, 1 + 0.05 * dif)));
    if (o.tiro) { if (distancia(s, a) > longeDe(s)) f(`Tiro longo (mais de ${longeDe(s)} casas)`, 0.5); const fura = tem(s, 'labareda') || tem(s, 'perfura'); if (tem(a, 'couraca') && !fura) f(D.TRACOS.couraca.nome, 0.5); if (tem(a, 'ossos') && !fura) f(D.TRACOS.ossos.nome, 0.75); } // o fogo dos magos passa pelo couro e pelo escudo
    else if (us.tiro) f('Atirador em corpo a corpo', 0.5);
    if (tem(a, 'sombrio')) { if (tem(s, 'labareda')) f(D.TRACOS.sombrio.nome + ': feitiço alimenta', 0.5); else if (b.lados[s.lado].ferro) f('Ferro frio', 1.35); else f(D.TRACOS.sombrio.nome, 0.8); } // só a campanha que tem o traço dá nome e texto a ele
    if (tem(s, 'investida') && o.passos > 0 && !(s.memoria && s.memoria.apeado)) f(`${D.TRACOS.investida.nome} (${o.passos} ${o.passos > 1 ? 'casas' : 'casa'})`, 1 + Math.min(0.4, 0.08 * o.passos));
    if (tem(s, 'enxame') && (a.atingido || o.atingido)) f(D.TRACOS.enxame.nome, 1.2);
    if (tem(s, 'frenesi') && nS <= s.n0 / 2) f(D.TRACOS.frenesi.nome, 1.25);
    if (b.rei !== null && b.rei !== s.id && U[s.tipo].tribo && b.esq[b.rei].n > 0 && b.esq[b.rei].lado === s.lado && (distancia(b.esq[b.rei], s) === 1 || b.rufo >= b.rodada)) f(D.TRACOS.tambores.nome, 1.2);
    if (o.oport) { f('Ataque de Oportunidade', R.oportunidade); if (CR) for (const k in a.ef) if (a.ef[k].op) f(a.ef[k].nome, 1 - a.ef[k].op / 100); }
    if (o.parede && U[a.tipo].vel >= R.velCarga) f('Lanças contra investida', 1.5);
    else if (!o.parede && !o.tiro && tem(s, 'parede') && montada(a.tipo)) f('Lança contra montado', R.lancaMontada);
    if (s.avanco && !o.reacao) { const v = somaMods(b.lados[s.lado].general, 'avancoDano'); if (v) f(MEL.avancoDano, 1 + v / 100); }
    if (b.emboscada === s.lado && b.rodada === 1) { const v = somaMods(b.lados[s.lado].general, 'emboscadaDano'); if (v) f(MEL.emboscadaDano, 1 + v / 100); }
    if (CR) comando(b, s, a, o, f);
    if (a.ef.muralha) f(D.PODERES.muralha.nome, 1 - a.ef.muralha.v / 100);
    if (a.ef.presa) f(D.PODERES.presa.nome, 1 + a.ef.presa.v / 100);
    if (tem(a, 'escudoalheio') && inquilino(b, a)) f(D.TRACOS.escudoalheio.nome, 0.7);
    if (dePedra(b, a)) f(D.TRACOS.pedra.nome, 0.5);
    if (POR_DADOS[s.tipo]) POR_DADOS[s.tipo].forEach(g => { if (vale(g, 'ataca', a, o.tiro, b.rodada)) f(g.nome, g.mult); });
    if (POR_DADOS[a.tipo]) POR_DADOS[a.tipo].forEach(g => { if (vale(g, 'sofre', s, o.tiro, b.rodada)) f(g.nome, g.mult); });
    if (b.codigo) { codigo(s.tipo, 'conta').forEach(g => g(b, s, a, o, f, 'ataca', aux(null, b))); codigo(a.tipo, 'conta').forEach(g => g(b, s, a, o, f, 'sofre', aux(null, b))); for (const z of b.esq) if (z !== s && z !== a && z.n > 0) codigo(z.tipo, 'aura').forEach(g => g(b, z, s, a, o, f, aux(null, b))); }
    if (s.vet) f('Veterana', 1 + 0.25 * s.vet); if (a.vet) f('Defesa de veterana', 1 / (1 + 0.25 * a.vet));
    if (o.area) f('Efeito em área', 0.5);
    if (b.rodada >= R.exaustaoRodada) f('Exaustão', 1 + R.exaustaoPct / 100 * (b.rodada - R.exaustaoRodada + 1));
    return { mult: m, itens };
  }
  const faixa = (s, n, m) => ({ min: Math.max(1, Math.round(n * U[s.tipo].min * m)), max: Math.max(1, Math.round(n * U[s.tipo].max * m)) });
  function baixas(a, dano) { // quantas unidades caem com esse dano (véu absorve antes)
    const d = Math.max(0, dano - (a.ef.veu ? a.ef.veu.pv : 0)), h = pvTotal(a) - d;
    return h <= 0 ? a.n : a.n - Math.ceil(h / U[a.tipo].pv);
  }
  /* Contra-ataque: só quem tem o traço. Pés de Pedra revida sempre; Revide, uma vez por rodada. O golpe antecipado da Parede de Lanças é outra coisa */
  const revida = (b, s, a) => !tem(s, 'bote') && !dePedra(b, a) && (tem(a, 'inabalavel') || (tem(a, 'revide') && !a.ret)), revidaria = a => tem(a, 'inabalavel') || tem(a, 'revide');
  /* Gárgulas: estátuas na 1ª rodada. Ogros: seguram na frente do corpo a tropa da lista "escudo" mais próxima. */
  function dePedra(b, s) { return b.rodada === 1 && tem(s, 'pedra'); }
  function inquilino(b, s) { const l = U[s.tipo].escudo || []; return b.esq.some(e => l.includes(e.tipo) && e.lado === s.lado && e.n > 0 && distancia(e, s) === 1); }

  const meioDe = u => Math.floor(u.n0 / 2);
  /* Menor ou maior dano de u com x a y tropas de pé; a Fúria Orc pode ligar no meio desse intervalo */
  function extremo(q, u, x, y, f) {
    const v = [x, y].concat(tem(u, 'frenesi') && meioDe(u) >= x && meioDe(u) <= y ? [meioDe(u), Math.min(y, meioDe(u) + 1)] : []).filter(n => n > 0);
    return v.length ? Math[q](...v.map(n => faixa(u, n, f(n).mult)[q])) : 0;
  }
  /* O que custa ir até a casa: os golpes de oportunidade do caminho, somados. null se ninguém golpeia */
  function passagem(b, s, casa) {
    const g = oportunidades(b, s, caminho(alcance(b, s), casa.x, casa.y)); if (!g.length) return null;
    const p = { min: 0, max: 0, quem: g.map(q => q.z.id) }; for (const { z } of g) { const f = faixa(z, z.n, conta(b, z, s, { reacao: true, oport: true }).mult); p.min += f.min; p.max += f.max; }
    p.bMin = baixas(s, p.min); p.bMax = baixas(s, p.max); return p;
  }
  /* Previsão completa de um ataque. casa = {x,y,d} de onde o golpe sai (corpo a corpo). */
  function prever(b, s, a, casa) {
    const tiro = !casa, passos = casa ? casa.d : 0, p = { tiro, passos, antes: null, ret: null, passa: passos > 0 ? passagem(b, s, casa) : null };
    const pos = { x: s.x, y: s.y }; if (casa) { s.x = casa.x; s.y = casa.y; }
    let nMin = s.n, nMax = s.n, usouRet = false; if (p.passa) { nMin -= p.passa.bMax; nMax -= p.passa.bMin; } const j0 = p.passa ? p.passa.min : 0, j1 = p.passa ? p.passa.max : 0;
    if (!tiro && passos > 0 && tem(a, 'parede') && !a.ret) {
      const c = conta(b, a, s, { parede: true, reacao: true }), fx = faixa(a, a.n, c.mult);
      p.antes = { min: fx.min, max: fx.max, bMin: Math.max(0, baixas(s, j0 + fx.min) - baixas(s, j0)), bMax: Math.max(0, baixas(s, j1 + fx.max) - baixas(s, j1)), itens: c.itens };
      nMin -= p.antes.bMax; nMax -= p.antes.bMin; usouRet = true;
    }
    const cn = n => conta(b, s, a, { tiro, passos, n }), c = cn(s.n), lo = nMin > 0 ? extremo('min', s, nMin, nMax, cn) : 0, hi = extremo('max', s, nMin, nMax, cn);
    p.min = lo; p.max = hi; p.bMin = baixas(a, lo); p.bMax = baixas(a, hi); p.itens = c.itens; p.mult = c.mult;
    if (!tiro && !usouRet && revida(b, s, a)) {
      const rn = n => conta(b, a, s, { reacao: true, n }), rc = rn(a.n - p.bMin), rMin = a.n - p.bMax > 0 ? extremo('min', a, a.n - p.bMax, a.n - p.bMin, rn) : 0, rMax = extremo('max', a, a.n - p.bMax, a.n - p.bMin, rn);
      p.ret = { min: rMin, max: rMax, bMin: rMin ? baixas(s, rMin) : 0, bMax: rMax ? baixas(s, rMax) : 0, itens: rc.itens };
    } else p.semRet = tiro || !revidaria(a) ? null : tem(s, 'bote') ? `${D.TRACOS.bote.nome}: ele não consegue revidar.` : dePedra(b, a) ? `${D.TRACOS.pedra.nome}: não revida na 1ª rodada.` : 'Ele já revidou nesta rodada.'; // sem quem revide, a prévia não diz nada
    s.x = pos.x; s.y = pos.y; return p;
  }

  /* ---------- Aplicação ---------- */
  function ferir(b, a, dano, ev, info) {
    let d = dano, absorvido = 0;
    if (a.ef.veu) { absorvido = Math.min(d, a.ef.veu.pv); d -= absorvido; a.ef.veu.pv -= absorvido; if (a.ef.veu.pv <= 0) delete a.ef.veu; }
    const antes = a.n, pv = U[a.tipo].pv; let h = pvTotal(a) - d; if (CR && h <= 0 && GRUPO[a.tipo] === 'inf' && !U[a.tipo].invocado) { const l = b.lados[a.lado]; if (somaMods(l.general, 'ultima') && !l.ultima) { l.ultima = true; h = 1; ev.push({ t: 'ultima', id: a.id }); } }
    let volta = false; if (h <= 0) { a.n = 0; a.topo = 0; if (b.codigo) volta = codigo(a.tipo, 'aoCair').some(f => f(b, a, aux(ev, b))) && a.n > 0; } else { a.n = Math.ceil(h / pv); a.topo = h - (a.n - 1) * pv; }
    a.atingido = true; b.lados[1 - a.lado].dano += d; b.lados[1 - a.lado].feriu = b.rodada;
    ev.push(Object.assign({ t: 'dano', alvo: a.id, dano, absorvido, baixas: antes - a.n, n: a.n, topo: a.topo }, info));
    if (a.id === b.rei && a.n > 0 && !b.rufo && pvTotal(a) <= pv / 2) { b.rufo = b.rodada + 1; ev.push({ t: 'rufo', id: a.id }); } // com meia vida, o rei toca os tambores para todos
    if (volta) ev.push({ t: 'levanta', id: a.id, n: a.n, topo: a.topo }); if (a.n <= 0) { ev.push({ t: 'morrer', id: a.id }); if (b.eclipse && b.eclipse.alvo === a.id) b.eclipse.alvo = null; }
  }
  const rolar = (b, s, m) => Math.max(1, Math.round(s.n * (U[s.tipo].min + sorte(b) * (U[s.tipo].max - U[s.tipo].min)) * m));
  function curar(b, z, pv, ev, info) {
    const mx = z.n0 * U[z.tipo].pv, antes = z.n, h0 = pvTotal(z), h = Math.min(mx, h0 + pv);
    z.n = Math.ceil(h / U[z.tipo].pv); z.topo = h - (z.n - 1) * U[z.tipo].pv;
    ev.push(Object.assign({ t: 'cura', alvo: z.id, cura: h - h0, volta: z.n - antes, n: z.n, topo: z.topo }, info));
  }
  function golpear(b, s, a, passos, ev) {
    let usouRet = false;
    if (passos > 0 && tem(a, 'parede') && !a.ret) {
      a.ret++; usouRet = true; ev.push({ t: 'atacar', id: a.id, alvo: s.id, parede: true, reacao: true });
      ferir(b, s, rolar(b, a, conta(b, a, s, { parede: true, reacao: true }).mult), ev, { de: a.id, reacao: true });
      if (s.n <= 0) return;
    }
    const perto = tem(s, 'varredura') ? vivos(b, a.lado).filter(e => e !== a && distancia(e, a) === 1) : [];
    ev.push({ t: 'atacar', id: s.id, alvo: a.id, passos });
    ferir(b, a, rolar(b, s, conta(b, s, a, { passos }).mult), ev, { de: s.id });
    perto.forEach(e => ferir(b, e, rolar(b, s, conta(b, s, e, { area: true }).mult), ev, { de: s.id, area: true })); if (CR) { gastar(b, s, a, false); if (a.n > 0 && passos > 0 && GRUPO[s.tipo] === 'mont' && somaMods(b.lados[s.lado].general, 'rompe')) a.ef['c:rompe'] = { nome: 'Linha rompida', def: -somaMods(b.lados[s.lado].general, 'rompe'), r: 1, mau: true }; }
    if (a.n > 0 && !usouRet && revida(b, s, a)) {
      a.ret++; ev.push({ t: 'atacar', id: a.id, alvo: s.id, reacao: true });
      ferir(b, s, rolar(b, a, conta(b, a, s, { reacao: true }).mult), ev, { de: a.id, reacao: true });
    }
  }
  /* Efeitos de um golpe só: somem depois do ataque; a flecha em chamas deixa o alvo queimando */
  function gastar(b, s, a, tiro) { for (const k in s.ef) { const e = s.ef[k]; if (!e.gasta || (e.tipoGolpe === 'tiro' && !tiro)) continue; if (e.queima && a.n > 0) { a.ef['c:chamas'] = { nome: 'Em chamas', queima: e.queima, r: 2, mau: true }; a.queimado = b.rodada; } delete s.ef[k]; } }
  function atirar(b, s, a, ev) {
    ev.push({ t: 'atirar', id: s.id, alvo: a.id });
    const perto = tem(s, 'labareda') ? vivos(b, a.lado).filter(e => e !== a && aoLado(e, a)) : [], longe = distancia(s, a) > longeDe(s);
    ferir(b, a, rolar(b, s, conta(b, s, a, { tiro: true }).mult), ev, { de: s.id, tiro: true });
    if (tem(s, 'labareda')) [a].concat(perto).forEach(e => { e.queimado = b.rodada; });
    if (a.n > 0 && tem(s, 'acido') && a.acido < 3) { a.acido++; ev.push({ t: 'efeito', id: a.id, ef: 'acido', v: a.acido }); }
    if (a.n > 0 && tem(s, 'pavor') && !tem(a, 'vontade') && a.pavor < 3) { a.pavor++; ev.push({ t: 'efeito', id: a.id, ef: 'pavor', v: a.pavor }); }
    perto.forEach(e => { const c = conta(b, s, e, { tiro: true, area: true }); ferir(b, e, rolar(b, s, c.mult), ev, { de: s.id, area: true }); });
    if (CR) gastar(b, s, a, true); if (b.codigo) codigo(s.tipo, 'aoAtirar').forEach(f => f(b, s, a, aux(ev, b)));
    return longe;
  }
  /* Move casa a casa; armadilhas do lado oposto param o movimento. Devolve quantas casas andou ou -1 se parou. */
  function mover(b, s, r, x, y, ev) {
    const c = caminho(r, x, y); if (!c || c.length < 2) return 0;
    const voa = !!U[s.tipo].voa; let fim = c.length - 1, arm = null;
    for (let i = 1; i < c.length; i++) {
      if (voa && i < c.length - 1) continue;
      const a = b.armadilhas.find(z => z.lado !== s.lado && z.x === c[i].x && z.y === c[i].y);
      if (a) { fim = i; arm = a; break; }
    }
    let de = 0; const anda = ate => { if (ate > de) ev.push({ t: 'mover', id: s.id, caminho: c.slice(de, ate + 1), voo: voa }); de = ate; s.x = c[ate].x; s.y = c[ate].y; };
    for (const { i, z } of oportunidades(b, s, c.slice(0, fim + 1))) {
      if (z.n <= 0) continue; anda(i); z.op = true; ev.push({ t: 'atacar', id: z.id, alvo: s.id, reacao: true, oport: true });
      ferir(b, s, rolar(b, z, conta(b, z, s, { reacao: true, oport: true }).mult), ev, { de: z.id, reacao: true, oport: true });
      if (s.n <= 0) return -1; // caiu antes de sair
    }
    anda(fim);
    if (!arm) return fim;
    b.armadilhas.splice(b.armadilhas.indexOf(arm), 1);
    ev.push({ t: 'armadilha', id: s.id, x: arm.x, y: arm.y }); ferir(b, s, arm.dano, ev, { armadilha: true });
    return -1;
  }

  /* ---------- Turnos ---------- */
  function ordemPendente(b) {
    const v = vivos(b).filter(s => !s.agiu), prim = (a, c) => inicDe(b, c) - inicDe(b, a) || c.desempate - a.desempate;
    return v.filter(s => !s.esperou).sort(prim).concat(v.filter(s => s.esperou).sort((a, c) => prim(c, a)));
  }
  /* Fila para a tela: resto desta rodada e a próxima. */
  function fila(b) {
    const at = emAtual(b), p = ordemPendente(b).filter(s => s !== at).map(s => s.id); if (at) p.unshift(at.id);
    if (b.fura !== null && b.esq[b.fura].n > 0) { const i = p.indexOf(b.fura); if (i > 0) p.splice(i, 1); p.splice(at ? 1 : 0, 0, b.fura); }
    const prox = vivos(b).slice().sort((a, c) => (c.inic - (c.ef.nevoa ? 4 : 0)) - (a.inic - (a.ef.nevoa ? 4 : 0)) || c.desempate - a.desempate).map(s => s.id);
    return { agora: p, prox };
  }
  function fim(b, ev) {
    if (b.fase === 'fim') return true;
    const a = vivos(b, 0).length, c = vivos(b, 1).length;
    if (a && c) { // sem o chefe, a horda debanda quando vale metade do nosso exército ou menos
      const cai = b.esq.some(s => s.lado === 1 && U[s.tipo].chefe && s.n <= 0), v = l => vivos(b, l).reduce((t, s) => t + valor(s), 0); if (!cai || v(1) > v(0) * R.debandada) return false;
      ev.push({ t: 'debandada', ids: vivos(b, 1).map(s => s.id) }); b.fase = 'fim'; b.vencedor = 0; b.motivo = 'debandada'; b.atual = null; ev.push({ t: 'fim', vencedor: 0, motivo: b.motivo }); return true;
    }
    b.fase = 'fim'; b.vencedor = a ? 0 : 1; b.motivo = 'aniquilacao'; b.atual = null; ev.push({ t: 'fim', vencedor: b.vencedor, motivo: b.motivo }); return true;
  }
  function novaRodada(b, ev) {
    b.rodada++;
    if (b.rodada > R.rodadaMax) { const parado = l => b.lados[l].feriu < R.rodadaMax - 4, df = 1 - b.atacante; b.fase = 'fim'; b.vencedor = parado(0) ? 1 : parado(1) ? 0 : df; b.motivo = 'tempo'; /* quem só foge não vence */ b.atual = null; ev.push({ t: 'fim', vencedor: b.vencedor, motivo: 'tempo' }); return; }
    b.lados.forEach(l => { l.poderUsado = false; l.dupla = false; if (l.trama && --l.trama.r <= 0) delete l.trama; if (l.brado > 0) l.brado--; });
    if (CR) for (const s of vivos(b)) { const q = s.ef['c:chamas']; if (q) ferir(b, s, q.queima, ev, { chamas: true }); if (s.some && s.n > 0 && --s.some <= 0) { s.n = 0; s.topo = 0; ev.push({ t: 'morrer', id: s.id, some: true }); } }
    for (const s of b.esq) {
      s.agiu = s.esperou = s.extra = s.atingido = s.testou = s.op = false; s.ret = 0; if (dePedra(b, s)) s.agiu = true;
      for (const k in s.ef) if (s.ef[k].r !== undefined && --s.ef[k].r <= 0) delete s.ef[k];
    }
    ev.push({ t: 'rodada', n: b.rodada, exaustao: b.rodada >= R.exaustaoRodada }); if (CR && fim(b, ev)) return;
    for (const s of vivos(b)) { // trolls: a ferida fecha, a menos que o fogo a tenha queimado
      if (tem(s, 'pedra') && b.rodada === 2) ev.push({ t: 'desperta', id: s.id });
      if (!tem(s, 'fecha') || s.topo >= U[s.tipo].pv) continue; if (s.queimado === b.rodada - 1) { ev.push({ t: 'cauteriza', id: s.id }); continue; } const c = U[s.tipo].pv - s.topo; s.topo = U[s.tipo].pv; ev.push({ t: 'fecha', id: s.id, cura: c, n: s.n, topo: s.topo });
    }
    if (b.codigo) for (const s of vivos(b)) codigo(s.tipo, 'aoComecarRodada').forEach(f => f(b, s, aux(ev, b)));
    // golpe anunciado na rodada anterior
    const ch = b.esq.find(s => s.n > 0 && tem(s, 'eclipse'));
    if (!ch) { b.eclipse = null; return; }
    if (!b.eclipse) b.eclipse = { usos: b.eclipseUsos, alvo: null };
    if (b.eclipse.alvo !== null) {
      const a = b.esq[b.eclipse.alvo];
      if (a.n > 0) { ev.push({ t: 'eclipse', id: ch.id, alvo: a.id }); let d = R.eclipseDano; if (a.defende) d = Math.round(d / 2); if (a.ef.muralha) d = Math.round(d * (1 - a.ef.muralha.v / 100)); if (b.codigo) { codigo(a.tipo, 'golpeMarcado').forEach(f => { d = f(b, a, d, aux(ev, b)); }); for (const z of vivos(b)) if (z !== a) codigo(z.tipo, 'golpeMarcadoEmOutro').forEach(f => { d = f(b, z, a, d, aux(ev, b)); }); } if (d > 0) ferir(b, a, d, ev, { eclipse: true }); }
      b.eclipse.alvo = null; if (fim(b, ev)) return;
    }
    if (b.eclipse.usos > 0) {
      const perda = a => Math.min(R.eclipseDano, pvTotal(a)) / U[a.tipo].pv * U[a.tipo].ouro * (0.8 + 0.4 * sorte(b));
      const a = vivos(b, 1 - ch.lado).map(z => [perda(z), z]).sort((p, q) => q[0] - p[0])[0];
      if (a) { b.eclipse.alvo = a[1].id; b.eclipse.usos--; ev.push({ t: 'eclipse-marca', id: ch.id, alvo: a[1].id }); }
    }
  }
  function proximo(b, ev) {
    b.atual = null;
    for (let trava = 0; trava < 200; trava++) {
      if (fim(b, ev)) return;
      let s = null;
      if (b.fura !== null) { s = b.esq[b.fura]; b.fura = null; if (s.n > 0) s.avanco = true; else s = null; }
      if (!s) {
        s = ordemPendente(b)[0];
        if (!s) { novaRodada(b, ev); if (b.fase === 'fim') return; continue; }
        if (b.codigo && codigo(s.tipo, 'aoComecarVez').some(f => f(b, s, aux(ev, b)))) { s.agiu = true; ev.push({ t: 'espera-traco', id: s.id }); continue; }
        const m = moralDe(b, s);
        if (m < 0 && !s.testou) { s.testou = true; if (sorte(b) < R.moralPct / 100 * -m * (1 - somaMods(b.lados[s.lado].general, 'disciplina') / 100)) { s.agiu = true; s.defende = false; ev.push({ t: 'moral', id: s.id, bom: false }); continue; } }
      }
      s.defende = false; b.atual = s.id; ev.push({ t: 'turno', id: s.id }); return;
    }
  }
  function encerrar(b, s, ev, semExtra) {
    s.agiu = true; s.avanco = false;
    if (s.n > 0 && !semExtra && !s.extra && !fim(b, ev)) {
      const m = moralDe(b, s);
      if (m > 0 && sorte(b) < R.moralPct / 100 * m) { s.extra = true; s.defende = false; ev.push({ t: 'moral', id: s.id, bom: true }); ev.push({ t: 'turno', id: s.id }); return; }
    }
    proximo(b, ev);
  }
  function iniciar(b) {
    const ev = []; if (b.fase !== 'posicao') return ev;
    b.fase = 'luta'; if (CR) b.lados.forEach((l, i) => { const v = somaMods(l.general, 'vel1'); if (v) vivos(b, i).forEach(s => { s.ef['c:flexivel'] = { nome: 'Formação Flexível', vel: v, r: 2 }; }); }); if (b.chamadoEmboscada) { b.emboscada = 0; ev.push({ t: 'poder', lado: 0, poder: 'emboscada', trilha: true }); }
    if (b.codigo) for (const s of vivos(b)) codigo(s.tipo, 'aoComecar').forEach(f => f(b, s, aux(ev, b)));
    novaRodada(b, ev); proximo(b, ev); return ev;
  }

  /* ---------- Poderes do general ---------- */
  /* ---------- Poderes por dados ----------
     D.PODERES[id].regra diz o que o poder faz (o formato está em campanhas/guerra-dos-goblins/comandantes.js). Sem "regra", vale o código antigo. */
  const soma = (g, k) => (g && g.mods && g.mods.mp && g.mods.mp[k]) || 0;
  function regraDe(g, id) { const r = Object.assign({}, D.PODERES[id].regra), mp = g && g.mods && g.mods.mp; if (mp) for (const k in mp) { const i = k.lastIndexOf('.'), c = k.slice(i + 1); if (k.slice(0, i) === id && c !== 'vigor' && c !== 'usos') r[c] = (r[c] || 0) + mp[k]; } return r; }
  const listaPoderes = g => (g.poderes || D.GENERAIS[g.id].poderes);
  function custoPoder(b, lado, id) { const l = b && b.lados[lado], g = l && l.general; let v = Math.max(1, D.PODERES[id].vigor + soma(g, id + '.vigor')); const r = D.PODERES[id].regra; if (l && l.trama && r && r.magia) v = Math.max(2, Math.ceil(v * (1 - l.trama.desconto / 100))); return v; }
  const danoPoder = (g, r, l) => Math.round((r.base + r.nivel * g.nivel) * (1 + (r.pct || 0) / 100) * (1 + Math.min(TETO.causa, r.magia ? somaMods(g, 'magia') + (l && l.trama ? l.trama.magia : 0) : 0) / 100));
  /* O que a magia ou a flecha tira de um alvo: sombras sentem metade da magia, e um chefe nunca perde mais de um quarto da vida de uma vez */
  function danoEm(b, r, a, v) { if (r.magia && tem(a, 'sombrio')) v *= .5; let p = 0; for (const k in a.ef) if (a.ef[k].sofre < 0 && !(r.magia && a.ef[k].tipoDano === 'fisico')) p -= a.ef[k].sofre * (r.magia && a.ef[k].magiaDobra ? 2 : 1); v *= 1 - Math.min(TETO.sofre, p) / 100; if (U[a.tipo].chefe) v = Math.min(v, a.n0 * U[a.tipo].pv * TETO.chefe / 100); return Math.max(1, Math.round(v)); }
  /* Quem um poder de dano atinge, e quanto: [{ s, d }] */
  function atingidos(b, lado, id, ac) {
    const g = b.lados[lado].general, r = regraDe(g, id), v = danoPoder(g, r, b.lados[lado]), em = (s, f) => ({ s, d: danoEm(b, r, s, v * f) });
    if (r.forma === 'area') { const cs = casasPoder(b, id, ac.x, ac.y); return vivos(b).filter(s => cs.some(p => p.x === s.x && p.y === s.y) && (s.lado !== lado || r.amigo > 0)).map(s => em(s, 1)); }
    const a = b.esq[ac.alvo]; if (r.forma === 'um') return [em(a, 1)]; const l = alvosChuva(b, a, r.alvos); return l.map((s, i) => em(s, r.forma === 'cadeia' ? [1, .7, .5][i] || .5 : 1));
  }
  const serve = (b, r, s) => (!r.so || GRUPO[s.tipo] === r.so) && (!r.perto || ladoDe(b, s, s.lado, null, r.perto));
  function quemRecebe(b, lado, id, a) { // esquadrões que um poder de efeito alcança
    const r = regraDe(b.lados[lado].general, id); if (r.em === 'todos') return vivos(b, lado).filter(s => serve(b, r, s)); if (r.em === 'proximos') return alvosChuva(b, a, 1 + r.max);
    if (r.em === 'juntos') return [a].concat(vivos(b, a.lado).filter(s => s !== a && distancia(s, a) === 1).sort((p, q) => valor(q) - valor(p)).slice(0, r.max)); return [a];
  }
  const LEVA = ['sofre', 'outros', 'tipoDano', 'magiaDobra', 'causa', 'tipoGolpe', 'gasta', 'vel', 'inic', 'def', 'moral', 'firme', 'op', 'fura', 'r'];
  function poeEfeito(s, id, r, g, ev, mau) { const e = { nome: D.PODERES[id].nome, de: id }; for (const k of LEVA) if (r[k]) e[k] = r[k]; if (r.queima) e.queima = r.queima.base + r.queima.nivel * g.nivel; if (mau) e.mau = true; s.ef['c:' + id] = e; ev.push({ t: 'efeito', id: s.id, ef: 'c:' + id, nome: e.nome, mau }); }
  function limpar(s, o) { s.pavor = 0; if (o === 'medo') return; s.acido = 0; for (const k in s.ef) if (s.ef[k].mau) delete s.ef[k]; }
  const falta = s => s.n0 * U[s.tipo].pv - pvTotal(s);
  function poderPorDados(b, lado, id, ac, ev, e) {
    const l = b.lados[lado], g = l.general, r = regraDe(g, id), a = ac.alvo !== undefined ? b.esq[ac.alvo] : null, info = { poder: id };
    if (r.tipo === 'dano') { const al = atingidos(b, lado, id, ac); if (r.forma === 'area') e.casas = casasPoder(b, id, ac.x, ac.y); else e.alvos = al.map(q => q.s.id); al.forEach(q => { if (q.s.n <= 0) return; ferir(b, q.s, q.d, ev, info); if (r.deixa && q.s.n > 0) poeEfeito(q.s, id, r.deixa, g, ev, q.s.lado !== lado); }); }
    else if (r.tipo === 'efeito') quemRecebe(b, lado, id, a).forEach(s => { if (r.limpa) limpar(s, r.limpa); poeEfeito(s, id, r, g, ev, s.lado !== lado); });
    else if (r.tipo === 'cura') curar(b, a, Math.round(falta(a) * Math.min(80, r.pct) / 100), ev, info);
    else if (r.tipo === 'brado') { l.brado = r.r; l.bradoV = r.moral; if (r.limpa) vivos(b, lado).forEach(s => limpar(s, r.limpa)); if (r.pct) vivos(b, lado).filter(s => falta(s) > 0 && !s.some).forEach(s => curar(b, s, Math.round(falta(s) * r.pct / 100), ev, info)); }
    else if (r.tipo === 'limpa') limpar(a);
    else if (r.tipo === 'armadilha') armar(b, lado, ac, danoPoder(g, r, l), e);
    else if (r.tipo === 'porta') { const s = emAtual(b), de = { x: s.x, y: s.y }; s.x = ac.x; s.y = ac.y; ev.push({ t: 'surge', id: s.id, de, x: ac.x, y: ac.y }); }
    else if (r.tipo === 'dupla') { l.dupla = true; l.poderUsado = false; }
    else if (r.tipo === 'trama') l.trama = { magia: r.magia, desconto: r.desconto, r: r.r };
    else if (r.tipo === 'invoca') { const u = U[r.unidade], n = Math.max(1, Math.round((r.base + r.nivel * g.nivel) / u.pv)), s = { id: b.esq.length, tipo: r.unidade, lado, n, n0: n, topo: u.pv, x: ac.x, y: ac.y, atq: u.atq + posto(g.nivel), def: u.def + posto(g.nivel), vel: u.vel, inic: u.inic, origem: 'i', acido: 0, pavor: 0, ret: 0, atingido: false, usosCura: 0, ef: {}, defende: false, agiu: false, esperou: false, extra: false, queimado: -9, avanco: false, desempate: sorte(b), vet: 0, some: r.r }; b.esq.push(s); ev.push({ t: 'invoca', id: s.id, x: ac.x, y: ac.y }); }
  }
  function valorPoder(g, id, l) {
    if (D.PODERES[id].regra) { const r = regraDe(g, id); return r.tipo === 'dano' || r.tipo === 'armadilha' ? danoPoder(g, r, l) : r.tipo === 'cura' ? r.pct : 0; }
    const L = g.nivel, m = k => somaMods(g, k);
    switch (id) {
      case 'muralha': return 40 + m('muralha');
      case 'reserva': return 100 + 80 * L;
      case 'presa': return 25 + m('presa');
      case 'fosso': return Math.round((40 + 40 * L) * (1 + m('fosso') / 100));
      case 'chuva': return Math.round((40 + 40 * L) * (1 + m('chuva') / 100));
      case 'lanca': return Math.round((60 + 60 * L) * (1 + m('lanca') / 100));
      case 'veu': return Math.round((60 + 50 * L) * (1 + m('veu') / 100));
      case 'estrela': return 50 + 45 * L;
    }
    return 0;
  }
  const usosPoder = (g, id) => D.PODERES[id].usos ? D.PODERES[id].usos + soma(g, id + '.usos') + (id === 'reserva' ? somaMods(g, 'usosReserva') : 0) : Infinity;
  function textoPoder(g, id) {
    if (D.PODERES[id].regra) { const r = regraDe(g, id), us = usosPoder(g, id), abs = v => (typeof v === 'number' ? Math.abs(v) : ''); return D.PODERES[id].texto.replace(/\{(\w+)\}/g, (_, k) => (k === 'dano' ? danoPoder(g, r) : k === 'pv' ? Math.max(1, Math.round((r.base + r.nivel * g.nivel) / U[r.unidade].pv)) * U[r.unidade].pv : k === 'queima' ? r.queima.base + r.queima.nivel * g.nivel : k === 'usos' ? (us > 1 ? `${us} vezes por batalha.` : '1 vez por batalha.') : k === 'amigo' ? (r.amigo > 0 ? '. Fere aliados também' : '. Não fere aliados') : k === 'vizinho' ? (r.max > 0 ? ' e um vizinho' : '') : k === 'pct' ? Math.min(80, r.pct) : abs(r[k]))); }
    const v = k => valorPoder(g, k);
    return D.PODERES[id].texto.replace(/\{(\w+)\}/g, (_, k) => ({
      usosReserva: usosPoder(g, 'reserva') > 1 ? '2 vezes' : '1 vez', alvosChuva: 3 + somaMods(g, 'alvosChuva'), rodadasNevoa: 2 + somaMods(g, 'rodadasNevoa'),
      estrelaAliados: somaMods(g, 'estrelaDocil') ? '. Não fere aliados' : '. Fere aliados também'
    }[k] ?? v(k)));
  }
  function motivoPoder(b, lado, id) { // null = disponível
    const l = b.lados[lado], g = l.general, p = D.PODERES[id]; if (!g) return 'Sem general.';
    if (b.fase !== 'luta') return 'A batalha não está em curso.';
    const a = emAtual(b); if (!a || a.lado !== lado) return 'Espere a vez de um esquadrão seu.';
    if (l.poderUsado) return 'Um poder por rodada. Volta na próxima.'; const custo = custoPoder(b, lado, id), rg = p.regra;
    if ((l.usos[id] || 0) >= usosPoder(g, id)) return 'Já foi usado nesta batalha.';
    if (g.vigor < custo) return `Vigor insuficiente: precisa de ${custo}, tem ${Math.floor(g.vigor)}.`;
    if (id === 'emboscada') { if (b.rodada !== 1) return 'Só na 1ª rodada.'; if (b.emboscada !== null) return 'Já está em efeito.'; }
    if (id === 'reserva' && !b.esq.some(s => s.lado === lado && s.n > 0 && pvTotal(s) < s.n0 * U[s.tipo].pv)) return 'Nenhum esquadrão com baixas.';
    if (rg && ((p.alvo === 'aliado' || p.alvo === 'inimigo') && !alvosPoder(b, lado, id).length)) return rg.tipo === 'cura' ? 'Nenhum esquadrão com baixas.' : rg.so ? `Nenhum esquadrão ${{ inf: 'de infantaria', mont: 'montado', tiro: 'de atiradores' }[rg.so]} por aqui.` : 'Nenhum alvo serve agora.'; if (rg && rg.em === 'todos' && !quemRecebe(b, lado, id).length) return `Nenhum esquadrão ${{ inf: 'de infantaria', mont: 'montado' }[rg.so]} por aqui.`;
    if (id === 'avanco' && vivos(b, lado).length < 2) return 'Não há outro esquadrão para chamar.';
    return null;
  }
  function alvosPoder(b, lado, id) {
    const p = D.PODERES[id]; if (p.regra && p.alvo === 'aliado') return vivos(b, lado).filter(s => serve(b, p.regra, s) && (p.regra.tipo !== 'cura' || (falta(s) > 0 && !s.some))).map(s => s.id);
    if (p.alvo === 'inimigo') return vivos(b, 1 - lado).map(s => s.id);
    if (p.alvo === 'aliado') return vivos(b, lado).filter(s => id === 'reserva' ? pvTotal(s) < s.n0 * U[s.tipo].pv : id === 'avanco' ? s.id !== b.atual : true).map(s => s.id);
    return [];
  }
  /* Estacas: três casas em linha, de pé ou deitada. Casa tomada (tropa, obstáculo, estaca nossa) empurra a estaca nova para uma vizinha livre; as antigas ficam.
     A ordem é fixa, para a prévia, a IA e o lançamento darem sempre a mesma resposta. Estaca do inimigo não conta: quem lança não sabe dela. */
  function casasFosso(b, x, y, deitada) {
    const dx = deitada ? 1 : 0, dy = deitada ? 0 : 1, a = emAtual(b), lado = a ? a.lado : 0, r = [], falta3 = [];
    const livre = (p, q) => p >= 0 && q >= 0 && p < W && q < H && !ocupado(b, p, q) && !b.armadilhas.some(z => z.lado === lado && z.x === p && z.y === q) && !r.some(z => z.x === p && z.y === q), poe = (p, q) => livre(p, q) && r.push({ x: p, y: q });
    [0, -1, 1].forEach(k => { if (!poe(x + dx * k, y + dy * k)) falta3.push(k); });
    falta3.forEach(k => { const s = k || 1, cx = x + dx * k, cy = y + dy * k, perto = [[cx + dx * s, cy + dy * s], [cx + dy, cy + dx], [cx - dy, cy - dx], [cx - dx * s, cy - dy * s]].concat([[x - dx * s * 2, y - dy * s * 2], [x + dx * s * 2, y + dy * s * 2]]); perto.some(([p, q]) => poe(p, q)); });
    return r;
  }
  /* Casas atingidas por um poder de área: a estrela pega 3 por 3; as estacas, três em linha */
  function casasPoder(b, id, x, y, orientacao) {
    const r = D.PODERES[id].regra; if (r && r.tipo === 'porta') { const s = emAtual(b); return s && !ocupado(b, x, y) && distancia(s, { x, y }) <= r.casas ? [{ x, y }] : []; } if (r && r.tipo === 'invoca') return x < 3 && !ocupado(b, x, y) ? [{ x, y }] : [];
    if (id === 'estrela' || (r && r.forma === 'area')) return [{ x, y }].concat(vizinhos(x, y));
    if (id === 'fosso') return casasFosso(b, x, y, orientacao === 'horizontal');
    return [{ x, y }];
  }
  function alvosChuva(b, a, n) {
    return [a].concat(vivos(b, a.lado).filter(e => e !== a).sort((p, q) => distancia(p, a) - distancia(q, a) || p.id - q.id).filter(e => distancia(e, a) <= 3)).slice(0, n);
  }
  function armar(b, lado, ac, v, e) { e.casas = casasPoder(b, 'fosso', ac.x, ac.y, ac.orientacao); e.casas.forEach(p => b.armadilhas.push({ x: p.x, y: p.y, dano: v, lado })); }
  function usarPoder(b, lado, id, ac, ev) {
    if (motivoPoder(b, lado, id)) return false;
    const l = b.lados[lado], g = l.general, v = valorPoder(g, id), a = ac.alvo !== undefined ? b.esq[ac.alvo] : null, tipo = D.PODERES[id].alvo;
    if ((tipo === 'aliado' || tipo === 'inimigo') && (!a || !alvosPoder(b, lado, id).includes(a.id))) return false;
    if (tipo === 'casa' && (ac.x === undefined || ac.x < 0 || ac.y < 0 || ac.x >= W || ac.y >= H)) return false;
    if (tipo === 'casa' && !casasPoder(b, id, ac.x, ac.y, ac.orientacao).length) return false;
    g.vigor -= custoPoder(b, lado, id); if (l.dupla) l.dupla = false; else l.poderUsado = true; l.usos[id] = (l.usos[id] || 0) + 1;
    const e = { t: 'poder', lado, poder: id, alvo: a ? a.id : undefined, x: ac.x, y: ac.y, vigor: g.vigor }; ev.push(e);
    const info = { poder: id };
    if (D.PODERES[id].regra) { poderPorDados(b, lado, id, ac, ev, e); return true; }
    if (id === 'avanco') b.fura = a.id;
    else if (id === 'muralha') { a.ef.muralha = { v, r: 2 }; ev.push({ t: 'efeito', id: a.id, ef: 'muralha' }); }
    else if (id === 'brado') l.brado = 3;
    else if (id === 'reserva') curar(b, a, v, ev, info);
    else if (id === 'presa') { a.ef.presa = { v, r: 2 }; ev.push({ t: 'efeito', id: a.id, ef: 'presa' }); }
    else if (id === 'fosso') armar(b, lado, ac, v, e);
    else if (id === 'chuva') { const al = alvosChuva(b, a, 3 + somaMods(g, 'alvosChuva')); e.alvos = al.map(s => s.id); al.forEach(s => ferir(b, s, v, ev, info)); }
    else if (id === 'emboscada') b.emboscada = lado;
    else if (id === 'lanca') ferir(b, a, v, ev, info);
    else if (id === 'nevoa') { a.ef.nevoa = { r: 2 + somaMods(g, 'rodadasNevoa') }; ev.push({ t: 'efeito', id: a.id, ef: 'nevoa' }); }
    else if (id === 'veu') { a.ef.veu = { pv: v }; ev.push({ t: 'efeito', id: a.id, ef: 'veu', v }); }
    else if (id === 'estrela') { e.casas = casasPoder(b, id, ac.x, ac.y); vivos(b).filter(s => e.casas.some(p => p.x === s.x && p.y === s.y) && !(s.lado === lado && somaMods(g, 'estrelaDocil'))).forEach(s => ferir(b, s, v, ev, info)); }
    return true;
  }

  /* ---------- Ação ----------
     {t:'mover',x,y} {t:'atacar',alvo,x,y} {t:'atirar',alvo} {t:'curar',alvo} {t:'esperar'} {t:'defender'}
     {t:'poder',poder,alvo|x,y} {t:'recuar'}. Devolve lista de eventos, ou null se inválida. */
  function agir(b, ac) {
    const s = emAtual(b), ev = []; if (b.fase !== 'luta' || !s) return null;
    if (ac.t === 'poder') {
      if (!usarPoder(b, s.lado, ac.poder, ac, ev)) return null;
      if (!fim(b, ev) && s.n <= 0) proximo(b, ev);
      return ev;
    }
    if (ac.t === 'recuar') {
      if (s.lado === 0 && b.semRecuo) return null;
      b.fase = 'fim'; b.vencedor = 1 - s.lado; b.motivo = 'recuo'; b.atual = null;
      vivos(b, s.lado).forEach(z => { z.n = Math.max(1, Math.round(z.n * (1 - 0.2 * (1 - Math.min(60, somaMods(b.lados[s.lado].general, 'retirada')) / 100)))); }); ev.push({ t: 'fim', vencedor: b.vencedor, motivo: 'recuo' }); return ev;
    }
    if (ac.t === 'esperar') { if (s.esperou || s.agiu) return null; s.esperou = true; s.avanco = false; ev.push({ t: 'esperar', id: s.id }); proximo(b, ev); return ev; }
    if (ac.t === 'defender') { s.defende = true; ev.push({ t: 'defender', id: s.id }); encerrar(b, s, ev, true); return ev; }
    if (ac.t === 'curar') {
      if (!alvosCura(b, s).includes(ac.alvo)) return null; s.usosCura--; ev.push({ t: 'curar', id: s.id, alvo: ac.alvo });
      curar(b, b.esq[ac.alvo], s.n * U[s.tipo].cura, ev, { de: s.id }); encerrar(b, s, ev); return ev;
    }
    if (ac.t === 'atirar') {
      const a = b.esq[ac.alvo]; if (!a || a.n <= 0 || a.lado === s.lado || !podeAtirar(b, s)) return null;
      atirar(b, s, a, ev); encerrar(b, s, ev); return ev;
    }
    const r = alcance(b, s), q = r[K(ac.x, ac.y)]; if (!q || q.bloq || ac.x < 0 || ac.x >= W) return null;
    if (ac.t === 'mover') { if (!q.d) return null; mover(b, s, r, ac.x, ac.y, ev); encerrar(b, s, ev); return ev; }
    if (ac.t === 'atacar') {
      const a = b.esq[ac.alvo]; if (!a || a.n <= 0 || a.lado === s.lado || distancia(a, ac) !== 1 || presoEm(muralha(b, s), ac, a)) return null;
      const p = mover(b, s, r, ac.x, ac.y, ev); if (p >= 0 && s.n > 0) golpear(b, s, a, p, ev); encerrar(b, s, ev); return ev;
    }
    return null;
  }

  /* ---------- Inteligência ---------- */
  const mediaDano = (s, m) => s.n * (U[s.tipo].min + U[s.tipo].max) / 2 * m;
  const peso = a => U[a.tipo].ouro * (U[a.tipo].tiro ? 1.25 : 1);
  function ganho(a, dano) { // valor destruído, com prêmio por eliminar o esquadrão ou insistir num ferido
    const h = pvTotal(a), d = Math.max(0, Math.min(h, dano - (a.ef.veu ? a.ef.veu.pv : 0)));
    return d / U[a.tipo].pv * peso(a) * (d >= h ? 1.25 : a.n < a.n0 * 0.6 ? 1.1 : 1);
  }
  function forcaTiro(b, lado) { return vivos(b, lado).filter(s => U[s.tipo].tiro).reduce((t, s) => t + mediaDano(s, 1), 0); }
  function notaGolpe(b, s, a, casa, ameacas) {
    const ox = s.x, oy = s.y, on = s.n; s.x = casa.x; s.y = casa.y; let nota = 0, usouRet = false;
    for (const i of casa.op || NADA) { const z = b.esq[i], d = mediaDano(z, conta(b, z, s, { reacao: true, oport: true }).mult); nota -= ganho(s, d); s.n = Math.max(0, s.n - baixas(s, d)); if (!s.n) break; }
    if (s.n > 0 && casa.d > 0 && tem(a, 'parede') && !a.ret) { const d = mediaDano(a, conta(b, a, s, { parede: true, reacao: true }).mult); nota -= ganho(s, d); s.n = Math.max(0, s.n - baixas(s, d)); usouRet = true; }
    if (s.n > 0) {
      const d = mediaDano(s, conta(b, s, a, { passos: casa.d }).mult); nota += ganho(a, d);
      if (tem(s, 'varredura')) for (const e of vivos(b, a.lado)) if (e !== a && distancia(e, a) === 1) nota += ganho(e, mediaDano(s, conta(b, s, e, { area: true }).mult));
      if (!usouRet && revida(b, s, a)) { const rest = a.n - baixas(a, d); if (rest > 0) nota -= 0.8 * ganho(s, rest * (U[a.tipo].min + U[a.tipo].max) / 2 * conta(b, a, s, { reacao: true }).mult); }
      if (U[a.tipo].tiro && !encostado2(b, a, s) && baixas(a, d) < a.n) nota += 0.35 * valor(a) * 0.3; // prende o atirador
    }
    if (ameacas) nota -= 0.22 * Math.min(valor(s), exposicao(b, s, ameacas, a));
    s.x = ox; s.y = oy; s.n = on; return nota;
  }
  const encostado2 = (b, a, s) => b.esq.some(e => e !== s && e.n > 0 && e.lado !== a.lado && distancia(e, a) === 1);
  function exposicao(b, s, inim, exceto) { // valor que os inimigos podem tirar de s nesta posição
    let v = 0; for (const e of inim) if (e !== exceto && !U[e.tipo].tiro && distancia(e, s) <= velDe(e) + 1) v += ganho(s, mediaDano(e, Math.max(0.3, Math.min(2.5, 1 + 0.05 * (e.atq - defDe(s)))))); return v;
  }
  function melhorAtaque(b, s, r) {
    let m = null; const inim = vivos(b, 1 - s.lado), fr = !tem(s, 'eclipse');
    for (const t of alvos(b, s, r)) {
      const a = b.esq[t.alvo];
      if (t.tiro) {
        let nota = ganho(a, mediaDano(s, conta(b, s, a, { tiro: true }).mult));
        if (tem(s, 'labareda')) for (const e of inim) if (e !== a && aoLado(e, a)) nota += ganho(e, mediaDano(s, conta(b, s, e, { tiro: true, area: true }).mult));
        if (b.codigo) codigo(s.tipo, 'notaTiro').forEach(f => { nota += f(b, s, a, aux(null, b)); });
        if (tem(s, 'acido') && a.acido < 3) nota += valor(a) * 0.03; if (tem(s, 'pavor') && a.pavor < 3 && !tem(a, 'vontade')) nota += valor(a) * 0.05;
        if (!m || nota > m.nota) m = { nota, ac: { t: 'atirar', alvo: a.id } };
      } else for (const c of t.casas) {
        const nota = notaGolpe(b, s, a, c, fr ? inim : null) + (tem(s, 'investida') ? 0 : -0.01 * c.d);
        if (!m || nota > m.nota) m = { nota, ac: { t: 'atacar', alvo: a.id, x: c.x, y: c.y } };
      }
    }
    return m;
  }
  function decidirPoder(b, s) {
    const lado = s.lado, l = b.lados[lado], g = l.general; if (!g || l.poderUsado) return null;
    const nossos = vivos(b, lado), inim = vivos(b, 1 - lado), vN = nossos.reduce((t, z) => t + valor(z), 0), vI = inim.reduce((t, z) => t + valor(z), 0);
    const ops = [], ids = listaPoderes(g).filter(p => !motivoPoder(b, lado, p)); if (!ids.length) return null;
    const ameaca = a => inim.reduce((t, e) => t + (U[e.tipo].tiro ? 0.5 : distancia(e, a) <= velDe(e) + 1 ? 0.7 : 0) * mediaDano(e, Math.max(0.3, Math.min(2.5, 1 + 0.05 * (e.atq - defDe(a))))), 0) + (b.eclipse && b.eclipse.alvo === a.id ? R.eclipseDano : 0);
    const add = (poder, nota, alvo) => ops.push({ nota, ac: Object.assign({ t: 'poder', poder }, alvo) });
    const pend = nossos.filter(z => z !== s && !z.agiu).length;
    const vale1 = z => mediaDano(z, 1) / 30 * 65, alcanca = z => !z.agiu && (U[z.tipo].tiro || inim.some(e => distancia(e, z) <= velDe(z) + 1));
    for (const id of ids) {
      const rg = D.PODERES[id].regra && regraDe(g, id), v = valorPoder(g, id, l);
      if (rg) {
        const alvo = D.PODERES[id].alvo, ds = l2 => l2.reduce((t, q) => t + (q.s.lado === lado ? -1.4 : 1) * ganho(q.s, q.d), 0);
        if (rg.tipo === 'dano') { if (alvo === 'casa') { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (inim.some(e => distancia(e, { x, y }) <= 1)) { const n = ds(atingidos(b, lado, id, { x, y })); if (n > 0) add(id, n * .95, { x, y }); } } else inim.forEach(a => add(id, ds(atingidos(b, lado, id, { alvo: a.id })), { alvo: a.id })); }
        else if (rg.tipo === 'cura') alvosPoder(b, lado, id).forEach(i => { const a = b.esq[i]; if (falta(a) > a.n0 * U[a.tipo].pv * .3) add(id, falta(a) * rg.pct / 100 / U[a.tipo].pv * peso(a), { alvo: i }); });
        else if (rg.tipo === 'brado') { if (l.brado < 1 && (b.rodada <= 5)) add(id, nossos.reduce((t, z) => t + vale1(z), 0) * .08 * rg.moral * rg.r * .8 + (rg.pct ? nossos.reduce((t, z) => t + falta(z) * rg.pct / 100 / U[z.tipo].pv * peso(z), 0) : 0), {}); }
        else if (rg.tipo === 'limpa') nossos.forEach(a => { if (a.pavor + a.acido >= 2) add(id, valor(a) * .05 * (a.pavor + a.acido), { alvo: a.id }); });
        else if (rg.tipo === 'invoca') { if (b.rodada <= 4) { let c = null; for (const x of [2, 1, 0]) for (const y of [3, 2, 4, 1, 5, 0, 6]) if (!c && !ocupado(b, x, y)) c = { x, y }; if (c) add(id, Math.max(1, Math.round((rg.base + rg.nivel * g.nivel) / U[rg.unidade].pv)) * U[rg.unidade].ouro * .55, c); } }
        else if (rg.tipo === 'trama') { if (b.rodada <= 3 && g.vigor >= 40) add(id, vI * .12, {}); }
        else if (rg.tipo === 'efeito') {
          const em = a => { const q = quemRecebe(b, lado, id, a); let n = 0; for (const z of q) {
            if (z.ef['c:' + id]) continue;
            if (z.lado !== lado) { if (rg.sofre > 0) n += Math.min(pvTotal(z), nossos.filter(w => !w.agiu && (U[w.tipo].tiro || distancia(w, z) <= velDe(w) + 1)).reduce((t, w) => t + mediaDano(w, 1) * (GRUPO[w.tipo] === 'tiro' ? rg.sofre : rg.outros || 0) / 100, 0)) / U[z.tipo].pv * peso(z) * rg.r * .75; if (rg.causa < 0 && U[z.tipo].tiro) n += vale1(z) * -rg.causa / 100 * rg.r * .8; if (rg.vel < 0 && !U[z.tipo].tiro && !z.agiu && Math.min(...nossos.map(w => distancia(w, z))) > 2) n += valor(z) * .035 * -rg.vel; }
            else { if (rg.sofre < 0) n += Math.min(pvTotal(z), ameaca(z)) / U[z.tipo].pv * peso(z) * -rg.sofre / 100 * 1.5; if (rg.causa > 0 && alcanca(z)) n += vale1(z) * rg.causa / 100 * (rg.gasta ? 1 : rg.r * .8) + (rg.queima ? 40 + 4 * g.nivel : 0); if (rg.def > 0) n += Math.min(pvTotal(z), ameaca(z)) / U[z.tipo].pv * peso(z) * .05 * rg.def; if (rg.moral > 0) n += vale1(z) * .08 * rg.moral * rg.r; }
          } return n; };
          if (alvo === 'nenhum') { const n = em(null); if (n) add(id, n, {}); } else alvosPoder(b, lado, id).forEach(i => { const n = em(b.esq[i]); if (n > 0) add(id, n, { alvo: i }); });
        }
        if (rg.tipo !== 'armadilha') continue;
      }
      if (id === 'lanca') inim.forEach(a => add(id, ganho(a, v), { alvo: a.id }));
      else if (id === 'chuva') inim.forEach(a => add(id, alvosChuva(b, a, 3 + somaMods(g, 'alvosChuva')).reduce((t, e) => t + ganho(e, v), 0), { alvo: a.id }));
      else if (id === 'estrela') { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let n = 0, al = false; const cs = casasPoder(b, id, x, y); for (const z of b.esq) if (z.n > 0 && cs.some(p => p.x === z.x && p.y === z.y)) { if (z.lado === lado) { if (!somaMods(g, 'estrelaDocil')) n -= 1.4 * ganho(z, v); } else { n += ganho(z, v); al = true; } } if (al && n > 0) add(id, n * 0.95, { x, y }); } }
      else if (id === 'presa') inim.forEach(a => { const d = Math.min(pvTotal(a), nossos.filter(z => !z.agiu && (U[z.tipo].tiro || distancia(z, a) <= velDe(z) + 1)).reduce((t, z) => t + mediaDano(z, 1), 0)); add(id, d / U[a.tipo].pv * peso(a) * v / 100 * 1.5, { alvo: a.id }); });
      else if (id === 'nevoa') inim.filter(a => !U[a.tipo].tiro && !a.ef.nevoa && !a.agiu).forEach(a => { const p = Math.min(...nossos.map(z => distancia(z, a))); if (p > 2) add(id, valor(a) * (a.vel >= 7 || a.vel <= 4 ? 0.12 : 0.09), { alvo: a.id }); });
      else if (id === 'veu') nossos.forEach(a => { const am = ameaca(a), marcado = b.eclipse && b.eclipse.alvo === a.id; if (!a.ef.veu && (marcado || am >= v * 0.7)) add(id, Math.min(v, am) / U[a.tipo].pv * peso(a) * (marcado ? 1.3 : 1.05), { alvo: a.id }); });
      else if (id === 'muralha') nossos.filter(a => !a.ef.muralha).forEach(a => add(id, Math.min(pvTotal(a), ameaca(a)) / U[a.tipo].pv * peso(a) * v / 100 * 1.6, { alvo: a.id }));
      else if (id === 'reserva') nossos.forEach(a => { const f = a.n0 * U[a.tipo].pv - pvTotal(a); if (f >= v * 0.75) add(id, Math.min(f, v) / U[a.tipo].pv * peso(a), { alvo: a.id }); });
      else if (id === 'brado') { if (b.rodada <= 4 && l.brado < 1) add(id, nossos.reduce((t, z) => t + mediaDano(z, 1), 0) / 30 * 65 * 0.08 * 2.2, {}); }
      else if (id === 'emboscada') { const f = inim.filter(z => !z.agiu && inicDe(b, z) > Math.min(...nossos.map(q => inicDe(b, q)))).reduce((t, z) => t + valor(z), 0); if (vI > vN * 0.6 && f > vI * 0.4) add(id, Math.min(f, vN) * 0.22, {}); }
      else if (id === 'fosso') { const passos = [], at = nossos.filter(z => U[z.tipo].tiro)[0] || s; inim.filter(e => !U[e.tipo].voa && !U[e.tipo].tiro && !e.agiu).forEach(e => { const r = alcance(b, e, 20); let best = null; for (const p of vizinhos(at.x, at.y)) { const q = r[K(p.x, p.y)]; if (q && (!best || q.d < best.d)) best = { d: q.d, p }; } if (best && best.d >= 2) { const c = caminho(r, best.p.x, best.p.y), p = c[1]; if (p && !b.armadilhas.some(z => z.x === p.x && z.y === p.y)) passos.push([p, ganho(e, v) * 0.7 + valor(e) * 0.05]); } });
        passos.forEach(([p, n]) => ['vertical', 'horizontal'].forEach(o => { const cs = casasPoder(b, id, p.x, p.y, o), pega = new Set(); let t = 0; passos.forEach(([q, m]) => { const k = K(q.x, q.y); if (!pega.has(k) && cs.some(z => z.x === q.x && z.y === q.y)) { pega.add(k); t += m; } }); add(id, Math.max(t, n), { x: p.x, y: p.y, orientacao: o }); })); }
      else if (id === 'avanco') { // vale a melhor ação repetida; guarda até o último esquadrão agir
        nossos.filter(z => z !== s).forEach(z => { if (!z.agiu && pend > 0) { return; } z.avanco = true; const m = melhorAtaque(b, z); z.avanco = false; if (m) add(id, m.nota * (z.agiu ? 1 : 0.15) * (1 + somaMods(g, 'avancoDano') / 100), { alvo: z.id }); });
      }
    }
    if (!ops.length) return null; ops.sort((p, q) => q.nota - p.nota); const m = ops[0];
    if (listaPoderes(g).includes('avanco') && m.ac.poder !== 'avanco' && pend > 0 && g.vigor >= custoPoder(b, lado, 'avanco')) { const bom = Math.max(...nossos.map(z => mediaDano(z, 1))) / 30 * 65 * 0.75; if (bom > m.nota) return null; }
    const custo = custoPoder(b, lado, m.ac.poder) / Math.max(1, g.vigorMax || 20);
    if (vN > vI * 3.2 && m.nota < vI * 0.5) return null; // vitória folgada: poupa Vigor
    return m.nota > vI * 0.12 * custo && m.nota > 25 ? m.ac : null;
  }
  function decidir(b, semPoder) {
    const s = emAtual(b); if (!s) return null;
    if (!semPoder) { const p = decidirPoder(b, s); if (p) return p; }
    const inim = vivos(b, 1 - s.lado), r = alcance(b, s), m = melhorAtaque(b, s, r);
    const cs = alvosCura(b, s);
    if (cs.length) { const q = s.n * U[s.tipo].cura; let best = null; for (const id of cs) { const z = b.esq[id], f = z.n0 * U[z.tipo].pv - pvTotal(z), n = Math.min(f, q) / U[z.tipo].pv * U[z.tipo].ouro; if ((f >= q * 0.6 || b.rodada >= 4) && (!best || n > best.n)) best = { n, id }; } if (best && (!m || best.n > m.nota * 0.8)) return { t: 'curar', alvo: best.id }; }
    const marcado = b.eclipse && b.eclipse.alvo === s.id;
    if (m && m.nota > 0 && !(marcado && m.nota < 0.35 * Math.min(R.eclipseDano / 2, pvTotal(s)) / U[s.tipo].pv * U[s.tipo].ouro)) return m.ac;
    if (marcado) return { t: 'defender' };
    // Não vale atacar (ou não alcança): segurar a linha se o nosso tiro é melhor, senão avançar.
    const chefe = tem(s, 'eclipse'), seguro = !chefe && forcaTiro(b, s.lado) > 1.25 * forcaTiro(b, 1 - s.lado) && b.rodada < 8;
    if (m && (b.rodada >= 6 || !seguro) && m.nota > -0.25 * valor(s)) return m.ac;
    if (seguro) {
      if (!s.esperou && !s.agiu && inim.some(e => !e.agiu)) return { t: 'esperar' };
      return guardar(b, s, r, inim) || { t: 'defender' };
    }
    if (m && b.rodada >= 8) return m.ac;
    // aproximação: casa livre mais perto de poder atacar o alvo de maior valor, sem correr na frente de todos
    const livre = livres(r), longe = alcance(b, s, 40); let alvo = null;
    for (const e of inim) for (const p of vizinhos(e.x, e.y)) { const q = longe[K(p.x, p.y)]; if (q && !q.bloq) { const n = q.d - Math.min(3, valor(e) / 400) - (U[e.tipo].tiro ? 1 : 0); if (!alvo || n < alvo.n) alvo = { n, p, d: q.d }; } }
    if (!alvo) { const e = inim.slice().sort((p, q) => distancia(p, s) - distancia(q, s))[0]; alvo = { p: e }; }
    let c = longe[K(alvo.p.x, alvo.p.y)] ? caminho(longe, alvo.p.x, alvo.p.y) : null, dest = null;
    if (c) for (let i = Math.min(c.length - 1, velDe(s)); i > 0 && !dest; i--) { const q = r[K(c[i].x, c[i].y)]; if (q && !q.bloq) dest = c[i]; }
    if (!dest) { let best = null; for (const k of livre) { const p = { x: k % W, y: Math.floor(k / W) }, d = distancia(p, alvo.p); if (r[k].d && (!best || d < best.d)) best = { d, p }; } if (best && best.d < distancia(s, alvo.p)) dest = best.p; }
    if (dest && !s.esperou && !s.agiu && !chefe && velDe(s) >= 6 && b.rodada <= 2 && inim.some(e => !e.agiu)) return { t: 'esperar' };
    return dest ? { t: 'mover', x: dest.x, y: dest.y } : { t: 'defender' };
  }
  function guardar(b, s, r, inim) { // fica entre os atiradores e o inimigo
    if (U[s.tipo].tiro) return null;
    const at = vivos(b, s.lado).filter(z => U[z.tipo].tiro); if (!at.length || at.some(z => distancia(z, s) <= 2)) return null;
    let best = null; for (const k of livres(r)) { const p = { x: k % W, y: Math.floor(k / W) }, d = Math.min(...at.map(z => distancia(z, p))) + 0.1 * Math.min(...inim.map(z => distancia(z, p))); if (!best || d < best.d) best = { d, p, k }; }
    return best && r[best.k].d && !r[best.k].op ? { t: 'mover', x: best.p.x, y: best.p.y } : null;
  }

  /* ---------- Resolução automática e previsão ---------- */
  function autoTurno(b) { let ac = decidir(b), ev = ac && agir(b, ac); if (!ev) ev = agir(b, { t: 'defender' }); return ev || []; }
  function resolver(b) { if (b.fase === 'posicao') iniciar(b); for (let i = 0; i < 4000 && b.fase !== 'fim'; i++) autoTurno(b); return b; }
  function resumo(b, lado) {
    let v0 = 0, v1 = 0; for (const s of b.esq) if (s.lado === lado && !U[s.tipo].invocado) { v0 += s.n0 * U[s.tipo].ouro; v1 += s.n * U[s.tipo].ouro; }
    return { inicio: v0, fim: v1, perda: v0 ? 1 - v1 / v0 : 0 };
  }
  function simular(cfg, vezes) {
    const perdas = []; let vit = 0, rod = 0, vigor = 0; const n = vezes || 20;
    for (let i = 0; i < n; i++) {
      const b = resolver(criar(Object.assign({}, cfg, { semente: ((cfg.semente | 0) + 7919 * (i + 1)) | 0 })));
      if (b.vencedor === 0) { vit++; perdas.push(resumo(b, 0).perda); } rod += b.rodada; if (b.lados[0].general) vigor += b.lados[0].vigorInicial - b.lados[0].general.vigor;
    }
    perdas.sort((a, c) => a - c); const q = p => perdas.length ? perdas[Math.min(perdas.length - 1, Math.floor(p * perdas.length))] : 1;
    return { vitoria: vit / n, perdaMin: q(0.1), perdaMax: q(0.9), perdaMed: q(0.5), rodadas: rod / n, vigor: vigor / n };
  }

  return { posto, colunas, custoPoder, atingidos, quemRecebe, listaPoderes, grupo: t => GRUPO[t], sorte, inteiro, K, vizinhos, distancia, aoLado, criar, arrumar, posicionar, iniciar, agir, decidir, resolver, autoTurno, simular, resumo, fila, atual: emAtual, vivos, pvTotal, valor, tem, moralDe, velDe, inicDe, defDe, ocupado, montada, zonaDe, protegidos, alcance, caminho, alvos, alvosCura, podeAtirar, revida, revidaria, prever, passagem, oportunidades, conta, valorPoder, textoPoder, motivoPoder, alvosPoder, casasPoder, alvosChuva, usosPoder };
  }
  raiz.motorDeBatalha = motorDeBatalha; if (typeof module !== 'undefined' && module.exports) module.exports = motorDeBatalha;
})(typeof window !== 'undefined' ? window : globalThis);
