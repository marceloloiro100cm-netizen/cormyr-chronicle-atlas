/* Guerras Cormyrianas: motor de frente. PURO (sem DOM). Para campanhas com "motor: 'frente'" no manifesto.
   O tempo anda por dia. O mapa é uma rede aberta: até seis exércitos marcham, guardam e lutam ao mesmo tempo.
   Fábrica: motorDeFrente(D, B). D.FRENTE traz os dados (lugares, estradas, frentes, obras, leis, cartas, finais); B é o motor de batalha.
   Nenhum nome de lugar, pessoa ou história mora aqui. O estado é JSON simples; toda sorte vem de c.rng.

   Palavras: lugar = nó da rede; coluna = exército inimigo; frente = de onde as colunas saem; carta = acontecimento com escolhas;
   marca = memória de uma escolha; pista = peça da verdade do ato. dono: 0 Cormyr, 1 inimigo, null ninguém. */
(function (raiz) {
  'use strict';
  function motorDeFrente(D, B) {
  const F = D.FRENTE, U = D.UNIDADES, LUG = {}, VIZ = {}, G = F.REGRAS, OB = F.OBRAS || {}, LEIS = F.LEIS || {}, CARTAS = F.CARTAS || {};
  F.MAPA.lugares.forEach(l => { LUG[l.id] = Object.assign({}, l, (F.LUGARES || {})[l.id]); VIZ[l.id] = []; });
  const EST = {}, chave = (a, b) => [a, b].sort().join('|');
  F.MAPA.estradas.forEach(e => { EST[chave(e.de, e.para)] = e; VIZ[e.de].push(e.para); VIZ[e.para].push(e.de); });
  const IDS = Object.keys(LUG), lim = (v, a, z) => Math.max(a, Math.min(z, v)), lista = x => (x === undefined || x === null ? [] : Array.isArray(x) ? x : [x]);

  /* ---------- Sorte ---------- */
  function sorte(c) { c.rng = (c.rng + 0x6D2B79F5) | 0; let t = c.rng; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  const inteiro = (c, a, z) => a + Math.floor(sorte(c) * (z - a + 1));
  function pesado(c, l) { let s = l.reduce((t, x) => t + x[1], 0) * sorte(c); for (const x of l) { s -= x[1]; if (s <= 0) return x[0]; } return l[l.length - 1][0]; }

  /* ---------- Contas de tropa ---------- */
  /* Doutrina: um tipo de tropa que virou outro nesta partida ({ arq: 'bes' }). Vale para quem já serve e para quem ainda vai chegar */
  const hoje = (c, t) => (c.doutrina && c.doutrina[t]) || t;
  function converter(c, de, para) { c.doutrina[de] = para; if (de === para) return; const troca = l => { const n = quantos(l, de); if (n) { somar(l, de, -n); somar(l, para, n); } }; c.exercitos.forEach(x => troca(x.esq)); for (const k of IDS) { const l = c.lugares[k]; if (l.dono !== 1) troca(l.guarn); if (l.reserva[de]) { l.reserva[para] = (l.reserva[para] || 0) + l.reserva[de]; delete l.reserva[de]; } } (c.fontes || []).forEach(f => { if (f.tropa === de) f.tropa = para; }); }
  const valorDe = l => l.reduce((t, e) => t + e[1] * U[e[0]].ouro, 0), homens = l => l.reduce((t, e) => t + e[1], 0);
  function somar(l, t, n) { const e = l.find(x => x[0] === t); if (e) e[1] += n; else if (n > 0) l.push([t, n]); for (let i = l.length - 1; i >= 0; i--) if (l[i][1] <= 0) l.splice(i, 1); return l; }
  const quantos = (l, t) => (l.find(x => x[0] === t) || [0, 0])[1], dif = c => G.dificuldade[c.dif], atoDe = c => F.ATOS[c.ato - 1];

  /* ---------- Começo ---------- */
  function novo(o) {
    o = o || {}; const c = { campanha: D.ID, pacote: D.VERSAO, rng: (o.semente === undefined ? Math.floor(Math.random() * 1e9) : o.semente) | 0, dia: 1, salto: 0, ato: 1, diaAto: 1, dif: G.dificuldade[o.dif] ? o.dif : G.difPadrao,
      ouro: 0, material: 0, comida: 0, remedio: 0, arcano: 0, esperanca: 50, insatisf: 20, legit: 55, casas: {}, lugares: {}, generais: {}, exercitos: [], colunas: [], frentes: {}, marcas: {}, abertas: {}, vistas: {}, agenda: [], fila: [], batalhas: [], pistas: [], leis: {}, promessas: [], diario: [], fontes: [], usoLei: {}, doutrina: {}, laco: {}, mostra: !!o.mostra,
      perdidos: 0, prox: 1, ultimaCarta: -9, est: { batalhas: 0, vitorias: 0, derrotas: 0, baixas: 0, recuperados: 0, abatidos: 0, obras: 0, comboios: 0, tomados: 0, caidos: 0 }, fim: null };
    Object.assign(c, F.COMECO.recursos); if (dif(c).recursos) for (const k of ['ouro', 'material', 'comida']) c[k] = Math.round(c[k] * dif(c).recursos);
    for (const k in F.CASAS) c.casas[k] = F.CASAS[k].comeca === undefined ? 50 : F.CASAS[k].comeca;
    for (const id of IDS) { const l = LUG[id]; c.lugares[id] = { dono: l.dono === undefined ? 0 : l.dono, gere: !!l.gere, guarn: (l.guarn || []).map(e => e.slice()), pop: l.pop || 0, muro: l.muro || 0, reserva: {}, obras: Array(l.grade || 0).fill(null), fila: [], cerco: null }; (l.obras || []).forEach((k, i) => { if (k) c.lugares[id].obras[i] = { id: k }; }); }
    for (const f in F.FRENTES) c.frentes[f] = { pressao: F.FRENTES[f].comeca || 0, ativa: !F.FRENTES[f].desde || F.FRENTES[f].desde <= 1 };
    for (const k in CARTAS) if (CARTAS[k].acaso && sorte(c) * 100 >= CARTAS[k].acaso) c.vistas[k] = 0; // esta partida não terá este acontecimento
    const g = o.general && D.GENERAIS[o.general] ? o.general : Object.keys(D.GENERAIS)[0]; entrar(c, g, F.COMECO.lugar, D.GENERAIS[g].frente.esq); c.primeiro = g;
    const m = D.GENERAIS[g].frente.comeco; if (m) aplicar(c, m, { ex: c.exercitos[0] }, []); (F.COMECO.fila || []).forEach(id => { c.vistas[id] = c.dia; c.fila.push({ carta: id }); }); referencias(c); abrirCartas(c, []); cronica(c); return c;
  }
  function entrar(c, g, em, esq) { // general novo com a sua tropa; sem vaga, fica na reserva
    c.generais[g] = c.generais[g] || nascer(c, g, c.exercitos.length ? nivelEntrada(c, g) : 1); const q = c.generais[g]; q.vigor = vigorMax(c, g); q.fora = null; esq = esq.map(e => [hoje(c, e[0]), e[1]]);
    if (c.exercitos.length < vagas(c)) return exercito(c, g, em, esq.map(e => e.slice())); esq.forEach(e => somar(c.lugares[em].guarn, e[0], e[1])); return null;
  }
  const exercito = (c, g, em, esq) => { if(c.exercitos.length>=6 || c.exercitos.some(x=>x.general===g)) return null; const x = { id: c.prox++, general: g, em, via: null, rota: [], esq, prov: G.provisoes, moral: 60, fadiga: 0, preso: 0 }; c.exercitos.push(x); return x; };
  const exDe = (c, id) => c.exercitos.find(x => x.id === id) || null, noLugar = (c, id) => c.exercitos.filter(x => !x.via && x.em === id), colunasEm = (c, id) => c.colunas.filter(x => !x.via && x.em === id);
  const vagas = c => Math.min(6, G.maxExercitos, atoDe(c).vagas + (c.vagaExtra || 0));
  const emReserva = c => Object.keys(c.generais).filter(g => !c.generais[g].fora && !c.exercitos.some(x => x.general === g));

  /* ---------- Generais ---------- */
  /* Experiência, talentos e poderes: os números e os textos vêm de D.CARREIRA (campanhas/guerra-dos-goblins/comandantes.js).
     Estado de um general: { nivel, xp, tal: { talento: grau }, espec, legado: [melhorias da progressão antiga], poderes: [equipados], sabe: [antigos], fila: [níveis com escolha pendente], uso: { ordem: dia }, vigor, ferido } */
  const CR = D.CARREIRA, TL = CR.TALENTOS, N = D.NIVEIS, ORD = CR.ORDENS, guardado = {};
  const junta = (m, o, k1) => { for (const k in o) { if (o[k] && typeof o[k] === 'object') { m[k] = Object.assign({}, m[k]); for (const t in o[k]) m[k][t] = (m[k][t] || 0) + o[k][t] * (k1 || 1); } else m[k] = (m[k] || 0) + o[k] * (k1 || 1); } return m; };
  const caminhoDe = id => CR.GENERAIS[id].caminho;
  /* Os passos já alcançados: [{ n, ...passo }], com os da especialização */
  function passos(q, id) { const r = [], cam = caminhoDe(id), e = q.espec && CR.GENERAIS[id].espec[q.espec]; for (let n = 2; n <= q.nivel; n++) { if (cam[n]) r.push(Object.assign({ n }, cam[n])); if (e && e.passos[n]) r.push(Object.assign({ n, daEspec: true }, e.passos[n])); } return r; }
  const melhoriaAntiga = (id, k) => D.GENERAIS[id].melhorias.flat().find(m => m.id === k);
  /* O que a melhoria antiga dá hoje. null se a carreira nova já dá a mesma coisa */
  function legadoMods(q, id, k) { const m = melhoriaAntiga(id, k); if (!m || (CR.LEGADO[k] && q.nivel >= CR.LEGADO[k])) return null; const r = {}; for (const z in m.mods) { const L2 = CR.LEGADO_MODS[z]; if (L2) r.mp = Object.assign(r.mp || {}, L2); else if (z !== 'avancoDano' || k !== 'v2a') r[z] = m.mods[z]; } return r; }
  function modsBase(c, id) {
    const q = c.generais[id] || { nivel: 1, tal: {}, legado: [] }, ch = `${id}|${q.nivel}|${q.espec || ''}|${Object.keys(q.tal || {}).map(k => k + q.tal[k]).join()}|${(q.legado || []).join()}`; if (guardado[ch]) return guardado[ch];
    const m = junta({}, D.GENERAIS[id].passiva.mods); passos(q, id).forEach(p => junta(m, p.mods)); for (const k in q.tal || {}) junta(m, TL[k].mods, q.tal[k]); (q.legado || []).forEach(k => { const v = legadoMods(q, id, k); if (v) junta(m, v); });
    for (const k in CR.tetos) if (typeof m[k] === 'number' && m[k] > CR.tetos[k]) m[k] = CR.tetos[k]; return (guardado[ch] = m);
  }
  function mods(c, id) { const base = modsBase(c, id), m = Object.assign({}, base), solta = q => { if (m[q] === base[q]) m[q] = Object.assign({}, base[q]); };
    for (const de in c.doutrina || {}) { const p = c.doutrina[de]; if (p !== de) for (const q of ['atqTipo', 'defTipo', 'velTipo', 'inicTipo']) if (m[q] && m[q][de]) { solta(q); m[q][p] = (m[q][p] || 0) + m[q][de]; } } // o que valia para a tropa antiga vale para a nova
    for (const o in OB) if (OB[o].doutrina && c.marcas['mestre:' + o]) { const p = hoje(c, OB[o].doutrina.tipo); for (const q of ['atqTipo', 'defTipo']) { solta(q); m[q][p] = (m[q][p] || 0) + 1; } }
    return m; }
  const vigorMax = (c, id) => D.REGRAS.vigorBase + D.REGRAS.vigorNivel * (c.generais[id].nivel - 1) + (modsBase(c, id).vigorMax || 0);
  const esquadroes = (c, x) => N.vagas[c.generais[x.general].nivel - 1];
  const espacos = q => CR.slots.find(z => q.nivel >= z[0])[1];
  /* Todos os poderes que o general conhece: os iniciais, os do caminho, os de talento e os que já tinha antes da carreira */
  function conhecidos(c, id) { const q = c.generais[id] || { nivel: 1, tal: {} }, r = D.GENERAIS[id].poderes.concat(passos(q, id).filter(p => p.poder).map(p => p.poder), Object.keys(q.tal || {}).filter(k => TL[k].poder).map(k => TL[k].poder), q.sabe || []); return r.filter((p, i) => r.indexOf(p) === i && D.PODERES[p]); }
  const equipados = (c, id) => { const s = conhecidos(c, id), q = c.generais[id]; return ((q && q.poderes) || s).filter(p => s.includes(p)).slice(0, q ? espacos(q) : 4); };
  function equipar(c, id, p) { // liga ou desliga um poder. false se não dá
    const q = c.generais[id], l = equipados(c, id); if (!q || !conhecidos(c, id).includes(p)) return false; if (l.includes(p)) { if (l.length < 2) return false; q.poderes = l.filter(z => z !== p); q.mao = true; return true; } if (l.length >= espacos(q)) return false; q.poderes = l.concat(p); q.mao = true; return true;
  }
  const nivelDoXp = xp => { let n = 1; while (n < N.max && xp >= N.xp[n]) n++; return n; };
  const ativos = c => c.exercitos.map(x => c.generais[x.general].nivel).sort((a, b) => a - b), mediana = c => { const l = ativos(c); return l.length ? l[Math.floor((l.length - 1) / 2)] : 1; };
  /* Quem entra no meio da guerra já serviu em algum lugar: o nível é o da pessoa, o do ato ou o dos colegas menos 2, o que for maior */
  function nivelEntrada(c, id) { const p = CR.pisoAto[c.ato - 1] || 1; return Math.max(1, CR.GENERAIS[id].entrada, Math.min(CR.tetoEntrada, Math.max(p, mediana(c) - CR.atraso))); }
  function nascer(c, id, nivel) { const q = { nivel, xp: N.xp[nivel - 1], melhorias: [], tal: {}, espec: null, legado: [], poderes: null, sabe: [], fila: [], uso: {}, vigor: 0, ferido: 0, carreira: 1 }; q.fila = escolhasAte(1, nivel); return arrumarPoderes(c, id, q); }
  /* Enquanto o jogador não escolhe por conta própria (q.mao), vão os primeiros da lista do general */
  function arrumarPoderes(c, id, q) { const v = c.generais[id]; c.generais[id] = q; const s = conhecidos(c, id), o = CR.GENERAIS[id].leva; c.generais[id] = v; if (!v) delete c.generais[id]; q.poderes = s.slice().sort((a, b) => (o.indexOf(a) + 99) % 99 - (o.indexOf(b) + 99) % 99).slice(0, espacos(q)); return q; }
  const escolhasAte = (de, ate) => { const r = []; for (let n = de + 1; n <= ate; n++) if (CR.escolhas.includes(n) || n === 10) r.push(n); return r; };
  function aprender(c, id, n) { const q = c.generais[id]; passos(q, id).filter(p => p.n === n && p.poder).forEach(p => porNaMao(c, id, p.poder)); }
  const porNaMao = (c, id, p) => { const q = c.generais[id]; if (!q.mao) { arrumarPoderes(c, id, q); return; } const l = equipados(c, id); if (!l.includes(p) && l.length < espacos(q)) q.poderes = l.concat(p); };
  function ganharXp(c, g, v, ev) {
    const q = c.generais[g]; if (!q || q.nivel >= N.max || !(v > 0)) return 0; const extra = q.nivel < mediana(c) - CR.atraso ? CR.xp.atraso : modsBase(c, g).xp || 0; v = Math.round(v * (1 + extra / 100)); q.xp = Math.min(N.xp[N.max - 1], q.xp + v);
    while (q.nivel < N.max && q.xp >= N.xp[q.nivel]) { q.nivel++; if (!q.mao) arrumarPoderes(c, g, q); q.vigor = Math.min(vigorMax(c, g), q.vigor + 5); q.fila = q.fila.concat(escolhasAte(q.nivel - 1, q.nivel)); aprender(c, g, q.nivel); const p = caminhoDe(g)[q.nivel]; ev.push({ t: 'nivel', general: g, nivel: q.nivel, passo: p.tipo === 'talento' || p.tipo === 'espec' ? null : p.nome }); anotar(c, `${D.GENERAIS[g].nome} chegou ao nível ${q.nivel}${p.tipo === 'talento' || p.tipo === 'espec' ? '' : `: ${p.nome}`}.`); }
    return v;
  }
  /* Talentos que se podem escolher num nível: os da lista do general e, se faltarem três, outros da classe */
  const grauMax = n => (n >= 16 ? 3 : n >= 8 ? 2 : 1);
  function ofertas(c, id, n) {
    const q = c.generais[id], pode = k => TL[k].de.includes(id) && (q.tal[k] || 0) < Math.min(TL[k].graus, grauMax(n)), r = caminhoDe(id)[n].oferta.filter(pode); for (const k in TL) if (r.length < 3 && !r.includes(k) && pode(k)) r.push(k);
    return r.map(k => { const g = (q.tal[k] || 0) + 1; return { id: k, nome: TL[k].nome + (TL[k].graus > 1 ? ' ' + ['', 'I', 'II', 'III'][g] : ''), icone: TL[k].icone, texto: textoTalento(c, id, k), grau: g }; });
  }
  function textoTalento(c, id, k) { const t = TL[k]; if (t.poder) return `Aprende o poder ${D.PODERES[t.poder].nome} (${D.PODERES[t.poder].vigor} de Vigor). ${B.textoPoder({ id, nivel: (c.generais[id] || { nivel: 1 }).nivel, mods: {} }, t.poder)}`; if (t.ordem) return textoOrdem(t.ordem); return t.texto; }
  function textoOrdem(k) { const o = ORD[k], cu = Object.keys(o.custo).map(r => `${o.custo[r]} de ${F.RECURSOS[r].nome}`).join(' e '); return `Ordem no mapa. ${o.texto}${cu ? ` Custa ${cu}.` : ''}${o.espera ? ` De novo em ${o.espera} dias.` : ''}`; }
  /* A próxima escolha: { general, n, tipo, opcoes } */
  function melhoriaPendente(c) {
    for (const x of c.exercitos) { const id = x.general, q = c.generais[id]; if (!q.fila || !q.fila.length) continue; const n = q.fila[0];
      if (n === 10) { const E = CR.GENERAIS[id].espec; return { general: id, n, tipo: 'espec', opcoes: Object.keys(E).map(k => ({ id: k, nome: E[k].nome, icone: E[k].icone, texto: E[k].texto, passos: [10, 13, 18].map(z => ({ n: z, nome: E[k].passos[z].nome, texto: E[k].passos[z].texto })) })) }; }
      const o = ofertas(c, id, n); if (!o.length) { q.fila.shift(); return melhoriaPendente(c); } return { general: id, n, tipo: 'talento', opcoes: o }; } return null;
  }
  function escolherMelhoria(c, i) { const p = melhoriaPendente(c); if (!p || !p.opcoes[i]) return false; const q = c.generais[p.general], o = p.opcoes[i]; q.fila.shift(); if (p.tipo === 'espec') q.espec = o.id; else { q.tal[o.id] = o.grau; q.escolhas = Object.assign({}, q.escolhas, { [p.n]: o.id }); if (TL[o.id].poder) porNaMao(c, p.general, TL[o.id].poder); if (o.id === 'vigor') q.vigor = Math.min(vigorMax(c, p.general), q.vigor + 5); } return true; }
  /* Partida de antes da carreira: ninguém volta ao começo. O nível sai do mais alto entre o que ele tinha, o que a experiência antiga vale hoje e o piso do ato */
  function converterGeneral(c, id) {
    const v = c.generais[id]; if (v.carreira) return; const legado = (v.melhorias || []).map((n, i) => ((D.GENERAIS[id].melhorias[i] || [])[n] || {}).id).filter(Boolean), nx = Math.round((v.xp || 0) * CR.xp.legado), n = Math.min(N.max, Math.max(v.nivel, nivelDoXp(nx), CR.pisoAto[c.ato - 1] || 1, CR.GENERAIS[id].entrada));
    const vig = v.vigor / Math.max(1, D.REGRAS.vigorBase + 5 * (v.nivel - 1)), q = nascer(c, id, n); q.xp = Math.max(q.xp, Math.min(nx, N.xp[n] === undefined ? nx : N.xp[n] - 1)); q.xp = Math.min(q.xp, N.xp[N.max - 1]); q.legado = legado; q.sabe = PODERES_ANTIGOS[id] || []; q.antes = { nivel: v.nivel, xp: v.xp }; q.ferido = v.ferido || 0; if (v.fora !== undefined) q.fora = v.fora;
    for (const k in v) if (q[k] === undefined) q[k] = v[k]; c.generais[id] = q; arrumarPoderes(c, id, q); q.vigor = Math.round(vigorMax(c, id) * lim(vig, 0, 1));
  }
  const PODERES_ANTIGOS = { aldren: ['muralha', 'reserva', 'brado', 'avanco'], helena: ['avanco', 'brado', 'chuva', 'reserva'], ulisses: ['presa', 'emboscada', 'fosso', 'chuva'], corvin: ['avanco', 'presa', 'brado', 'lanca-dracohorn'], myrmeen: ['brado', 'reserva', 'muralha', 'chuva'], elminster: ['veu', 'lanca', 'nevoa', 'estrela'] };
  function avisoCarreira(c, l) { const linha = g => `${D.GENERAIS[g].nome}: nível ${c.generais[g].nivel}`, n = l.reduce((t, g) => t + c.generais[g].fila.length, 0); return { id: 'carreira', titulo: 'A Carreira dos Comandantes', arte: CR.AVISO.arte, texto: `${CR.AVISO.texto}\n\n${l.map(linha).join('. ')}.${n ? `\n\n${CR.AVISO.escolhas}` : ''}` }; }
  /* ---------- Ordens do comandante no mapa ---------- */
  const ordensDe = (c, id) => { const q = c.generais[id]; return q ? passos(q, id).filter(p => p.ordem).map(p => p.ordem).concat(Object.keys(q.tal).filter(k => TL[k].ordem).map(k => TL[k].ordem)) : []; };
  const esperaOrdem = (c, id, k) => Math.ceil(ORD[k].espera * (1 - (modsBase(c, id).ordemRapida || 0) / 100)), provCheia = (c, y) => G.provisoes + (modsBase(c, y.general).provisoes || 0) + L(c, 'provisoes');
  const alvosOrdem = (c, k) => (ORD[k].alvo === 'exercito' ? c.exercitos.filter(y => (y.via || !c.lugares[y.em].cerco) && y.prov < provCheia(c, y) - 1) : []);
  function motivoOrdem(c, id, k) {
    if(c.fim)return 'A campanha terminou.';
    const o = ORD[k], q = c.generais[id], x = c.exercitos.find(y => y.general === id); if (!ordensDe(c, id).includes(k)) return 'Ele ainda não aprendeu isso.'; if (!x) return 'Precisa comandar um exército.'; if (q.ferido) return 'Ele ainda se recupera.';
    const f = q.uso[k] !== undefined ? q.uso[k] + esperaOrdem(c, id, k) - c.dia : 0; if (f > 0) return `De novo em ${f} ${f > 1 ? 'dias' : 'dia'}.`; for (const r in o.custo) if (c[r] < o.custo[r]) return `Falta ${F.RECURSOS[r].nome.toLowerCase()}.`;
    if (k === 'comboio' && !alvosOrdem(c, k).length) return 'Nenhum exército precisa de comboio.'; if (k === 'marcha-forcada' && (x.forcada || x.preso)) return x.preso ? 'O exército dele está parado.' : 'Já estão em marcha forçada.'; if (k === 'ferro-frio') { if (x.ferro) return 'A tropa já leva ferro frio.'; if (x.via || c.lugares[x.em].dono !== 0) return 'Só em um lugar nosso.'; } return null;
  }
  function darOrdem(c, id, k, alvo) {
    if (motivoOrdem(c, id, k)) return false; const x = c.exercitos.find(y => y.general === id), enche = y => { y.prov = provCheia(c, y); y.fome = 0; }; let y = null; if (k === 'comboio') { y = alvosOrdem(c, k).find(z => z.id === alvo) || (alvo === undefined ? alvosOrdem(c, k).sort((a, b) => a.prov - b.prov)[0] : null); if (!y) return false; }
    const o = ORD[k]; for (const r in o.custo) c[r] -= o.custo[r]; c.generais[id].uso[k] = c.dia;
    if (k === 'comboio') enche(y); else if (k === 'pao') { c.exercitos.filter(z => z.via || !c.lugares[z.em].cerco).forEach(enche); IDS.forEach(i => { const l = c.lugares[i]; if (l.cerco && l.dono === 0 && VIZ[i].some(j=>ligados(c).has(j)&&!c.marcas['ponte:'+chave(i,j)])) l.deposito = (l.deposito || 0) + 5; }); } else if (k === 'marcha-forcada') x.forcada = 3; else if (k === 'ferro-frio') x.ferro = true;
    anotar(c, `${D.GENERAIS[id].nome}: ${o.nome}${y ? `, para o exército de ${nome(y)}` : ''}.`, x.via ? undefined : x.em); return true;
  }
  /* Bônus de um general que está no lugar (sem marchar): o maior entre os presentes */
  const presente = (c, em, k) => Math.max(0, ...noLugar(c, em).filter(x => !c.generais[x.general].ferido).map(x => modsBase(c, x.general)[k] || 0)), servindo = (c, k) => Math.max(0, ...c.exercitos.map(x => modsBase(c, x.general)[k] || 0));
  const cai = (c, x, n) => n * (1 - (modsBase(c, x.general).moralCampo || 0) / 100);

  /* ---------- Rede e marcha ---------- */
  const custoDe = (c, a, b, x) => { const e = EST[chave(a, b)]; let v = e.custo; if (c.marcas['ponte:' + chave(a, b)]) v += G.semPonte; if (x && x.general) { const m = modsBase(c, x.general); const tr = Math.min(CR.tetos.trilha, (m.trilha || 0) + (DIP && DIP.bonus(c, 'guias') ? 15 : 0)); if (tr && e.tipo !== 'real') v *= 1 - tr / 100; if (m.estrada && e.tipo === 'real') v *= 1 - m.estrada / 100; } return Math.max(1, v); };
  const secreto = (c, id) => LUG[id].secreto && !c.marcas['achou:' + id];
  /* Caminho mais barato; "evita" diz por onde não passar. Devolve { rota, custo } ou null */
  function caminho(c, de, para, x, evita) {
    const d = { [de]: 0 }, ant = {}, aberto = new Set([de]), fechado = new Set();
    while (aberto.size) {
      let u = null; for (const k of aberto) if (u === null || d[k] < d[u]) u = k; aberto.delete(u); if (u === para) break; fechado.add(u);
      if (u !== de && evita && evita(u)) continue;
      for (const v of VIZ[u]) { if (fechado.has(v) || secreto(c, v)) continue; const n = d[u] + custoDe(c, u, v, x); if (d[v] === undefined || n < d[v]) { d[v] = n; ant[v] = u; aberto.add(v); } }
    }
    if (d[para] === undefined) return null; const r = []; for (let k = para; k !== de; k = ant[k]) r.unshift(k); return { rota: r, custo: d[para] };
  }
  const hostil = (c, id) => c.lugares[id].dono === 1 || colunasEm(c, id).length > 0;
  const passo = (c, x) => Math.max(1, G.marcha + (modsBase(c, x.general).marcha || 0) * .5 + (x.forcada ? 1 : 0) - (x.fome >= 1 ? 1 : 0) - (x.fadiga > 70 ? 1 : 0) + L(c, 'marcha'));
  function motivoMarchar(c, x, para) {
    if (!x || !LUG[para]) return 'Escolha um exército e um lugar.'; if (c.fim) return 'A campanha terminou.'; if (x.preso > 0) return `O exército de ${nome(x)} está parado por mais ${x.preso} ${x.preso > 1 ? 'dias' : 'dia'}${x.por ? `: ${x.por}` : ''}.`;
    if (secreto(c, para)) return 'Ninguém sabe onde isso fica.'; if (!x.via && x.em === para) return 'O exército já está aqui.'; const s = !x.via && c.lugares[x.em].cerco; if (s) return 'O lugar está cercado. É preciso romper o cerco primeiro.';
    const de = x.via ? x.via.para : x.em; if (de !== para && !rotaPara(c, x, para)) return 'Não há caminho.'; return null;
  }
  /* Na estrada, quem recebe ordem nova pode voltar: escolhe a ponta mais barata */
  function rotaPara(c, x, para) {
    if (!x.via) return caminho(c, x.em, para, x, k => hostil(c, k)) || caminho(c, x.em, para, x);
    const { de, para: ate, feito, custo } = x.via, op = [[ate, custo - feito], [de, feito]].map(([k, falta]) => { const r = k === para ? { rota: [], custo: 0 } : caminho(c, k, para, x, z => hostil(c, z)) || caminho(c, k, para, x); return r && { rota: r.rota, custo: r.custo + falta, volta: k === de }; }).filter(Boolean);
    return op.sort((a, b) => a.custo - b.custo)[0] || null;
  }
  function marchar(c, id, para) {
    const x = exDe(c, id); if (motivoMarchar(c, x, para)) return false; const r = rotaPara(c, x, para);
    if (x.via && r.volta) x.via = { de: x.via.para, para: x.via.de, feito: x.via.custo - x.via.feito, custo: x.via.custo }; x.rota = r.rota; return true;
  }
  function parar(c, id) { const x = exDe(c, id); if (x) x.rota = []; }
  function previsao(c, id, para) {
    const x = exDe(c, id); if (motivoMarchar(c, x, para)) return null;
    const fim = x.rota.at(-1) || x.via?.para;
    let r = rotaPara(c, x, para);
    // Uma ordem já em andamento mantém a rota real, sem supor que o exército voltará pela estrada.
    if (fim === para) {
      let de = x.via?.para || x.em, custo = x.via ? x.via.custo - x.via.feito : 0;
      for (const k of x.rota) { custo += custoDe(c, de, k, x); de = k; }
      r = { rota: x.rota.slice(), custo, volta: false };
    }
    if (!r) return null;
    const ponta = x.via && (r.volta ? x.via.de : x.via.para);
    const perigo = [ponta, ...r.rota].filter(Boolean).find(k => hostil(c, k) || c.lugares[k].cerco);
    // Previsão sem novos combates nem mudanças de abastecimento: o cansaço e a marcha forçada já conhecidos entram na conta.
    const y = { ...x }; let falta = r.custo, dias = 0;
    while (falta > 1e-9) { falta -= passo(c, y); dias++; y.fadiga = lim(y.fadiga + 4 + (y.forcada > 0 ? 10 : 0), 0, 100); y.forcada = Math.max(0, (y.forcada || 0) - 1); }
    return { rota: r.rota, dias: Math.max(1, dias), perigo: perigo || null, comida: x.prov };
  }
  /* Lugares que se ligam às bases por estrada nossa: é por onde passa a comida e o recruta */
  function ligados(c) { const v = new Set(), f = G.bases.filter(b => c.lugares[b].dono === 0 && !c.lugares[b].cerco); f.forEach(b => v.add(b)); while (f.length) for (const k of VIZ[f.pop()]) if (!v.has(k) && c.lugares[k].dono !== 1 && !c.lugares[k].cerco && !colunasEm(c, k).length && !secreto(c, k)) { v.add(k); f.push(k); } return v; }

  /* ---------- Exércitos: formar, juntar, trocar tropa ---------- */
  const nome = x => D.GENERAIS[x.general].nome;
  function motivoFormar(c, g, em) { const l = c.lugares[em]; if (c.exercitos.length >= vagas(c)) return vagas(c) >= G.maxExercitos ? `O limite é de ${G.maxExercitos} exércitos.` : `A Coroa autoriza ${vagas(c)} exércitos por enquanto.`; if (!emReserva(c).includes(g)) return 'Este general não está na reserva.'; if (c.generais[g].ferido) return 'Este general ainda se recupera.'; if (!l || l.dono !== 0) return 'O lugar não é nosso.'; if (l.cerco) return 'O lugar está cercado.'; if (!homens(l.guarn)) return 'Não há tropa aqui para formar um exército.'; return null; }
  function formar(c, g, em) { if (motivoFormar(c, g, em)) return null; const l = c.lugares[em], x = exercito(c, g, em, []), n = esquadroes(c, x), leva = l.guarn.slice().sort((a, b) => valorDe([b]) - valorDe([a])).slice(0, n); leva.forEach(e => { x.esq.push(e.slice()); somar(l.guarn, e[0], -e[1]); }); return x; }
  /* de e para: id de exército ou 'lugar' */
  function motivoTrocar(c, em, de, para, t, n) { const l = c.lugares[em], A = de === 'lugar' ? null : exDe(c, de), P = para === 'lugar' ? null : exDe(c, para); if (c.fim) return 'A campanha terminou.'; if (de === para || (!A && de !== 'lugar') || (!P && para !== 'lugar')) return 'Escolha de onde sai e para onde vai.'; if ([A, P].some(x => x && posGrodd(x))) return 'Quem está dentro de Grodd não troca tropa.'; if (c.batalhas.some(b => b.em === em && [A, P].some(x => x && b.ex.includes(x.id)))) return 'Há uma batalha esperando aqui.'; if (!Number.isInteger(n)) return 'Escolha uma quantidade inteira.'; if ([A, P].some(x => x && (x.via || x.em !== em))) return 'Os dois precisam estar no mesmo lugar.'; if ((!A || !P) && l.dono !== 0) return 'Só se deixa guarnição em lugar nosso.'; const o = A ? A.esq : l.guarn; if (quantos(o, t) < n || n < 1) return 'Não há tantos assim.'; if (P && !quantos(P.esq, t) && P.esq.length >= esquadroes(c, P)) return `${nome(P)} já tem ${esquadroes(c, P)} esquadrões.`; if (A && homens(A.esq) <= n) return 'O exército não pode ficar vazio. Dissolva-o, se for o caso.'; return null; }
  function trocar(c, em, de, para, t, n) { if (motivoTrocar(c, em, de, para, t, n)) return false; const o = q => (q === 'lugar' ? c.lugares[em].guarn : exDe(c, q).esq); somar(o(de), t, -n); somar(o(para), t, n); return true; }
  /* Várias tropas de uma vez: confere tudo numa cópia e só então muda. Ou vai inteiro, ou não vai nada. lote: { tipo: quantidade } */
  function motivoTransferir(c, em, de, para, lote) {
    const itens = Object.keys(lote).filter(t => lote[t] > 0); if (!itens.length) return 'Escolha quantos vão.'; const z = Object.assign({}, c, { lugares: Object.assign({}, c.lugares, { [em]: Object.assign({}, c.lugares[em], { guarn: c.lugares[em].guarn.map(e => e.slice()) }) }), exercitos: c.exercitos.map(x => Object.assign({}, x, { esq: x.esq.map(e => e.slice()) })) });
    itens.sort((a, b) => quantos(origemDe(c, em, de), b) - lote[b] - quantos(origemDe(c, em, de), a) + lote[a]); for (const t of itens) { const m = motivoTrocar(z, em, de, para, t, lote[t]); if (m) return m; trocar(z, em, de, para, t, lote[t]); } return null;
  }
  const origemDe = (c, em, q) => (q === 'lugar' ? c.lugares[em].guarn : (exDe(c, q) || { esq: [] }).esq);
  function transferir(c, em, de, para, lote) { if (motivoTransferir(c, em, de, para, lote)) return false; Object.keys(lote).filter(t => lote[t] > 0).forEach(t => { somar(origemDe(c, em, de), t, -lote[t]); somar(origemDe(c, em, para), t, lote[t]); }); return true; }
  function dissolver(c, id) { const x = exDe(c, id); if (!x || x.via || emMissao(c, x) || c.lugares[x.em].dono !== 0 || c.exercitos.length < 2) return false; x.esq.forEach(e => somar(c.lugares[x.em].guarn, e[0], e[1])); c.exercitos = c.exercitos.filter(y => y !== x); return true; }
  function juntar(c, id, com) { const x = exDe(c, id), y = exDe(c, com); if (!x || !y || x === y || x.via || y.via || emMissao(c, y) || x.em !== y.em) return false; const tipos = new Set(x.esq.concat(y.esq).map(e => e[0])); if (tipos.size > esquadroes(c, x) && c.lugares[x.em].dono !== 0) return false; y.esq.slice().sort((a, b) => valorDe([b]) - valorDe([a])).forEach(e => { if (quantos(x.esq, e[0]) || x.esq.length < esquadroes(c, x)) somar(x.esq, e[0], e[1]); else somar(c.lugares[x.em].guarn, e[0], e[1]); }); x.prov = Math.min(x.prov, y.prov); c.exercitos = c.exercitos.filter(z => z !== y); return true; }

  /* ---------- Condições e efeitos: a língua dos dados ---------- */
  const temObra = (c, id, em) => (em ? [em] : IDS).some(k => c.lugares[k].dono === 0 && c.lugares[k].obras.some(o => o && o.id === id)), sobrevivencia = c => Math.round(100 - 100 * c.perdidos / IDS.reduce((t, k) => t + (LUG[k].pop || 0), 0));
  const FAIXA = { esperanca: 1, insatisf: 1, legit: 1, ouro: 1, material: 1, comida: 1, remedio: 1, arcano: 1 };
  function vale(c, q, x) {
    if (!q) return true;
    for (const k in q) {
      const v = q[k]; let ok;
      if (k === 'ato') ok = lista(v).includes(c.ato); else if (k === 'dia') ok = c.dia >= v; else if (k === 'diaAto') ok = c.diaAto >= v; else if (k === 'ateDia') ok = c.diaAto <= v;
      else if (k === 'marca') ok = lista(v).some(m => c.marcas[m]); else if (k === 'todas') ok = lista(v).every(m => c.marcas[m]); else if (k === 'semMarca') ok = !lista(v).some(m => c.marcas[m]);
      else if (k === 'depois') ok = !!c.marcas[v[0]] && c.dia - c.marcas[v[0]] >= v[1];
      else if (k === 'nosso') ok = lista(v).every(l => c.lugares[l].dono === 0); else if (k === 'caido') ok = lista(v).every(l => c.lugares[l].dono === 1); else if (k === 'algumCaido') ok = lista(v).some(l => c.lugares[l].dono === 1);
      else if (k === 'cerco') ok = lista(v).some(l => !!c.lugares[l].cerco); else if (k === 'pistas') ok = Object.keys(v).every(t => pistasDe(c, t) >= v[t]);
      else if (k === 'casa') ok = Object.keys(v).every(h => c.casas[h] >= v[h]); else if (k === 'casaMenor') ok = Object.keys(v).every(h => c.casas[h] < v[h]);
      else if (k === 'lei') ok = lista(v).some(l => ativa(c,l)); else if (k === 'semLei') ok = !lista(v).some(l => ativa(c,l));
      else if (k === 'obra') ok = lista(v).some(o => temObra(c, ...o.split('@'))); else if (k === 'general') ok = lista(v).some(g => c.exercitos.some(y => y.general === g) && !c.generais[g].fora && !c.generais[g].ferido); else if (k === 'comanda') ok = !!x && lista(v).includes(x.general); else if (k === 'semGeneral') ok = !lista(v).some(g => c.generais[g]);
      else if (k === 'exercitoEm') ok = lista(v).some(l => noLugar(c, l).length); else if (k === 'exercitos') ok = c.exercitos.length >= v; else if (k === 'vaga') ok = (c.exercitos.length < vagas(c)) === v; else if (k === 'homens') ok = !!x && homens(x.esq) >= v; else if (k === 'forca') ok = !!x && valorDe(x.esq) >= v;
      else if (k === 'fonte') ok = lista(v).some(f => (c.fontes || []).some(z => z.id === f)); else if (k === 'laco') ok = Object.keys(v).every(g => ((c.laco || {})[g] || 0) >= v[g]); else if (k === 'flagelos') ok = Object.keys(c.marcas).filter(m => m.startsWith('venceu-flagelo')).length >= v; else if (k === 'viva') ok = lista(v).some(t => tropaTotal(c, t) > 0);
      else if (k === 'primeiro') ok = lista(v).includes(c.primeiro); else if (k === 'sobrevive') ok = sobrevivencia(c) >= v; else if (k === 'sobreviveMenos') ok = sobrevivencia(c) < v; else if (k === 'aliadas') ok = Object.keys(F.CASAS).filter(h => F.CASAS[h].nobre && c.casas[h] >= 65).length >= v;
      else if (k === 'vitorias') ok = c.est.vitorias >= v; else if (k === 'nossos') ok = IDS.filter(l => LUG[l].pop && c.lugares[l].dono === 0).length >= v; else if (k === 'vista') ok = lista(v).some(l => c.vistas[l] > 0); else if (k === 'rota') ok = !!c.fim && lista(v).includes(c.fim.rota);
      else if (k === 'algum') ok = v.some(y => vale(c, y, x)); else if (k === 'nao') ok = !vale(c, v, x);
      else if (FAIXA[k]) ok = Array.isArray(v) ? c[k] >= v[0] && c[k] <= v[1] : c[k] >= v; else throw new Error(`Condição desconhecida: ${k}`);
      if (!ok) return false;
    }
    return true;
  }
  const tropaTotal = (c, t) => c.exercitos.reduce((s, x) => s + quantos(x.esq, t), 0) + IDS.reduce((s, k) => s + (c.lugares[k].dono === 1 ? 0 : quantos(c.lugares[k].guarn, t)), 0);
  const pistasDe = (c, tipo) => c.pistas.filter(p => (F.PISTAS[p] || {}).de === tipo).length;
  function mudarCasa(c, h, v) { if (c.casas[h] === undefined) throw new Error(`Casa desconhecida: ${h}`); c.casas[h] = lim(c.casas[h] + v, 0, 100); }
  /* Aplica um efeito. x: { ex, em, carta }. Nenhum recurso fica negativo */
  function aplicar(c, ef, x, ev) {
    if(ef.lei && !decretar(c,ef.lei,x?.carta==='praca'))return false;
    if(ef.semLei && !ef.lei && !revogar(c,ef.semLei))return false;
    x = x || {}; const em = x.em || (x.ex && x.ex.em) || F.COMECO.lugar, alvo = x.ex && exDe(c, x.ex.id), grupo = alvo ? [alvo] : c.exercitos; /* carta sem lugar: vale para todos */
    for (const k in ef) {
      const v = ef[k];
      if (['ouro', 'material', 'comida', 'remedio', 'arcano'].includes(k)) c[k] = Math.max(0, c[k] + v);
      else if (['esperanca', 'insatisf', 'legit'].includes(k)) c[k] = lim(c[k] + v, 0, 100);
      else if (k === 'casa') for (const h in v) mudarCasa(c, h, v[h]);
      else if (k === 'marca') lista(v).forEach(m => { c.marcas[m] = c.marcas[m] || c.dia; }); else if (k === 'tira') lista(v).forEach(m => { delete c.marcas[m]; });
      else if (k === 'pista') lista(v).forEach(p => { if (!F.PISTAS[p]) throw new Error(`Pista desconhecida: ${p}`); if (!c.pistas.includes(p)) { c.pistas.push(p); anotar(c,F.PISTAS[p].nome+' · '+F.PISTAS[p].texto); ev.push({ t: 'pista', id: p }); } });
      else if (k === 'tropas') for (const t in v) receber(c, alvo, em, t, v[t], ev); else if (k === 'guarn') { for (const l in v) if (c.lugares[l].dono !== 1) for (const t in v[l]) somar(c.lugares[l].guarn, hoje(c, t), v[l][t]); }
      /* companhia: tropa única, que não se recruta e não volta se cair. fonte: um lugar que manda tropa ou recurso enquanto for nosso */
      else if (k === 'companhia') lista(v).forEach(t => { if (c.marcas['tem:' + t] || c.marcas['perdeu:'+t] || (t==='drg'&&c.marcas['dragao-liberado'])) return; c.marcas['tem:' + t] = c.dia; const dono = U[t].chefia && c.exercitos.find(y => y.general === U[t].chefia), cabe = y => y && !y.via && (quantos(y.esq, t) || y.esq.length < esquadroes(c, y)), base = c.lugares[em].dono === 0 ? em : baseViva(c); const com = [dono, alvo, ...noLugar(c, em), ...noLugar(c, base)].find(cabe) || null, onde = com ? com.em : base; receber(c, com, onde || em, t, U[t].companhia, ev); anotar(c, `${U[t].nome}: ${com ? 'na coluna de ' + nome(com) : 'à espera em ' + (onde ? LUG[onde].nome : 'nosso campo') + ', na aba Tropa'}.`, onde); ev.push({ t: 'companhia', id: t, em: onde, ex: com && com.id }); });
      else if (k === 'fonte') lista(v).forEach(f => { c.fontes = (c.fontes || []).filter(z => z.id !== f.id).concat(Object.assign({}, f, { tropa: f.tropa && hoje(c, f.tropa), em: f.em || em, desde: c.dia })); });
      else if (k === 'perdeObra') { const [o, l] = v.split('@'), q = c.lugares[l]; q.obras = q.obras.map(z => (z && z.id === o ? null : z)); q.fila = q.fila.filter(z => z.id !== o); }
      else if (k === 'tiraFonte') { c.fontes = (c.fontes || []).filter(z => !lista(v).includes(z.id)); } else if (k === 'vira') { for (const t in v) converter(c, t, v[t]); }
      else if (k === 'sai') lista(v).forEach(t => { c.exercitos.forEach(x => { const n = quantos(x.esq, t); if (n) { somar(x.esq, t, -n); if (!x.esq.length) x.esq.push(['mil', 1]); } }); for (const l of IDS) if (c.lugares[l].dono !== 1) somar(c.lugares[l].guarn, t, -quantos(c.lugares[l].guarn, t)); delete c.marcas['tem:' + t]; c.marcas['partiu:' + t] = c.dia; });
      else if (k === 'prende') { for (const g in v) { const y = c.exercitos.find(z => z.general === g); if (y) { y.preso = Math.max(y.preso, v[g]); y.rota = []; } } }
      else if (k === 'laco') { for (const g in v) { c.laco = c.laco || {}; c.laco[g] = (c.laco[g] || 0) + v[g]; const y = c.exercitos.find(z => z.general === g); if (y) y.moral = lim(y.moral + v[g] * 10, 0, 100); } }
      else if (k === 'baixas') { if (alvo) alvo.esq.forEach(e => { const n = Math.min(e[1] - 1, Math.round(e[1] * v / 100)); if (n > 0) { e[1] -= n; c.est.baixas += n; } }); }
      else if (k === 'manda') { if (alvo) { let r = v; for (const e of alvo.esq.slice().sort((a, b) => U[a[0]].ouro - U[b[0]].ouro)) { const n = Math.min(r, e[1]); if (homens(alvo.esq) - n < 1) break; somar(alvo.esq, e[0], -n); somar(c.lugares[em].guarn, e[0], c.lugares[em].dono === 0 ? n : 0); r -= n; if (!r) break; } } }
      else if (k === 'moral') grupo.forEach(y => { y.moral = lim(y.moral + v, 0, 100); }); else if (k === 'moralTodos') c.exercitos.forEach(y => { y.moral = lim(y.moral + v, 0, 100); }); else if (k === 'fadiga') grupo.forEach(y => { y.fadiga = lim(y.fadiga + v, 0, 100); });
      else if (k === 'xp') { if (alvo) ganharXp(c, alvo.general, v, ev); } else if (k === 'preso') { const y = quemPara(c, ef, x); if (y) { y.preso = Math.max(y.preso, v - Math.min(v - 1, modsBase(c, y.general).missao || 0)); y.rota = []; y.por = (CARTAS[x.carta] || {}).titulo || null; ev.push({ t: 'parado', ex: y.id, n: y.preso, em: y.em }); anotar(c, `O exército de ${nome(y)} fica parado em ${LUG[y.em].nome} por ${y.preso} ${y.preso === 1 ? 'dia' : 'dias'}.`, y.em); } } else if (k === 'prov') { if (alvo) alvo.prov = Math.min(G.provisoes * 2, alvo.prov + v); }
      else if (k === 'gere') lista(v).forEach(l => { if (!c.lugares[l].gere) { c.lugares[l].gere = true; ev.push({ t: 'gere', em: l }); } }); else if (k === 'dono') for (const l in v) { if (v[l] === 0) libertar(c, l, ev); else if (v[l] === 1) tomado(c, l, ev); else Object.assign(c.lugares[l], { dono: v[l], deposito: 0, cerco: null }); }
      else if(k==='viaEvacuacao') continue; else if (k === 'perdeCivis') for (const l in v) perderCivis(c, l, v[l]); else if(k==='regresso'){
        const l=c.lugares[v], d=cronica(c).destinos[v];
        if(d&&l.dono===0&&!l.cerco&&!d.volta){l.pop+=d.pessoas;l.evacuados=0;d.volta=c.dia;anotar(c,d.pessoas+' moradores regressaram a '+LUG[v].nome+'.',v);}
      } else if(k==='miliciaCasas'){
        const q=contingentes(c), falas=q.casas.map(h=>F.CASAS[h].nome+' ('+(q.texto(h)||'boa vontade')+')').join(', '); c.casasMobilizadas=q.casas; if(DIP)q.casas.forEach(h=>{for(const t in F.CONTINGENTES[h].tropas||{})DIP.daReserva(c,h,t,F.CONTINGENTES[h].tropas[t],true);});
        aplicar(c,{...q.soma,tropas:q.tropas},x,ev);
        anotar(c,q.casas.length?'Atenderam à convocação: '+falas+'.':'Nenhuma casa atendeu à convocação.');
      } else if (k === 'evacua') lista(v).forEach(l => { const local = c.lugares[l];
        if (local.dono === 1 || c.marcas['evacuou:' + l]) return;
        if (local.evacuados !== undefined) return;
        local.evacuados = Math.round(local.pop * .85);
        local.pop -= local.evacuados;
        const via=ef.viaEvacuacao||'estrada';
        const destino=via==='portal'?'Suzail':l!=='eveningstar'&&c.lugares.eveningstar.dono===0&&!c.lugares.eveningstar.cerco?'Eveningstar':'Suzail';
        cronica(c).destinos[l]={via,destino,pessoas:local.evacuados,dia:c.dia};
        c.marcas['evacuou:' + l] = c.dia;
        anotar(c, LUG[l].nome + ' — ' + local.evacuados + ' moradores retirados. Restam ' + local.pop + '.', l); }); else if (k === 'muro') for (const l in v) c.lugares[l].muro = Math.max(0, Math.min(muroMax(c, l), c.lugares[l].muro + v[l]));
      else if (k === 'pressao') for (const f in v) c.frentes[f].pressao = lim(c.frentes[f].pressao + v[f], 0, 99); else if (k === 'frente') for (const f in v) { c.frentes[f].ativa = v[f]; c.frentes[f].fechada = !v[f]; }
      else if (k === 'coluna') lista(v).forEach(q => novaColuna(c, q, ev)); else if (k === 'some') { const d = c.colunas.filter(q => q.nome === v); c.colunas = c.colunas.filter(q => q.nome !== v); d.forEach(q => soltarCerco(c, q)); }
      else if (k === 'enfraquece') c.colunas.forEach(q => { q.esq.forEach(e => { e[1] = Math.max(1, Math.round(e[1] * (1 - v / 100))); }); });
      else if (k === 'general') lista(v).forEach(q => { const g = q.id || q; if (!c.generais[g]) { const y = entrar(c, g, q.em || (c.lugares[em].dono === 0 ? em : baseViva(c) || em), q.esq || D.GENERAIS[g].frente.esq); ev.push({ t: 'general', id: g, ex: y && y.id }); } });
      else if (k === 'ponte') for (const p in v) { if (v[p]) c.marcas['ponte:' + p.split('|').sort().join('|')] = c.dia; else delete c.marcas['ponte:' + p.split('|').sort().join('|')]; }
      else if (k === 'agenda') lista(v).forEach(a => c.agenda.push({ carta: a.carta, dia: c.dia + a.em, onde: a.onde || null })); else if (k === 'fecha') lista(v).forEach(i => { delete c.abertas[i]; c.vistas[i] = c.vistas[i] || c.dia; });
      else if (k === 'promessa') c.promessas.push(Object.assign({ id: v.id, ate: c.dia + v.dias }, { cumpre: v.cumpre, sim: v.sim, nao: v.nao })); else if (k === 'lei') { continue; } else if (k === 'obrasDias') { IDS.forEach(i => { if ((!x.local||x.em===i) && c.lugares[i].dono === 0) c.lugares[i].fila.forEach(z => { z.dias = Math.max(1, z.dias + v); }); }); } else if (k === 'semLei') continue;
      else if (k === 'obra') { const [o, l] = v.split('@'), i = vagasObra(c, l, o)[0]; if (i >= 0) { c.lugares[l].obras[i] = { id: o }; anotar(c, `Obra pronta em ${LUG[l].nome}: ${OB[o].nome}.`, l); ev.push({ t: 'obra', em: l, id: o }); } } else if (k === 'vagaExtra') c.vagaExtra = (c.vagaExtra || 0) + v;
      else if (k === 'batalha') { const menos = 1 - lista(v.alivio).reduce((t, a) => t + (vale(c, a.se, alvo) ? a.pct : 0), 0) / 100, mais = v.escolta && c.ato >= 4 ? dif(c).escolta || 1 : 1;
        c.batalhas.unshift({ tipo: 'carta', em, muralha: v.muralha, ex: [...new Set((alvo ? [alvo] : []).concat(noLugar(c, em)).map(y => y.id))], esq: v.esq ? v.esq.map(e => [e[0], e[1] > 1 ? Math.max(1, Math.round(e[1] * menos * mais)) : e[1]]) : compor(c, v.valor * escala(c) * menos, v.tema || 'grodd'), nome: v.nome, fundo: v.fundo, sim: v.sim, nao: v.nao, final: v.final, ferro: v.ferro, semente: inteiro(c, 1, 1e9), carta: x.carta }); }
      else if (k === 'assalto') { const q = daMarcha(c); if (q && c.lugares.arabel.cerco) { batalha(c, Object.assign({ tipo: 'muralha', em: 'arabel', coluna: q.id, ex: noLugar(c, 'arabel').map(y => y.id) }, v), ev); } }
      else if (k === 'ato') { if (v > c.ato) virarAto(c, v, ev); } else if (k === 'fim') { if(c.ato<5)continue; c.fim = c.fim || { rota: v, dia: c.dia }; c.fim.epilogo=epilogo(c); ev.push({ t: 'fim' }); } else if (k === 'diario') anotar(c, v); else throw new Error(`Efeito desconhecido: ${k}`);
    }
  }
  /* O que cada casa manda à Milícia do Norte: quem confia em nós (40) e ainda tem terra livre. "mais" é o apoio que a própria escolha dá */
  function contingentes(c, mais) {
    const T = F.CONTINGENTES || {}, casas = Object.keys(T).filter(h => c.casas[h] + ((mais || {})[h] || 0) >= 40 && IDS.some(i => LUG[i].casa === h && c.lugares[i].dono === 0)), tropas = {}, soma = {};
    const tem = (h, t) => (DIP ? DIP.daReserva(c, h, t, T[h].tropas[t]) : T[h].tropas[t]); for (const h of casas) { for (const t in T[h].tropas || {}) if (tem(h, t) > 0) tropas[t] = (tropas[t] || 0) + tem(h, t); for (const r in T[h]) if (r !== 'tropas') soma[r] = (soma[r] || 0) + T[h][r]; }
    const mais5 = 1 + servindo(c, 'casasTropa') / 100; for (const t in tropas) tropas[t] = Math.round(tropas[t] * mais5);
    const texto = h => Object.keys(T[h].tropas || {}).map(t => [t, tem(h, t)]).filter(z => z[1] > 0).map(([t, n]) => `${n} ${n === 1 ? U[hoje(c, t)].um : U[hoje(c, t)].nome}`).concat(Object.keys(T[h]).filter(r => r !== 'tropas').map(r => `${T[h][r]} de ${F.RECURSOS[r].nome.toLowerCase()}`)).join(' e ');
    return { casas, tropas, soma, texto };
  }
  /* Que exército uma escolha deixa parado: o que chegou à missão, o que faz a escolta, ou o primeiro que não estiver na estrada */
  function quemPara(c, ef, x) { if (!ef || !ef.preso) return null; const y = x && x.ex && exDe(c, x.ex.id); return y || (ef.viaEvacuacao === 'escolta' && c.exercitos.find(z => !z.via && !z.preso && z.em === 'arabel')) || c.exercitos.find(z => !z.via) || null; }
  /* Quem está respondendo a uma carta não se dissolve nem se junta antes da resposta */
  const emMissao = (c, x) => !!x && c.fila.some(f => f.carta && f.ex === x.id);
  const baseViva = c => G.bases.find(b => c.lugares[b].dono === 0) || IDS.find(k => c.lugares[k].dono === 0 && c.lugares[k].gere) || IDS.find(k => c.lugares[k].dono === 0 && LUG[k].pop) || null;
  function receber(c, x, em, t, n, ev) { t = hoje(c, t); if (n < 0) { if (x) somar(x.esq, t, -Math.min(-n, Math.max(0, quantos(x.esq, t) - (x.esq.length === 1 ? 1 : 0)))); return; } if (x && (quantos(x.esq, t) || x.esq.length < esquadroes(c, x))) somar(x.esq, t, n); else { const l = c.lugares[em].dono === 0 ? em : baseViva(c); if (l) somar(c.lugares[l].guarn, t, n); } ev.push({ t: 'tropa', tipo: t, n }); }
  function anotar(c, texto, em) { c.diario.push({ dia: c.dia + c.salto, texto, em }); if (c.diario.length > 400) c.diario.shift(); }

  /* ---------- Cartas ---------- */
  const variante = (c, t, x) => { if (typeof t === 'string') return t; if (Array.isArray(t)) { const v = t.find(q => typeof q === 'string' || vale(c, q.se, x)); return typeof v === 'string' ? v : v ? v.texto : ''; } return ''; };
  // Os fatos são gravados nas marcas. O resumo também atende aos salvamentos anteriores.
  function cronica(c) {
    const m=c.marcas, a=c.lugares.arabel;
    const r=c.cronica || (c.cronica={destinos:{},comandos:{},groddMapa:{visitados:[0]}});
    /* Partidas antigas guardavam uma posição só para toda a frente: ela passa a quem está na Porta */
    if(r.groddMapa.pos!==undefined){const y=c.exercitos.find(x=>!x.via&&x.em==='porta');if(y&&r.groddMapa.pos)y.grodd=r.groddMapa.pos;delete r.groddMapa.pos;}
    r.identidadeNalavara=!!(m['viu-ritual']||m['perguntou-nome']||m['guardou-pagina']||m['resumo-arquivo']||m['queimou-pagina']);
    r.nalavara=m['op-prisao']?'aprisionada':m['op-nome']?'reconciliada':m['op-dragoa']?'morta':r.identidadeNalavara?'identificada':'ativa';
    r.grodd=m['op-paz']?'tratado':m['op-cilada']?'emboscada':m['op-nome']?'retirada':'em guerra';
    r.arabel=a.dono===1?'ocupada':a.cerco?'cercada':m.reconstruiu?'reconstruída':m['retomou:arabel']?'retomada':'livre';
    for(const g of Object.keys(D.GENERAIS)){
      const y=c.generais[g];
      r.comandos[g]=!y?'ausente':y.fora?'afastado':y.ferido?'ferido':c.exercitos.some(x=>x.general===g)?'em campo':'reserva';
    }
    for(const k of IDS){
      const l=c.lugares[k];
      if(m['evacuou:'+k] && l.evacuados===undefined){l.evacuados=Math.round(l.pop*.85);l.pop-=l.evacuados;}
      if(l.evacuados && !r.destinos[k]) r.destinos[k]={destino:'Suzail',pessoas:l.evacuados,via:'estrada'};
    }
    return r;
  }
  function coerente(c,id) {
    const m=c.marcas, a=c.lugares.arabel;
    if (!CARTAS[id]) return false;
    if(id==='bosque4' && (m['desenho-casa']||m['carta-cofre']))return false;
    if(id==='bosque10' && (m['bosque11:buscar']||m['bosque11:seguir']))return false;
    if(id==='bosque24' && (m['selo-pronto']||m['recusou-selo']))return false;
    if (CARTAS[id].memoria) return !c.fim && !m['op-prisao'] && !m['op-nome'] && !m['op-dragoa'] && vale(c,CARTAS[id].quando);
    if (m['op-prisao'] && (/^cacada/.test(id) || ['dragao','resposta-torre','porta'].includes(id))) return false;
    if(id==='wyrvar'&&(c.lugares.redspring.dono!==0||c.lugares.redspring.cerco||!c.lugares.redspring.pop))return false;
    if(id==='mortos'&&!m['baixas-grodd'])return false;
    if(id==='hask'&&(m['hask-morto']||m['hask-vivo']))return false;
    if(id==='oficina-4'&&(c.lugares.estalagem.dono===1||c.lugares.estalagem.cerco||colunasEm(c,'estalagem').length))return false;
    if(id==='tambores'&&(!m['filhos-tambor']||m['filhos-casa']))return false;
    if(id==='dragao'&&(m['op-nome']||m['op-dragoa']||m['encontro-torre']))return false;
    if(id==='sino'&&(c.lugares.border.dono!==0||!c.marcas['sino-border']))return false;
    if(id==='sino'&&!c.lugares.border.obras.some(o=>o?.id==='sino'&&!o.dano))return false;
    if(id==='panelas'&&(!a.cerco||!c.colunas.some(q=>q.id===a.cerco.coluna&&!q.via&&q.em==='arabel')))return false;
    if(id==='faxina'&&a.cerco)return false;
    if(id==='lei-fila'&&a.cerco&&!(a.deposito>=.1))return false;
    if(id==='lei-andaime'&&!a.fila.length)return false;
    if(id==='lei-porao'&&reservasLei(c,'arabel').comida<100)return false;
    if(id==='lei-missa'&&a.pop<200)return false;
    if(id==='lei-filho'&&reservasLei(c,'arabel').aptos<12)return false;
    if(['missao-elminster','missao-elminster-2'].includes(id)&&(c.lugares.eveningstar.dono!==0||c.lugares.eveningstar.cerco))return false;
    const regra=CARTAS[id].governo;
    if(regra && (!ativa(c,regra.lei)||c.dia-c.leis[regra.lei]<regra.dias||a.dono!==0||a.evacuados||!a.pop||a.cerco&&!regra.cerco&&!['lei-fila','lei-cheiro'].includes(id)))return false;
    if(regra?.maior){
      const {indice:i,anterior,dias}=regra;
      if(anterior && (!m[anterior]||c.dia-m[anterior]<dias))return false;
      if(i===0&&!a.obras.some(o=>o?.id==='celeiro'&&!o.dano))return false;
      if(i===1&&autonomia(c,'arabel')>=3&&!m['lei-celeiro-povo-1:voto-0'])return false;
      if(i===2&&autonomia(c,'arabel')>=3)return false;
      if(i>=4&&i<=6&&!a.fila.length)return false;
      if(i===7&&a.pop>=LUG.arabel.pop*.8&&!m['lei-servico-1:voto-1'])return false;
      if(i===11&&c.ato<5&&c.casas.coroa>=40)return false;
      if(i===13&&!ativa(c,'abrigos')&&!a.obras.some(o=>o?.id==='abrigo'&&!o.dano))return false;
      if(i===15&&a.pop===c.popRecenseada)return false;
      if(i===16&&(!c.exercitos.length||!milicia(c,'arabel')))return false;
      if((i===17||i===19)&&c.ato<5)return false;
      if(i===18&&(c.casasMobilizadas||[]).length<2)return false;
    }
    if (/^(cacada|tratado|muralhas|ultima-coluna|desfecho|conselho-final|vespera)/.test(id) && c.ato<5) return false;
    if (/^cacada/.test(id) && (m['op-nome']||m['op-dragoa']||m['deixou-dragoa'])) return false;
    if (['tratado','hask2','porta','vinte-e-dois'].includes(id) && (m['op-paz']||m['op-cilada']||m['op-nome'])) return false;
    if (['credor2','dedos-contrato'].includes(id)) return !!m['divida-ambruar'];
    if (id==='desfecho') return !!m.op && !m['quer-retirada-pendente'];
    if (id==='ultima-coluna') return !!m['quer-retirada'] && !m['virou-na-curva'];
    if (id==='muralhas'||id==='muralhas2') { const q=daMarcha(c); return !!q && a.dono===0 && !!a.cerco && a.cerco.coluna===q.id; } /* só há última noite com a legião diante dos muros */
    if (id==='marcha-norte') return !!daMarcha(c);
    if (id==='vitoria-estradas') return !!c.marcha && c.marcha.estado==='vencida';
    if (id==='sem-marcha') return !!c.marcha && c.marcha.estado==='impedida';
    if (id==='chave') return a.dono===0 && !m['op-reconquista'];
    if (['queda','resistencia'].includes(id)) return a.dono===1;
    if (['bairros','restauro','praca','milagre','faxina','promessa'].includes(id)) return a.dono===0;
    if (id==='buscar-mago') return !!m['mago-sumiu']&&!m['mago-salvo']&&!m['mago-expedicao']&&!m['mago-circulo'];
    if (id==='mago-volta') return !!m['mago-expedicao']&&!m['mago-salvo'];
    if (id==='mago-sinal') return !!m['mago-circulo']&&!m['mago-salvo'];
    if (id==='mago-relato') return !!m['mago-salvo'];
    if (id==='sucessao') return !m.sucessao&&!!m['coroa-ferro']&&!m['op-paz']&&!m['op-cilada']&&!m['op-nome'];
    if (id==='crag-volta') return c.lugares.crag.dono===0;
    if (id==='dissolucao') return !!m['op-nome']&&!!m.profecia;
    if (id.startsWith('flagelo')) return !m['venceu-'+id]&&!m['op-nome'];
    if (id==='ssarkhun-conta') return !!tropaTotal(c,'drg')&&!m['dragao-liberado']&&!m['dragao-pago'];
    if (id.startsWith('oficina-') && id!=='oficina-nomes' && (m['vorik-ligada']||m['vorik-entregue']||m['vorik-quebrada'])) return false;
    if (id==='oficina-4') return !!m['zelador-caiu'];
    if (id==='oficina-2') return !!m['oficina-desceu'];
    if (id==='oficina-nomes') return (c.fontes||[]).some(f=>f.id==='vorik'&&fonteViva(c,f));
    if (id.startsWith('missao-')) {
      const g=id.split('-')[1], y=c.generais[g];
      return !!y&&!y.fora&&!y.ferido&&c.exercitos.some(x=>x.general===g);
    }
    return true;
  }
  function filtrar(c) {
    for(const f of c.fila)if(CARTAS[f.carta]?.governo&&!coerente(c,f.carta))delete c.vistas[f.carta];
    c.fila=c.fila.filter(f=>!f.carta || (coerente(c,f.carta) && (!f.ex || !!exDe(c,f.ex))));
    for(const id of Object.keys(c.abertas)) if(!coerente(c,id)) delete c.abertas[id];
  }
  function regresso(c,k){
    if(!IDS.includes(k)||c.fim||pendencia(c))return false;
    const d=cronica(c).destinos[k],l=c.lugares[k];
    if(!d||d.volta||l.dono!==0||l.cerco||!ligados(c).has(k)||colunasEm(c,k).length)return false;
    if(k==='arabel'&&c.marcas['caiu:arabel']&&!c.marcas.reconstruiu){
      if(!c.marcas['reparos-pendentes']||c.material<45)return false;
      aplicar(c,{material:-45,muro:{arabel:35},marca:'reconstruiu',tira:'reparos-pendentes'},{},[]);
    }
    aplicar(c,{regresso:k},{},[]);
    return !!d.volta;
  }
  function campanhasDoDia(c,ev) {
    if(!F.FLAGELOS) return;
    const m=c.marcas, r=cronica(c);
    for(const d of Object.values(r.destinos))if(!d.volta&&d.destino==='Eveningstar'&&c.lugares.eveningstar.dono===1){
      d.destino='Suzail';anotar(c,'A escolta levou '+d.pessoas+' refugiados de Eveningstar para Suzail.');
    }
    F.FLAGELOS.forEach(([nome,em,,recurso,n],i)=>{
      const id='flagelo'+i;
      if(!m.profecia||m['op-nome']||m['venceu-'+id]) return;
      if(!m['inicio-'+id] && (c.abertas[id]||c.vistas[id])) m['inicio-'+id]=c.dia;
      const d=c.dia-m['inicio-'+id];
      if(d>0 && d%10===0 && c.lugares[em].dono===0){
        aplicar(c,{[recurso]:-n},{},ev);
        anotar(c,nome+' atingiu '+LUG[em].nome+'. Perda de '+n+' de '+(F.RECURSOS[recurso]?.nome || (recurso==='legit'?'legitimidade':'esperança')).toLowerCase()+'.',em);
      }
    });
    for(const t in U) if(m['perdeu:'+t]&&!m['luto:'+t]){
      m['luto:'+t]=c.dia;
      const g=U[t].chefia;
      if(g) aplicar(c,{laco:{[g]:-1}},{},ev);
      anotar(c,'O conselho retirou da ordem de batalha o estandarte '+U[t].nome.replace(/^(A|O|As|Os) /,(z,p)=>'d'+p.toLowerCase()+' ').replace(/^(?!d[ao]s? )/,'de ')+'.');
    }
    if(r.arabel==='ocupada' && m['rede-armada'] && c.dia%5===0){
      const gu=c.lugares.arabel.guarn.find(e=>e[1]>1);
      if(gu){gu[1]--;anotar(c,'A resistência interceptou uma patrulha no mercado.','arabel');}
    }
  }
  const distritos=[
    ['Arco de entrada','O caminho para o semiplano atravessa uma fenda na rocha.',[1,2],{}],
    ['Cisternas de Sana','Sana quer água para as famílias. Entregar víveres garante passagem.',[0,3,4],{comida:-35,casa:{grodd:8},marca:'apoio-sana'}],
    ['Quartéis de Rord','Rord aceita uma troca de mapas para preservar a guarda da cidade.',[0,4,5],{ouro:-25,pressao:{porta:-20},marca:'apoio-rord'}],
    ['Oficinas dos cativos','Retire os prisioneiros pela galeria de serviço. Doze se oferecem para a milícia.',[1,6],{material:-15,tropas:{mil:12},marca:'resgate-grodd'}],
    ['Galeria dos mercadores','Os carregadores de Urm exigem garantias para voltar ao mercado.',[1,2,6],{ouro:-30,casa:{grodd:6},marca:'apoio-urm'}],
    ['Arsenal de Pake','Pake entrega a chave do tesouro em troca de aço para as patrulhas.',[2,6],{material:-25,marca:'apoio-pake'}],
    ['Câmara da Coroa','A Coroa de Ferro já não garante obediência. Ela ainda abre o salão dos generais.',[3,4,5,7],{marca:'coroa-ferro'}],
    ['Palácios do conselho','Os três corpos vistos nas Helmlands são divisões de campanha. Em Grodd, cada general conserva sua própria guarda.',[6],{}]
  ];
  /* Cada coluna tem a sua posição em Grodd. Quem entra começa no Arco; quem sai da Porta perde o lugar. O que já se conquistou lá dentro vale para todos */
  const naPorta=c=>noLugar(c,'porta');
  const posGrodd=x=>x&&!x.via&&x.em==='porta'?x.grodd||0:0;
  const expedicao=(c,id)=>{const l=naPorta(c),livre=l.filter(y=>!y.preso);return id===undefined?livre.sort((a,b)=>posGrodd(b)-posGrodd(a))[0]:livre.find(y=>y.id===id);};
  function motivoGrodd(c,i,id){
    if(!Number.isInteger(i)||!distritos[i]||c.fim||pendencia(c))return 'Resolva antes o que está na mesa.';
    if(c.ato<4)return 'Disponível a partir do Ato IV.';
    const r=cronica(c);
    if(!c.marcas['achou:porta'])return 'Ninguém sabe onde fica a Porta.';
    if(r.grodd!=='em guerra')return 'A fronteira foi fechada pelo desfecho da operação.';
    const x=expedicao(c,id);
    if(!x)return naPorta(c).length?'A coluna está ocupada hoje.':'Posicione uma coluna livre na Porta de Grodd.';
    if(!distritos[posGrodd(x)][2].includes(i))return 'Não há passagem direta.';
    const ef=r.groddMapa.visitados.includes(i)?{}:distritos[i][3];
    for(const k of ['ouro','material','comida'])if(c[k]+(ef[k]||0)<0)return `Falta ${F.RECURSOS[k].nome.toLowerCase()}.`;
    return null;
  }
  function ordemGrodd(c,i,id){
    if(motivoGrodd(c,i,id))return false;
    const g=cronica(c).groddMapa,x=expedicao(c,id),nova=!g.visitados.includes(i);
    if(nova)g.visitados.push(i);
    x.grodd=i;x.rota=[];
    aplicar(c,{...(nova?distritos[i][3]:{}),preso:1},{ex:x,em:'porta'},[]);
    anotar(c,'Expedição de Grodd, '+nome(x)+': '+distritos[i][0]+'.','porta');
    conselhoGrodd(c,x.id);
    return true;
  }
  /* O conselho dos generais se reúne quando a coluna chega aos palácios com a Coroa de Ferro */
  function conselhoGrodd(c,id){
    const x=exDe(c,id);
    if(!x||posGrodd(x)!==7||!c.marcas['coroa-ferro']||!coerente(c,'sucessao')||c.fila.some(f=>f.carta==='sucessao'))return false;
    c.vistas.sucessao=c.dia;
    c.fila.push({carta:'sucessao',ex:x.id,em:'porta'});
    return true;
  }

  function abrirCartas(c, ev) {
    const m=c.marcas;
    if(m['resumo-arquivo']&&m['perguntou-nome']&&!m['segunda-pesquisa']){
      m['segunda-pesquisa']=c.dia;delete c.vistas.arquivo;por(c,'arquivo',null,ev);
    }
    const busca=m['busca-blip'], marcha=m['marcha-sem-blip'];
    if((busca||marcha)&&!m['achou-blip']&&!m['deixou-blip']&&c.dia>=(busca||marcha)+(busca?3:10)){
      const x=c.exercitos.find(y=>y.general==='ulisses'&&!y.via&&!posGrodd(y));
      if(x&&vale(c,{general:'ulisses'})){
        const texto=busca?'Na terceira noite os guias acharam Blip numa ilha de capim. Catorze cães das aldeias queimadas o acompanhavam. Quando Ulisses assobiou, vieram os quinze.':'Blip apareceu na estrada, magro, com uma pata ferida. Ulisses largou a mochila e sentou ao lado dele.';
        aplicar(c,busca?{marca:'achou-blip',companhia:'mat',laco:{ulisses:3}}:{marca:'deixou-blip'},{em:x.em,ex:x},ev);
        anotar(c,texto,x.em);c.fila.push({lida:{id:'blip-volta',titulo:'O assobio de Ulisses',arte:'helmlands/mat',texto}});
      }
    }
    filtrar(c);
    if(c.ato===5&&c.marcas.op&&!c.fim&&!c.marcas['quer-retirada-pendente']&&!c.vistas.desfecho&&!c.agenda.some(a=>a.carta==='desfecho')&&!c.fila.some(a=>a.carta==='desfecho')) c.agenda.push({carta:'desfecho',dia:c.dia+1});
    for(const a of c.agenda.slice()){
      if(a.dia>c.dia) continue;
      if(a.carta==='desfecho' && c.ato<5) continue;
      if(a.carta.startsWith('missao-')&&!coerente(c,a.carta)){
        const g=c.generais[a.carta.split('-')[1]];
        if(g&&!g.fora)continue;
      }
      c.agenda.splice(c.agenda.indexOf(a),1);
      if(!coerente(c,a.carta)||c.abertas[a.carta]||c.fila.some(f=>f.carta===a.carta))continue;
      if(!c.vistas[a.carta]||CARTAS[a.carta].repete)por(c,a.carta,a.onde,ev);
    }
    // O conselho entra na virada. A audiência privada deve preceder a abertura da Caçada.
    const memoria = id => {
      if(!F.SEQUOIAS || c.vistas[id]!==undefined || !coerente(c,id))return false;
      c.vistas[id]=c.dia;
      c.fila.push({carta:id});
      ev.push({t:'carta',id});
      return true;
    };
    if(F.SEQUOIAS){
      if(c.ato===5)memoria('bosque22');
      if(c.ato===5 || (c.ato===4 && c.diaAto>=16))memoria('bosque24');
      if(c.ato===2 && c.diaAto>=3)memoria('bosque4');
      if(c.ato===3 && c.diaAto>=4)memoria('bosque10');
      if(c.ato===3 && c.diaAto>=12)memoria('bosque11');
      if(c.ato===2 && c.diaAto>=7)memoria('bosque5');
    }
    const pausa=F.SEQUOIAS && c.ato===3 && (c.diaAto===17 || (m['viu-ritual'] && c.dia-m['viu-ritual']<=1));
    let soltas = !pausa && c.dia - c.ultimaCarta >= G.entreCartas ? 1 : 0;
    for (const id in CARTAS) { const k = CARTAS[id]; if (k.memoria || c.vistas[id] !== undefined || !coerente(c,id) || c.abertas[id] || k.so || !k.quando || !vale(c, k.quando)) continue; if (k.em || k.ja) por(c, id, k.em, ev); else if (soltas) { soltas--; por(c, id, null, ev); } }
    if (F.SEQUOIAS && !c.fim) {
      // Arabel tem prioridade no dia 14. A memória aguarda o encontro, inclusive sob ocupação.
      if(c.ato===3 && c.diaAto>=17 && m['encontro-torre'] && memoria('bosque12'))return;
      if(c.ato===4 && c.diaAto>=15 && memoria('bosque19'))return;
      const ultima=F.SEQUOIAS.reduce((dia,id)=>Math.max(dia,c.vistas[id]||0),-10);
      if(!c.fila.length && c.dia-ultima>=3){
        for(const id of F.SEQUOIAS){
          if(['bosque12','bosque22','bosque24'].includes(id))continue;
          if(memoria(id))break;
        }
      }
    }
  }
  function por(c, id, em, ev) {
    const k = CARTAS[id]; if(k?.governo&&!coerente(c,id))return; if (!k) throw new Error(`Carta desconhecida: ${id}`); em = em || k.em || null;
    if (em) { const l = lista(em); c.abertas[id] = { em: l, desde: c.dia, ate: k.prazo ? c.dia + Math.round(k.prazo * (dif(c).prazo || 1)) : null }; ev.push({ t: 'missao', id, em: l[0] }); const x = c.exercitos.find(y => !y.via && l.includes(y.em) && vale(c, k.chega, y)); if (x) encontrar(c, x, ev); } else { c.vistas[id] = c.dia; c.ultimaCarta = c.dia; c.fila.push({ carta: id }); ev.push({ t: 'carta', id }); }
  }
  /* Exército chega (ou já está) onde há um acontecimento aberto */
  function encontrar(c, x, ev) { if (x.via || hostil(c, x.em)) return; for (const id in c.abertas) { const k = CARTAS[id]; if (coerente(c,id) && c.abertas[id].em.includes(x.em) && vale(c, k.chega, x)) { delete c.abertas[id]; c.vistas[id] = c.dia; c.fila.push({ carta: id, ex: x.id, em: x.em }); ev.push({ t: 'carta', id }); } } }
  /* Memória dos pedidos: a central mostra o que foi feito e o que se perdeu */
  function fecharMissao(c, id, em, como, resposta) { c.feitas = c.feitas || []; c.feitas.unshift({ id, em, dia: c.dia + c.salto, como, resposta }); if (c.feitas.length > 40) c.feitas.pop(); }
  function vencer(c, ev) { for (const id in c.abertas) { const a = c.abertas[id], k = CARTAS[id]; if(!coerente(c,id)){delete c.abertas[id];continue;} if (a.ate === null || c.dia < a.ate) continue; delete c.abertas[id]; c.vistas[id] = c.dia; fecharMissao(c, id, a.em[0], 'vencida'); if (k.vencida) { aplicar(c, k.vencida.ef || {}, { em: a.em[0] }, ev); c.marcas['tarde:' + id] = c.dia; if (k.vencida.texto) { anotar(c, variante(c, k.vencida.texto), a.em[0]); c.fila.push({ aviso: id }); } } ev.push({ t: 'vencida', id, em: a.em[0] }); } }
  const daFila = c => { filtrar(c); const f = c.fila[0]; return f && Object.assign({ x: f.ex ? { ex: exDe(c, f.ex), em: f.em, carta: f.carta } : { em: f.em, carta: f.carta } }, f); };
  /* O que está aberto na mesa agora */
  function pintura(c, k) {
    if (k.arte !== 'helmlands/arabel') return k.arte;
    const a = c.lugares.arabel;
    return 'helmlands/' + (a.dono === 1 ? 'queda' : a.cerco ? 'cerco' : c.marcas['retomou:arabel'] ? 'retomada' : 'arabel');
  }
  // Reconstruir a carta na leitura e na decisão, sem alterar o catálogo compartilhado.
  const retaguarda=c=>['eveningstar','arabel',...IDS].find(k=>{
    const l=c.lugares[k];
    return l.dono===0 && (G.bases.includes(k)||l.gere) && l.pop>0 && !l.evacuados && !l.cerco && !hostil(c,k);
  });
  function passagem(c,de,para){
    const fila=[de], vistos=new Set(fila);
    for(const i of fila){
      if(i===para)return true;
      for(const j of VIZ[i]){
        if(vistos.has(j)||c.marcas['ponte:'+chave(i,j)]||c.lugares[j].cerco||colunasEm(c,j).length)continue;
        if(c.lugares[j].dono===1 && j!==para)continue;
        vistos.add(j);fila.push(j);
      }
    }
    return false;
  }
  function balancoMilitar(c){
    const m=c.marcas,frentes=Object.values(c.frentes).filter(f=>f.ativa&&!f.fechada).length;
    const flagelos=m.profecia&&!m['op-nome']?F.FLAGELOS.filter((_,i)=>!m['venceu-flagelo'+i]).length:0;
    const porta=m['foco-quebrado']?'O foco de reforços da Porta foi destruído.':m['achou:porta']?'A Porta foi localizada.':'A Porta não foi explorada.';
    const resultado=['perdida','retirada'].includes(c.fim?.rota)?'Retirada ou derrota':m['op-paz']&&!m['op-nome']?'Paz parcial':frentes||flagelos||c.colunas.length||c.lugares.arabel.dono===1?'Frente ainda em disputa':'Operações concluídas';
    return [resultado+'.',porta,'Frentes ativas: '+frentes+'.',m.profecia?'Flagelos pendentes: '+flagelos+'.':'','Casas mobilizadas: '+(c.casasMobilizadas||[]).length+'.','Sobrevivência civil: '+sobrevivencia(c)+'%.'].filter(Boolean).join(' ');
  }
  function cenaAtual(c,f){
    const id=f.carta,k=CARTAS[id],a=c.lugares.arabel,m=c.marcas;
    if(k.memoria && F.RETORNOS){
      const relato=id==='bosque19'?(m['espelho-irta']?'irta':m['hask-vivo']&&!m['hask-morto']?'hask':null):null;
      const ecos=(F.RETORNOS[id]||[]).filter(([marca])=>m[marca]).map(([,t])=>t);
      if(id==='bosque12' && F.REACOES_RITUAL){
        const ativos=Object.keys(F.REACOES_RITUAL).filter(g=>vale(c,{general:g}));
        const voz=ativos.includes(c.primeiro)?c.primeiro:ativos[0];
        if(voz)ecos.push(F.REACOES_RITUAL[voz]);
      }
      return {...k,texto:[relato?F.RELATOS[relato]:k.texto,...ecos].join('\n\n')};
    }
    const jaSabe=m['viu-ritual']||m['guardou-pagina']||m['queimou-pagina']||m['resumo-arquivo'];
    const chamar='“Lorelei Alavara!” A dragoa interrompe o movimento das asas. “Quem lhe deu esse nome?” Ao ouvir a resposta, ela baixa a cabeça. “Então ainda conservam alguma coisa que me pertence.”';
    if(id==='cacada2'&&!m['selo-pronto']&&m['resumo-arquivo']&&m['perguntou-nome']&&!m['guardou-pagina']&&!m['queimou-pagina'])return {...k,deslocamento:40,opcoes:[...k.opcoes,{id:'aguardar',rotulo:'Aguardar notícias dos arquivos',ef:{agenda:{carta:'cacada2',em:3,onde:'sequoias'}},texto:'O mensageiro voltou a Suzail com a transcrição da conversa.'}]};
    if(id==='dragao'){
      if(a.dono===1){
        const base=retaguarda(c),rota=base&&passagem(c,base,'arabel');
        const opcoes=[
          {id:'perguntas',rotulo:'Enviar perguntas pelo mensageiro',nota:'Resposta em três dias.',ef:{pista:'voz-dragoa',agenda:{carta:'resposta-torre',em:3}},texto:'O mensageiro levou as perguntas à rede de testemunhas. A resposta virá pelo correio da resistência.'},
          {id:'rastro',rotulo:'Mandar batedores investigar a passagem',nota:'Dois dias de reconhecimento.',ef:{ouro:-20,preso:2,pista:'voz-dragoa'},texto:'Os batedores saíram com uma cópia do relato. A patrulha seguirá pela estrada até onde for seguro.'},
          {id:'socorro',rotulo:'Preparar acolhimento em '+(base?LUG[base].nome:'uma base aliada'),ef:{comida:-30,esperanca:4,pista:'voz-dragoa'},texto:'Os cozinheiros separaram trinta rações na retaguarda. O livro de entradas continua aberto para quem conseguir atravessar.'},
          {id:'relato',rotulo:'Guardar o testemunho para Tanalasta',ef:{pista:'voz-dragoa'},texto:'O escrivão anotou o nome ouvido na praça e deixou uma margem para a resposta dos arquivos.'}
        ];
        if(jaSabe)opcoes[0]={...opcoes[0],rotulo:'Pedir à resistência que pronuncie o nome de Lorelei'};
        if(!rota){opcoes[1].bloqueio=opcoes[2].bloqueio='A estrada de socorro está bloqueada.';}
        // Índices próprios impedem reaproveitar o clique de uma cena anterior.
        return {...k,quem:'Relato da resistência',arte:'helmlands/queda',deslocamento:10,opcoes,
          texto:'Um mensageiro trouxe notícias de Arabel ocupada. Ao entardecer, a dragoa vermelha pousou na torre do mercado. Os legionários de Grodd recuaram enquanto ela falava das terras élficas e de uma morte encoberta pelos primeiros reis de Cormyr.\n\n“Ouvi o nome Nalavara”, disse ele. “Ela veio cobrar dos Obarskyr uma dívida que atravessou séculos.”'};
      }
      const opcoes=k.opcoes.slice();
      if(jaSabe)opcoes[0]={...opcoes[0],rotulo:'Pronunciar o nome de Lorelei',texto:chamar};
      if(a.cerco){
        opcoes[1]={...opcoes[1],nota:'O fogo ameaça moradores e muralhas. A tropa não poderá receber socorro de fora.'};
        if(ativa(c,'abrigos')||a.obras.some(o=>o?.id==='abrigo'&&!o.dano))opcoes[2]={...opcoes[2],rotulo:'Conduzir as famílias aos abrigos públicos'};
      }
      const abertura=a.cerco?'Do lado de fora das muralhas, os tambores de Grodd silenciaram. As fileiras abriram passagem. Na praça, as famílias ainda esperavam pela ração da tarde.':m['retomou:arabel']?'Os guardas mal tinham voltado às torres reconquistadas quando viram as asas sobre a estrada.':'';
      const resposta=m.estacas?'“Vi o que fizeram com os mortos de Grodd. Quantos nomes escreveram nas estacas?”':
        m['levou-pedra']&&!m['deixou-flores']?'“Nem aos mortos vocês deixam a terra. Oito bois para arrancar uma pedra.”':
        m['deixou-flores']?'“Sei que deixaram as flores onde estavam. Quem lhes ensinou esse cuidado?”':
        m['enterrou-mortos']?'“Vi a tábua sem nome que ergueram para os meus mortos. Posso lhes dizer o que escrever.”':'';
      const aldeias=m['aviso-rio']?'Os sentinelas avisados na travessia deram o primeiro alarme. As famílias da margem já chegaram ao abrigo.':m['passagem-mata']?'Os feridos saem pela passagem que você marcou na mata.':'';
      return {...k,opcoes,texto:[abertura,k.texto,aldeias,resposta].filter(Boolean).join('\n\n')};
    }
    if(id==='oficina-4'&&a.dono!==0){
      const base=retaguarda(c);
      return {...k,opcoes:k.opcoes.map(o=>o.id!=='manter'?o:{...o,bloqueio:base?null:'Sem guarnição livre para receber as armaduras.',ef:{...o.ef,guarn:base?{[base]:{aut:4}}:{}},texto:base?'As quatro armaduras seguiram para '+LUG[base].nome+'. O oficial de guarda conferiu os lacres antes de abrir o portão.':''})};
    }
    if(id==='sino'&&!c.colunas.some(q=>q.em==='border'||VIZ.border.includes(q.em)))return {...k,titulo:'O alarme do posto',texto:'O sino tocou no escuro. A patrulha encontrou um rebanho solto e as marcas de um carro de feno. O cabo ainda esperava a confirmação antes de chamar reforços.',opcoes:[{id:'engano',rotulo:'Confirmar o engano e dispensar a reserva',ef:{legit:1,marca:'alarme-falso'},texto:'Os homens voltaram às camas. No posto, o cabo combinou um segundo toque para confirmar o próximo aviso.'}]};
    if(id==='panelas')return {...k,opcoes:k.opcoes.map(o=>{if(o.id!=='tocar')return o;const {enfraquece,...ef}=o.ef;return {...o,ef};})};
    if(id==='faxina'){
      const resistiu=!!(m['cercou:arabel']||m['caiu:arabel']||m['retomou:arabel']);
      return {...k,titulo:resistiu?k.titulo:'A cidade em guarda',texto:resistiu?'Myrmeen acompanha os reparos na passagem dos vigias. Os guardas retiram as pedras soltas e conferem os postos de defesa.\n\n“O cerco terminou, mas a guerra não”, diz ela. “Vamos conferir as estradas antes de despachar mais homens. As aldeias precisam saber que Arabel ainda pode socorrê-las.”':'Myrmeen percorre os postos de guarda e confere a lista de patrulhas.\n\n“Os portões estão seguros. É nosso dever mantê-los assim e verificar quais aldeias ainda precisam de auxílio.”',opcoes:k.opcoes.map(o=>({...o,rotulo:'Ajudar Myrmeen a revisar as defesas',texto:'Os guardas limparam a passagem e registraram os reparos necessários. Myrmeen enviou patrulhas para verificar as estradas próximas.'}))};
    }
    if(id==='conselho-final'){ /* onde o rei senta e a quem vai a tropa dependem de quem tem as cidades */
      const base=retaguarda(c), onde=base?LUG[base].nome:'o acampamento da coluna', destino=c.lugares.eveningstar.dono===0?'eveningstar':a.dono===0&&!a.cerco?'arabel':base;
      const drag=m['op-prisao']?'Nalavara está presa além do portal.':m['op-nome']?'A reconciliação com Nalavara está registrada.':m['op-dragoa']?'Nalavara foi derrotada.':'Nalavara continua nas Sequoias; ainda precisamos resolver sua ameaça.';
      const leg=m['op-paz']?'Os oficiais signatários aceitaram a trégua.':m['op-nome']?'A retirada de Grodd foi iniciada.':c.marcha?.estado==='vencida'?'A última marcha da Primeira Legião foi derrotada.':c.frentes.passo.fechada?'A passagem do norte foi fechada; os batedores devem confirmar o que resta das forças de Grodd.':'Ainda há forças de Grodd a considerar; os emissários podem tentar negociar com seus oficiais.';
      const limpar=t=>t.replace('{base}',onde).replace('Tenho sessenta homens e quatro lugares onde eles fazem falta','Trouxe sessenta cavaleiros para reforçar a frente norte').replace('Vim escolher um. Digam-me o que ainda temos pela frente.','Vim decidir a prioridade das nossas operações. Digam-me quais ameaças ainda existem.').replaceAll('A dragoa continua ali.',drag).replaceAll('A dragoa continua nas Sequoias.',drag).replaceAll('A Primeira Legião ainda obedece a ela. As outras duas passam fome, e há oficiais dispostos a conversar.',leg).replace('E é para cá que eles virão, se ninguém os parar antes.','Arabel precisa permanecer segura, quer haja ou não uma nova ofensiva.').replace('E, se nada disso se sustentar, tiramos a nossa gente daqui. Qual dessas ordens devo assinar?','Podemos concentrar a força contra Nalavara, enviar emissários a Grodd, proteger ou retomar Arabel, ou organizar a retirada. Qual é a prioridade, comandante?');
      const tr=t=>typeof t==='string'?limpar(t):{...t,texto:limpar(t.texto)};
      return {...k,texto:lista(k.texto).map(tr),opcoes:k.opcoes.map(o=>o.id!=='cidade'||destino==='eveningstar'?o:{...o,nota:o.nota.replace('Eveningstar',destino?LUG[destino].nome:'A reserva'),ef:{...o.ef,guarn:destino?{[destino]:o.ef.guarn.eveningstar}:{}},texto:o.texto.replace('Eveningstar',destino?LUG[destino].nome:'o acampamento')})};
    }
    if(id==='vitoria-estradas')return {...k,texto:k.texto.replace('{lugar}',LUG[(c.marcha||{}).onde||'crag'].nome)};
    if(id==='cacada-volta')return {...k,texto:(m['dragoa-venceu']?'Depois da derrota, os batedores voltaram pela trilha da retirada. ':'Depois do recuo, a patrulha seguiu as marcas na relva. ')+(m['levou-pedra']&&!m['deixou-flores']?'Nalavara guarda a cova aberta entre as raízes.':'Nalavara ainda guarda a clareira.')+' A trilha permanece livre para outra tentativa.'};
    if(id==='vespera')return {...k,titulo:'A última vigília',quem:m['quer-legioes']?'Acampamento dos emissários':m['quer-retirada']?'Estrada do sul':'Acampamento da Coroa',arte:m['quer-legioes']?'helmlands/tratado':m['quer-retirada']?'helmlands/ponte':k.arte};
    if(id==='tambores'&&m['combate-tambores'])return {...k,texto:'Na última batalha, os irmãos mantiveram o toque de avanço mesmo quando a fumaça ocultou os estandartes. Os soldados seguiram o som até se reunirem. Na volta, o capitão perguntou aos dois se também sabiam tocar a retirada.'};
    if(id==='porta'&&f.x.ex)return {...k,quem:'Expedição de '+nome(f.x.ex)};
    if(id==='milicia'||(id==='portoes'&&a.dono===1)){
      const base=retaguarda(c),onde=base?LUG[base].nome:'o acampamento em marcha';
      if(base)f.x.em=base;
      if(id==='portoes')return {...k,quem:onde,arte:'helmlands/queda',deslocamento:20,
        texto:'Arabel caiu. Myrmeen reuniu os refugiados em '+onde+'. Osric abriu o livro de mantimentos. “Dos celeiros da cidade, não temos sequer a chave. Só posso repartir o que chegou às nossas carroças.”',
        opcoes:[
          {id:'racao',rotulo:'Repartir as provisões da retaguarda',ef:{comida:-40,esperanca:6},texto:'As cozinhas distribuíram o pão entre as tendas. Osric descontou cada porção do estoque da coluna.'},
          {id:'ronda',rotulo:'Organizar rondas entre as tendas',ef:{legit:5,insatisf:5},texto:'A guarda passou a conferir as carroças na entrada. A fila dobrou de tamanho.'},
          {id:'balanco',rotulo:'Publicar o saldo da retaguarda',ef:{legit:8,esperanca:-5},texto:'O total foi lido diante das famílias. Ninguém incluiu os sacos deixados atrás dos portões.'}
        ]};
      const opcoes=k.opcoes.map(o=>o.id==='comando'?{...o,ef:{...o.ef,general:{id:'myrmeen',em:base}}}:o);
      return {...k,quem:onde,opcoes,texto:'Em '+onde+', Myrmeen abriu a lista dos voluntários. “Quem pode marchar? Quem precisa de uma carroça?”\n\n'+(a.dono===1?'Os refugiados de Arabel pediram que seus nomes fossem lidos primeiro.':a.cerco?'Os homens querem abrir caminho até Arabel, ainda cercada.':'Os mensageiros trouxeram os pedidos de socorro das aldeias.')};
    }
    if(id==='lei-cheiro'&&a.cerco){
      return {...k,opcoes:k.opcoes.map(o=>o.id!=='grade'?o:{...o,nota:'Consome meia unidade da reserva local.',bloqueio:a.deposito>=.5?null:'A reserva local não basta.',ef:{insatisf:-9,esperanca:4}})};
    }
    if(id==='lei-fila'&&a.cerco)return {...k,quem:'Cozinhas de Arabel',texto:'O caldo do depósito mal cobre o fundo do caldeirão. Um Marliir, depois de duas horas atrás de uma lavadeira, exige prioridade para as casas que defendem a muralha. A cozinheira estende a concha. “Quem fica sem a sua parte?”'};
    if(id==='desfecho'){
      const saldo=[m['op-prisao']?'O selo mantém Nalavara aprisionada.':m['op-nome']?'Nalavara aceitou o pedido de perdão.':m['op-dragoa']?'Nalavara caiu.':'Nalavara continua viva.',
        m['op-paz']?'As legiões signatárias aceitaram a trégua.':m['op-nome']?'Grodd iniciou a retirada.':m['op-cilada']?'A emboscada rompeu as negociações.':'Grodd não assinou a paz.',
        a.dono===1?'Arabel está ocupada.':a.cerco?'Arabel continua cercada.':'Arabel está sob nossa guarda.'];
      saldo.push(balancoMilitar(c));
      if(c.colunas.length)saldo.push('Colunas hostis ainda no mapa: '+c.colunas.length+'.');
      return {...k,texto:'Azoun IV ouviu o balanço da frente norte.\n\n'+saldo.join(' ')+'\n\n“Posso entregar a guarda das estradas às guarnições ou você ainda precisa do comando?”'};
    }
    if(id==='arquivo'&&!['livro-selado','peticao','sequoias:copiar','sequoias:pedra','phelles-relatorio','sabe-nomes','perguntou-nome'].some(z=>m[z])){
      return {...k,deslocamento:30,titulo:'As anotações da princesa',texto:'Tanalasta cruzou uma lista de caçadores com os registros élficos. A lista confirma que os três caçadores estavam a serviço da Coroa. Quem autorizou o silêncio sobre a morte de Thatoryl? A folha com a ordem desapareceu. Ouvir Lorelei nas Sequoias pode indicar onde procurar.',
        opcoes:[{id:'resumo',rotulo:'Guardar as anotações no diário',ef:{pista:'rei-antigo',diario:'Lorelei tornou-se Nalavara depois da morte de Thatoryl. Falta a ordem original da corte.'},texto:'A princesa guardou os livros abertos para a próxima pista.'}]};
    }
    if(id==='cacada'||id==='cacada2'){
      // A nova decisão vem depois de reparar e ouvir, preservando os índices anteriores.
      const opcoes=k.opcoes.filter(o=>o.id!=='conter');
      const conter=k.opcoes.find(o=>o.id==='conter');
      if(!m['deixou-flores'])opcoes.push({id:'reparar',rotulo:'Restituir o memorial de Thatoryl',nota:'A guarda acompanhará os artesãos por dois dias.',ef:{material:-40,preso:2,marca:'deixou-flores',agenda:{carta:'cacada2',em:2,onde:'sequoias'}},texto:'Os artesãos assentaram a pedra no centro da clareira. A guarda deixou flores ao pé da inscrição. Nalavara observou em silêncio e abriu caminho para que voltassem.'});
      if(!m['perguntou-nome'])opcoes.push({id:'ouvir',rotulo:jaSabe?'Baixar as armas e ouvir Lorelei':'Baixar as armas e perguntar seu nome',ef:{marca:'perguntou-nome',pista:'voz-dragoa',agenda:{carta:'cacada2',em:2,onde:'sequoias'}},texto:jaSabe?'“Sabe meu nome. Diga agora o dele.” Você responde. Ela permite que os emissários retornem em dois dias.':'“Nalavara. Antes, Lorelei. Perguntem a seus reis por Thatoryl.” Ela consentiu em receber os emissários em dois dias.'});
      if(conter){
        const pode=m['circulo-elfo']&&m['limite-plano']&&!m['recusou-selo'];
        if(pode&&!m['selo-pronto'])opcoes.push({id:'preparar',rotulo:'Aguardar os magos e preparar o selo',nota:'Dois dias. Reserve 35 de arcano para o retorno.',ef:{preso:2,marca:'selo-pronto',agenda:{carta:'cacada2',em:2,onde:'sequoias'}},texto:'Os magos levam o desenho ao limite da clareira. A última linha só será traçada quando você der a ordem.'});
        else opcoes.push(conter);
        if(m['selo-pronto']&&c.arcano<35)opcoes.push({id:'reservar',rotulo:'Voltar com a reserva de arcano',nota:'Retorne em três dias com 35 de arcano.',ef:{agenda:{carta:'cacada2',em:3,onde:'sequoias'}},texto:'O círculo fica sob guarda. Os emissários vão buscar a reserva.'});
        if(m['selo-pronto']&&m['resumo-arquivo']&&!m['guardou-pagina']&&!m['queimou-pagina']&&m['perguntou-nome'])opcoes.push({id:'aguardar',rotulo:'Aguardar notícias dos arquivos',ef:{agenda:{carta:'cacada2',em:3,onde:'sequoias'}},texto:'O mensageiro voltou a Suzail.'});
      }
      const voz=m['rei-divida']?'Azoun entrega o sinete ao escudeiro. “Se ela ouvir, falarei em meu nome.”':m['rei-vivos']?'A escolta deixa um caminho livre para quem quiser depor as armas.':'';
      const prova=m['ave-guardada']?'O pássaro de madeira range na sua mão. “Thatoryl nunca entalhava duas penas iguais”, murmura Nalavara.':'';
      const canto=m.versos?'Você recita os versos da ponte. Nalavara canta a resposta do noivo e se cala antes da última palavra.':m['lembrou-aldeias']?'“Perguntou pelas casas que queimei”, diz ela. “Eu me lembro de todas.”':'';
      const selo=m['recusou-selo']?'O rei olha para a trilha vazia. Os magos foram dispensados.':m['selo-pronto']?'Os magos aguardam sua ordem. O selo exige 35 de arcano.':'';
      if(voz||prova||canto||selo)return {...k,opcoes,texto:[variante(c,k.texto),voz,prova,canto,selo].filter(Boolean).join('\n\n')};
      return {...k,opcoes};
    }
    return k;
  }
  function lerCarta(c) {
    const f = daFila(c); if (!f) return null; if (f.aviso) { const k = CARTAS[f.aviso]; return { id: f.aviso, titulo: k.titulo, arte: pintura(c, k), aviso: true, texto: variante(c, k.vencida.texto), opcoes: [] }; }
    if (f.virada) { const A = F.ATOS[f.virada - 1], b = [A.resumo, f.dias ? `Passaram-se ${f.dias} dias.` : null].filter(Boolean).join(' '); return { id: 'ato', titulo: A.nome, arte: pintura(c, { arte: 'helmlands/arabel' }), quem: `Ato ${['', 'I', 'II', 'III', 'IV', 'V'][f.virada]}`, resposta: true, texto: [b, A.pergunta].concat(f.perdidos.map(i => `${CARTAS[i].titulo}. ${variante(c, CARTAS[i].vencida.texto)}`)).filter(Boolean).join('\n\n'), opcoes: [] }; }
    if (f.lida) return { id: f.lida.id, efeitos: f.lida.efeitos, titulo: f.lida.titulo, arte: f.lida.arte, resposta: true, texto: f.lida.texto, opcoes: [] };
    const k = cenaAtual(c,f), ex = f.x.ex || null;
    return { id: f.carta, titulo: k.titulo, arte: pintura(c, k), quem:k.quem, em: f.em || null, ex: ex && ex.id, texto: [variante(c, k.texto, ex)].concat(falasDe(c, k, f)).join('\n\n'), fala: k.fala ? variante(c, k.fala, ex) : null, opcoes: opcoesDe(c, f) };
  }
  /* Falas de general numa carta: só de quem está no comando e em condição. Quem está no lugar fala; quem está longe escreve. No máximo três, para não virar ata */
  function falasDe(c, k, f) {
    const em = f.em || (c.lugares.arabel.dono === 0 ? 'arabel' : 'eveningstar');
    return lista(k.falas).filter(q => !k.governo || c.exercitos.some(y=>y.general===q.g&&!y.preso&&!posGrodd(y)&&!emMissao(c,y))).filter(q => (!q.g || vale(c, { general: q.g })) && vale(c, q.se, f.x.ex)).slice(0, 3).map(q => { const y = c.exercitos.find(z => z.general === q.g); return q.texto.replace('{disse}', y && (y.via || y.em !== em) ? 'escreveu' : 'disse'); });
  }
  const opcoesDe = (c, f) => { const cena=cenaAtual(c,f), l = lista(cena.opcoes).map((o, i) => ({ i:i+(cena.deslocamento||0), o })).filter(z => vale(c, z.o.se, f.x.ex)).map(z => ({ i: z.i, rotulo: variante(c, z.o.rotulo, f.x.ex), nota: z.o.nota, custo: custos(z.o), motivo: motivoOpcao(c, z.o, f.x.ex, f.carta), para: (y => (y ? { ex: y.id, nome: nome(y), em: y.em, dias: z.o.ef.preso } : null))(quemPara(c, z.o.ef, f.x)), efeitos: c.mostra ? consequencias(c, z.o, f.x) : null })); if (l.length && l.every(z => z.motivo)) l.push({ i: -1, rotulo: 'Dispensar o pedido sem assumir compromisso', custo: {}, motivo: null }); return l; };
  /* O que uma opção faz, em fichas: { icone, t, tom: ganho | perda | '', u: tropa }. "grupos" separa vitória, derrota e sorteio. As telas só mostram se o jogador pediu (c.mostra) */
  const juntaEf = (a, b) => { const r = Object.assign({}, a); for (const k in b || {}) r[k] = typeof r[k] === 'number' && typeof b[k] === 'number' ? r[k] + b[k] : b[k]; return r; };
  const CITADAS = new Set(); (function busca(o) { if (!o || typeof o !== 'object') return; for (const k in o) { if (['marca', 'todas', 'semMarca', 'depois'].includes(k)) lista(o[k]).forEach(m => { if (typeof m === 'string') CITADAS.add(m); }); busca(o[k]); } })({ a: Object.values(CARTAS).map(k => [k.quando, k.texto, k.vencida && k.vencida.texto, lista(k.opcoes).map(o => [o.se, o.exige, o.texto, o.ef && o.ef.batalha && o.ef.batalha.alivio])]), b: F.FINAIS });
  function fichasDe(c, ef, x, id) {
    const r = [], S = v => (v > 0 ? '+' : '−') + Math.abs(v), f = (icone, t, bom, u) => r.push({ icone, t, tom: bom === undefined || bom === null ? '' : bom ? 'ganho' : 'perda', u }), L = k => LUG[k].nome, em = x.em || (x.ex && x.ex.em) || F.COMECO.lugar, T = (t, n) => (Math.abs(n) === 1 ? U[t].um : U[t].nome), dias = n => `${n} ${n === 1 ? 'dia' : 'dias'}`, FR = k => F.FRENTES[k].nome;
    for (const k in ef || {}) { const v = ef[k];
      if (F.RECURSOS[k]) f(F.RECURSOS[k].icone === 'material' ? 'materiais' : F.RECURSOS[k].icone === 'magia' ? 'magos' : F.RECURSOS[k].icone, `${S(v)} de ${F.RECURSOS[k].nome}`, v > 0);
      else if (k === 'esperanca') f('luz-sagrada', `${S(v)} de Esperança`, v > 0); else if (k === 'legit') f('coroa', `${S(v)} de Legitimidade`, v > 0); else if (k === 'insatisf') f('chefe', `${S(v)} de Insatisfação`, v < 0);
      else if (k === 'casa') { for (const h in v) f('estandarte', `${S(v[h])} com ${F.CASAS[h].nome}`, v[h] > 0); }
      else if (k === 'tropas') { for (const t in v) { const p = hoje(c, t); f('recrutas', `${S(v[t])} ${T(p, v[t])}`, v[t] > 0, p); } }
      else if (k === 'guarn') { for (const l in v) if (c.lugares[l].dono !== 1) for (const t in v[l]) { const p = hoje(c, t); f('defesa', `${S(v[l][t])} ${T(p, v[l][t])} em ${L(l)}`, v[l][t] > 0, p); } }
      else if (k === 'miliciaCasas') { const q = contingentes(c, ef.casa); if (!q.casas.length) f('estandarte', 'nenhuma casa atende'); else { f('estandarte', `${q.casas.length === 1 ? '1 casa atende' : q.casas.length + ' casas atendem'}: ${q.casas.map(h => F.CASAS[h].nome).join(', ')}`, true); r.push(...fichasDe(c, Object.assign({}, q.soma, { tropas: q.tropas }), x)); } }
      else if (k === 'companhia') lista(v).forEach(t => { if (!c.marcas['tem:' + t] && !c.marcas['perdeu:' + t]) f('medalha', U[t].companhia > 1 ? `${U[t].nome} (${U[t].companhia})` : U[t].nome, true, t); });
      else if (k === 'sai') lista(v).forEach(t => f('medalha', `${U[t].nome} vai embora`, false, t));
      else if (k === 'fonte') lista(v).forEach(z => { if (z.tropa) { const p = hoje(c, z.tropa); f('recrutas', `+${z.n} ${T(p, z.n)} a cada ${z.cada} dias, em ${L(z.em || em)}`, true, p); } for (const q in z.renda || {}) f(q === 'material' ? 'materiais' : q === 'arcano' ? 'magos' : q === 'remedio' ? 'hospital' : q, `${S(z.renda[q])} de ${F.RECURSOS[q].nome} por dia`, true); });
      else if (k === 'tiraFonte') f('recrutas', 'o reforço deixa de vir', false); else if (k === 'vira') { for (const t in v) if (v[t] !== t) f('nivel', `${U[t].nome} viram ${U[v[t]].nome}`, true, v[t]); }
      else if (k === 'laco') { for (const g in v) f('general', `${S(v[g])} de lealdade de ${D.GENERAIS[g].nome.replace(/^Sor /, '').split(' ')[0]}`, v[g] > 0); }
      else if (k === 'general') lista(v).forEach(q => { const g = q.id || q; if (!c.generais[g]) f('general', `${D.GENERAIS[g].nome} entra no comando`, true); });
      else if (k === 'pista') { const n = lista(v).filter(p => !c.pistas.includes(p)).length; if (n) f('espiar', n === 1 ? '1 pista' : `${n} pistas`, true); }
      else if (k === 'baixas') f('caveira', x.ex ? `−${v}% da tropa de ${nome(x.ex)}` : `−${v}% do exército`, false); else if (k === 'manda') f('defesa', `até ${v} soldados ficam em ${L(em)}`, false); else if (k === 'moral' || k === 'moralTodos') f('moral', `${S(v)} de moral`, v > 0); else if (k === 'fadiga') f('esperar', `${S(v)} de cansaço`, v < 0); else if (k === 'xp') f('experiencia', `${S(v)} de experiência`, true); else if (k === 'prov') f('comida', `${S(v)} de provisões`, v > 0);
      else if (k === 'preso') { const y = quemPara(c, ef, x); f('esperar', y ? `exército de ${nome(y)} parado em ${L(y.em)} por ${dias(v)}` : `exército parado por ${dias(v)}`, false); } else if (k === 'prende') { for (const g in v) f('esperar', `${D.GENERAIS[g].nome} parado por ${dias(v[g])}`, false); }
      else if (k === 'gere') lista(v).forEach(l => { if (!c.lugares[l].gere) f('oficina', `obras liberadas em ${L(l)}`, true); }); else if (k === 'obra') { const [o, l] = v.split('@'); f('oficina', `ergue ${OB[o].nome} em ${L(l)}`, true); } else if (k === 'perdeObra') { const [o, l] = v.split('@'); f('escudo-quebrado', `perde ${OB[o].nome} em ${L(l)}`, false); }
      else if (k === 'dono') { for (const l in v) f(v[l] ? 'caveira' : 'bandeira', v[l] ? `perde ${L(l)}` : `${L(l)} volta a ser nossa`, !v[l]); } else if (k === 'perdeCivis') { for (const l in v) f('vila', `−${v[l]}% dos moradores de ${L(l)}`, false); }
      else if (k === 'evacua') lista(v).forEach(l => { if (c.lugares[l].dono !== 1 && c.lugares[l].evacuados === undefined && c.lugares[l].pop) f('vila', `85% dos moradores saem de ${L(l)}`); }); else if (k === 'regresso') f('vila', `os moradores voltam a ${L(v)}`, true); else if (k === 'muro') { for (const l in v) f('muralha', `${S(v[l])} de muralha em ${L(l)}`, v[l] > 0); }
      else if (k === 'pressao') { for (const q in v) f('cerco', `${S(v[q])} de pressão em ${FR(q)}`, v[q] < 0); } else if (k === 'frente') { for (const q in v) f('portao', v[q] ? `o inimigo volta por ${FR(q)}` : `fecha ${FR(q)}`, !v[q]); } else if (k === 'enfraquece') f('escudo-quebrado', `−${v}% nas colunas inimigas`, true); else if (k === 'coluna') f('cerco', 'surge uma coluna inimiga', false);
      else if (k === 'ponte') { for (const q in v) f('portal', v[q] ? 'a ponte cai' : 'a ponte volta', !v[q]); } else if (k === 'vagaExtra') f('exercito', `${S(v)} exército permitido`, v > 0); else if (k === 'lei') f('decreto', `lei: ${LEIS[v].nome}`); else if (k === 'semLei') lista(v).forEach(l => { if (c.leis[l]) f('decreto', `acaba a lei ${LEIS[l].nome}`); });
      else if (k === 'obrasDias') f('oficina', `obras em curso terminam ${dias(Math.abs(v))} ${v < 0 ? 'antes' : 'depois'}`, v < 0);
      else if (k === 'promessa') { f('justica', `promessa por ${dias(v.dias)}`); } else if (k === 'fim') f('bandeira', 'encerra a guerra');
    }
    const eco = lista(ef && ef.marca).concat(id ? [id] : []).some(m => CITADAS.has(m)) || (ef && ef.agenda && lista(ef.agenda).some(a => a.carta !== 'desfecho')); if (eco) f('pergaminho', 'volta mais adiante'); return r;
  }
  function consequencias(c, o, x) {
    const ef = o.ef || {}, r = [{ rot: '', itens: fichasDe(c, ef, x, x.carta + ':' + o.id) }], b = ef.batalha;
    if (b) { const alvo = x.ex, em = x.em || (alvo && alvo.em) || F.COMECO.lugar, menos = 1 - lista(b.alivio).reduce((t, a) => t + (vale(c, a.se, alvo) ? a.pct : 0), 0) / 100, forca = Math.round((b.esq ? valorDe(b.esq) : b.valor * escala(c)) * menos / 10) * 10, nossa = Math.round(noLugar(c, em).reduce((t, y) => t + valorDe(y.esq), 0) / 10) * 10; r[0].itens.unshift({ icone: 'combate', t: `batalha: força ${nossa} contra ${forca}`, tom: '' }); r.push({ rot: 'Vencendo', itens: fichasDe(c, b.sim, x) }, { rot: 'Perdendo', itens: fichasDe(c, b.nao, x) }); }
    (o.sorteio || []).forEach(s => r.push({ rot: `${s.chance}% de chance`, itens: fichasDe(c, s.ef, x) })); if (ef.promessa) r.push({ rot: 'Cumprindo', itens: fichasDe(c, ef.promessa.sim, x) }, { rot: 'Quebrando', itens: fichasDe(c, ef.promessa.nao, x) });
    const q = r.filter((g, i) => g.itens.length || i > 0).map(g => (g.itens.length ? g : { rot: g.rot, itens: [{ icone: 'cancelar', t: 'nada muda', tom: '' }] })); return q.length ? q : [{ rot: '', itens: [{ icone: 'cancelar', t: 'nada muda', tom: '' }] }];
  }
  const custos = o => { const r = {}; for (const k of ['ouro', 'material', 'comida', 'remedio', 'arcano']) if (o.ef && o.ef[k] < 0) r[k] = -o.ef[k]; if (o.ef && o.ef.preso) r.dias = o.ef.preso; return r; };
  function motivoOpcao(c, o, x, carta) {
    if(o.bloqueio)return o.bloqueio;
    if(carta==='dragao'&&o.id==='perguntas'&&!c.marcas['rede-armada']&&!c.marcas['rede-abrigo']&&!c.marcas['garantiu-retirada'])return 'Exige uma rede de resistência ou um intermediário de Grodd.';
    if(carta==='dragao'&&o.id==='atirar'&&![c.lugares.arabel.guarn,...noLugar(c,'arabel').map(y=>y.esq)].some(esq=>esq.some(([t,n])=>n>0&&(t==='arq'||U[t].vemDe==='arq'))))return 'Não há arqueiros em Arabel.';
    if(carta==='milicia'&&o.id==='comando'&&(!retaguarda(c)||c.exercitos.length>=6))return 'É preciso uma base livre e uma vaga de comando.';
    if(carta==='tratado'&&o.id==='volta'&&(c.marcas['sucessao-militar']||!x||x.via||!passagem(c,x.em,'porta')))return 'É preciso um caminho aberto da delegação até a Porta de Grodd.';
    if(o.ef?.lei){const m=motivoLei(c,o.ef.lei,carta==='praca');if(m)return m;}
    if(o.ef?.viaEvacuacao==='escolta' && !c.exercitos.some(y=>!y.via&&!y.preso&&y.em==='arabel'&&!c.lugares.arabel.cerco))return 'É preciso um exército livre em Arabel e uma saída sem cerco.';
    if (o.ef && o.ef.obra) {
      const [id, em] = o.ef.obra.split('@'), l = c.lugares[em];
      if (l.dono !== 0 || l.cerco) return 'A obra exige controle do lugar e acesso livre.';
      if (temObra(c, id, em) || l.fila.some(z => z.id === id)) return 'A obra já existe ou está na fila.';
      if (!vagasObra(c, em, id).length) return 'Não há espaço livre para a obra.';
    }
    if (o.exige && !vale(c, o.exige, x)) return o.porque || 'As condições não permitem.'; const q = custos(o); for (const k in q) if (k !== 'dias' && c[k] < q[k]) return `Falta ${F.RECURSOS[k].nome.toLowerCase()}.`; return null; }
  function decidir(c, i) {
    if(c.fim && c.fila[0]?.carta)return null;
    const primeira=c.fila[0];
    if(primeira?.carta&&!coerente(c,primeira.carta)){filtrar(c);return null;}
    const f = daFila(c); if (!f) return null; const ev = []; if (f.aviso || f.lida || f.virada) { c.fila.shift(); return { ev }; }
    const k = cenaAtual(c,f), ops = opcoesDe(c, f); if (!ops.length) { c.fila.shift(); aplicar(c, k.ef || {}, f.x, ev); return { ev }; }
    const q = ops.find(z => z.i === i); if (!q || q.motivo) return null; const fichas = q.efeitos || undefined; if (i === -1) { c.fila.shift(); anotar(c, k.titulo + ' — pedido dispensado por falta de meios.'); return { ev }; } const o = k.opcoes[i-(k.deslocamento||0)]; c.fila.shift();
    if(k.memoria){
      c.memoriaSequoias=c.memoriaSequoias||{};
      c.memoriaSequoias[f.carta]=k.texto;
    }
    if(f.carta==='arquivo'&&['guardar','publicar'].includes(o.id))anotar(c,'Para chegar a Nalavara sem combate, apresente a página, honre as flores das Sequoias e ouça o nome dela.');
    if(f.carta==='arquivo'&&o.id==='resumo')c.marcas['resumo-arquivo']=c.dia;
    if(f.carta==='dragao')c.marcas['encontro-torre']=c.dia;
    if(f.carta==='hask'&&!c.marcas['hask-preso'])c.marcas['capturado-patrulha']=c.dia;
    if(f.carta==='lei-cheiro'&&o.id==='grade'&&c.lugares.arabel.cerco)c.lugares.arabel.deposito-=.5;
    if(f.carta==='lei-fila'&&c.lugares.arabel.cerco)c.lugares.arabel.deposito-=.1;
    if(f.carta==='lei-porao'||f.carta==='lei-filho'){
      const fundos=c.lugares.arabel.fundosLei=reservasLei(c,'arabel');
      fundos.comida-=o.ef.comida||0;fundos.aptos-=Math.max(0,o.ef.tropas?.mil||0);
    }
    if(k.governo){if(k.governo.indice===14)c.popRecenseada=c.lugares.arabel.pop;f.x.local=true;f.x.em='arabel';}
    if(f.carta==='cacada2'){
      c.visitasCacada=c.visitasCacada||historicoCacada(c);
      c.visitasCacada.push(o.id);
    }
    if(o.ef?.viaEvacuacao==='escolta') f.x.ex=c.exercitos.find(y=>!y.via&&!y.preso&&y.em==='arabel'); c.marcas[f.carta + ':' + (o.id || i)] = c.dia; const texto = o.texto ? variante(c, o.texto, f.x.ex) : null; if (o.sorteio) { let r = sorte(c) * 100; const s = o.sorteio.find(z => (r -= z.chance) < 0) || o.sorteio[o.sorteio.length - 1]; aplicar(c, o.ef || {}, f.x, ev); aplicar(c, s.ef || {}, f.x, ev); if (s.texto) c.fila.unshift({ lida: { id: f.carta, titulo: k.titulo, arte: s.arte || k.arte, texto: variante(c, s.texto, f.x.ex), efeitos: c.mostra ? consequencias(c, { id: o.id, ef: juntaEf(o.ef, s.ef) }, f.x) : undefined } }); }
    else { aplicar(c, o.ef || {}, f.x, ev); if (texto) c.fila.unshift({ lida: { id: f.carta, titulo: k.titulo, arte: o.arte || k.arte, texto, efeitos: fichas } }); }
    if (f.em && k.em) fecharMissao(c, f.carta, f.em, 'feita', q.rotulo);
    const y = f.x && f.x.ex && exDe(c, f.x.ex.id); c.licoes = c.licoes || {}; if (y && !c.licoes['m:' + f.carta]) { c.licoes['m:' + f.carta] = c.dia; ganharXp(c, y.general, CR.xp.missao, ev); } // quem esteve lá aprende, uma vez por acontecimento
    anotar(c, `${k.titulo}: ${q.rotulo}`, f.em); return { ev, texto };
  }

  /* ---------- Inimigo ---------- */
  const escala = c => dif(c).inimigo || 1;
  function forcaColuna(c) { return (G.colunaBase + (dif(c).colunaDia || G.colunaDia) * c.dia + G.colunaAto * (c.ato - 1)) * escala(c); }
  function compor(c, valor, tema) { // tropa pelo valor: de dois a cinco tipos do tema, mais fortes conforme a guerra cresce
    const T = F.TEMAS[tema].filter(t => !t.desde || t.desde <= c.ato), n = lim(Math.round(valor / 420) + 1, 2, Math.min(5, T.length)), l = []; const saco = T.slice(); for (let i = 0; i < n && saco.length; i++) { const t = pesado(c, saco.map(z => [z, z.peso])); saco.splice(saco.indexOf(t), 1); l.push([t, .5 + sorte(c)]); }
    const s = l.reduce((t, z) => t + z[1] * z[0].peso, 0), r = []; l.forEach(([t, p]) => { const q = Math.round(valor * p * t.peso / s / U[t.t].ouro); if (q > 0) somar(r, t.t, q); }); return r.length ? r : [[T[0].t, Math.max(4, Math.round(valor / U[T[0].t].ouro))]];
  }
  function novaColuna(c, q, ev) {
    const f = q.frente && F.FRENTES[q.frente], em = q.em || f.lugar, x = { id: c.prox++, frente: q.frente || null, nome: q.nome || null, em, via: null, rota: [], esq: q.esq ? q.esq.map(e => e.slice()) : compor(c, (q.valor ? q.valor * escala(c) : forcaColuna(c) * (f && f.forca || 1)) * (.85 + .3 * sorte(c)), q.tema || (f && f.tema) || 'grodd'), alvo: q.alvo || null, espera: q.espera || 0, fixo: !!q.fixo, visto: false };
    c.colunas.push(x); ev.push({ t: 'coluna', id: x.id, em }); return x;
  }
  /* ---------- A última marcha de Grodd ----------
     A ofensiva final é uma coluna de verdade: sai do Passo, cerca o que houver no caminho e perde gente. Só há última noite em Arabel se ela chegar.
     c.marcha: { estado: 'marcha' | 'vencida' | 'impedida' | 'rendida' | 'tomada', id, desde, onde, n0, visto } */
  const daMarcha = c => (c.marcha && c.marcha.estado === 'marcha' && c.colunas.find(q => q.id === c.marcha.id)) || null;
  function marchaDoDia(c, ev) {
    const m = c.marcas, a = c.lugares.arabel, O = F.OFENSIVA; if (!O || c.fim || c.ato < O.ato) return;
    if (!c.marcha) {
      if (c.diaAto < O.diaAto || m['op-muralhas'] || m['caiu:arabel'] || a.dono !== 0 || c.batalhas.some(b => b.carta && /^muralhas/.test(b.carta))) return;
      if (m['op-paz'] || m['op-nome']) return void (c.marcha = { estado: 'rendida', desde: c.dia });
      if (c.frentes[O.frente].fechada) { c.marcha = { estado: 'impedida', desde: c.dia, onde: O.de }; por(c, 'sem-marcha', null, ev); return; }
      const menos = 1 - O.alivio.reduce((t, z) => t + (vale(c, z.se) ? z.pct : 0), 0) / 100, q = novaColuna(c, { nome: O.nome, em: O.de, alvo: 'arabel', espera: O.espera, esq: compor(c, O.valor * escala(c) * menos, O.tema) }, ev);
      q.marcha = true; c.marcha = { estado: 'marcha', id: q.id, desde: c.dia, onde: q.em, n0: homens(q.esq), visto: { em: q.em, dia: c.dia, n: homens(q.esq) } }; anotar(c, `${O.nome} se reúne em ${LUG[O.de].nome}. O alvo é Arabel.`, O.de); por(c, 'marcha-norte', null, ev);
    }
    conferirMarcha(c, ev); const q = daMarcha(c); if (!q) return; const M = c.marcha; M.onde = q.via ? q.via.de : q.em; if (visivel(c, q)) M.visto = { em: M.onde, para: q.via ? q.via.para : null, dia: c.dia, n: homens(q.esq) };
    if (!q.via && q.em === 'arabel' && a.cerco && a.cerco.coluna === q.id && !M.chegou) { M.chegou = c.dia; c.vistas.muralhas = c.dia; c.fila.push({ carta: 'muralhas', em: 'arabel' }); ev.push({ t: 'carta', id: 'muralhas' }); }
  }
  /* O que decide a marcha: a coluna acabou, se rendeu ou tomou Arabel. Cada desfecho vale uma vez */
  function conferirMarcha(c, ev, em) {
    const M = c.marcha, O = F.OFENSIVA; if (!M || M.estado !== 'marcha' || c.fim) return; const q = daMarcha(c);
    if (q && (c.marcas['op-paz'] || c.marcas['op-nome'])) { c.colunas = c.colunas.filter(z => z !== q); soltarCerco(c, q); c.batalhas = c.batalhas.filter(b => b.coluna !== q.id); M.estado = 'rendida'; M.fim = c.dia; anotar(c, `${O.nome} desfez a marcha e voltou para o norte.`, M.onde); return; }
    if (q && c.lugares.arabel.dono === 1) { M.estado = 'tomada'; M.fim = c.dia; delete q.marcha; c.marcas['muralha-rompida'] = c.dia; return; }
    if (q) return; if (em) M.onde = em; M.estado = 'vencida'; M.fim = c.dia; const cidade = M.onde === 'arabel'; aplicar(c, O.vencida, {}, ev); anotar(c, `${O.nome} foi derrotada em ${LUG[M.onde].nome}.`, M.onde);
    if (cidade) aplicar(c, { agenda: { carta: 'desfecho', em: 0 } }, {}, ev); else { c.marcas['venceu-estradas'] = c.dia; por(c, 'vitoria-estradas', null, ev); }
  }
  /* Para a central de Missões: só o que se sabe. Sem batedor por perto, vale a última notícia */
  function verMarcha(c) {
    const M = c.marcha, q = daMarcha(c); if (!q) return null; const ve = !!visivel(c, q), v = M.visto, em = ve ? (q.via ? q.via.de : q.em) : v.em, r = em === 'arabel' ? { rota: [], custo: 0 } : caminho(c, em, 'arabel', null), cerco = ve && !q.via && c.lugares[q.em].cerco && c.lugares[q.em].cerco.coluna === q.id ? { em: q.em, dias: c.lugares[q.em].cerco.dias } : null;
    let t = (ve ? q.espera - (q.via ? q.via.feito / G.marchaInimiga : 0) : 0), de = em; const pontos = (r ? r.rota : []).map(k => { t += custoDe(c, de, k, null) / G.marchaInimiga; de = k; return { em: k, dias: Math.max(1, Math.ceil(t)), muro: c.lugares[k].dono === 0 && c.lugares[k].muro > 0 }; });
    return { nome: F.OFENSIVA.nome, visivel: ve, em, para: ve && q.via ? q.via.para : ve ? null : v.para, homens: ve ? homens(q.esq) : v.n, n0: M.n0, esq: ve ? q.esq : null, noticia: c.dia - v.dia, espera: ve ? q.espera : 0, cerco, pontos: em === 'arabel' ? [] : [{ em, dias: 0, muro: false }].concat(pontos), bloqueada: !r, chegada: !r ? null : pontos.length ? pontos[pontos.length - 1].dias : 0 };
  }
  /* Vigias: dois passos em volta do que é nosso, três com torre de vigia */
  function vistos(c) { const mais = DIP && DIP.bonus(c, 'vista') ? 1 : 0, v = {}, por = (id, n) => { let b = [id]; v[id] = true; for (; n > 0; n--) { const p = []; b.forEach(k => VIZ[k].forEach(z => { if (!v[z]) { v[z] = true; p.push(z); } })); b = p; } }; for (const k of IDS) { const l = c.lugares[k]; if (l.dono === 0 && (l.gere || homens(l.guarn))) por(k, (l.obras.some(o => o && !o.dano && OB[o.id].vigia) ? 2 : 1) + mais); } c.exercitos.forEach(x => por(x.via ? x.via.para : x.em, 1 + (mods(c, x.general).batedor || 0))); return v; }
  const visivel = (c, q, v) => (q.marcha && c.marcas['vigia-marcha']) || (v || vistos(c))[q.via ? q.via.para : q.em] || (q.via && (v || vistos(c))[q.via.de]);
  const defesa = (c, k) => valorDe(c.lugares[k].guarn) + noLugar(c, k).reduce((t, x) => t + valorDe(x.esq), 0) + c.lugares[k].muro * 6;
  function escolherAlvo(c, q) {
    const v = valorDe(q.esq); let m = null; for (const k of IDS) { const l = c.lugares[k], p = LUG[k]; if (l.dono !== 0 || !p.pop || k === q.em) continue; if ((p.desde || 1) > c.ato) continue; const r = caminho(c, q.em, k, null); if (!r) continue; const n = (p.valor || 3) / (r.custo + 8) / (1 + defesa(c, k) / v) * (.7 + .6 * sorte(c)); if (!m || n > m.n) m = { k, n, r }; }
    q.alvo = m ? m.k : null; q.rota = m ? m.r.rota : [];
  }
  const soltarCerco = (c, q) => { for (const k of IDS) { const l = c.lugares[k]; if (l.cerco && l.cerco.coluna === q.id) l.cerco = null; } };
  function perderCivis(c, k, pct) { const l = c.lugares[k], n = Math.round(l.pop * (l.evacuados === undefined && c.marcas['evacuou:' + k] ? .15 : 1) * (1 + Math.max(-60, L(c, 'civis')) / 100) * pct / 100); l.pop -= n; c.perdidos += n; }
  function cair(c, k, q, ev) {
    const l = c.lugares[k], v = valorDe(q.esq); l.dono = 1; l.deposito = 0; l.cerco = null; l.fila = []; l.muro = Math.round(muroMax(c, k) * .35); c.est.caidos++; perderCivis(c, k, G.civisQueda); c.marcas['caiu:' + k] = c.marcas['caiu:' + k] || c.dia; if (LUG[k].casa && c.casas[LUG[k].casa] !== undefined) mudarCasa(c, LUG[k].casa, -10); c.esperanca = lim(c.esperanca - (LUG[k].valor || 3), 0, 100); c.insatisf = lim(c.insatisf + 2, 0, 100); anotar(c, `${LUG[k].nome} caiu.`, k); ev.push({ t: 'caiu', em: k });
    c.exercitos.filter(x => !x.via && x.em === k).forEach(x => recuar(c, x, true)); const f = q.marcha && k !== 'arabel' ? G.marchaDeixa : v > G.colunaSegue ? .35 : 1, fica = q.esq.map(e => [e[0], Math.max(f === 1 ? e[1] : 0, Math.round(e[1] * f))]).filter(e => e[1] > 0); l.guarn = fica; q.esq = q.esq.map(e => [e[0], e[1] - quantos(fica, e[0])]).filter(e => e[1] > 0); q.alvo = q.marcha && k !== 'arabel' ? 'arabel' : null; q.rota = []; q.espera = q.marcha && k !== 'arabel' ? 1 : 3; if (!q.esq.length) c.colunas = c.colunas.filter(z => z !== q);
  }
  /* Perdido por acontecimento: entra tropa de Grodd, sai quem era nosso. Moradores e casas ficam por conta da carta */
  function tomado(c, k, ev) {
    const l = c.lugares[k]; if (l.dono === 1) return; Object.assign(l, { dono: 1, deposito: 0, cerco: null, fila: [], muro: Math.round(muroMax(c, k) * .35), guarn: compor(c, forcaColuna(c) * .6, 'grodd') });
    c.est.caidos++; c.marcas['caiu:' + k] = c.marcas['caiu:' + k] || c.dia; c.esperanca = lim(c.esperanca - (LUG[k].valor || 3), 0, 100); c.insatisf = lim(c.insatisf + 2, 0, 100); anotar(c, `${LUG[k].nome} caiu.`, k); ev.push({ t: 'caiu', em: k }); noLugar(c, k).forEach(x => recuar(c, x, true));
  }
  function libertar(c, k, ev, ex) { const l = c.lugares[k], era = l.dono; l.dono = LUG[k].pop || LUG[k].grade ? 0 : null; if (era === 1) { l.guarn = []; l.obras.forEach(o => { if (o) o.dano = true; }); c.est.tomados++; c.marcas['retomou:' + k] = c.dia; if (LUG[k].casa && c.casas[LUG[k].casa] !== undefined) mudarCasa(c, LUG[k].casa, 12); c.esperanca = lim(c.esperanca + (LUG[k].valor || 3), 0, 100); anotar(c, `${LUG[k].nome} é nossa de novo.`, k); ev.push({ t: 'tomou', em: k }); } }
  /* Coluna chega a um lugar: luta com quem guarda, cerca quem tem muralha, ou toma */
  function chegaColuna(c, q, ev) {
    const k = q.em, l = c.lugares[k], aqui = noLugar(c, k); if (l.dono === 1) return false;
    if (l.dono === 0 && l.muro > 0 && LUG[k].muro) { if (!l.cerco) { l.cerco = { coluna: q.id, dias: 0 }; c.marcas['cercou:' + k] = c.marcas['cercou:' + k] || c.dia; q.rota = []; ev.push({ t: 'cerco', em: k }); anotar(c, `${LUG[k].nome} está cercada.`, k); aqui.forEach(x => { x.rota = []; }); } return true; }
    if (aqui.length) { batalha(c, { tipo: 'campo', em: k, coluna: q.id, ex: aqui.map(x => x.id) }, ev); return true; }
    if (l.dono === 0 && (LUG[k].pop || LUG[k].grade)) { if (homens(l.guarn)) guarnicaoLuta(c, k, q, ev); else cair(c, k, q, ev); return true; } return false;
  }
  function guarnicaoLuta(c, k, q, ev) { const b = B.resolver(B.criar(cfgBatalha(c, { tipo: 'guarnicao', em: k, coluna: q.id, ex: [], semente: inteiro(c, 1, 1e9) }))); const sobra = b.esq.filter(s => s.lado === 1 && s.n > 0), fica = []; b.esq.filter(s => s.lado === 0 && s.origem === 'g').forEach(s => { const n = b.vencedor === 0 ? s.n + Math.round((s.n0 - s.n) * .4) : 0; if (n) somar(fica, s.tipo, n); c.est.baixas += s.n0 - n; }); c.lugares[k].guarn = fica; if (b.vencedor === 0 || !sobra.length) { c.colunas = c.colunas.filter(z => z !== q); soltarCerco(c, q); anotar(c, `A guarnição de ${LUG[k].nome} resistiu.`, k); ev.push({ t: 'resistiu', em: k }); c.esperanca = lim(c.esperanca + 3, 0, 100); } else { q.esq = sobra.map(s => [s.tipo, s.n]); cair(c, k, q, ev); } }
  function diaInimigo(c, ev) {
    const A = atoDe(c), v = vistos(c);
    for (const f in c.frentes) { const s = c.frentes[f], p = F.FRENTES[f]; if (!s.ativa && p.desde && c.ato >= p.desde && !s.fechada) s.ativa = true; if (!s.ativa || s.fechada || c.colunas.some(q => q.frente === f) || (F.OFENSIVA && F.OFENSIVA.cala.includes(f) && daMarcha(c))) continue; s.pressao += A.pressao * (p.ritmo || 1) * (dif(c).pressao || 1) * (.7 + .6 * sorte(c)); if (s.pressao >= 75 && !s.aviso) { s.aviso = true; ev.push({ t: 'pressao', frente: f }); } if (s.pressao >= 100 && !noLugar(c, p.lugar).length) { s.pressao = 0; s.aviso = false; novaColuna(c, { frente: f }, ev); } else if (s.pressao >= 100) s.pressao = 92; }
    for (const q of c.colunas.slice()) {
      if (!c.colunas.includes(q) || q.fixo) continue; if (!q.visto && visivel(c, q, v)) { q.visto = true; ev.push({ t: 'avistada', id: q.id, em: q.via ? q.via.para : q.em }); }
      if (q.espera > 0) { q.espera--; if (!q.espera && q.marcha && !q.via && noLugar(c, q.em).length) chegaColuna(c, q, ev); continue; } if (c.batalhas.some(b => b.coluna === q.id)) continue; const s = !q.via && c.lugares[q.em].cerco; if (s && s.coluna === q.id) continue; if (!q.via && c.lugares[q.em].dono === 0 && chegaColuna(c, q, ev)) continue;
      if (!q.via && (!q.rota.length || !q.alvo || c.lugares[q.alvo].dono === 1)) { if (q.alvo && c.lugares[q.alvo].dono === 0 && q.alvo !== q.em) { const r = caminho(c, q.em, q.alvo, null); q.rota = r ? r.rota : []; } else escolherAlvo(c, q); if (!q.rota.length) continue; }
      let p = G.marchaInimiga;
      while (p > 0) {
        if (!q.via) { if (!q.rota.length) break; const k = q.rota.shift(); q.via = { de: q.em, para: k, feito: 0, custo: custoDe(c, q.em, k, null) }; }
        const falta = q.via.custo - q.via.feito, x = c.exercitos.find(y => y.via && chave(y.via.de, y.via.para) === chave(q.via.de, q.via.para) && y.via.de !== q.via.de && y.via.feito + q.via.feito + p >= q.via.custo);
        if (x) { batalha(c, { tipo: 'campo', em: q.via.feito > falta ? q.via.para : q.via.de, coluna: q.id, ex: [x.id], estrada: true }, ev); break; }
        if (falta > p) { q.via.feito += p; break; } p -= falta; q.em = q.via.para; q.via = null; if (chegaColuna(c, q, ev)) break;
      }
    }
  }

  /* ---------- Batalha ---------- */
  const batalha = (c, p, ev) => { if (p.coluna && c.batalhas.some(b => b.coluna === p.coluna)) return; const mesma = p.tipo === 'assalto' && c.batalhas.find(b => b.tipo === 'assalto' && b.em === p.em); if (mesma) { p.ex.forEach(i => { if (!mesma.ex.includes(i)) mesma.ex.push(i); }); return; } /* dois exércitos no mesmo dia: um assalto só */ p.semente = inteiro(c, 1, 1e9); c.batalhas.push(p); ev.push({ t: 'batalha', em: p.em }); };
  const FAT = [1, 1.5, 2], fator = o => FAT[(o.nivel || 1) - 1]; // quanto rende uma obra de nível 1, 2 e 3
  const muroMax = (c, k) => (LUG[k].muro || 0) + c.lugares[k].obras.reduce((t, o) => t + ((o && !o.dano && OB[o.id].muro * fator(o)) || 0), 0);
  const combMoral = x => (x.moral < 30 ? -1 : x.moral > 75 ? 1 : 0) - (x.fadiga > 65 ? 1 : 0) - (x.fome >= 2 ? 1 : 0);
  function milicia(c, k) { const l = c.lugares[k]; return LUG[k].pop ? Math.round(Math.min(G.miliciaMax, l.pop / G.civisPorMiliciano) * (.6 + c.esperanca / 125) * (1 + L(c, 'milicia') / 100)) : 0; }
  function cfgBatalha(c, p) {
    p = p || c.batalhas[0]; if (!p) return null; const l = c.lugares[p.em], X = p.ex.map(i => exDe(c, i)).filter(Boolean), q = p.coluna && c.colunas.find(z => z.id === p.coluna), lado = { esq: [], atq: 0, def: 0, moral: 0 }, dentro = p.tipo === 'muralha' || p.tipo === 'guarnicao' || !!p.muralha, assalto = p.tipo === 'assalto';
    X.forEach(x => x.esq.forEach(e => lado.esq.push([e[0], e[1], { origem: 'e' + x.id }])));
    if (dentro) { l.guarn.forEach(e => lado.esq.push([e[0], e[1], { origem: 'g' }])); const m = LUG[p.em].muro ? milicia(c, p.em) : 0; if (m > 0) lado.esq.push(['mil', m, { origem: 'm' }]); if (LUG[p.em].muro) lado.def += 2; lado.def += l.obras.reduce((t, o) => t + ((o && !o.dano && OB[o.id].defesa) || 0), 0); }
    lado.esq = lado.esq.sort((a, b) => valorDe([b]) - valorDe([a])).slice(0, G.maxEsquadroes); const chefe = X.filter(x => !c.generais[x.general].ferido).sort((a, b) => c.generais[b.general].nivel - c.generais[a.general].nivel)[0];
    if (p.ferro || c.marcas['ferro-frio'] || X.some(x => x.ferro)) lado.ferro = true; if (dentro) lado.dentro = true; if (chefe) { const g = c.generais[chefe.general], m = mods(c, chefe.general); lado.general = { id: chefe.general, poderes: equipados(c, chefe.general), nivel: g.nivel, vigor: Math.min(g.vigor, vigorMax(c, chefe.general)), vigorMax: vigorMax(c, chefe.general), mods: m }; if (m.guarda && (dentro || (!chefe.rota.length && !assalto))) lado.def += m.guarda; }
    if (X.length) lado.moral = Math.round(X.reduce((t, x) => t + combMoral(x), 0) / X.length); lado.moral += L(c, 'moral'); const ini = { esq: (p.esq || (q ? q.esq : l.guarn)).map(e => [e[0], e[1]]), atq: dif(c).ataque || 0, def: (dif(c).ataque || 0) + (assalto && LUG[p.em].muro ? 1 : 0) };
    const fundos = LUG[p.em].fundo; return { semente: p.semente, atacante: assalto ? 0 : 1, regiao: 1, no: p.em, fundo: fundos, tipo: p.tipo, nome: p.nome || null, enfermaria: taxaCura(c, p.em, chefe), retirada: dif(c).retirada, eclipseUsos: D.REGRAS.eclipseUsos, inverno: inverno(c), lados: [lado, ini] };
  }
  const taxaCura = (c, em, x) => Math.min(85, dif(c).enfermaria + ((x && mods(c, x.general).enfermaria) || 0) + (c.lugares[em].dono === 0 ? c.lugares[em].obras.reduce((t, o) => t + ((o && !o.dano && OB[o.id].cura * fator(o)) || 0), 0) : 0) + (c.remedio >= 10 ? 6 : 0) + L(c, 'cura'));
  const simular = (c, p, n) => B.simular(cfgBatalha(c, p), n || 20);
  /* O que se pode fazer com a batalha da vez */
  function opcoesBatalha(c) { const p = c.batalhas[0]; if (!p) return []; const r = ['lutar']; if (((p.tipo === 'campo' || p.tipo === 'assalto') && p.ex.every(i => { const x = exDe(c, i); return !x || saida(c, x); })) || (p.tipo === 'muralha' && c.lugares[p.em].muro > 0)) r.push('evitar'); return r; }
  function evitar(c) { const p = c.batalhas[0]; if (!opcoesBatalha(c).includes('evitar')) return false; c.batalhas.shift(); const ev = []; if (p.tipo === 'muralha') return { ev }; p.ex.forEach(i => { const x = exDe(c, i); if (x) recuar(c, x); }); conferirFim(c, ev); const q = p.coluna && c.colunas.find(z => z.id === p.coluna); if (q && !q.via && c.lugares[q.em].dono === 0) chegaColuna(c, q, ev); return { ev }; }
  function saida(c, x, expulso) { // para o lugar amigo mais perto; null se não há por onde
    const de = x.via ? x.via.de : x.em; let m = null; for (const k of IDS) if (k !== de || (!expulso && !hostil(c, de))) { if (c.lugares[k].dono === 1 || colunasEm(c, k).length || c.lugares[k].cerco || secreto(c, k)) continue; const r = k === de ? { custo: 0 } : caminho(c, de, k, null, z => hostil(c, z)); if (r && (!m || r.custo + (c.lugares[k].dono === 0 ? 0 : 6) < m.n)) m = { k, n: r.custo + (c.lugares[k].dono === 0 ? 0 : 6) }; }
    if (m) return m; const b = baseViva(c); return b && b !== de && !c.lugares[b].cerco ? { k: b, n: 24 } : null;
  }
  function recuar(c, x, expulso) {
    const m = saida(c, x, expulso); if (!m) { c.exercitos = c.exercitos.filter(y => y !== x); c.generais[x.general].ferido = G.diasFerido * 2; c.est.baixas += homens(x.esq); anotar(c, `Sem saída, o exército de ${nome(x)} se dispersou.`, x.em); return; }
    x.via = null; x.rota = []; x.fadiga = lim(x.fadiga + 18 * (1 - (modsBase(c, x.general).recuoFolego || 0) / 100), 0, 100); x.preso = Math.max(x.preso, Math.min(3, Math.ceil(m.n / 8))); x.em = m.k; delete x.grodd;
  }
  /* Experiência de uma batalha: cresce com a raiz do que caiu, para uma luta enorme não valer dez. Sozinho, o general leva tudo;
     em conjunto, 30% são de quem comandou e 70% se dividem pela tropa posta em campo. Derrota ensina uma vez só por inimigo. */
  function repartirXp(c, p, q, chefe, tropa, venceu, abatido, haviam, ev) {
    let v = venceu ? CR.xp.fator * Math.sqrt(abatido) : 0; if (!venceu) { const op = q ? 'c' + q.id : p.tipo + ':' + p.em; c.licoes = c.licoes || {}; if (c.licoes[op]) return []; c.licoes[op] = c.dia; v = CR.xp.fator * Math.sqrt(haviam) * CR.xp.derrota / 100 * Math.min(1, abatido / Math.max(1, haviam)); }
    const T = tropa.filter(z => !c.generais[z[0]].ferido); v = Math.round(v); if (!v || !T.length) return []; if (T.length === 1) return [[T[0][0], ganharXp(c, T[0][0], v, ev)]]; const s = T.reduce((t, z) => t + z[1], 0) || 1, k = chefe ? CR.xp.principal / 100 : 0;
    let resta = v; return T.map(([g, w], i) => { const n = i === T.length - 1 ? resta : Math.round(v * ((1 - k) * w / s + (chefe && chefe.general === g ? k : 0))); resta -= n; return [g, ganharXp(c, g, n, ev)]; });
  }
  function concluirBatalha(c, b) {
    const p = c.batalhas.shift(), ev = [], venceu = b.vencedor === 0, recuo = b.motivo === 'recuo', q = p.coluna && c.colunas.find(z => z.id === p.coluna), X = p.ex.map(i => exDe(c, i)).filter(Boolean), l = c.lugares[p.em]; c.est.batalhas++;
    const rel = { venceu, recuo, motivo: b.motivo, tipo: p.tipo, em: p.em, nome: p.nome, rodadas: b.rodada, esq: [], inim: [], eventos: ev, ex: p.ex, xp: 0, saque: 0 }, chefe = X.find(x => b.lados[0].general && x.general === b.lados[0].general.id), taxa = venceu ? taxaCura(c, p.em, chefe) : dif(c).retirada; let abatido = 0, haviam = 0; const fica = {}, vale0 = X.map(x => [x.general, valorDe(x.esq)]);
    b.esq.forEach(s => { if (U[s.tipo].invocado) return; if (s.lado === 1) haviam += s.n0 * U[s.tipo].ouro; if (s.lado === 1) { rel.inim.push({ tipo: s.tipo, antes: s.n0, perdeu: s.n0 - s.n }); abatido += (s.n0 - s.n) * U[s.tipo].ouro; c.est.abatidos += s.n0 - s.n; return; } const perdeu = s.n0 - s.n, volta = U[s.tipo].companhia && (!s.n || U[s.tipo].companhia <= 3) ? 0 : Math.floor(perdeu * taxa / 100 + .5), n = s.n + volta; rel.esq.push({ tipo: s.tipo, antes: s.n0, perdeu, volta, fica: n, origem: s.origem }); if (s.origem !== 'm') { c.est.baixas += perdeu - volta; c.est.recuperados += volta; } (fica[s.origem] = fica[s.origem] || []).push([s.tipo, s.n0 - n]); });
    if (venceu && c.remedio >= 10) c.remedio -= 5; for (const o in fica) { const a = o === 'g' ? l.guarn : o === 'm' ? null : (exDe(c, +o.slice(1)) || {}).esq; if (a) fica[o].forEach(([t, n]) => somar(a, t, -n)); }
    if (chefe) c.generais[chefe.general].vigor = b.lados[0].general.vigor; const sobra = b.esq.filter(s => s.lado === 1 && s.n > 0).map(s => [s.tipo, s.n]); X.forEach(x => { delete x.ferro; }); rel.xps = repartirXp(c, p, q, chefe, vale0, venceu, abatido, haviam, ev); rel.xp = rel.xps.reduce((t, z) => t + z[1], 0);
    if (p.tipo === 'carta') { /* a história decide */ } else if (venceu || !sobra.length) { if (q) { c.colunas = c.colunas.filter(z => z !== q); soltarCerco(c, q); if (q.frente) c.frentes[q.frente].pressao = -G.folga - Math.max(0, ...X.map(x => modsBase(c, x.general).perseguicao || 0)) * (atoDe(c).pressao || 2); } else l.guarn = []; rel.saque = Math.round(abatido * .1 * (1 + Math.max(0, ...X.map(x => modsBase(c, x.general).saque || 0)) / 100)); c.ouro += rel.saque; if (X.some(x => modsBase(c, x.general).saqueMaterial)) { rel.material = Math.floor(rel.saque / 10); c.material += rel.material; } } else if (q) q.esq = sobra; else l.guarn = sobra;
    if(c.marcas['filhos-tambor']&&X.length)c.marcas['combate-tambores']=c.dia;
    if (venceu) {
      if(rel.inim.some(z=>z.perdeu>0&&['ras','mid','mas','cus'].includes(z.tipo)))c.marcas['baixas-grodd']=c.dia;
      c.est.vitorias++; X.forEach(x => { x.moral = lim(x.moral + 8, 0, 100); x.fadiga = lim(x.fadiga + 8 - (modsBase(c, x.general).folegoVitoria || 0), 0, 100); }); c.esperanca = lim(c.esperanca + 2, 0, 100); anotar(c, `Vitória em ${LUG[p.em].nome}.`, p.em); if (p.tipo === 'assalto') libertar(c, p.em, ev); if (q && !X.some(x => x.via)) X.forEach(x => encontrar(c, x, ev)); }
    else { if (!recuo) c.est.derrotas++; anotar(c, recuo ? `Retirada em ${LUG[p.em].nome}.` : `Derrota em ${LUG[p.em].nome}.`, p.em); X.forEach(x => { x.moral = lim(x.moral - cai(c, x, recuo ? 5 : 15), 0, 100); }); if (!recuo && chefe) c.generais[chefe.general].ferido = G.diasFerido; }
    X.forEach(x => { if (!homens(x.esq)) { c.exercitos = c.exercitos.filter(y => y !== x); const g = c.generais[x.general]; g.ferido = G.diasFerido * 2; ev.push({ t: 'desfeito', general: x.general }); anotar(c, `O exército de ${nome(x)} foi desfeito.`, p.em); } });
    if (p.tipo === 'carta') { const x = X[0] && exDe(c, X[0].id); aplicar(c, (venceu ? p.sim : p.nao) || {}, { ex: x, em: p.em }, ev); if (!venceu && !c.fim) X.forEach(y => { if (c.exercitos.includes(y) && !y.via && y.em === p.em) recuar(c, y); }); }
    else if (!venceu && sobra.length) { if (p.tipo === 'muralha' && !recuo && q) cair(c, p.em, q, ev); else { X.forEach(x => { if (c.exercitos.includes(x) && !(p.tipo === 'muralha' && recuo)) recuar(c, x); }); if (q && !q.via && l.dono === 0 && p.tipo === 'campo' && !l.cerco) chegaColuna(c, q, ev); } }
    c.batalhas = c.batalhas.filter(z => !(z.tipo === 'assalto' && (c.lugares[z.em].dono !== 1 || !homens(c.lugares[z.em].guarn))) && (!z.coluna || c.colunas.some(w => w.id === z.coluna)) && (z.tipo === 'carta' || z.tipo === 'muralha' || z.ex.some(i => exDe(c, i)))); c.batalhas.forEach(z => { z.ex = z.ex.filter(i => exDe(c, i)); }); conferirMarcha(c, ev, p.em); conferirFim(c, ev); return rel;
  }
  /* Quem está dentro sai e ataca o cerco */
  function sortida(c, em) { const l = c.lugares[em], X = noLugar(c, em); if (!l.cerco || !X.length || c.batalhas.length) return false; batalha(c, { tipo: 'campo', em, coluna: l.cerco.coluna, ex: X.map(x => x.id), sortida: true }, []); return true; }

  /* ---------- Obras, recrutas e leis ---------- */
  const custoObra = (c, id) => { const o = OB[id], k = Math.max(.4, 1 + L(c, 'obra') / 100); return { ouro: o.ouro, material: Math.round(o.material * (1 + L(c, 'custoObra') / 100)), dias: Math.max(1, Math.ceil(o.dias * k)) }; };
  function motivoObra(c, em, id, slot) {
    const l = c.lugares[em], o = OB[id], p = LUG[em]; if (!o || !p.grade) return 'Aqui não há espaço para obras.'; if (l.dono !== 0) return 'O lugar não é nosso.'; if (!l.gere) return 'Falta autorização de quem governa o lugar.'; if (l.cerco) return 'Ninguém constrói sob cerco.'; const tipo = p.grade >= 9 ? 'C' : p.grade >= 4 ? 'F' : 'T'; if (!o.onde.includes(tipo)) return `Só cabe em ${o.onde.includes('C') && !o.onde.includes('F') ? 'cidade' : 'forte ou cidade'}.`;
    if (o.se && !vale(c, o.se)) return o.porque || 'Ainda não é possível.'; if (l.obras.some(z => z && z.id === id) || l.fila.some(z => z.id === id)) return 'Já existe aqui.'; if (l.fila.length >= (tipo === 'C' ? 2 : 1)) return 'As equipes estão ocupadas.'; if (slot !== undefined && !vagasObra(c, em, id).includes(slot)) return o.tamanho === 2 ? 'Precisa de dois espaços vizinhos.' : 'Espaço ocupado.'; if (slot === undefined && !vagasObra(c, em, id).length) return 'Não há espaço livre.'; const q = custoObra(c, id); if (c.ouro < q.ouro) return 'Falta ouro.'; if (c.material < q.material) return 'Falta material.'; return null;
  }
  const ocupa = (l, i) => l.obras[i] || l.fila.some(z => z.slots.includes(i));
  function vagasObra(c, em, id) { const l = c.lugares[em], n = Math.sqrt(LUG[em].grade), r = []; for (let i = 0; i < l.obras.length; i++) if (!ocupa(l, i) && (OB[id].tamanho !== 2 || par(l, i, n) !== null)) r.push(i); return r; }
  const par = (l, i, n) => { if (i % n < n - 1 && !ocupa(l, i + 1)) return i + 1; if (i + n < l.obras.length && !ocupa(l, i + n)) return i + n; return null; };
  function construir(c, em, id, slot) { if (slot === undefined) slot = vagasObra(c, em, id)[0]; if (motivoObra(c, em, id, slot)) return false; const l = c.lugares[em], q = custoObra(c, id); c.ouro -= q.ouro; c.material -= q.material; const s = [slot]; if (OB[id].tamanho === 2) s.push(par(l, slot, Math.sqrt(LUG[em].grade))); l.fila.push({ id, slots: s, dias: q.dias, total: q.dias, ouro: q.ouro, material: q.material }); return true; }
  /* Melhorar: nível 2 rende uma vez e meia; nível 3, o dobro. Nas obras de tropa, o nível 2 abre a discussão dos generais (doutrina) e o 3 só vem depois dela */
  const semNivel = id => !!OB[id].simples || OB[id].nivelMax === 1;
  function custoMelhora(c, em, slot) { const o = c.lugares[em].obras[slot], n = o ? (o.nivel || 1) + 1 : 9; if (!o || semNivel(o.id) || n > 3) return null; const q = custoObra(c, o.id), k = n === 2 ? 1 : 1.7; return { nivel: n, ouro: Math.round(q.ouro * k / 5) * 5, material: Math.round(q.material * k / 5) * 5, dias: Math.ceil(q.dias * (n === 2 ? 1 : 1.5)) }; }
  function motivoMelhorar(c, em, slot) { const l = c.lugares[em], o = l.obras[slot], q = custoMelhora(c, em, slot); if (!q) return 'Já está no melhor que pode ser.'; if (l.dono !== 0) return 'O lugar não é nosso.'; if (l.cerco) return 'Ninguém constrói sob cerco.'; if (o.dano) return 'Repare antes de melhorar.'; if (l.fila.length >= (LUG[em].grade >= 9 ? 2 : 1)) return 'As equipes estão ocupadas.'; const d = OB[o.id].doutrina; if (q.nivel === 3 && d && !c.doutrina[d.tipo]) return 'Primeiro os generais precisam decidir que tropa sairá daqui.'; if (c.ouro < q.ouro) return 'Falta ouro.'; if (c.material < q.material) return 'Falta material.'; return null; }
  function melhorar(c, em, slot) { if (motivoMelhorar(c, em, slot)) return false; const l = c.lugares[em], id = l.obras[slot].id, q = custoMelhora(c, em, slot); c.ouro -= q.ouro; c.material -= q.material; l.fila.push({ id, slots: l.obras.map((o, i) => (o && o.id === id ? i : -1)).filter(i => i >= 0), sobe: q.nivel, dias: q.dias, total: q.dias, ouro: q.ouro, material: q.material }); return true; }
  function subiu(c, id, n, ev) { const d = OB[id].doutrina; if (!d) return; if (n === 2 && c.vistas[d.carta] === undefined) por(c, d.carta, null, ev); if (n === 3) c.marcas['mestre:' + id] = c.marcas['mestre:' + id] || c.dia; }
  function cancelarObra(c, em, i) { const l = c.lugares[em], z = l.fila[i]; if (!z) return false; const cedo = z.dias > z.total / 2; if (cedo) { c.ouro += Math.round(z.ouro / 2); c.material += Math.round(z.material / 2); } else c.material += Math.round(z.material * .2); l.fila.splice(i, 1); return true; }
  function demolir(c, em, slot) { const l = c.lugares[em], o = l.obras[slot]; if (!o || l.fila.some(z => z.slots.includes(slot)) || l.dono !== 0 || l.cerco) return false; const id = o.id; c.material += Math.round(OB[id].material * .2); l.obras = l.obras.map(z => (z && z.id === id ? null : z)); return true; }
  function reparar(c, em, slot) { const l = c.lugares[em], o = l.obras[slot]; if (!o || !o.dano || l.dono !== 0 || c.material < custoReparo(c, em)) return false; c.material -= custoReparo(c, em); l.obras.forEach(z => { if (z && z.id === o.id) delete z.dano; }); return true; }
  function recrutas(c, em) { const l = c.lugares[em], r = Object.assign({}, l.dono === 0 && l.gere ? LUG[em].recrutas : {}); if (l.dono === 0) { const v = new Set(); l.obras.forEach(o => { if (o && !o.dano && !v.has(o.id)) { v.add(o.id); const q = OB[o.id].recrutas || {}; for (const t in q) r[t] = (r[t] || 0) + Math.round(q[t] * fator(o)); } }); } const z = {}; for (const t in r) { const p = hoje(c, t); z[p] = (z[p] || 0) + r[t]; } return z; }
  function motivoRecrutar(c, em, t, n) { const l = c.lugares[em]; if (l.dono !== 0) return 'O lugar não é nosso.'; if (l.cerco) return 'O lugar está cercado.'; if ((l.reserva[t] || 0) < n || n < 1) return 'Não há tantos recrutas.'; if (c.ouro < custoRecruta(c, em, t, n)) return 'Falta ouro.'; return null; }
  /* Preço de recruta no lugar: contratos de quem está ali (Helena) */
  const custoRecruta = (c, em, t, n) => Math.ceil(n * U[t].ouro * (1 - Math.min(CR.tetos.recrutaOuro, presente(c, em, 'recrutaOuro') + (['mil', 'lan'].includes(t) ? 0 : presente(c, em, 'oficioOuro'))) / 100));
  const custoReparo = (c, em) => Math.ceil(25 * (1 - presente(c, em, 'reparo') / 100));
  function recrutar(c, em, t, n, ex) { if (motivoRecrutar(c, em, t, n)) return false; const x = ex && exDe(c, ex); c.ouro -= custoRecruta(c, em, t, n); c.lugares[em].reserva[t] -= n; if (x && !x.via && x.em === em && (quantos(x.esq, t) || x.esq.length < esquadroes(c, x))) somar(x.esq, t, n); else somar(c.lugares[em].guarn, t, n); return true; }
  /* ---------- Leis ----------
     Cada questão tem duas respostas, e só uma vale. "vale" pesa todos os dias; "ef" acontece uma vez; "acao" é a habilidade que a lei libera.
     L(c, 'chave') soma o que as leis em vigor, e o rumo que elas formam, dão àquela chave. Todo efeito de lei passa por aqui. */
  const QUESTOES = F.QUESTOES || [], VIAS = F.VIAS || {}, QLEI = {}; QUESTOES.forEach(q => q.leis.forEach(l => { QLEI[l] = q; }));
  function rivalLei(id) { const q = QLEI[id]; return q ? q.leis.find(l => l !== id) : null; }
  const ativa = (c,id) => !!c.leis[id] && !c.crises?.[id];
  const grauAtivo = (n,v,g) => n[v]>=g.n && (g.n<6 || n[v]-n[v==='voz'?'ferro':'voz'] >= (g.n===6?3:6));
  function apoio(c,id) {
    const q=QLEI[id];
    return QUESTOES.filter(z=>z.area===q.area&&!z.maior).every(z=>z.leis.some(l=>ativa(c,l)))
      && Object.keys(c.leis).filter(l=>l!==id && ativa(c,l) && LEIS[l].via===LEIS[id].via).length>=q.rumo;
  }
  function revisar(c) {
    if(c.fim)return;
    c.crises ||= {};
    for(const id in c.crises) if(!c.leis[id]) delete c.crises[id];
    for(const id in c.leis) if(QLEI[id]?.maior){
      const prazo=c.crises[id];
      if(prazo && prazo<=c.dia)continue;
      if(!apoio(c,id) && !prazo){
        c.crises[id]=c.dia+5;
        anotar(c,LEIS[id].nome+' perdeu apoio. Há cinco dias para recuperá-lo.');
      } else if(prazo && apoio(c,id)) delete c.crises[id];
    }
  }
  function demanda(c,k) {
    const l=c.lugares[k];
    return (l.pop||0)/G.civisPorRacao + homens(l.guarn)/20 + noLugar(c,k).reduce((t,x)=>t+homens(x.esq)/10,0);
  }
  function referencias(c){
    for(const k of IDS)c.lugares[k].baseRacao ??= demanda(c,k)||1;
  }
  const gastoLocal=(c,k)=>Math.max(.25,demanda(c,k)/(c.lugares[k].baseRacao||1))*consumo(c);
  const autonomia=(c,k)=>Math.floor(10*(c.lugares[k].deposito||0)/gastoLocal(c,k)+.5)/10;
  function viasDe(c) { const r = {}; for (const v in VIAS) r[v] = 0; for (const l in c.leis) { if(!ativa(c,l))continue; const v = LEIS[l] && LEIS[l].via; if (v) r[v]++; } return r; }
  const grausDe = (c, v, n) => VIAS[v].graus.filter(g => grauAtivo({...viasDe(c),[v]:n??viasDe(c)[v]},v,g));
  function L(c, k) { if(k==="consumo")return Math.round((consumo(c)-1)*10000)/100; let t = 0; for (const l in c.leis) { if(!ativa(c,l))continue; const v = LEIS[l] && LEIS[l].vale; if (v && v[k]) t += v[k]; } const n = viasDe(c); for (const v in VIAS) for (const g of VIAS[v].graus) if (grauAtivo(n,v,g) && g.vale[k]) t += g.vale[k]; return t; }
  const consumo = c => { let t = 1; for (const l in c.leis) { if(!ativa(c,l))continue; const v = LEIS[l] && LEIS[l].vale; if (v && v.consumo) t *= 1 + v.consumo / 100; } return Math.max(.5,t); };
  /* Como cada efeito se escreve. [ícone, texto, é bom?] */
  const br = n => String(Math.round(Math.abs(n) * 100) / 100).replace('.', ','), sg = n => (n > 0 ? '+' : '−') + br(n), EFEITOS_LEI = {
    consumo: v => ['comida', `${sg(v)}% de consumo de comida`, v < 0], comidaDia: v => ['comida', `${sg(v)} de Comida por dia`, v > 0], ouroDia: v => ['ouro', `${sg(v)} de Ouro por dia`, v > 0], materialDia: v => ['materiais', `${sg(v)} de Material por dia`, v > 0], remedioDia: v => ['hospital', `${sg(v)} de Remédio por dia`, v > 0],
    cidadeOuro: v => ['ouro', `${sg(v)}% de Ouro das cidades`, v > 0], soldo: v => ['ouro', `${sg(v)}% no soldo da tropa`, v < 0], esperancaDia: v => ['luz-sagrada', `${sg(v)} de Esperança por dia`, v > 0], insatisfDia: v => ['chefe', `${sg(v)} de Insatisfação por dia`, v < 0], legitDia: v => ['coroa', `${sg(v)} de Legitimidade por dia`, v > 0],
    obra: v => ['oficina', `obras ${br(v)}% mais ${v < 0 ? 'rápidas' : 'lentas'}`, v < 0], custoObra: v => ['materiais', `obras gastam ${br(v)}% ${v < 0 ? 'menos' : 'mais'} Material`, v < 0], milicia: v => ['defesa', `${sg(v)}% de milícia nas muralhas`, v > 0], recrutas: v => ['recrutas', `${sg(v)}% de recrutas`, v > 0], moral: v => ['moral', `${sg(v)} de moral de combate`, v > 0], moralDia: v => ['moral', `${sg(v)} de moral dos exércitos por dia`, v > 0],
    marcha: v => ['bota', `${sg(v)} de marcha por dia`, v > 0], provisoes: v => ['suprimentos', `${sg(v)} dias de provisões por exército`, v > 0], cura: v => ['hospital', `${sg(v)}% de feridos recuperados`, v > 0], civis: v => ['vila', `${sg(v)}% de moradores perdidos em ataques`, v < 0], folga: v => ['chefe', `o povo aguenta ${br(v)} a mais de Insatisfação`, v > 0], piso: v => ['luz-sagrada', `a Esperança não cai abaixo de ${br(v)}`, true], espera: v => ['calendario', `leis ${br(v)} dia ${v < 0 ? 'mais cedo' : 'mais tarde'}`, v < 0]
  };
  const fichasVale = o => Object.keys(o || {}).map(k => { if (!EFEITOS_LEI[k]) throw new Error(`Efeito de lei desconhecido: ${k}`); const [icone, t, bom] = EFEITOS_LEI[k](o[k]); return { icone, t, tom: bom ? 'ganho' : 'perda' }; });
  const limpa = l => l.filter(e => e.t !== 'volta mais adiante');
  /* Reassinar uma lei cobra o preço de novo, mas não repete o ganho */
  const efDaLei = (c, id) => { const e = LEIS[id].ef || {}; if (!c.marcas['lei:' + id]) return e; const r = {}; for (const k of ['ouro','material','comida','remedio','arcano','esperanca','legit','moralTodos']) if(e[k]<0)r[k]=e[k];
    if(e.insatisf>0)r.insatisf=e.insatisf;
    if(e.casa)r.casa=Object.fromEntries(Object.entries(e.casa).filter(([,v])=>v<0)); return r; };
  const fichasLei = (c, id) => ({ agora: limpa(fichasDe(c, efDaLei(c, id), {}, null)), sempre: fichasVale(LEIS[id].vale), acao: LEIS[id].acao ? limpa(fichasDe(c, LEIS[id].acao.ef, {}, null)) : null });
  const fichasVia = g => fichasVale(g.vale), fichasAcao = (c, id,k='arabel') => limpa(fichasDe(c, efeitoAcao(c,id,k), {}, null));
  /* Quanto muda por dia, na situação de hoje, se esta lei valer no lugar da rival */
  function previsaoLei(c, id) { const l = Object.assign({}, c.leis, { [id]: c.dia }); delete l[rivalLei(id)]; const som = d => { const e = economia(d); return { ouro: e.ouro + e.soldo, material: e.material, comida: e.comida + e.boca + e.civis, remedio: e.remedio }; }, a = som(c), b = som(Object.assign({}, c, { leis: l })), r = {}; for (const k in a) { const n = Math.round((b[k] - a[k]) * 100) / 100; if (n) r[k] = n; } return r; }
  /* A Legitimidade diz quanto tempo o papel leva para ser aceito */
  const esperaLei = c => Math.max(1, G.entreLeis + (c.legit >= 65 ? -1 : c.legit < 40 ? 2 : 0) + L(c, 'espera'));
  const decidida = (c, q) => q.leis.some(l => c.leis[l] || c.marcas['lei:' + l]);
  function motivoLei(c, id, extraordinaria=false) {
    if(c.fim)return 'A campanha terminou.';
    const l = LEIS[id], n = d => `${d} ${d > 1 ? 'dias' : 'dia'}`; if (!l) return 'Lei desconhecida.'; if (c.leis[id] && !(c.crises?.[id]<=c.dia)) return 'Já está em vigor.'; if (!vale(c, F.COMECO.leis)) return 'A Coroa ainda não autorizou leis de emergência.';
    const q = QLEI[id], i = QUESTOES.filter(z => z.area === q.area), antes = i[i.indexOf(q) - 1], r = rivalLei(id); if (q.ato && c.ato < q.ato) return `Só a partir do Ato ${['', 'I', 'II', 'III', 'IV', 'V'][q.ato]}.`; if (!extraordinaria && !q.maior && antes && !decidida(c, antes) && !decidida(c, q)) return `Antes, decida “${antes.nome}”.`;
    if (q.maior) { const f = i.filter(z => z !== q && !z.leis.some(l=>ativa(c,l))); if (f.length) return `Lei Maior. Falta decidir ${f.length === 1 ? 'uma questão' : f.length + ' questões'} desta linha.`; const v = l.via, t = viasDe(c)[v]; if (t < q.rumo) return `Lei Maior. Pede ${q.rumo} leis de ${VIAS[v].nome} em vigor; há ${t}.`; }
    if (!extraordinaria && c.dia < (c.proxLei || 0)) return `Próxima lei em ${n(c.proxLei - c.dia)}.`; if (c.leis[r] && c.dia - c.leis[r] < G.revogar) return `${LEIS[r].nome} precisa valer mais ${n(G.revogar - (c.dia - c.leis[r]))} antes de ser trocada.`;
    const p = custos({ ef: efDaLei(c, id) }); for (const k in p) if (k !== 'dias' && c[k] < p[k]) return `Falta ${F.RECURSOS[k].nome.toLowerCase()}.`; return null;
  }
  function conferirVias(c) { const n = viasDe(c); for (const v in VIAS) for (const g of VIAS[v].graus) if (grauAtivo(n,v,g) && !c.marcas[`via-${v}-${g.n}`]) { c.marcas[`via-${v}-${g.n}`] = c.dia; anotar(c, `${VIAS[v].nome}: ${g.nome}.`); } }
  function decretar(c, id, extraordinaria=false) {
    if (motivoLei(c, id, extraordinaria)) return false; const r = rivalLei(id), ef = efDaLei(c, id), trocou = !!c.leis[r]; if (trocou) { delete c.leis[r]; c.legit = lim(c.legit - G.trocaLei, 0, 100); }
    aplicar(c, ef, {}, []); if (DIP) DIP.assinou(c, id); c.leis[id] = c.dia; if(c.crises)delete c.crises[id]; revisar(c); c.proxLei = c.dia + esperaLei(c); c.marcas['lei:' + id] = c.marcas['lei:' + id] || c.dia; conferirVias(c); anotar(c, `Lei: ${LEIS[id].nome}${trocou ? `, no lugar de ${LEIS[r].nome}` : ''}.`); return true;
  }
  /* Revogar volta ao costume. Custa Legitimidade: quem muda de ideia ouve perguntas */
  function revogar(c, id) { if (c.fim || !c.leis[id] || c.dia - c.leis[id] < G.revogar) return false; delete c.leis[id]; revisar(c); c.legit = lim(c.legit - G.trocaLei, 0, 100); anotar(c, `Lei revogada: ${LEIS[id].nome}.`); return true; }
  /* A pena está pronta: passou o prazo e há alguma questão aberta que se pode responder hoje */
  const leiPronta = c => !c.fim && vale(c, F.COMECO.leis) && c.dia >= (c.proxLei || 0) && QUESTOES.some(q => !q.leis.some(l => c.leis[l]) && q.leis.some(l => !motivoLei(c, l)));
  function reservasLei(c,k){
    const l=c.lugares[k], pop=l.pop||0;
    return l.fundosLei || { comida:Math.floor(pop/20),ouro:Math.floor(pop/20),material:Math.floor(pop/30),remedio:Math.floor(pop/200),aptos:Math.floor(pop/50) };
  }
  function efeitoAcao(c,id,k){
    const ef={...LEIS[id].acao.ef};
    if(id==='intendencia')ef.comida=Math.min(ef.comida,reservasLei(c,k).comida);
    return ef;
  }
  function motivoAcaoLei(c, id, k='arabel') { const a = LEIS[id] && LEIS[id].acao; if (!a) return 'Esta lei não libera habilidade.'; if (!ativa(c,id)) return 'A lei não está em vigor.'; if (c.fim) return 'A campanha terminou.'; const u = (c.usoLei || {})[id], f = u ? a.espera - (c.dia - u) : 0; if (f > 0) return `De novo em ${f} ${f > 1 ? 'dias' : 'dia'}.`; if (a.ef.obrasDias && !IDS.some(k => c.lugares[k].dono === 0 && c.lugares[k].fila.some(z => z.dias > 1))) return 'Nenhuma obra em curso.'; const local=c.lugares[k];
    if(!local || local.dono!==0 || !local.pop || local.evacuados)return 'Escolha uma cidade aliada habitada.';
    if(local.cerco || !ligados(c).has(k))return 'O acesso à cidade está bloqueado.';
    if(a.ef.obrasDias&&!local.fila.some(z=>z.dias>1))return 'Nenhuma obra em curso nesta cidade.';
    const fundos=reservasLei(c,k);
    for(const r of ['comida','ouro','material','remedio'])if(a.ef[r]>0 && fundos[r]<(id==='intendencia'?1:a.ef[r]))return 'Reserva local insuficiente.';
    if(a.ef.tropas && fundos.aptos<Object.values(a.ef.tropas).reduce((t,n)=>t+n,0))return 'Faltam recrutas aptos.';
    const p = custos(a); for (const k in p) if (k !== 'dias' && c[k] < p[k]) return `Falta ${F.RECURSOS[k].nome.toLowerCase()}.`; return null; }
  function usarLei(c, id, ev,k='arabel') {
    if (motivoAcaoLei(c, id,k)) return false;
    const ef=efeitoAcao(c,id,k), l=c.lugares[k], fundos=l.fundosLei=reservasLei(c,k);
    for(const r of ['comida','ouro','material','remedio'])if(ef[r]>0)fundos[r]-=ef[r];
    if(ef.tropas)fundos.aptos-=Object.values(ef.tropas).reduce((t,n)=>t+n,0);
    if(id==='regencia')c.adiantamento=(c.adiantamento||0)+ef.ouro;
    aplicar(c, ef, {em:k,local:true}, ev || []); (c.usoLei = c.usoLei || {})[id] = c.dia; anotar(c, `${LEIS[id].nome}: ${LEIS[id].acao.nome} em ${LUG[k].nome}.`); return true; }

  /* ---------- O dia ---------- */
  const DEZENA = 10;
  /* Uma fonte para de mandar enquanto o lugar estiver tomado, cercado ou com coluna inimiga na porta */
  const fonteViva = (c, f) => c.lugares[f.em].dono !== 1 && !c.lugares[f.em].cerco && !colunasEm(c, f.em).length;
  const fonteFalta = (c, f) => f.cada - (c.dia - f.desde) % f.cada;
  function diaDasFontes(c, ev) {
    c.fontes = (c.fontes || []).filter(f => !(f.tropa && U[f.tropa].companhia && c.marcas['perdeu:' + f.tropa])); // companhia que acabou não volta por fonte nenhuma
    for (const f of c.fontes || []) if (f.tropa && c.dia > f.desde && (c.dia - f.desde) % f.cada === 0 && fonteViva(c, f)) { const l = c.lugares[f.em].dono === 0 ? f.em : baseViva(c); if (!l) continue; somar(c.lugares[l].guarn, f.tropa, f.n); anotar(c, `${f.nome}: ${f.n} ${U[f.tropa].nome} chegaram a ${LUG[l].nome}.`, l); ev.push({ t: 'fonte', id: f.id, em: l }); }
    for (const t in U) if (U[t].companhia && c.marcas['tem:' + t] && !c.marcas['perdeu:' + t] && !tropaTotal(c, t)) { c.marcas['perdeu:' + t] = c.dia; anotar(c, U[t].adeus || `${U[t].nome}: ninguém voltou.`); ev.push({ t: 'perdeu', id: t }); }
  }
  /* O povo cansado: a partir de 30 vêm menos recrutas, de 45 as obras param um dia em três, de 60 as cidades rendem menos */
  const cansaco = c => { const n = c.insatisf - L(c, 'folga'); return n >= 60 ? 3 : n >= 45 ? 2 : n >= 30 ? 1 : 0; };
  function vender(c, n) { n = n || 40; if (c.material < n || !temObra(c, 'mercado')) return false; c.material -= n; c.ouro += Math.round(n / 4); return true; }
  function economia(c) { // por dia
    const li = ligados(c), r = { ouro: 0, material: 0, comida: 0, remedio: 0, arcano: 0 }; for (const k of li) { const l = c.lugares[k], p = LUG[k]; if (l.dono !== 0) continue; for (const q in p.renda || {}) r[q] += p.renda[q] * (q === 'ouro' && G.bases.includes(k) ? (cansaco(c) > 2 ? .7 : 1) * (1 + L(c, 'cidadeOuro') / 100) : 1); const v = new Set(); l.obras.forEach(o => { if (o && !o.dano && !v.has(o.id)) { v.add(o.id); const m = OB[o.id]; for (const q in m.renda || {}) r[q] += m.renda[q] * fator(o); r.ouro -= m.custo || 0; } }); }
    for (const f of c.fontes || []) if (fonteViva(c, f)) for (const q in f.renda || {}) r[q] += f.renda[q];
    for (const q of ['material', 'comida', 'remedio']) r[q] += L(c, q + 'Dia');
    r.ouro *= c.casas.mercadores === undefined ? 1 : .8 + c.casas.mercadores / 250; const n = c.exercitos.reduce((t, x) => t + homens(x.esq), 0), g = IDS.reduce((t, k) => t + (c.lugares[k].dono === 0 ? homens(c.lugares[k].guarn) : 0), 0), gl = IDS.reduce((t, k) => t + (c.lugares[k].dono === 0 && li.has(k) ? homens(c.lugares[k].guarn) : 0), 0); r.ouro += L(c, 'ouroDia') + (DIP && DIP.bonus(c, 'caravanas') ? 5 : 0); r.parcela=Math.min(c.adiantamento||0,Math.max(0,r.ouro),10); r.ouro-=r.parcela; const corte = consumo(c); r.soldo = -(n + g * .5) / 5 / DEZENA * (1 + L(c, 'soldo') / 100); r.boca = -(c.exercitos.filter(x=>!x.via&&li.has(x.em)&&!c.lugares[x.em].cerco).reduce((t,x)=>t+homens(x.esq)*(1-(modsBase(c,x.general).consumo||0)/100),0) / 10 + gl / 20) * corte; r.guarda = -gl / 20 * corte; r.civis = -G.bases.reduce((t, b) => t + (c.lugares[b].dono === 0 && !c.lugares[b].cerco && c.ato >= 3 ? c.lugares[b].pop / G.civisPorRacao : 0), 0) * corte; return r;
  }
  /* Promessa feita à cidade se mede dentro da cidade. Com Arabel cercada, a comida do resto do reino não conta: vale a reserva de cerco */
  const NA_CIDADE = ['pao', 'teto'], NOME_PROMESSA = { pao: 'Pão para Arabel', teto: 'Teto em Arabel' };
  function estadoPromessa(c, p) {
    const a = c.lugares.arabel, falta = Math.max(0, p.ate - c.dia);
    if (NA_CIDADE.includes(p.id) && a.dono !== 0) return { vai: false, perdida: true, falta, texto: 'Arabel não é mais nossa.' };
    if (p.id === 'pao') {
      if (a.cerco) return a.deposito >= gastoLocal(c,'arabel') ? { vai: true, falta, texto: `Arabel está cercada. A reserva dá para ${br(autonomia(c,'arabel'))} dias.` } : { vai: false, perdida: true, falta, texto: 'Arabel está cercada e a reserva acabou. O que há fora dos muros não chega.' };
      return { vai: c.comida >= 200, falta, texto: `Guardados: ${Math.floor(c.comida)} de comida. No último dia, são precisos 200.` };
    }
    if (p.id === 'teto') { const ok = !!c.leis.abrigos || a.obras.some(o => o && o.id === 'abrigo' && !o.dano); return { vai: ok, falta, texto: ok ? 'Há teto para as famílias. Basta manter Arabel até o prazo.' : 'Falta um abrigo de pé em Arabel, ou a lei Abrigos Públicos.' }; }
    return { vai: !!p.cumpre && vale(c, p.cumpre), falta, texto: '' };
  }
  const promessas = c => c.promessas.map(p => Object.assign({ id: p.id, nome: NOME_PROMESSA[p.id] || 'Palavra dada' }, estadoPromessa(c, p)));
  function diaDeCasa(c, ev) {
    revisar(c);
    const e = economia(c), saldo=c.ouro+e.ouro+e.soldo-(c.atrasados||0);
    c.adiantamento=(c.adiantamento||0)-e.parcela; c.atrasados=Math.max(0,-saldo); c.ouro=Math.max(0,saldo);
    if(c.atrasados)c.marcas['soldo-atrasado']=c.dia;
    if(c.atrasados)c.exercitos.forEach(x=>x.moral=Math.max(0,x.moral-1)); c.material += e.material; c.remedio += e.remedio; c.arcano = Math.min(60, c.arcano + e.arcano); const li = ligados(c); c.comida += e.comida + e.civis + e.guarda;
    if (c.comida < 0) { c.comida = 0; c.fome = (c.fome || 0) + 1; if (c.ato >= 3) { c.esperanca = lim(c.esperanca - 2, 0, 100); c.insatisf = lim(c.insatisf + 3, 0, 100); if (c.fome % 3 === 0) G.bases.filter(b => !c.lugares[b].cerco && !c.lugares[b].dono).forEach(b => perderCivis(c, b, 1)); } if (c.fome === 1) ev.push({ t: 'fome' }); } else c.fome = 0;
    for (const x of c.exercitos.slice()) {
      const n = homens(x.esq) / 10 * consumo(c) * (1 - (modsBase(c, x.general).consumo || 0) / 100), aqui = !x.via && li.has(x.em) && c.lugares[x.em].dono === 0; if (x.preso > 0) x.preso--; if (x.forcada > 0) { x.forcada--; x.fadiga = lim(x.fadiga + 10, 0, 100); } const piso = modsBase(c, x.general).pisoMoral || 0; if (x.moral < piso) x.moral = piso;
      if (!x.via && c.lugares[x.em].cerco) { /* a reserva local alimenta a tropa */ } else if (aqui && c.comida >= n) { const q = Math.min(G.provisoes + (modsBase(c, x.general).provisoes || 0) + L(c, 'provisoes') - x.prov, 3); c.comida = Math.max(0, c.comida - n * (1 + Math.max(0, q))); x.prov += Math.max(0, q); x.fome = 0; } else if (x.prov >= 1) { x.prov--; x.fome = 0; } else { x.fome = (x.fome || 0) + 1; x.fadiga = lim(x.fadiga + 10, 0, 100); if (x.fome === 1) ev.push({ t: 'semProvisao', ex: x.id }); if (x.fome > 3) { x.moral = lim(x.moral - cai(c, x, 8), 0, 100); if (x.moral < 20) x.esq.forEach(z => { const d = Math.floor(z[1] * .06); z[1] -= d; c.est.baixas += d; }); } }
      if (!x.via && !x.rota.length) { x.fadiga = lim(x.fadiga - (c.lugares[x.em].dono === 0 ? 10 : 5), 0, 100); if (aqui && x.moral < 60) x.moral++; const g = c.generais[x.general]; if (c.dia % 2 === 0) g.vigor = Math.min(vigorMax(c, x.general), g.vigor + 2); } const g = c.generais[x.general]; g.vigor = Math.min(vigorMax(c, x.general), g.vigor + .5);
    }
    for (const g in c.generais) if (c.generais[g].ferido > 0 && !--c.generais[g].ferido) ev.push({ t: 'curado', general: g });
    const dez = c.dia % DEZENA === 0; for (const k of IDS) { const l = c.lugares[k]; if (l.dono !== 0) continue;
      if (LUG[k].muro && !l.cerco && li.has(k) && l.gere) {
        const limite = LUG[k].grade === 9 ? 10 : 6;
        if ((l.deposito || 0) < limite && c.material >= 13 && c.comida >= 45) {
          l.deposito = Math.min(limite,(l.deposito || 0) + 1);
          c.material -= 3;
          c.comida -= 5;
        }
      }
      if (l.cerco) { cercoDoDia(c, k, ev); continue; }
      if (!(cansaco(c) > 1 && c.dia % 3 === 0)) l.fila.forEach(z => { z.dias--; }); l.fila.filter(z => z.dias <= 0).forEach(z => { z.slots.forEach(i => { l.obras[i] = z.sobe ? { id: z.id, nivel: z.sobe } : { id: z.id }; }); if (OB[z.id].muro) l.muro += OB[z.id].muro * (z.sobe ? .5 : 1); if (z.sobe) subiu(c, z.id, z.sobe, ev); c.est.obras++; c.marcas['obra:' + z.id] = c.marcas['obra:' + z.id] || c.dia; ev.push({ t: 'obra', em: k, id: z.id }); anotar(c, z.sobe ? `${OB[z.id].nome} de nível ${z.sobe} em ${LUG[k].nome}.` : `${OB[z.id].nome} pronta em ${LUG[k].nome}.`, k); }); l.fila = l.fila.filter(z => z.dias > 0);
      const m = muroMax(c, k); if (l.muro < m) { if (c.material >= 1) { c.material--; l.muro = Math.min(m, l.muro + (presente(c, k, 'reparo') ? 3 : 2)); } }
      if (dez) { const r = recrutas(c, k), f = (.7 + c.esperanca / 160) * (1 + L(c, 'recrutas') / 100) * (dif(c).recrutas || 1) * (cansaco(c) ? .8 : 1); const mm = 1 + presente(c, k, 'milicianos') / 100; for (const t in r) { const v = r[t] * f * (t === hoje(c, 'mil') ? mm : 1); l.reserva[t] = Math.min(Math.ceil(v * 2), (l.reserva[t] || 0) + Math.round(v)); } } }
    if (dez) { ev.push({ t: 'leva' }); }
    for (const q of ['esperanca', 'insatisf', 'legit']) { const v = L(c, q + 'Dia'); if (v) c[q] = lim(c[q] + v, 0, 100); } if (c.esperanca < L(c, 'piso')) c.esperanca = L(c, 'piso'); const md = L(c, 'moralDia'); if (md) c.exercitos.forEach(x => { x.moral = lim(x.moral + (md > 0 && x.moral >= 80 ? 0 : md), 0, 100); });
    c.esperanca = lim(c.esperanca + (c.esperanca < 45 ? .15 : c.esperanca > 75 ? -.3 : c.esperanca > 60 ? -.1 : 0), 0, 100); c.insatisf = lim(c.insatisf + (c.insatisf > 25 ? -.25 : 0), 0, 100);
    c.promessas = c.promessas.filter(p => {
      const e = estadoPromessa(c, p), venceu = c.dia >= p.ate, ok = NA_CIDADE.includes(p.id) ? venceu && e.vai : e.vai, falhou = e.perdida || venceu;
      if (!ok && !falhou) return true;
      aplicar(c, (ok ? p.sim : p.nao) || {}, {}, ev); c.marcas[(ok ? 'cumpriu:' : 'quebrou:') + p.id] = c.dia; if (NOME_PROMESSA[p.id]) anotar(c, `${NOME_PROMESSA[p.id]}: ${ok ? 'promessa cumprida' : 'promessa quebrada'}. ${e.texto}`, 'arabel'); ev.push({ t: 'promessa', id: p.id, ok }); return false;
    });
  }
  function cercoDoDia(c, k, ev) {
    const l = c.lugares[k], q = c.colunas.find(z => z.id === l.cerco.coluna); if (!q || q.via || q.em !== k) { l.cerco = null; return; } l.cerco.dias++; l.muro -= Math.min(G.cercoMax, G.cercoBase + valorDe(q.esq) / G.cercoValor) * (1 - presente(c, k, 'muroDia') / 100); const gasto=gastoLocal(c,k), abastecida=l.deposito>=gasto;
    l.deposito=Math.max(0,(l.deposito||0)-gasto);
    l.fomeLocal=abastecida?0:(l.fomeLocal||0)+1;
    for(const x of noLugar(c,k)){
      x.fome=l.fomeLocal;
      if(!abastecida)x.moral=Math.max(0,x.moral-4);
    }
    if (abastecida) {

      if (noLugar(c, k).length + homens(l.guarn) > 0) l.muro += 1.5;
    }
    if (!abastecida && l.fomeLocal % 4 === 0) perderCivis(c, k, 1); if (l.muro > 0) return; l.muro = 0; const X = noLugar(c, k); if (X.length || homens(l.guarn) + milicia(c, k) > 0) { if (X.length || G.bases.includes(k)) batalha(c, { tipo: 'muralha', em: k, coluna: q.id, ex: X.map(x => x.id) }, ev); else guarnicaoLuta(c, k, q, ev); } else cair(c, k, q, ev);
  }
  function diaDosExercitos(c, ev) {
    for (const x of c.exercitos.slice()) {
      if (x.preso > 0 || (!x.via && !x.rota.length)) continue; if (!x.via && c.lugares[x.em].cerco) { x.rota = []; continue; } let p = passo(c, x); x.fadiga = lim(x.fadiga + 4, 0, 100);
      while (p > 0) {
        if (!x.via) { if (!x.rota.length) break; const k = x.rota.shift(); x.via = { de: x.em, para: k, feito: 0, custo: custoDe(c, x.em, k, x) }; } const falta = x.via.custo - x.via.feito;
        const q = c.colunas.find(y => y.via && chave(y.via.de, y.via.para) === chave(x.via.de, x.via.para) && ((y.via.de !== x.via.de && y.via.feito + x.via.feito + p >= x.via.custo) || (y.via.de === x.via.de && y.via.feito > x.via.feito && x.via.feito + p >= y.via.feito)));
        if (q) { batalha(c, { tipo: 'campo', em: x.via.feito > falta ? x.via.para : x.via.de, coluna: q.id, ex: [x.id], estrada: true }, ev); break; }
        if (falta > p) { x.via.feito += p; break; } p -= falta; x.em = x.via.para; x.via = null; if (chega(c, x, ev)) break;
      }
    }
  }
  function chega(c, x, ev) { // true: a marcha para aqui
    const k = x.em, l = c.lugares[k], q = colunasEm(c, k)[0]; delete x.grodd; c.marcas['esteve:' + k] = c.marcas['esteve:' + k] || c.dia; if (q) { batalha(c, { tipo: 'campo', em: k, coluna: q.id, ex: noLugar(c, k).map(y => y.id) }, ev); x.rota = []; return true; }
    if (l.dono === 1) { x.rota = []; if (!homens(l.guarn)) { libertar(c, k, ev); encontrar(c, x, ev); return true; } batalha(c, { tipo: 'assalto', em: k, ex: noLugar(c, k).map(y => y.id) }, ev); return true; }
    if (!x.rota.length) ev.push({ t: 'chegou', ex: x.id, em: k }); const n = c.fila.length; if (!x.rota.length || Object.keys(c.abertas).some(i => c.abertas[i].em.includes(k) && CARTAS[i].passa)) encontrar(c, x, ev); return c.fila.length > n;
  }
  /* Meses entre as campanhas: as obras acabam, os feridos voltam, a tropa descansa e os cercos se desfazem. O inimigo também se refaz */
  function invernar(c, dias) {
    for (const k of IDS) { const l = c.lugares[k]; l.fila.forEach(z => { z.dias = Math.min(z.dias, 1); }); if (l.cerco) { c.colunas = c.colunas.filter(q => q.id !== l.cerco.coluna); l.cerco = null; anotar(c, `O cerco de ${LUG[k].nome} foi levantado com o mau tempo.`, k); } }
    for (const g in c.generais) if (c.generais[g].ferido > 0) c.generais[g].ferido = 1; c.exercitos.forEach(x => { x.fadiga = 0; x.preso = 0; x.fome = 0; x.prov = Math.max(x.prov, G.provisoes); });
    c.batalhas = c.batalhas.filter(b => !b.coluna || c.colunas.some(q => q.id === b.coluna)); for (const f in c.frentes) if (c.frentes[f].ativa && !c.frentes[f].fechada) c.frentes[f].pressao = lim(c.frentes[f].pressao + 20, 0, 95);
  }
  function virarAto(c, n, ev) { const A = F.ATOS[n - 1], antes = c.salto; c.ato = n; c.diaAto = 1; if (A.inicio) {
      const dias = Math.max(0, (A.inicio || 0) - c.dia - c.salto);
      c.salto += dias;
      if (dias) anotar(c, 'Passaram-se ' + dias + ' dias entre as campanhas.');
      if (dias) invernar(c, dias);
    } c.marcas['ato' + n] = c.dia; ev.push({ t: 'ato', n }); anotar(c, `Ato ${n}: ${A.nome}.`);
    /* Pedido com prazo continua valendo no ato seguinte. Só se perde quando passam meses, e aí o jogador fica sabendo */
    const salto = A.inicio && c.salto > antes, perdidos = []; for (const id in c.abertas) { const a = c.abertas[id], k = CARTAS[id]; if (vale(c, { ato: k.atos || lista((k.quando || {}).ato || n) }) || (!salto && a.ate !== null)) continue; delete c.abertas[id]; c.vistas[id] = c.dia; fecharMissao(c, id, a.em[0], 'vencida'); if (k.vencida) { const t = variante(c, k.vencida.texto); aplicar(c, k.vencida.ef || {}, { em: a.em[0] }, ev); if (t) { perdidos.push(id); anotar(c, t, a.em[0]); } } c.marcas['tarde:' + id] = c.dia; }
    c.fila.push({ virada: n, dias: salto ? c.salto - antes : 0, perdidos }); if (A.ef) aplicar(c, A.ef, {}, ev); lista(A.entrada).forEach(i => { if (!c.vistas[i]) { c.vistas[i] = c.dia; c.fila.push({ carta: i }); } }); }
  function conferirAto(c, ev) { const A = F.ATOS[c.ato]; if (!A || c.fim || c.diaAto < (atoDe(c).minimo || 1)) return; if (vale(c, A.quando) || c.diaAto >= atoDe(c).maximo) virarAto(c, c.ato + 1, ev); }
  function conferirFim(c, ev) { if (c.fim) return; if (c.ato===5 && !c.exercitos.length && !emReserva(c).some(g => IDS.some(k => c.lugares[k].dono === 0 && homens(c.lugares[k].guarn) > 9))) { c.fim = { rota: 'perdida', dia: c.dia }; c.fim.epilogo=epilogo(c); ev.push({ t: 'fim' }); } /* resta o nome de quem comandou */ else if (c.ato === F.ATOS.length && c.diaAto > atoDe(c).maximo) { c.fim = { rota: 'tempo', dia: c.dia }; c.fim.epilogo=epilogo(c); ev.push({ t: 'fim' }); } }
  function avancarDia(c) {
    if (c.fim||pendencia(c)) return null; const ev = []; c.dia++; c.diaAto++; diaDosExercitos(c, ev); diaInimigo(c, ev); diaDeCasa(c, ev); campanhasDoDia(c,ev); if (DIP) DIP.dia(c, ev); diaDasFontes(c, ev); vencer(c, ev); conferirAto(c, ev); marchaDoDia(c, ev); if (!c.fim) abrirCartas(c, ev); c.exercitos.forEach(x => encontrar(c, x, ev)); conferirFim(c, ev); return ev;
  }
  /* Isto pede decisão e interrompe o avanço de vários dias */
  const PARA = ['batalha', 'carta', 'cerco', 'caiu', 'chegou', 'avistada', 'missao', 'obra', 'fome', 'semProvisao', 'ato', 'general', 'fim', 'pressao', 'companhia', 'perdeu'];
  function avancar(c, max) { const r = []; for (let i = 0; i < (max || 10); i++) { const ev = avancarDia(c); if (!ev) break; r.push(ev); if (pendencia(c) || ev.some(e => PARA.includes(e.t))) break; } return r; }
  function pendencia(c) { if(!c.fim)filtrar(c); return c.fim ? 'fim' : c.batalhas.length && c.batalhas[0].tipo === 'carta' && !(c.fila[0] && c.fila[0].lida) ? 'batalha' /* a luta que a carta abriu vem antes da próxima carta */ : c.fila.length ? 'carta' : c.batalhas.length ? 'batalha' : !(c.dia < (c.adiaNivel || 0)) && melhoriaPendente(c) ? 'nivel' : null; }
  /* "Agora não": a escolha de nível volta a aparecer daqui a dias, ou quando o jogador pedir na ficha */
  const adiarNivel = (c, dias) => { c.adiaNivel = dias ? c.dia + dias : 0; };

  /* ---------- Calendário ---------- */
  function dataDe(c, dia) { const K = F.CALENDARIO; let d = (dia === undefined ? c.dia + c.salto : dia) - 1 + K.comeco, a = K.ano; const n = K.meses.length * 30; a += Math.floor(d / n); d = ((d % n) + n) % n; const m = Math.floor(d / 30); return { dia: d % 30 + 1, mes: m, ano: a, texto: `${d % 30 + 1} de ${K.meses[m].nome}, ${a}` }; }
  const inverno = c => F.CALENDARIO.inverno.includes(dataDe(c).mes);

  /* ---------- Fim ---------- */
  function memoria(c) {
    const a = c.lugares.arabel, rota = c.fim && c.fim.rota;
    const cidade = rota === 'retirada' && a.dono !== 1 ? 'Os últimos vigias de Arabel deixaram os portões encostados e levaram as chaves. Os nomes deles abrem a lista que Myrmeen leu no conselho.' :
      rota === 'perdida' && a.dono !== 1 ? 'Os portões de Arabel ainda estavam de pé quando a última coluna passou. Já não havia quem os guardasse.' :
      a.dono === 1 ? 'À data do último despacho, Arabel permanecia ocupada. As famílias deixavam os pedidos de busca nos postos da estrada.' :
      a.cerco ? 'Em Arabel, a guarda continuou a distribuir as rações pelas seteiras. O cerco ainda durava.' :
      c.marcas['caiu:arabel'] ? 'De volta a Arabel, os moradores encontraram duas listas de proprietários. A primeira audiência da cidade tratou de uma padaria.' :
      'Arabel conservou seus portões. Os nomes dos vigias que os defenderam foram inscritos na pedra do posto oriental.';
    const n = IDS.reduce((s,k) => s + (c.lugares[k].evacuados || 0), 0);
    return cidade + (n ? ' Os registros da frente dão conta de ' + n + ' pessoas retiradas de suas casas.' : '');
  }
  function fecho(c,p){
    const m=c.marcas,linhas=[];
    if(m['mago-publico'])linhas.push('O relatório de Vangerdahast foi lido em praça pública. Por um tempo, os nobres de Suzail perguntaram em voz alta o que mais o mago real sabia.');
    else if(m['mago-restrito'])linhas.push('O relatório de Vangerdahast ficou no cofre de Tanalasta. Quem pede para lê-lo recebe um formulário e nenhuma resposta.');
    else if(m['mago-salvo'])linhas.push('Vangerdahast entregou a Tanalasta o registro da expedição. Entre as páginas havia pó de ferro das galerias.');
    else if(m['mago-sumiu'])linhas.push('Vangerdahast não tinha voltado quando a guerra terminou. Ninguém o declarou morto. Em Wyvernwatch, a guarda ainda troca a corda do arco a cada lua.');
    if(m.reconstruiu)linhas.push('Os cadernos da reconstrução de Arabel começam com os nomes das famílias que voltaram.');
    const n=Object.keys(m).filter(k=>k.startsWith('venceu-flagelo')).length, viva=!m['op-prisao']&&!m['op-nome']&&!m['op-dragoa'], fugiu=['perdida','retirada'].includes(c.fim&&c.fim.rota);
    /* O que ficou da pergunta do rei no começo do ato V, e da dragoa */
    if(m['lembranca-riacho'])linhas.push('O desenho dos seis degraus ficou guardado com os mapas da campanha.');
    if(m['palavra-irta'])linhas.push('A ata conservou a pergunta das famílias de Grodd. Os nomes das crianças ficaram de fora.');
    if(m['silencio-irta'])linhas.push('Os intérpretes devolveram as folhas em branco. Nenhuma família pôde ser identificada pelo relato.');
    if(F.SEQUOIAS){
      const anel=m['op-nome']?'Antes de partir, Lorelei pediu a Azoun que deixasse a aliança aos pés do memorial. Ao amanhecer havia duas flores brancas junto ao ouro.':
        m['op-prisao']?'Do outro lado do selo, uma garra desenhou um círculo na poeira. Dentro dele, a aliança que Lorelei nunca mais conseguiu colocar no dedo.':
        m['op-dragoa']?'Entre as raízes, os soldados acharam uma aliança. Tanalasta recusou-se a guardá-la com os troféus. Mandou enterrá-la junto de Thatoryl.':
        fugiu?'O último vigia a deixar a mata viu uma asa vermelha cobrir a clareira. Sob ela, algo pequeno brilhou entre as raízes.':
        m['op-paz']?'Na primeira caravana livre de Grodd, um ourives trouxe o desenho de uma aliança. A Senhora queria saber se ele ainda fazia anéis para mãos élficas.':
        m['op-cilada']?'Na manhã seguinte à emboscada, uma aliança queimada apareceu no lugar reservado ao emissário. Ninguém a reclamou.':
        p.id==='tempo'?'Quando o prazo expirou, os batedores encontraram a aliança sobre o mapa da fronteira. Uma ponta de garra havia riscado a linha do reino.':
        p.id==='cinzas'?'Nas aldeias queimadas, sobreviventes penduraram alianças nos galhos. Era a resposta deles à dor de Lorelei.':
        p.id==='renascida'?'Na praça reconstruída, uma criança desenhou a dragoa da torre. Entre as garras pintou um pequeno círculo dourado.':
        p.id==='escudo'?'A sentinela de Arabel viu Nalavara voltar uma última vez à mata. No livro de guarda, ao lado da hora, desenhou uma aliança.':
        'O último relatório da fronteira trazia uma impressão em cera. A aliança de Lorelei ainda cabia no dedo de um elfo.';
      linhas.push(anel);
    }
    if(m['arautos'])linhas.push('Quando os arautos voltaram, a relação de mortos ocupava mais um volume.');
    if(!fugiu&&m['quer-cacada'])linhas.push(viva&&m['dragoa-venceu']?'Você disse ao rei que faltava ela. Desta vez, ao contar os cavaleiros que voltaram, Azoun pediu que lessem também os nomes dos que ficaram.':viva?'Você disse ao rei que faltava ela. A guerra acabou por outro caminho, e a cavalaria de Azoun voltou das sequoias sem ter tirado as lanças da sela.':'Você disse ao rei que faltava ela. Na volta, Azoun quis cavalgar ao seu lado e não falou até Arabel.');
    if(!fugiu&&m['quer-legioes'])linhas.push(m['op-paz']?'Você disse ao rei que faltava ouvi-los. Osric guardou a ata da primeira conversa junto com o tratado.':m['op-cilada']?'Você disse ao rei que faltava ouvi-los. Azoun nunca mais lhe perguntou o que tinha ouvido.':'Você disse ao rei que faltava ouvi-los. A cadeira do emissário ficou vazia na sala do conselho até o fim.');
    if(!fugiu&&m['quer-cidade'])linhas.push(c.lugares.arabel.dono===1?'Você disse ao rei que faltava Arabel. Continuou faltando.':'Você disse ao rei que faltava Arabel. Ele passou outra vez a mão na pedra remendada antes de partir para o sul.');
    if(viva&&m['dragoa-venceu'])linhas.push('Nalavara venceu entre as sequoias e não perseguiu ninguém. '+(m['levou-pedra']&&!m['deixou-flores']?'Ficou de guarda junto à cova vazia.':'Continuou deitada em volta da pedra.')+' A estrada nova dá a volta na clareira, e os carroceiros não perguntam por quê.');
    else if(viva&&!fugiu)linhas.push('Nalavara não voltou a descer sobre as cidades. Por alguns anos, quem passava perto das sequoias levava os cavalos pela rédea.');
    if(m['op-nome']&&m.profecia&&n<7)linhas.push((n?'Tanalasta registrou o fim de '+n+(n===1?' flagelo':' flagelos')+' antes daquela noite. Os outros ':'Os flagelos ')+'se desfizeram na noite em que Nalavara ouviu o nome de Lorelei. Era a dor dela que os mantinha de pé.');
    else if(n)linhas.push('Tanalasta registrou o fim de '+n+(n===1?' flagelo.':' flagelos.')+(n<7?' Os que restaram foram caçados por mais um inverno.':' A profecia de Alaundo foi riscada linha por linha.'));
    linhas.push(balancoMilitar(c));
    linhas.push((['escudo','renascida','fronteira'].includes(p.id)?'Crônica do reino':'Desfecho alternativo')+' · Azoun IV sobreviveu à campanha. Em 1372 CV, Garkel pôs fim à dinastia Obarskyr. A vitória da Fendescama em Suzail abriu caminho à coroação de Mephisto Phelles.');
    return '\n\n'+linhas.join('\n\n');
  }
  function memoriaLeis(c){
    const n=viasDe(c), ecos=[];
    if(!Object.keys(c.leis).length&&!c.atrasados&&!c.adiantamento&&!Object.keys(c.marcas).some(k=>k.startsWith('lei:')))return ecos;
    const texto=[n.voz===n.ferro?'As duas correntes terminaram em equilíbrio.':n.voz>n.ferro?'A Voz do Povo reuniu mais votos.':'A Mão de Ferro prevaleceu no conselho.'];
    for(const id in c.leis)if(QLEI[id].maior)texto.push(LEIS[id].nome+(ativa(c,id)?' permaneceu em vigor até o último dia.':' terminou sem sustentação.'));
    if(c.marcas['via-voz-6']&&c.marcas['via-ferro-6'])texto.push('O conselho mudou de rumo durante a guerra.');
    if(c.marcas['soldo-atrasado']&&!c.atrasados)texto.push('A última folha de soldo saiu sem atrasados.');
    if(c.atrasados)texto.push('O tesouro ficou devendo '+br(c.atrasados)+' de ouro à tropa.');
    if(c.adiantamento)texto.push('Faltava restituir '+br(c.adiantamento)+' de ouro em tributos antecipados.');
    if(c.marcas['lei:terras'])texto.push('Os pedidos de terra seguiram para exame da Coroa. Nenhuma escritura mudou de mãos.');
    for(const id in CARTAS)if(CARTAS[id].governo?.maior){
      const o=CARTAS[id].opcoes.find(o=>c.marcas[id+':'+o.id]);
      if(o)texto.push(CARTAS[id].titulo+' — '+o.rotulo+'.');
    }
    return [{id:'balanco-das-leis',titulo:'O último livro do conselho',texto:texto.join(' ')}];
  }
  function ultimaPalavra(c,p){
    const m=c.marcas;
    if(!F.SEQUOIAS||!m['viu-ritual']||m['op-prisao']||m['op-nome']||m['op-dragoa'])return null;
    const texto=m['op-paz']?'Uma menina de Grodd desenhou a casa que queria construir. A Senhora acrescentou seis degraus junto à porta. “Nós também pretendíamos construir uma casa”, disse.':
      m['op-cilada']?'Na estrada dos emissários, uma voz perguntou pelos que faltavam. Desta vez, Nalavara esperou até ouvir o último nome.':
      m['levou-pedra']&&!m['deixou-flores']?'Choveu até a cova se encher. Nalavara viu o próprio rosto na água. “Thatoryl, você me reconheceria?”':
      m['dragoa-venceu']?'Quando o último cavalo se afastou, Nalavara encostou o focinho na inscrição. “Hoje, mais uma vez, quase fui ao seu encontro.”':
      ['escudo','renascida'].includes(p.id)?'Da mata, Nalavara ouviu um martelo bater em Arabel. Por um instante, era outra vez a oficina de Thatoryl. “Você sempre começava cedo demais.”':
      'Na curva do riacho, uma garra traçou na terra dois anzóis, como os que Thatoryl desenhara na carta. “Você tinha razão”, disse Lorelei. “A água teria chegado à cama.”';
    return {titulo:'A última palavra',arte:'helmlands/lorelei-1',texto};
  }
  function epilogo(c) { if(c.fim?.epilogo)return JSON.parse(JSON.stringify(c.fim.epilogo)); const t = F.FINAIS, p = t.principais.find(f => vale(c, f.quando)) || t.principais[t.principais.length - 1]; return { id: p.id, nome: p.nome, arte: pintura(c, p), despedida:ultimaPalavra(c,p), texto: variante(c, p.texto) + '\n\n' + memoria(c) + fecho(c,p), venceu: !!p.venceu, legados: t.legados.filter(f => f.id !== p.id && vale(c, f.quando)).map(f => ({ id: f.id, nome: f.nome, texto: variante(c, f.texto) })), ecos: memoriaLeis(c).concat(t.ecos.filter(e => !['leis-voz','leis-ferro'].includes(e.id) && vale(c, e.quando)).map(e => ({ id: e.id, titulo: e.titulo, texto: variante(c, e.texto) }))), numeros: Object.assign({ dias: c.dia, sobrevivencia: sobrevivencia(c), lugares: IDS.filter(k => LUG[k].pop && c.lugares[k].dono === 0).length, total: IDS.filter(k => LUG[k].pop).length }, c.est) }; }

  /* A diplomacia mora em js/diplomacia.js e usa as peças daqui */
  const DIP = D.DIPLOMACIA ? raiz.motorDeDiplomacia(D, { LUG, IDS, lim, vale, aplicar, anotar, mudarCasa, ligados, baseViva, somar, homens, hoje, noLugar, posGrodd, secreto, muroMax, provCheia, pesado, unidas: passagem, emPaz: c => cronica(c).grodd !== 'em guerra' }) : null;
  /* ---------- Fichas dos indicadores: o que é, quanto vale hoje, o que ajuda e o que atrapalha ----------
     Toda conta sai das funções que o jogo usa. x: exército, para os atributos de tropa */
  function indicador(c, id, x) { const f = fichaIndicador(c, id, x); if (f) f.agora = f.agora.filter(Boolean); return f; }
  function fichaIndicador(c, id, x) {
    const pc = n => `${String(Math.round(n * 10) / 10).replace('.', ',')}%`, sg = (n, casas) => (n > 0 ? '+' : n < 0 ? '−' : '') + String(casas ? Math.round(Math.abs(n) * 10) / 10 : Math.round(Math.abs(n))).replace('.', ','), tom = n => (n > 0.04 ? 'ganho' : n < -0.04 ? 'perda' : ''), linha = (r, v, t) => ({ r, v, t: t || '' }), dia = n => linha('', `${sg(n, 1)} por dia`, tom(n)).v, r1 = F.RECURSOS[id], total = v => linha('Saldo do dia', dia(v), tom(v));
    const dd = n => `${n} ${n === 1 ? 'dia' : 'dias'}`, n0 = v => Math.floor(v), e = r1 ? economia(c) : null, base = { id, nome: r1 ? r1.nome : null, valor: r1 ? n0(c[id]) : null };
    if (id === 'esperanca') return { id, nome: 'Esperança', valor: n0(c.esperanca), max: 100, texto: 'Quanto o povo acredita na vitória. Traz recrutas e põe milícia nas muralhas.', agora: [linha('Recrutas', `${pc(70 + c.esperanca / 1.6)} da leva normal`, tom(c.esperanca - 48)), linha('Milícia em Arabel', `${milicia(c, 'arabel')} homens`)], sobe: 'Vitórias, civis protegidos e algumas leis.', desce: 'Fome, derrotas e lugares perdidos.', vai: 'exercito' };
    if (id === 'insatisf') { const folga = L(c, 'folga'), n = cansaco(c), prox = [30, 45, 60][n], falta = prox === undefined ? null : Math.max(1, Math.ceil(prox + folga - c.insatisf)); return { id, nome: 'Insatisfação', valor: n0(c.insatisf), max: 100, mau: true, texto: 'O que o povo ainda aguenta. Quanto maior, mais a guerra emperra dentro de casa.', agora: [linha('Recrutas', n > 0 ? '−20%' : 'sem perda', n > 0 ? 'perda' : 'ganho'), linha('Obras', n > 1 ? 'param 1 dia em cada 3' : 'no ritmo', n > 1 ? 'perda' : 'ganho'), linha('Ouro das cidades', n > 2 ? '−30%' : 'inteiro', n > 2 ? 'perda' : 'ganho'), falta === null ? null : linha('Próximo aperto', `em mais ${falta} ${falta === 1 ? 'ponto' : 'pontos'}`), folga ? linha('Tolerância das leis', `${sg(folga)} pontos`, tom(folga)) : null], sobe: 'Fome, promessas quebradas e leis duras.', desce: 'Leis populares, promessas cumpridas e pão na mesa.', vai: 'leis' }; }
    if (id === 'legit') { const w = esperaLei(c), f = Math.max(0, (c.proxLei || 0) - c.dia); return { id, nome: 'Legitimidade', valor: n0(c.legit), max: 100, texto: 'Quanto aceitam que seja você a mandar. Encurta a espera entre uma lei e outra.', agora: [linha('Espera entre leis', dd(w), w > G.entreLeis ? 'perda' : w < G.entreLeis ? 'ganho' : ''), linha('Próxima lei', c.fim ? 'campanha encerrada' : !vale(c,F.COMECO.leis) ? 'aguarda autorização da Coroa' : f ? `em ${dd(f)}` : leiPronta(c) ? 'pode ser assinada hoje' : 'nenhuma nova lei atende aos requisitos', leiPronta(c) ? 'ganho' : ''), linha('Trocar ou revogar', `−${G.trocaLei} de legitimidade`, 'perda'), c.legit < 40 ? linha('Com 40', '2 dias a menos de espera') : c.legit < 65 ? linha('Com 65', '1 dia a menos de espera') : null], sobe: 'Palavra cumprida e decisões às claras.', desce: 'Leis trocadas, revogadas e palavra quebrada.', vai: 'leis' }; }
    if (id === 'ouro') return Object.assign(base, { texto: 'Paga soldados novos, soldo, obras e acordos.', agora: [linha('Renda, já sem a manutenção', dia(e.ouro), tom(e.ouro)), linha('Soldo da tropa', dia(e.soldo), tom(e.soldo)), total(e.ouro + e.soldo), c.atrasados ? linha('Soldo atrasado', String(Math.ceil(c.atrasados)), 'perda') : null, c.adiantamento ? linha('Dívida de antecipação', String(Math.ceil(c.adiantamento)), 'perda') : null], sobe: 'Cidades ligadas às bases, mercados e bons tratos com os mercadores.', desce: 'Exércitos grandes, estradas cortadas e obras com custo diário.', vai: 'construcoes' });
    if (id === 'material') return Object.assign(base, { texto: 'Madeira, pedra e ferro. Serve para construir, melhorar e reparar.', agora: [total(e.material), linha('Obras e reparos', 'pagos na hora, fora desta conta'), linha('Reservas de cerco', 'levam 3 por dia de cada lugar que está enchendo')], sobe: 'Pedreiras, oficinas e lugares que produzem.', desce: 'Obras, reparos e reservas de cerco.', vai: 'construcoes' });
    if (id === 'comida') { const s = e.comida + e.boca + e.civis /* boca já traz a guarnição */, k = s < 0 ? Math.floor(c.comida / -s) : null; return Object.assign(base, { texto: 'Alimenta a tropa e as cidades. Cidade cercada come da própria reserva.', agora: [linha('Produção', dia(e.comida), tom(e.comida)), linha('Exércitos', dia(e.boca - e.guarda), tom(e.boca - e.guarda)), linha('Guarnições', dia(e.guarda), tom(e.guarda)), e.civis ? linha('Cidades', dia(e.civis), tom(e.civis)) : null, total(s), k === null ? null : linha('Neste ritmo, dura', dd(k), k < 10 ? 'perda' : ''), linha('Reserva de cerco em Arabel', `${br(autonomia(c, 'arabel'))} dias`)], sobe: 'Fazendas, celeiros, hortas e acordos de trigo.', desce: 'Tropa demais e colunas repondo provisões.', nota: 'Exército que volta à estrada segura enche as provisões e gasta mais por alguns dias.', vai: 'construcoes' }); }
    if (id === 'remedio') return Object.assign(base, { texto: 'Trata os feridos depois da batalha e resolve crises de saúde.', agora: [total(e.remedio), linha('Feridos que voltam', c.remedio >= 10 ? '+6 em cada 100' : 'sem bônus: faltam 10 guardados', c.remedio >= 10 ? 'ganho' : 'perda'), linha('Cada vitória', c.remedio >= 10 ? 'gasta 5' : 'não gasta')], sobe: 'Enfermarias, hospitais e os templos.', desce: 'Batalhas vencidas e doenças.', vai: 'construcoes' });
    if (id === 'arcano') return Object.assign(base, { max: 60, texto: 'Serviços de magos: investigações, rituais, portais e algumas missões. Não é o Vigor dos comandantes.', agora: [linha('Limite guardado', '60'), total(c.arcano >= 60 ? 0 : e.arcano), c.arcano >= 60 ? linha('Depósito', 'cheio: o que vier se perde', 'perda') : null], sobe: 'Academias arcanas.', desce: 'Rituais e missões de magia.', vai: 'construcoes' });
    if (!x) return null; const g = c.generais[x.general], quem = nome(x), partes = [['Moral', x.moral < 30 ? -1 : x.moral > 75 ? 1 : 0], ['Cansaço', x.fadiga > 65 ? -1 : 0], ['Fome', x.fome >= 2 ? -1 : 0]], luta = [...partes.filter(p => p[1]).map(p => linha(`${p[0]} em combate`, sg(p[1]), tom(p[1]))), linha('Moral de combate', sg(combMoral(x)) || '0', tom(combMoral(x)))], anda = linha('Marcha', `${br(passo(c, x))} por dia`);
    if (id === 'homens') return { id, nome: 'Efetivo', de: quem, valor: homens(x.esq), texto: 'Soldados desta coluna, em grupos chamados esquadrões.', agora: [linha('Esquadrões', `${x.esq.length} de ${esquadroes(c, x)}`), linha('Comem por dia', br(Math.round(homens(x.esq) / 10 * consumo(c) * (1 - (modsBase(c, x.general).consumo || 0) / 100) * 10) / 10)), linha('Força', String(Math.round(valorDe(x.esq))))], sobe: 'Recrutas, guarnições e transferências.', desce: 'Batalhas e fome.', vai: 'exercito' };
    if (id === 'moral') return { id, nome: 'Moral', de: quem, valor: n0(x.moral), max: 100, texto: 'A vontade de lutar. Acima de 75 ajuda em combate. Abaixo de 30, atrapalha.', agora: luta, sobe: 'Vitórias e descanso em lugar nosso.', desce: 'Derrotas, fome longa e soldo atrasado.' };
    if (id === 'cansaco') return { id, nome: 'Cansaço', de: quem, valor: n0(x.fadiga), max: 100, mau: true, texto: 'Sobe a cada dia de marcha e depois das batalhas. Acima de 65 pesa em combate. Acima de 70, a coluna anda menos.', agora: [...luta, anda], sobe: 'Marcha, marcha forçada e falta de comida.', desce: 'Ficar parado: 10 por dia em lugar nosso, 5 fora.' };
    if (id === 'provisoes') { const cheia = G.provisoes + (modsBase(c, x.general).provisoes || 0) + L(c, 'provisoes'), lig = !x.via && ligados(c).has(x.em) && c.lugares[x.em].dono === 0; return { id, nome: 'Provisões', de: quem, valor: n0(x.prov), max: cheia, texto: 'Dias de comida nas carroças. Só gastam onde a estrada até uma base está cortada.', agora: [linha('Aqui', !x.via && c.lugares[x.em].cerco ? 'come da reserva do cerco' : lig ? 'reabastece' : 'gasta 1 por dia', lig ? 'ganho' : 'perda'), x.fome ? linha('Sem comida há', dd(x.fome), 'perda') : null, x.fome ? anda : null, linha('Com fome', '1 a menos de marcha, combate pior no 2º dia, moral cai a partir do 4º')], sobe: 'Parar em lugar nosso, ligado a uma base.', desce: 'Marcha longa e estrada cortada.' }; }
    if (id === 'vigor') { const max = vigorMax(c, x.general); return { id, nome: 'Vigor', de: quem, valor: n0(g.vigor), max, texto: 'Paga os poderes do comandante em batalha.', agora: equipados(c, x.general).map(p => linha((D.PODERES[p] || {}).nome || p, `custa ${B.custoPoder({ lados: [{ general: { id: x.general, nivel: g.nivel, mods: mods(c, x.general) } }] }, 0, p)}`)), sobe: 'Descanso: cerca de 1,5 por dia parado, meio em marcha.', desce: 'Usar poderes.' }; }
    if (id === 'nivel') { const max = D.NIVEIS.max, pend = melhoriaPendente(c, x.general); return { id, nome: 'Nível', de: quem, valor: g.nivel, max, texto: 'Cresce com batalhas e missões. Traz poderes, talentos e vagas de esquadrão.', agora: [linha('Experiência', g.nivel < max ? `${Math.floor(g.xp)} de ${D.NIVEIS.xp[g.nivel]}` : 'nível máximo'), linha('Ataque e Defesa da tropa', `+${B.posto(g.nivel)}`, 'ganho'), linha('Vagas de esquadrão', String(esquadroes(c, x))), pend ? linha('Escolha esperando', 'sim', 'ganho') : null], sobe: 'Lutar no comando rende mais que acompanhar.', desce: null }; }
    return null;
  }
  /* ---------- As centrais: consultas de só leitura ----------
     Nada aqui muda a partida. As telas mostram o que estas funções devolvem e chamam as operações de sempre (marchar, construir, recrutar...). */
  const curtoN = n => `${n} ${n === 1 ? 'dia' : 'dias'}`;
  /* Quanto cada exército demora até uma missão. dias: null quando não dá, com o porquê em "motivo" */
  function compararChegadas(c, id) {
    const a = c.abertas[id], k = CARTAS[id]; if (!a) return []; const resta = a.ate === null ? null : a.ate - c.dia;
    return c.exercitos.map(x => {
      const r = { ex: x.id, general: x.general, em: a.em[0], dias: null, motivo: null, perigo: null, indo: false, estado: 'livre', destino: null }, vale1 = vale(c, k.chega, x), fim = x.rota.length ? x.rota[x.rota.length - 1] : x.via ? x.via.para : null; r.indo = !!fim && a.em.includes(fim); r.destino = fim; r.estado = r.indo ? 'indo' : fim ? 'ocupado' : 'livre'; if (r.estado === 'ocupado') { const id2 = Object.keys(c.abertas).find(q => q !== id && coerente(c, q) && c.abertas[q].em.includes(fim)); r.outra = id2 ? { titulo: CARTAS[id2].titulo, resta: c.abertas[id2].ate === null ? null : c.abertas[id2].ate - c.dia } : null; }
      if (posGrodd(x)) return Object.assign(r, { motivo: 'Está dentro de Grodd. Precisa voltar à Porta.' }); if (!vale1) return Object.assign(r, { motivo: 'Esta missão pede outro comandante.' });
      if (!x.via && a.em.includes(x.em)) return Object.assign(r, { em: x.em }, hostil(c, x.em) ? { motivo: 'Já está lá, mas há inimigo no lugar.' } : { dias: 0 });
      let m = null; const op = (r.indo ? [fim] : a.em).map(l => { const q = motivoMarchar(c, x, l); if (q) { m = m || q; return null; } const p = previsao(c, x.id, l); return p && { l, p }; }).filter(Boolean).sort((p, q) => p.p.dias - q.p.dias)[0]; if (!op) return Object.assign(r, { motivo: m || 'Não há caminho.' });
      return Object.assign(r, { em: op.l, dias: op.p.dias, perigo: op.p.perigo, fome: op.p.dias > x.prov + 2 });
    }).map(r => { if (r.dias === null) r.estado = 'preso'; else if (r.dias === 0) r.estado = 'la'; return r; }).map(r => Object.assign(r, { margem: r.dias === null || resta === null ? null : resta - r.dias })).sort((p, q) => (p.dias === null ? 999 : p.dias) - (q.dias === null ? 999 : q.dias));
  }
  /* Os pedidos abertos, do mais apertado ao mais folgado */
  function listaMissoes(c) {
    return Object.keys(c.abertas).filter(id => coerente(c, id)).map(id => { const a = c.abertas[id], k = CARTAS[id], ch = compararChegadas(c, id), melhor = ch.find(q => q.dias !== null) || null, resta = a.ate === null ? null : a.ate - c.dia, vai = ch.filter(q => q.indo);
      const estado = resta !== null && (!melhor || melhor.dias > resta) ? 'atraso' : resta !== null && resta <= 4 ? 'urgente' : vai.length ? 'marcha' : resta === null ? 'livre' : 'aberta';
      return { id, titulo: k.titulo, quem: k.quem || null, arte: k.arte, em: a.em.slice(), casa: LUG[a.em[0]].casa || null, desde: a.desde, resta, estado, chegadas: ch, melhor, indo: vai.map(q => q.general) }; })
      .sort((p, q) => (p.resta === null) - (q.resta === null) || (q.estado === 'atraso') - (p.estado === 'atraso') || (p.resta || 0) - (q.resta || 0) || p.desde - q.desde);
  }
  const TIPO = k => (LUG[k].grade >= 9 ? 'cidade' : LUG[k].grade >= 4 ? 'forte' : 'torre');
  function listaConstrucoes(c) {
    return IDS.filter(k => LUG[k].grade && !secreto(c, k)).map(k => { const l = c.lugares[k], t = TIPO(k), eq = t === 'cidade' ? 2 : 1, livres = l.obras.filter((o, i) => !ocupa(l, i)).length, faz = Object.keys(OB).filter(o => !motivoObra(c, k, o));
      const motivo = l.dono === 1 ? 'Em mãos inimigas.' : l.dono !== 0 ? 'O lugar não é nosso.' : !l.gere ? 'Sem licença de quem governa.' : l.cerco ? 'Sob cerco.' : null;
      return { id: k, tipo: t, casa: LUG[k].casa || null, motivo, livres, total: LUG[k].grade, equipes: eq, ocupadas: l.fila.length, fila: l.fila, danificadas: new Set(l.obras.filter(o => o && o.dano).map(o => o.id)).size, podem: faz.length, estado: motivo ? 'presa' : l.fila.length >= eq ? 'obra' : livres ? 'livre' : 'cheia' }; })
      .sort((p, q) => q.total - p.total || (p.motivo ? 1 : 0) - (q.motivo ? 1 : 0));
  }
  const proximaLeva = c => DEZENA - c.dia % DEZENA;
  /* Quanto a próxima leva deve trazer: a mesma conta de diaDeCasa */
  function levaPrevista(c, k) { const r = recrutas(c, k), f = (.7 + c.esperanca / 160) * (1 + L(c, 'recrutas') / 100) * (dif(c).recrutas || 1) * (cansaco(c) ? .8 : 1), mm = 1 + presente(c, k, 'milicianos') / 100, z = {}; for (const t in r) { const n = Math.round(r[t] * f * (t === hoje(c, 'mil') ? mm : 1)); if (n > 0) z[t] = n; } return z; }
  function listaRecrutamento(c) {
    return IDS.filter(k => !secreto(c, k) && (Object.values(c.lugares[k].reserva).some(n => n > 0) || Object.keys(LUG[k].recrutas || {}).length || Object.keys(recrutas(c, k)).length)).map(k => { const l = c.lugares[k];
      const motivo = l.dono !== 0 ? 'Em mãos inimigas.' : l.cerco ? 'Sob cerco.' : null, res = Object.keys(l.reserva).filter(t => l.reserva[t] > 0);
      return { id: k, casa: LUG[k].casa || null, motivo, semLicenca: l.dono === 0 && !l.gere && !!LUG[k].recrutas, reserva: res.map(t => ({ t, n: l.reserva[t], um: custoRecruta(c, k, t, 100) / 100 })), leva: l.dono === 0 && !l.cerco ? levaPrevista(c, k) : {}, total: res.reduce((s, t) => s + l.reserva[t], 0), exercitos: noLugar(c, k).map(x => x.id) }; })
      .sort((p, q) => (p.motivo ? 1 : 0) - (q.motivo ? 1 : 0) || q.total - p.total);
  }
  /* Cabe esta tropa no exército? null se cabe */
  function motivoDestino(c, em, ex, t) { const x = exDe(c, ex); if (!x) return 'Exército desconhecido.'; if (x.via || x.em !== em) return `${nome(x)} não está aqui.`; if (!quantos(x.esq, t) && x.esq.length >= esquadroes(c, x)) return `${nome(x)} já tem ${x.esq.length} esquadrões, o máximo do nível dele.`; return null; }
  /* O que as leis em vigor mudam hoje na conta do dia, item por item. É a economia com elas menos a economia sem elas */
  function balancoLeis(c) { const sem = Object.assign({}, c, { leis: {}, crises: {} }), a = economia(c), b = economia(sem), r = {}, soma = e => ({ ouro: e.ouro + e.soldo, material: e.material, comida: e.comida + e.boca + e.civis, remedio: e.remedio, arcano: e.arcano }), A = soma(a), S = soma(b); for (const k in A) { const v = Math.round((A[k] - S[k]) * 10) / 10; if (v) r[k] = v; } return r; }
  const historicoLeis = c => c.diario.filter(d => /^Lei(:| revogada)|perdeu apoio/.test(d.texto)).slice().reverse();

  /* ---------- Salvar ---------- */
  function restaurar(c) { if (!c || c.campanha !== D.ID || c.pacote !== D.VERSAO || !c.lugares || !Array.isArray(c.exercitos)) return null; c.fontes = c.fontes || []; c.doutrina = c.doutrina || {}; c.laco = c.laco || {}; c.usoLei = c.usoLei || {}; for (const q of QUESTOES) if (q.leis.every(l => c.leis[l])) delete c.leis[c.leis[q.leis[0]] <= c.leis[q.leis[1]] ? q.leis[0] : q.leis[1]]; for (const l in c.leis) if (!LEIS[l]) delete c.leis[l]; const velhos = Object.keys(c.generais).filter(g => !c.generais[g].carreira); velhos.forEach(g => converterGeneral(c, g)); if (velhos.length && !c.fim) c.fila.push({ lida: avisoCarreira(c, velhos) }); referencias(c); revisar(c); cronica(c); if (DIP) DIP.garantir(c); filtrar(c); /* partidas de antes das companhias */ return invariantes(c).length ? null : c; }
  /* O que nunca pode acontecer. Devolve a lista do que estiver errado */
  function invariantes(c) {
    const r = []; for (const k of ['ouro', 'material', 'comida', 'remedio', 'arcano']) if (!(c[k] >= 0)) r.push(`${k} negativo`); if (c.exercitos.length > Math.min(6,G.maxExercitos)) r.push('exércitos demais'); if (new Set(c.exercitos.map(x => x.general)).size !== c.exercitos.length) r.push('general repetido');
    c.exercitos.forEach(x => { if (!LUG[x.em]) r.push('exército em lugar nenhum'); if (x.esq.some(e => !U[e[0]] || !Number.isInteger(e[1]) || e[1] < 1)) r.push('tropa quebrada: ' + JSON.stringify(x.esq)); if (!x.esq.length) r.push('exército vazio'); }); c.colunas.forEach(x => { if (!x.esq.length || x.esq.some(e => !Number.isInteger(e[1]) || e[1] < 1)) r.push('coluna quebrada'); });
    for (const k of IDS) { const l = c.lugares[k]; if (!l) { r.push('falta ' + k); continue; } if (l.guarn.some(e => !Number.isInteger(e[1]) || e[1] < 1)) r.push('guarnição quebrada em ' + k + JSON.stringify(l.guarn)); if (l.cerco && !c.colunas.some(q => q.id === l.cerco.coluna)) r.push('cerco sem inimigo em ' + k); if (l.obras.length !== (LUG[k].grade || 0)) r.push('grade errada em ' + k); } for (const k of ['esperanca', 'insatisf', 'legit']) if (!(c[k] >= 0 && c[k] <= 100)) r.push(k + ' fora da faixa'); return r;
  }

  return { ativa, autonomia, gastoLocal, revisar, cansaco, vender, consequencias, cronica, regresso, distritos, emMissao, ordemGrodd, motivoGrodd, posGrodd, conselhoGrodd, promessas, contingentes, LUG, VIZ, EST, IDS, novo, vale, aplicar, variante, valorDe, homens, vagas, emReserva, exDe, noLugar, colunasEm, esquadroes, mods, vigorMax, melhoriaPendente, escolherMelhoria, adiarNivel, passos, conhecidos, equipados, espacos, equipar, ofertas, legadoMods, melhoriaAntiga, nivelEntrada, converterGeneral, ganharXp, ordensDe, motivoOrdem, darOrdem, alvosOrdem, esperaOrdem, textoOrdem, textoTalento, custoRecruta, custoReparo, DIP, listaMissoes, compararChegadas, listaConstrucoes, listaRecrutamento, motivoDestino, proximaLeva, balancoLeis, historicoLeis, caminho, motivoMarchar, marchar, parar, previsao, passo, ligados, hostil, secreto, motivoFormar, formar, motivoTrocar, trocar, motivoTransferir, transferir, indicador, combMoral, juntar, dissolver, lerCarta, decidir, vistos, visivel, defesa, milicia, cfgBatalha, simular, opcoesBatalha, evitar, verMarcha, concluirBatalha, sortida, muroMax, custoObra, motivoObra, vagasObra, construir, cancelarObra, custoMelhora, motivoMelhorar, melhorar, fonteViva, fonteFalta, tropaTotal, hoje, demolir, reparar, recrutas, motivoRecrutar, recrutar, motivoLei, decretar, revogar, trocaLei: rivalLei, motivoAcaoLei, usarLei, fichasLei, fichasVia, fichasAcao, previsaoLei, leiPronta, viasDe, grausDe, esperaLei, L, economia, avancarDia, avancar, pendencia, dataDe, inverno, epilogo, sobrevivencia, pistasDe, restaurar, invariantes, compor, forcaColuna, nome };
  }
  /* Faz o motor de frente responder ao que as telas comuns perguntam: título, escolha de general, salvamentos, conta, Hall e batalha.
     Os nomes são os do motor antigo (js/campanha.js) */
  function historicoCacada(c){
    return Object.keys(c.marcas).filter(k=>k.startsWith('cacada2:'))
      .sort((a,b)=>c.marcas[a]-c.marcas[b]).map(k=>k.split(':')[1]);
  }
  function ponteDeFrente(D, X) {
    const marcas = c => Object.keys(c.marcas);
    const balanco = c => { const l = X.IDS.filter(k => X.LUG[k].pop); return { titulo: c.fim ? X.epilogo(c).nome : D.MANIFESTO.nome, dias: c.dia, nos: l.filter(k => c.lugares[k].dono === 0).length, total: l.length, nomes: c.est.baixas }; };
    function escolhas(c){
      const lista=[], retornos=D.FRENTE.RETORNOS_CACADA;
      for(const chave of marcas(c)){
        let [id,op]=chave.split(':');
        if(!op||!D.CARTAS[id])continue;
        if(id==='arquivo'&&op!=='resumo'&&c.marcas['arquivo:resumo'])id='arquivo2';
        if(id==='cacada2'&&retornos)continue;
        lista.push(id+'.'+op);
      }
      if(retornos){
        const visitas=c.visitasCacada||historicoCacada(c);
        // As três primeiras visitas e a mais recente ficam disponíveis para comparação.
        const limite=retornos.length-1;
        visitas.slice(0,limite).forEach((op,i)=>lista.push(retornos[i]+'.'+op));
        if(visitas.length>limite)lista.push(retornos[limite]+'.'+visitas[visitas.length-1]);
      }
      return lista;
    }
    const resumoFinal = c => { const b = balanco(c), e = c.fim ? X.epilogo(c) : null, decisoes = escolhas(c); return { campanha: D.ID, versao: D.VERSAO, geral: c.primeiro, dif: c.dif, venceu: !!(e && e.venceu), motivo: !c.fim ? 'emCurso' : e.venceu ? 'vitoria' : 'capital', meses: Math.ceil((c.dia + c.salto) / 30), dias: c.dia, ano: X.dataDe(c).ano, batalhas: c.est.batalhas, vitorias: c.est.vitorias, derrotas: c.est.derrotas, batalhasAMao: c.est.batalhasAMao || 0, baixas: c.est.baixas, recuperados: c.est.recuperados || 0, abatidos: c.est.abatidos, incursoes: c.est.vitorias, lugares: b.nos, lugaresTotal: b.total, marcas: marcas(c).filter(m => !/:/.test(m)).slice(0, 180).concat(e ? ['final-' + e.id].concat(e.legados.map(l => 'legado-' + l.id)) : []), decisoes, unicas: Object.keys(D.UNIDADES).filter(t => D.UNIDADES[t].companhia && c.marcas['tem:' + t] && !c.marcas['perdeu:' + t]), unicasPerdidas: Object.keys(D.UNIDADES).filter(t => c.marcas['perdeu:' + t]), decretos: marcas(c).filter(m => m.startsWith('lei:')).length, valas: 0, titulo: b.titulo, final: e ? e.id : null, legados: e ? e.legados.map(l => l.id) : [], sobrevivencia: X.sobrevivencia(c), exercitos: c.exercitos.length }; };
    const OPS = { '=': (a, v) => a === v, '!=': (a, v) => a !== v, '>=': (a, v) => a >= v, '<=': (a, v) => a <= v, tem: (a, v) => Array.isArray(a) && a.includes(v), naoTem: (a, v) => Array.isArray(a) && !a.includes(v) };
    const conquistas = (c, conta) => { const r = Object.assign({}, conta, resumoFinal(c)); return D.CONQUISTAS.filter(k => (k.escopo === 'comum' || k.escopo === r.campanha) && k.todos.every(q => { const a = q.campo.split('.').reduce((o, p) => (o === undefined || o === null ? undefined : o[p]), r); return a !== undefined && !!OPS[q.op] && OPS[q.op](a, q.valor); })); };
    return { ORDEM: Object.keys(D.UNIDADES).filter(t => !D.UNIDADES[t].lado && !D.UNIDADES[t].unica), novo: X.novo, restaurar: X.restaurar, pendencia: X.pendencia, dataDe: X.dataDe, nomeData: d => (d.texto || '').replace(' de ', ' ').replace(',', ''), balanco, resumoFinal, conquistas, concluirBatalha: X.concluirBatalha, temMarca: (c, m) => !!c.marcas[m], mods: X.mods, vigorMax: X.vigorMax, vagas: (c, g) => D.NIVEIS.vagas[c.generais[g].nivel - 1], comMecanica: () => false, cancao: () => null, meses: n => `${n} ${n === 1 ? 'dia' : 'dias'}`, infoMes: () => ({ texto: '', estacao: '' }), viz: () => [], temPredio: () => false, objetivo: () => ({ texto: '' }) };
  }
  raiz.ponteDeFrente = ponteDeFrente; raiz.motorDeFrente = motorDeFrente; if (typeof module !== 'undefined' && module.exports) module.exports = motorDeFrente;
})(typeof window !== 'undefined' ? window : globalThis);
