/* Guerras Cormyrianas: motor da campanha. PURO (sem DOM).
   O estado "c" é JSON simples. Toda função que muda o tempo devolve uma lista de eventos para a tela.
   Fábrica: motorDeCampanha(D, B) devolve o motor para os dados de uma campanha. Nome, lugar e número de história não moram aqui:
   o que é de uma campanha só vem dos dados dela, e as regras que nem toda campanha usa são módulos (js/mecanicas.js). */
(function (raiz) {
  'use strict';
  const MECANICAS = raiz.MECANICAS || require('./mecanicas.js');
  function motorDeCampanha(D, B) {
  const U = D.UNIDADES, R = D.REGRAS, NOS = D.NOS, ED = D.EDIFICIOS;
  const sorte = c => B.sorte(c), inteiro = (c, a, z) => a + Math.floor(sorte(c) * (z - a + 1)), lim = (v, a, z) => Math.max(a, Math.min(z, v));
  const M = D.MECANICA, ORDENADAS = l => l.slice().sort((a, b) => a - b);
  const VIZINHOS = NOS.map((_, i) => ORDENADAS(D.ESTRADAS.filter(e => e[0] === i || e[1] === i).map(e => e[0] === i ? e[1] : e[0])));
  /* Vizinhos de um lugar; uma mecânica (a ponte) pode fechar estradas */
  let MEC = null; const viz = (c, i) => MEC.filtra('viz', c, i, VIZINHOS[i]);
  const ORDEM = Object.keys(U).filter(t => !U[t].lado && U[t].cresc).sort((a, b) => U[b].ouro - U[a].ouro); // quem se recruta, do mais valioso ao mais simples
  const unica = t => !!U[t].unica; // criatura de um só exemplar: nasce de um evento, não se recruta e não volta
  const valorDe = l => l.reduce((t, e) => t + e[1] * U[e[0]].ouro, 0);
  /* Número da leva: 1 no começo, mais 1 a cada Ches e a cada Eleint */
  const leva = c => c.levas + 1;
  const dif = c => D.DIFICULDADES[c.dif], regra = (c, k) => (dif(c)[k] === undefined ? R[k] : dif(c)[k]); // a dificuldade pode trocar qualquer número de REGRAS lido por regra()

  /* ---------- Calendário de Harptos ----------
     Um turno é um mês. "dia" conta turnos jogados; "salto", os meses pulados. O salto muda só a data. */
  const CAL = D.CALENDARIO, indice = d => d.ano * 12 + d.mes - 1, deIndice = i => ({ mes: i % 12 + 1, ano: Math.floor(i / 12) });
  const dataDe = (c, mais) => deIndice(indice(CAL.inicio) + c.dia - 1 + c.salto + (mais || 0));
  const infoMes = d => CAL.meses[d.mes - 1], nomeData = d => `${infoMes(d).nome} de ${d.ano}`, inverno = d => M.calendario.mesesDeInverno.includes(d.mes), mesDeLeva = d => M.calendario.mesesDeLeva.includes(d.mes);
  const lerData = t => { const [m, a] = t.split(' de '); return { mes: CAL.meses.findIndex(x => x.nome === m) + 1, ano: +a }; };
  const mesesAteLeva = c => { for (let i = 1; i <= 12; i++) if (mesDeLeva(dataDe(c, i))) return i; return 6; };
  const meses = n => `${n} ${n === 1 ? 'mês' : 'meses'}`;

  /* ---------- Marcas e variantes de texto ----------
     Ordem: geral (por general), depois a primeira marca de "se" que existir, depois seSem, depois o texto comum. */
  const temMarca = (c, m) => c.marcas.includes(m), marcar = (c, m) => { if (m && !temMarca(c, m)) c.marcas.push(m); };
  const geralDe = c => c.exercitos[0].general;
  /* o: { geral: id do general que vale, fora: a data não é de inverno, zero: ninguém morreu } */
  function variante(c, x, o) {
    o = o || {}; if (o.zero && x.zero) return x.zero; const g = x.geral && x.geral[o.geral || geralDe(c)]; if (g) return g;
    if (x.se && typeof x.se === 'object') for (const m in x.se) if (temMarca(c, m)) return x.se[m]; if (x.seSem && !temMarca(c, x.seSem)) return x.textoSem; if (o.fora && x.textoFora) return x.textoFora; return x.texto;
  }
  /* Linhas que entram no fim de uma tela quando a marca existe: mais: { marca: texto }, ou maisTodas: { marcas, texto } no lugar delas quando todas existem */
  const comMais = (c, x, texto) => { const T = x.maisTodas, l = T && T.marcas.every(m => temMarca(c, m)) ? [T.texto] : Object.keys(x.mais || {}).filter(m => temMarca(c, m)).map(m => x.mais[m]); return l.length ? [].concat(texto || [], l) : texto; };
  function falaDe(c, x) { const s = x.falaSe; if (s) for (const m in s) if (temMarca(c, m)) return s[m]; return x.fala; }

  /* ---------- Novo jogo ---------- */
  function novo(o) {
    const gen = o.general || Object.keys(D.GENERAIS)[0], c = {
      v: 2, campanha: D.ID, pacote: D.VERSAO, rng: (o.semente | 0) || 1, dif: o.dif || 'veterano', dia: 1, salto: 0, levas: 0, ouro: R.inicio.ouro, material: R.inicio.material, graca: R.inicio.graca, moral: R.inicio.moral,
      contaGraca: 0, moralZero: 0, avanco: 1, decreto: null, erguidos: [],
      nos: NOS.map((n, i) => ({ dono: i ? 1 : 0, tropa: i ? guarnicaoPlena(n, D.DIFICULDADES[o.dif || 'veterano'], 1) : [], revelado: false, jaTomado: false, tomadoEm: 0 })),
      generais: {}, exercitos: [], comboios: [], guarnicao: [], reserva: {}, predios: D.CIDADELA_INICIAL.map(p => p ? { id: p, melhorado: false } : null), obra: null,
      incursoes: [], proxIncursao: R.incursaoDia, seqInc: 0, sufoco: 0, treguaAte: 0, efeitos: [], permanente: { atq: 0, vigorMax: 0 }, bencaoDia: 0, batalhas: [], conselhos: [],
      fila: [], agenda: [], cartasUsadas: [], ultimaCarta: 0, portaDia: 0, portas: [], marcas: [], cerco: null, capturada: false, falas: { ditas: [], fila: [], dia: 0, giro: {} }, contagem: { giro: {}, papel: false }, mostradas: [],
      fim: null, guia: o.guia === false ? -1 : 0, diario: [], est: { batalhas: 0, vitorias: 0, derrotas: 0, baixas: 0, recuperados: 0, abatidos: 0, incursoes: 0, recrutas: 0, escolhas: [], maior: 0 }
    };
    novoGeneral(c, gen, 1); c.exercitos.push(exercitoNovo(c, gen, R.inicio.exercito.map(e => e.slice())));
    for (const t in U) if (U[t].cresc) c.reserva[t] = 0; for (const t of R.inicio.reserva) c.reserva[t] = Math.round(U[t].cresc / 2);
    anotar(c, D.txt('inicioDiario')); MEC.cada('aoComecar', c, o.semente | 0); return c;
  }
  const exercitoNovo = (c, g, esq) => ({ id: c.exercitos.length, general: g, no: 0, antes: 0, rota: [], esq, parado: 0, inicial: valorDe(esq) });
  function novoGeneral(c, id, nivel) { c.generais[id] = { nivel, xp: D.NIVEIS.xp[nivel - 1], melhorias: [], pendentes: 0, vigor: 0, ferido: 0 }; c.generais[id].vigor = vigorMax(c, id); }
  function anotar(c, texto, carta) { const d = dataDe(c); const x = { dia: c.dia, mes: d.mes, ano: d.ano, texto }; if (carta) x.carta = carta; c.diario.push(x); if (c.diario.length > 120) c.diario.shift(); }
  function guarnicaoPlena(n, d, sem) { const f = d.guarnicao * (n.chefe ? d.fortaleza : 1) * (1 + d.crescimento * M.calendario.crescimentoLeva * (Math.min(sem, R.levasCresce) - 1)); return n.guarnicao.map(([t, q]) => [t, U[t].chefe ? 1 : Math.max(1, Math.round(q * f))]); }

  /* Reforço semanal: quem não foi atacado cresce; quem sofreu um assalto se recompõe aos poucos, e chefe morto não volta */
  function reforcar(n, plena) {
    if (n.extra) n.extra.forEach(g => { for (const t in g.tropas || {}) somar(plena, t, g.tropas[t]); if (g.pct) plena.forEach(e => { if (!U[e[0]].chefe) e[1] = Math.max(1, e[1] + (g.pct < 0 ? -1 : 1) * Math.ceil(e[1] * Math.abs(g.pct) / 100)); }); });
    if (!n.abalada) { if (valorDe(plena) > valorDe(n.tropa)) n.tropa = plena; return; }
    let falta = false; n.tropa = plena.map(([t, q]) => { const v = (n.tropa.find(e => e[0] === t) || [0, 0])[1]; if (U[t].chefe) return [t, v]; const x = Math.min(q, v + Math.ceil(q * R.recompoe / 100)); if (x < q) falta = true; return [t, Math.max(x, v)]; }).filter(e => e[1] > 0); n.abalada = falta;
  }

  /* ---------- Generais ---------- */
  function mods(c, id) {
    const m = {}, junta = x => { for (const k in x) if (typeof x[k] === 'object') { m[k] = m[k] || {}; for (const t in x[k]) m[k][t] = (m[k][t] || 0) + x[k][t]; } else m[k] = (m[k] || 0) + x[k]; };
    const g = D.GENERAIS[id]; junta(g.passiva.mods);
    c.generais[id].melhorias.forEach(mid => g.melhorias.forEach(par => par.forEach(x => { if (x.id === mid) junta(x.mods); })));
    return m;
  }
  const temPredio = (c, id) => c.predios.some(p => p && p.id === id), somaObras = (c, k) => c.predios.reduce((t, p) => t + ((p && ED[p.id][k]) || 0), 0);
  function vigorMax(c, id) { const g = c.generais[id]; return R.vigorBase + R.vigorNivel * (g.nivel - 1) + (mods(c, id).vigorMax || 0) + somaObras(c, 'vigorMax') + c.permanente.vigorMax; }
  const vagas = (c, id) => D.NIVEIS.vagas[c.generais[id].nivel - 1];
  function ganharXp(c, id, v, ev) {
    const g = c.generais[id]; g.xp += v;
    while (g.nivel < D.NIVEIS.max && g.xp >= D.NIVEIS.xp[g.nivel]) { g.nivel++; g.pendentes++; g.vigor = Math.min(vigorMax(c, id), g.vigor + 5); ev.push({ t: 'nivel', general: id, nivel: g.nivel }); anotar(c, `${D.GENERAIS[id].nome} chega ao nível ${g.nivel}.`); }
  }
  /* Próxima escolha de melhoria: {general, nivel, opcoes} */
  function melhoriaPendente(c) {
    for (const e of c.exercitos) { const g = c.generais[e.general]; if (g.pendentes > 0) { const i = g.nivel - 1 - g.pendentes; return { general: e.general, nivel: i + 2, opcoes: D.GENERAIS[e.general].melhorias[i] }; } }
    return null;
  }
  function escolherMelhoria(c, i) {
    const p = melhoriaPendente(c); if (!p || !p.opcoes[i]) return false;
    const g = c.generais[p.general], antes = vigorMax(c, p.general); g.melhorias.push(p.opcoes[i].id); g.pendentes--; g.vigor += vigorMax(c, p.general) - antes;
    c.est.escolhas.push({ de: D.GENERAIS[p.general].nome, nome: p.opcoes[i].nome, eco: '' }); return true;
  }

  /* ---------- Decretos: um por vez, por alguns dias ---------- */
  const decretoAtivo = c => c.decreto && D.DECRETOS[c.decreto.id] && c.dia <= c.decreto.ate ? { id: c.decreto.id, dias: Math.max(1, c.decreto.ate - c.dia), d: D.DECRETOS[c.decreto.id] } : null;
  const modDecreto = (c, k) => { const a = decretoAtivo(c); return (a && a.d.mods[k]) || 0; };
  /* Conselhos: escolhas para sempre, com os mesmos nomes de efeito dos decretos */
  const CONSELHO = {}; for (const n in D.CONSELHOS) D.CONSELHOS[n].opcoes.forEach(o => { CONSELHO[o.id] = o; });
  const conselhosCom = (c, k) => c.conselhos.map(id => CONSELHO[id]).filter(o => o && o.mods && o.mods[k]), modConselho = (c, k) => conselhosCom(c, k).reduce((t, o) => t + o.mods[k], 0);
  function motivoDecreto(c, id) {
    const a = decretoAtivo(c), d = D.DECRETOS[id]; if (a) return `${a.d.nome} vale por mais ${meses(a.dias)}.`; if (d.travaMarca && temMarca(c, d.travaMarca)) return d.motivo;
    if (c.nos[d.no].dono !== 0) return `Exige ${NOS[d.no].nome}.`; for (const r in d.custo) if (c[r] < d.custo[r]) return `${d.custo[r] - c[r] === 1 ? 'Falta' : 'Faltam'} ${d.custo[r] - c[r]} de ${D.RECURSOS[r].nome}.`; return null;
  }
  function decretar(c, id, ev) {
    if (motivoDecreto(c, id)) return false; const d = D.DECRETOS[id]; for (const r in d.custo) if (r === 'moral') mudarMoral(c, -d.custo[r]); else c[r] -= d.custo[r];
    c.decreto = { id, ate: c.dia + d.dias }; if (d.ef) aplicarEf(c, d.ef, d.nome, ev || []); // o que ele dá na hora
    c.est.decretos = (c.est.decretos || 0) + 1; anotar(c, `Decreto: ${d.nome}, por ${meses(d.dias)}.`); return true;
  }

  /* ---------- Economia ---------- */
  function renda(c) {
    const o = [[D.txt('renda0'), dif(c).ouro]], m = [[D.txt('renda1'), R.materialDia]], g = [[D.txt('renda2'), 1]];
    c.nos.forEach((n, i) => { if (n.dono === 0 && NOS[i].renda) { const r = NOS[i].renda; if (r.ouro) o.push([NOS[i].nome, r.ouro]); if (r.material) m.push([NOS[i].nome, r.material]); if (r.graca) g.push([NOS[i].nome, r.graca]); } });
    c.predios.forEach(p => { const r = p && ED[p.id].renda; if (!r) return; if (r.ouro) o.push([ED[p.id].nome, r.ouro]); if (r.material) m.push([ED[p.id].nome, r.material]); if (r.graca) g.push([ED[p.id].nome, r.graca]); });
    const s = l => l.reduce((t, x) => t + x[1], 0), base = s(o), pd = modDecreto(c, 'ouro'), fm = faixaMoral(c); if (pd) o.push([decretoAtivo(c).d.nome, Math.round(base * pd / 100)]); if (fm.ouro) o.push([`Moral ${fm.nome}`, Math.round(base * fm.ouro / 100)]);
    return { ouro: s(o), material: s(m), graca: s(g), itens: { ouro: o, material: m, graca: g } };
  }
  const faixaMoral = c => R.faixasMoral.find(f => c.moral <= f.ate) || R.faixasMoral[R.faixasMoral.length - 1];
  /* Marcha parada: sem tomar um lugar por alguns dias, a moral cai um pouco a cada dia */
  const pisoParada = c => { const p = dif(c).parada.piso; return p === undefined ? R.paradaPiso : p; }; // até onde a marcha parada derruba a moral
  function marchaParada(c) { const o = dif(c).parada, d = c.dia - (c.avanco || c.dia); return { dias: d, limite: o.dias, perda: d > o.dias && c.moral > pisoParada(c) ? o.moral : 0, falta: Math.max(0, o.dias - d) }; }
  function mudarMoral(c, v) { const a = c.moral; c.moral = lim(c.moral + v, 0, 100); return c.moral - a; }
  /* Moral que se perde em guerra; um decreto pode aliviar */
  const perderMoral = (c, v) => mudarMoral(c, -Math.round(-v * (modDecreto(c, 'perdaMoral') || 1)));
  function crescimento(c, t) { // recrutas por semana, já com tudo
    const p = c.predios.find(x => x && ED[x.id].tropas.includes(t)); if (!p) return 0;
    let v = U[t].cresc * M.calendario.crescimentoLeva * (p.melhorado ? 1 + D.MELHORIA_EDIFICIO.bonus / 100 : 1), pct = faixaMoral(c).recr;
    pct += modDecreto(c, 'recrutas') + modConselho(c, 'recrutas'); if (t === 'cav' && c.efeitos.some(e => e.id === 'cavMais')) pct += 50;
    return Math.max(1, Math.round(v * Math.max(0.8, 1 + pct / 100)));
  }
  function taxaEnfermaria(c, id) {
    const it = [[`Dificuldade ${dif(c).nome}`, dif(c).enfermaria]];
    c.predios.forEach(p => { if (p && ED[p.id].enfermaria) it.push([ED[p.id].nome, ED[p.id].enfermaria]); });
    adjacencias(c).forEach(id => { const a = ED[id].adj; if (a.enfermaria) it.push([`${ED[id].nome} e ${ED[a.com].nome} lado a lado`, a.enfermaria]); });
    conselhosCom(c, 'enfermaria').forEach(o => it.push([o.nome, o.mods.enfermaria]));
    const dc = modDecreto(c, 'enfermaria'); if (dc) it.push([decretoAtivo(c).d.nome, dc]);
    const m = id ? mods(c, id).enfermaria : 0; if (m) { const e = D.GENERAIS[id].melhorias.flat().find(x => x.mods.enfermaria && c.generais[id].melhorias.includes(x.id)); it.push([e ? e.nome : D.GENERAIS[id].passiva.nome, m]); }
    return { total: Math.min(85, it.reduce((t, x) => t + x[1], 0)), itens: it };
  }

  /* ---------- Cidadela ---------- */
  const LADOS = i => [i % 3 ? i - 1 : -1, i % 3 < 2 ? i + 1 : -1, i - 3, i + 3].filter(j => j >= 0 && j < 9);
  /* ids dos edifícios cuja adjacência está ativa */
  function adjacencias(c, predios) {
    const p = predios || c.predios, r = [];
    p.forEach((x, i) => { if (x && ED[x.id].adj && LADOS(i).some(j => p[j] && p[j].id === ED[x.id].adj.com)) r.push(x.id); });
    return r;
  }
  function adjacenciaEm(c, id, slot) { // vagas vizinhas que dariam bônus se id fosse construído em slot
    return LADOS(slot).filter(j => { const v = c.predios[j]; return v && ((ED[id].adj && ED[id].adj.com === v.id) || (ED[v.id].adj && ED[v.id].adj.com === id)); });
  }
  function custoObra(c, id) {
    const e = id === 'melhoria' ? D.MELHORIA_EDIFICIO : ED[id], l = conselhosCom(c, 'obra').reduce((t, o) => t * o.mods.obra, 1) * (modDecreto(c, 'obra') || 1), m = c.efeitos.some(x => x.id === 'obraMetade') ? 0.5 : 1;
    return { ouro: Math.round(e.ouro * l), material: Math.round(e.material * l * m), dias: Math.max(1, e.dias + modDecreto(c, 'obraMeses')) };
  }
  const falta = (c, k) => { const f = ['ouro', 'material'].filter(r => c[r] < k[r]).map(r => [k[r] - c[r], D.RECURSOS[r].nome]); return f.length ? `${f.length === 1 && f[0][0] === 1 ? 'Falta' : 'Faltam'} ${f.map(([n, nome]) => `${n} de ${nome}`).join(' e ')}.` : null; };
  function motivoObra(c, id) {
    const e = ED[id]; if (c.obra) return 'Já existe uma obra em andamento.';
    if (c.predios.filter(p => p && p.id === id).length >= (e.maximo || 1)) return 'Já construído.';
    if (e.exigeNo !== undefined && c.nos[e.exigeNo].dono !== 0) return `Exige ${NOS[e.exigeNo].nome}.`;
    const ex = (e.exige || []).filter(x => !temPredio(c, x)); if (ex.length) return `Exige ${ex.map(x => ED[x].nome).join(' e ')}.`;
    if (!c.predios.some(p => !p)) return 'Sem terreno livre. Demolir devolve metade do custo.';
    return falta(c, custoObra(c, id));
  }
  function construir(c, id, slot) {
    if (motivoObra(c, id) || c.predios[slot] || !(slot in c.predios)) return false;
    const k = custoObra(c, id), desc = c.efeitos.find(e => e.id === 'obraMetade') || null; c.ouro -= k.ouro; c.material -= k.material; c.efeitos = c.efeitos.filter(e => e.id !== 'obraMetade');
    c.obra = { id, slot, desc, dias: k.dias, total: k.dias, ouro: k.ouro, material: k.material }; return true;
  }
  function motivoMelhoria(c, slot) {
    const p = c.predios[slot]; if (!p || !ED[p.id].tropas.length) return 'Só edifícios de tropa têm melhoria.';
    if (p.melhorado) return 'Já melhorado.'; if (c.obra) return 'Já existe uma obra em andamento.'; return falta(c, custoObra(c, 'melhoria'));
  }
  function melhorar(c, slot) {
    if (motivoMelhoria(c, slot)) return false; const k = custoObra(c, 'melhoria'), desc = c.efeitos.find(e => e.id === 'obraMetade') || null; c.ouro -= k.ouro; c.material -= k.material; c.efeitos = c.efeitos.filter(e => e.id !== 'obraMetade');
    c.obra = { id: c.predios[slot].id, slot, desc, melhoria: true, dias: k.dias, total: k.dias, ouro: k.ouro, material: k.material }; return true;
  }
  function motivoDemolir(c, slot) {
    const p = c.predios[slot]; if (!p) return 'Terreno vazio.'; if (ED[p.id].inicial) return 'Os edifícios iniciais não podem ser demolidos.';
    if (c.obra && c.obra.slot === slot) return 'Há uma obra neste terreno.'; return null;
  }
  function demolir(c, slot) {
    if (motivoDemolir(c, slot)) return false; const e = ED[c.predios[slot].id]; c.ouro += Math.round(e.ouro / 2); c.material += Math.round(e.material / 2);
    c.predios[slot] = null; Object.keys(c.generais).forEach(g => { c.generais[g].vigor = Math.min(c.generais[g].vigor, vigorMax(c, g)); }); return true;
  }
  function cancelarObra(c) { if (!c.obra) return false; c.ouro += c.obra.ouro; c.material += c.obra.material; if (c.obra.desc) c.efeitos.push(c.obra.desc); c.obra = null; return true; }
  function concluirObra(c, ev) {
    const o = c.obra; if (!o) return; if (o.melhoria) c.predios[o.slot].melhorado = true; else c.predios[o.slot] = { id: o.id, melhorado: false };
    const marco = o.id + (o.melhoria ? '+' : ''), primeira = !c.erguidos.includes(marco); c.obra = null; if (primeira) c.erguidos.push(marco); // demolir e refazer não traz recrutas de novo
    if (primeira) ED[o.id].tropas.forEach(t => { c.reserva[t] += Math.round(o.melhoria ? U[t].cresc / 4 : crescimento(c, t) / 2); });
    if (ED[o.id].vigorMax && !o.melhoria) Object.keys(c.generais).forEach(g => { c.generais[g].vigor += ED[o.id].vigorMax; });
    anotar(c, o.melhoria ? `${ED[o.id].nome}: melhoria concluída.` : `Obra concluída: ${ED[o.id].nome}.`); ev.push({ t: 'obra', id: o.id, slot: o.slot, melhoria: !!o.melhoria });
    if (!o.melhoria) { c.est.obras = (c.est.obras || 0) + 1; disparar(c, 'obra', ev, { obra: o.id, total: c.est.obras }); }
  }

  /* ---------- Tropas ---------- */
  function somar(l, t, n) { const e = l.find(x => x[0] === t); if (e) e[1] += n; else if (n > 0) l.push([t, n]); for (let i = l.length - 1; i >= 0; i--) if (l[i][1] <= 0) l.splice(i, 1); }
  const temRecruta = (c, no) => no === 0 || (NOS[no].recruta && c.nos[no].dono === 0);
  /* Lugar de honra: a primeira criatura única de um exército não ocupa vaga; da segunda em diante, ocupa */
  const tiposDe = (c, ex) => new Set(ex.esq.map(e => e[0]).concat(c.comboios.filter(k => k.ex === ex.id).map(k => k.tipo)));
  const ocupadas = (c, ex) => { const l = [...tiposDe(c, ex)], u = l.filter(unica).length; return l.length - Math.min(1, u); };
  const cabe = (c, ex, t) => { const l = tiposDe(c, ex); return l.has(t) || (unica(t) && ![...l].some(unica)) || ocupadas(c, ex) < vagas(c, ex.general); };
  function distNos(c, a, b, soMeus) { // BFS; -1 se não há
    const d = { [a]: 0 }, f = [a]; for (let i = 0; i < f.length; i++) for (const v of viz(c, f[i])) if (d[v] === undefined && (!soMeus || c.nos[v].dono === 0 || v === b)) { d[v] = d[f[i]] + 1; f.push(v); } return d[b] === undefined ? -1 : d[b];
  }
  /* Dias até o reforço alcançar o exército: 0 no ponto de recrutamento; senão metade da distância. */
  function diasReforco(c, ex) {
    if (temRecruta(c, ex.no)) return 0; let m = 99; NOS.forEach((_, i) => { if (temRecruta(c, i)) { const d = distNos(c, i, ex.no); if (d >= 0) m = Math.min(m, d); } }); return Math.max(1, Math.ceil(m / 2) + modDecreto(c, 'comboio'));
  }
  /* destino: índice do exército ou 'guarnicao' */
  function motivoRecrutar(c, t, destino) {
    if (!crescimento(c, t)) { const e = Object.keys(ED).find(k => ED[k].tropas.includes(t)); return e ? `Construa ${ED[e].nome} para liberar.` : 'Esta tropa não se recruta.'; }
    if (c.reserva[t] <= 0) return D.lacunas('Sem recrutas agora. A leva chega em {levas}; nos outros meses vêm alguns voluntários.');
    if (c.ouro < U[t].ouro) return `${U[t].ouro - c.ouro === 1 ? 'Falta' : 'Faltam'} ${U[t].ouro - c.ouro} de Ouro para o primeiro.`;
    if (destino !== 'guarnicao' && !cabe(c, c.exercitos[destino], t)) return `Sem vaga de esquadrão (${vagas(c, c.exercitos[destino].general)} no nível atual). Envie à guarnição ou dispense um tipo.`;
    return null;
  }
  const maxRecrutar = (c, t) => Math.min(c.reserva[t] || 0, Math.floor(c.ouro / U[t].ouro));
  function recrutar(c, t, n, destino) {
    n = Math.min(n | 0, maxRecrutar(c, t)); if (n <= 0 || motivoRecrutar(c, t, destino)) return 0;
    c.reserva[t] -= n; c.ouro -= n * U[t].ouro; c.est.recrutas += n;
    if (destino === 'guarnicao') somar(c.guarnicao, t, n);
    else { const ex = c.exercitos[destino], d = diasReforco(c, ex); if (!d) somar(ex.esq, t, n); else { const k = c.comboios.find(k => k.ex === ex.id && k.tipo === t && k.dias === d); if (k) k.n += n; else c.comboios.push({ ex: ex.id, tipo: t, n, dias: d }); } c.est.maior = Math.max(c.est.maior, valorDe(ex.esq)); }
    return n;
  }
  /* Ouro que o recrutamento rápido deixa de lado: o decreto mais barato à mão, se nenhum está em vigor e há folga */
  function poupaDecreto(c) { if (decretoAtivo(c)) return 0; const l = Object.values(D.DECRETOS).filter(d => c.nos[d.no].dono === 0 && d.custo.ouro).map(d => d.custo.ouro), m = l.length ? Math.min(...l) : 0; return c.ouro >= m * 2 ? m : 0; }
  /* Recruta o que der, do mais valioso ao mais simples. Devolve {tipo:n}. */
  function recrutarTudo(c, destino, simular) {
    const g = simular ? JSON.parse(JSON.stringify(c)) : c, r = {}, guarda = poupaDecreto(c); g.ouro -= guarda;
    for (const t of ORDEM) { const n = recrutar(g, t, 9999, destino); if (n) r[t] = n; }
    g.ouro += guarda; return r;
  }
  /* Transferência entre exércitos ou guarnição, no mesmo lugar */
  function motivoTransferir(c, de, para, t) {
    const a = de === 'guarnicao' ? null : c.exercitos[de], b = para === 'guarnicao' ? null : c.exercitos[para], na = a ? a.no : 0, nb = b ? b.no : 0;
    if (a && b ? na !== nb : !temRecruta(c, a ? na : nb)) return a && b ? 'Os exércitos precisam estar no mesmo lugar.' : D.txt('soNosFortes');
    if (b && !cabe(c, b, t)) return 'O destino não tem vaga de esquadrão.'; return null;
  }
  function transferir(c, de, para, t, n) {
    if (motivoTransferir(c, de, para, t)) return false; const A = de === 'guarnicao' ? c.guarnicao : c.exercitos[de].esq, P = para === 'guarnicao' ? c.guarnicao : c.exercitos[para].esq;
    const e = A.find(x => x[0] === t); if (!e) return false; n = unica(t) ? e[1] : Math.min(n, e[1]); // companhia única não se divide
    if (de !== 'guarnicao' && A.length === 1 && n >= e[1]) return false;
    somar(A, t, -n); somar(P, t, n); return true;
  }
  /* Para onde vai uma tropa que se apresenta a um exército: sem vaga de esquadrão, fica na guarnição da base, e a tela avisa */
  const destinoDe = (c, exId, t) => (cabe(c, c.exercitos[exId], t) ? 'exercito' : 'guarnicao');
  function receber(c, ex, t, n, ev) { const d = destinoDe(c, ex.id, t); somar(d === 'exercito' ? ex.esq : c.guarnicao, t, n); if (d === 'guarnicao' && ev) ev.push({ t: 'semVaga', ex: ex.id, tipo: t, n }); return d; }

  /* Recrutas de graça, do mais valioso ao mais simples, até um valor em Ouro. Saem da reserva e entram no primeiro exército, ou na guarnição */
  function voluntarios(c, ouro, ev) { let resta = ouro; for (const t of ORDEM) { const n = Math.min(c.reserva[t] || 0, Math.floor(resta / U[t].ouro)); if (n <= 0) continue; c.reserva[t] -= n; resta -= n * U[t].ouro; c.est.recrutas += n; if (receber(c, c.exercitos[0], t, n, ev) === 'exercito' && ev) ev.push({ t: 'reforco', ex: 0, tipo: t, n }); } return ouro - resta; }

  /* ---------- Rotas ---------- */
  /* Caminho mais curto; passa por território próprio e termina no destino. */
  function rotaAte(c, ex, para) {
    if (para === ex.no) return []; const ant = { [ex.no]: -1 }, f = [ex.no];
    for (let i = 0; i < f.length; i++) for (const v of viz(c, f[i])) if (ant[v] === undefined) { ant[v] = f[i]; if (c.nos[v].dono === 0) f.push(v); }
    if (ant[para] === undefined) return null; const r = []; let k = para; while (k !== ex.no) { r.unshift(k); k = ant[k]; } return r;
  }
  function motivoMarchar(c, ex, para) {
    if (para === ex.no) return 'O exército já está aqui.'; const g = c.generais[ex.general];
    if (g.ferido > 0) return `${D.GENERAIS[ex.general].nome} se recupera por mais ${meses(g.ferido)}.`;
    if (!ex.esq.length) return 'O exército não tem tropas.';
    const r = rotaAte(c, ex, para); if (!r) return VIZINHOS[para].some(v => c.nos[v].dono === 0 && !viz(c, para).includes(v)) ? D.txt('estradaFechada') : 'Nenhuma estrada livre até aqui. Tome antes o lugar vizinho.';
    return null;
  }
  function definirRota(c, exId, para) { const ex = c.exercitos[exId]; if (motivoMarchar(c, ex, para)) return false; ex.rota = rotaAte(c, ex, para); return true; }
  const parar = (c, exId) => { c.exercitos[exId].rota = []; };
  function diasRota(c, ex, rota) { const r = rota || ex.rota; if (!r.length) return 0; if (!mods(c, ex.general).marcha) return r.length + ex.parado; let d = 0, i = 0; while (i < r.length) { d++; const a = r[i]; i++; if (i < r.length && c.nos[a].dono === 0 && c.nos[r[i]].dono === 0) i++; } return d + ex.parado; }

  /* ---------- Visão ---------- */
  function visao(c, i) { // 0 só ícone, 1 tipos e faixas, 2 exato
    if (c.nos[i].dono === 0 || c.nos[i].revelado) return 2; if (!viz(c, i).some(v => c.nos[v].dono === 0) && !c.exercitos.some(e => viz(c, i).includes(e.no))) return 0;
    return c.exercitos.some(e => mods(c, e.general).batedor) ? 2 : 1;
  }
  const faixaNumero = n => n <= 1 ? 'um só' : n < 5 ? 'poucos' : n < 10 ? 'um punhado' : n < 20 ? 'uma dezena' : n < 50 ? 'algumas dezenas' : n < 100 ? 'muitas dezenas' : 'uma centena ou mais';
  const faixaCurta = n => n <= 1 ? '1' : [100, 50, 20, 10, 5, 2].find(x => n >= x) + '+';
  const aviso = c => Math.max(0, ...c.predios.map(p => (p && ED[p.id].aviso) || 0));

  /* ---------- Batalhas ---------- */
  /* Casas Unidas: exército variado luta com ânimo; exército de um ou dois tipos, longe de casa, desanima */
  function uniao(tipos, regiao) { const v = tipos >= R.uniao.muitos ? 1 : tipos <= R.uniao.poucos && regiao >= R.uniao.regiao ? -1 : 0; return { v, tipos }; }
  const uniaoDe = (l, regiao) => uniao(new Set(l.map(e => e[0]).filter(t => !unica(t))).size, regiao);
  function ladoAliado(c, ex, extra, p) {
    const l = { esq: [], atq: c.permanente.atq, def: modConselho(c, 'def') + modDecreto(c, 'def'), moral: faixaMoral(c).comb, atqTipo: {} }, ad = adjacencias(c);
    c.efeitos.forEach(e => { if (e.id === 'atq') l.atq += e.v; if (e.id === 'def') l.def += e.v; });
    ad.forEach(id => { const a = ED[id].adj.atqTipo; for (const t in a) l.atqTipo[t] = (l.atqTipo[t] || 0) + a[t]; });
    if (ex) { const g = c.generais[ex.general]; l.esq = ex.esq.map(e => [e[0], e[1], Object.assign({ origem: 'ex' }, veterana(c, e[0]))]); if (!g.ferido) l.general = { id: ex.general, nivel: g.nivel, vigor: Math.min(g.vigor, vigorMax(c, ex.general)), vigorMax: vigorMax(c, ex.general), mods: mods(c, ex.general) }; }
    if (extra) l.esq = l.esq.concat(extra); l.uniao = uniaoDe(l.esq, p ? NOS[p.no].regiao : 0); l.moral += l.uniao.v; return l;
  }
  const furia = no => D.REGIOES[NOS[no].regiao].furia + (no === D.FINAL ? 1 : 0);
  /* Quem comanda a guarnição, enquanto estiver vivo */
  const comandante = (c, no) => { const m = D.COMANDANTES[no]; return m && !c.nos[no].jaTomado && c.nos[no].tropa.some(e => e[0] === m.tipo) ? m : null; };
  function furiaIncursao(i) { return D.REGIOES[NOS[i.origem].regiao].furia; }
  const linhaDaGuarnicao = (c, noCampo) => c.guarnicao.slice().sort((a, b) => valorDe([b]) - valorDe([a])).slice(0, Math.max(0, R.esquadroesCampo - 1 - noCampo));
  const miliciaPorLeva = c => Math.round(R.guarnicaoLeva * dif(c).milicia), milicia = c => Math.round((R.guarnicaoCapital + R.guarnicaoLeva * (leva(c) - 1)) * dif(c).milicia);
  function defensoresCapital(c, noCampo) {
    const d = Math.max(0, ...c.predios.map(p => (p && ED[p.id].defBase) || 0)), m = [[R.milicia, milicia(c), { origem: 'milicia', def: d }]];
    linhaDaGuarnicao(c, noCampo || 0).forEach(e => m.push([e[0], e[1], Object.assign({ origem: 'guarnicao', def: d }, veterana(c, e[0]))])); return m;
  }
  /* cfg para o motor de batalha a partir da batalha pendente */
  function cfgBatalha(c, p) {
    p = p || c.batalhas[0]; if (!p) return null; const ex = p.ex !== null && p.ex !== undefined ? c.exercitos[p.ex] : null, inc = p.inc ? c.incursoes.find(i => i.id === p.inc) : null;
    const emb = p.tipo !== 'capital' && c.efeitos.some(e => e.id === 'emboscada'), fu = inc ? furiaIncursao(inc) : furia(p.no);
    const cm = p.tipo === 'assalto' && comandante(c, p.no), m = cm ? cm.mods : {}, nosso = ladoAliado(c, ex, p.tipo === 'capital' ? defensoresCapital(c, ex ? ex.esq.length : 0) : null, p); if (m.moralInimiga) nosso.moral += m.moralInimiga;
    const cfg = { semente: p.semente, obst: NOS[p.no].obst, semRecuo: p.tipo === 'capital', atacante: p.tipo === 'assalto' ? 0 : 1, regiao: Math.max(1, NOS[p.no].regiao), emboscada: emb, no: p.no, comandante: cm ? p.no : null, enfermaria: taxaEnfermaria(c, ex ? ex.general : null).total, retirada: dif(c).retirada, eclipseUsos: R.eclipseUsos, inverno: inverno(dataDe(c)),
      lados: [nosso, { esq: (inc ? inc.esq : c.nos[p.no].tropa).map(e => e.slice()), atq: fu + dif(c).ataque, def: fu, atqTipo: m.atqTipo, defTipo: m.defTipo }] };
    MEC.cada('cfgBatalha', c, p, cfg); return cfg;
  }
  /* Estimativa para o painel do nó, sem precisar estar lá */
  function cfgHipotetica(c, exId, no) { const q = c.incursoes.find(x => x.no === no && x.esq.length); if (q) return cfgContraIncursao(c, exId, q.id); /* quem chega luta primeiro com a incursão parada ali */ return cfgBatalha(c, { tipo: 'assalto', ex: exId, no, semente: 1000 + no * 31 + c.dia }); }
  /* As duas contas que decidem o que fazer com uma incursão: ir até ela com um exército, ou esperar na base com o que há lá hoje
     (e com o exército, se "comEx"). Cada uma é um cfg para BATALHA.simular */
  const cfgContraIncursao = (c, exId, incId) => { const i = c.incursoes.find(x => x.id === incId); return i ? cfgBatalha(c, { tipo: 'incursao', no: i.no, ex: exId, inc: i.id, semente: 1000 + c.dia }) : null; };
  const cfgDefesaDaBase = (c, incId, comEx) => { const i = c.incursoes.find(x => x.id === incId); return i ? cfgBatalha(c, { tipo: 'capital', no: 0, ex: comEx === undefined ? null : comEx, inc: i.id, semente: 2000 + c.dia }) : null; };
  const novaBatalha = (c, p, ev) => { p.semente = inteiro(c, 1, 1e9); c.batalhas.push(p); ev.push(Object.assign({ t: 'batalha' }, p)); };

  /* Um exército chega a um lugar guardado. No primeiro assalto a alguns lugares, a história pode abrir uma porta antes da batalha. */
  function assaltar(c, no, ex, ev) {
    novaBatalha(c, { tipo: 'assalto', no, ex: ex.id }, ev); MEC.cada('noAssalto', c, no, ex, ev);
  }
  /* Um lugar nosso, sem incursão em cima */
  const seguro = (c, i) => c.nos[i].dono === 0 && !c.incursoes.some(x => x.no === i);
  /* Sai da frente do inimigo: volta para onde estava ou, se aquilo já caiu, para o lugar seguro mais perto */
  function recuarPara(c, ex) {
    let v = ex.antes; if (!seguro(c, v)) { v = NOS.map((_, i) => i).filter(i => seguro(c, i) && distNos(c, ex.antes, i) >= 0).sort((a, b) => distNos(c, ex.antes, a) - distNos(c, ex.antes, b) || a - b)[0]; if (v === undefined) v = 0; ex.antes = v; } ex.no = v; ex.rota = [];
  }
  function voltarCapital(c, ex) { ex.no = 0; ex.antes = 0; ex.rota = []; c.comboios.forEach(k => { if (k.ex === ex.id) k.dias = 1; }); }
  /* Aplica o resultado de uma batalha terminada (estado b do motor). Devolve o relatório. */
  function concluirBatalha(c, b) {
    const p = c.batalhas.shift(), ev = [], ex = p.ex !== null && p.ex !== undefined ? c.exercitos[p.ex] : null, venceu = b.vencedor === 0, recuo = b.motivo === 'recuo', inc = p.inc ? c.incursoes.find(i => i.id === p.inc) : null, no = NOS[p.no];
    const rel = { venceu, recuo, motivo: b.motivo, tipo: p.tipo, no: p.no, rodadas: b.rodada, esq: [], inim: [], saque: {}, moral: 0, xp: 0, eventos: ev, ex: p.ex };
    const taxa = venceu ? taxaEnfermaria(c, ex ? ex.general : null) : { total: dif(c).retirada, itens: [['Retirada dos feridos', dif(c).retirada]] }; rel.taxa = taxa;
    if (b.lados[0].general && ex) c.generais[ex.general].vigor = b.lados[0].general.vigor;
    /* Quem segura a retirada: com ela de pé, os caídos são socorridos como numa vitória; ela fica e não volta */
    const segura = recuo && ex ? b.esq.find(s => s.lado === 0 && s.n > 0 && unica(s.tipo) && doTraco(s.tipo, 'segura').length) : null, socorro = segura ? taxaEnfermaria(c, ex.general).total : 0;
    const novo = [], guarn = []; let abatido = 0;
    b.esq.forEach(s => {
      if (s.lado === 0) {
        const fim = s === segura ? 0 : s.n, perdeu = s.n0 - fim, u = unica(s.tipo); let volta = u && (s.n0 === 1 || fim <= 0) ? 0 : recuo ? Math.floor(perdeu * socorro / 100 + 0.5) : Math.floor(perdeu * taxa.total / 100 + 0.5); // de um só exemplar não há socorro; companhia se socorre enquanto sobrar alguém
        if (u && fim <= 0 && s !== segura) { const q = c.unicas && c.unicas[s.tipo], m = q && doTraco(s.tipo, 'caiu').map(f => f(c, s.tipo, q, { venceu })).find(Boolean); if (m === 'viva') volta = s.n0; else if (m && m.volta) { q.volta = c.dia + m.volta; q.n = s.n0; } }
        const fica = fim + volta;
        rel.esq.push({ tipo: s.tipo, antes: s.n0, perdeu, volta, fica, origem: s.origem });
        if (s.origem === 'ex') { if (fica > 0) somar(novo, s.tipo, fica); } else if (s.origem === 'guarnicao' && fica > 0) somar(guarn, s.tipo, fica);
        if (s.origem !== 'milicia') { c.est.baixas += perdeu - volta; c.est.recuperados += volta; } if (u && fica <= 0) { const q = c.unicas && c.unicas[s.tipo]; if (q && q.volta) (rel.voltam = rel.voltam || []).push(s.tipo); else perderUnica(c, s.tipo, rel); }
      } else { rel.inim.push({ tipo: s.tipo, antes: s.n0, perdeu: s.n0 - s.n }); abatido += (s.n0 - s.n) * U[s.tipo].ouro; c.est.abatidos += s.n0 - s.n; }
    });
    if (ex) { ex.esq = novo.length ? novo : [R.sobra.slice()]; }
    if (p.tipo === 'capital') { const lutou = new Set(b.esq.filter(s => s.origem === 'guarnicao').map(s => s.tipo)); c.guarnicao = guarn.concat(c.guarnicao.filter(e => !lutou.has(e[0]))); }
    c.efeitos = c.efeitos.filter(e => e.id !== 'emboscada' || p.tipo === 'capital'); c.est.batalhas++;
    const sobra = b.esq.filter(s => s.lado === 1 && s.n > 0).map(s => [s.tipo, s.n]);
    if (ex) { rel.xp = Math.round(venceu ? abatido : abatido * 0.5); ganharXp(c, ex.general, rel.xp, ev); }
    if (venceu) {
      ++c.est.vitorias; disparar(c, 'vitoria', ev, { total: c.est.vitorias }); rel.moral = mudarMoral(c, no.chefe && p.tipo === 'assalto' ? R.moralChefe : R.moralVitoria);
      if (no.chefe && p.tipo === 'assalto' && !c.nos[p.no].jaTomado && ex) ex.esq.forEach(e => { const q = unica(e[0]) && (c.unicas || {})[e[0]]; if (q) q.vet = (q.vet || 0) + 1; }); // veterana: cada chefe de região vencido com ela no exército
      if (p.tipo === 'assalto') { const sq = c.nos[p.no].jaTomado ? {} : no.saque, extra = 1 + ((ex && mods(c, ex.general).saque) || 0) / 100; if (sq.ouro) rel.saque.ouro = Math.round(sq.ouro * extra); if (sq.material) rel.saque.material = sq.material; tomarNo(c, p.no, ev, ex); }
      if (inc) { c.incursoes = c.incursoes.filter(i => i !== inc); c.sufoco = Math.max(0, c.sufoco - 1); c.est.incursoes++; rel.saque.ouro = Math.round(valorDe(inc.esq) * 0.12 * (1 + ((ex && mods(c, ex.general).saque) || 0) / 100) / 10) * 10; anotar(c, `Incursão destruída em ${no.nome}.`); }
      c.ouro += rel.saque.ouro || 0; c.material += rel.saque.material || 0;
    } else {
      if (recuo) { rel.moral = segura ? 0 : perderMoral(c, regra(c, 'moralRecuo')); if (p.tipo === 'assalto') recuarPara(c, ex); else if (ex) { const v = viz(c, ex.no).filter(v => seguro(c, v)).sort((a, d) => distNos(c, a, 0) - distNos(c, d, 0))[0]; if (v !== undefined) ex.no = v; else recuarPara(c, ex); ex.rota = []; } }
      else { c.est.derrotas++; if (inc) cobrar1(c, inc); rel.moral = perderMoral(c, regra(c, 'moralDerrota')); c.derrotaEm = c.dia; c.proxIncursao = Math.max(c.proxIncursao, c.dia + R.folegoDerrota); if (ex) { c.generais[ex.general].ferido = Math.max(1, R.mesesFerido + modDecreto(c, 'ferido')); voltarCapital(c, ex); } }
      const vazio = !sobra.length; // os dois lados caíram: é derrota, mas não sobrou inimigo para seguir adiante
      if (inc) { inc.esq = sobra; if (vazio) { c.incursoes = c.incursoes.filter(i => i !== inc); c.est.incursoes++; } } else { c.nos[p.no].tropa = sobra; c.nos[p.no].abalada = true; }
      anotar(c, recuo ? `Retirada de ${no.nome}.` : `Derrota em ${no.nome}.`);
      if (p.tipo === 'capital') { if (vazio) anotar(c, D.txt('capitalResiste')); else { c.fim = { venceu: false, motivo: 'capital' }; ev.push({ t: 'fim' }); } }
      else if (inc && !vazio) { const outro = c.exercitos.find(e => e !== ex && e.no === inc.no && e.esq.length); if (outro) novaBatalha(c, { tipo: 'incursao', no: inc.no, ex: outro.id, inc: inc.id }, ev); else chegadaIncursao(c, inc, ev); } // quem mais estiver no lugar ainda luta por ele
    }
    if (venceu && p.tipo === 'incursao' && ex.no === p.no && c.nos[p.no].dono === 1) { // vencida a incursão, resta a guarnição do nó
      if (c.nos[p.no].tropa.length) assaltar(c, p.no, ex, ev); else tomarNo(c, p.no, ev, ex);
    }
    if (p.tipo === 'capital' && venceu) anotar(c, D.txt('capitalResiste'));
    // batalhas que perderam o sentido
    c.batalhas = c.batalhas.filter(q => !(q.inc && !c.incursoes.some(i => i.id === q.inc)) && !(q.ex !== null && q.ex !== undefined && c.exercitos[q.ex].no !== q.no && q.tipo !== 'capital') && !(q.tipo === 'assalto' && c.nos[q.no].dono === 0));
    if (rel.luto) rel.moral += rel.luto; depoisDaBatalha(c, rel, ex); return rel;
  }
  /* Desistir antes do primeiro golpe: volta ao nó anterior, sem perdas. */
  function motivoEvitar(c) { const p = c.batalhas[0]; return !p ? 'Sem batalha.' : p.tipo === 'capital' ? D.txt('capitalFica') : p.tipo === 'incursao' && !p.buscou ? 'A incursão já está sobre o exército.' : null; } // quem foi até ela pode voltar
  function evitarBatalha(c) { if (motivoEvitar(c)) return false; const p = c.batalhas.shift(); recuarPara(c, c.exercitos[p.ex]); return true; }

  /* ---------- História: a fila de cenas ----------
     Cada item espera na ordem; enquanto houver item, o mês não passa.
     { k: 'telas', ref, geral, agua }  uma ou mais telas; ref é o caminho em DADOS ('ATOS.1.saida')
     { k: 'salto', porta, meses, mes, ano, novos }   { k: 'carta', id, data, zero, abriu }   { k: 'pagina', no, revelada }
     { k: 'conselho', n }   { k: 'segundo' }   { k: 'vala', n }
     "agenda" guarda o que toca mais adiante: { dia, porta }, { dia, ref } ou { dia, carta }. */
  /* Cada item guarda em "em" o mês em que entrou: se o calendário pular com ele na fila, o cabeçalho continua certo */
  const datado = (c, it) => { if (!it.em) it.em = dataDe(c); return it; }, por = (c, ...l) => { c.fila.push(...l.map(it => datado(c, it))); }, dataDoItem = (c, it) => (it && (it.data || it.em)) || dataDe(c);
  const NATOS = Object.keys(D.ATOS).map(Number).sort((a, b) => a - b), ULTIMO = D.ATOS[NATOS[NATOS.length - 1]] || {}; // o ato n termina quando o chefe dele cai; o último dura até o fim
  const ato = c => NATOS.find((n, i) => i === NATOS.length - 1 || !c.nos[D.ATOS[n].chefe].jaTomado) || 1;
  /* A pintura da tela: a primeira marca de "pinturaSe" que o jogador tem manda */
  const pinturaDe = (c, t, padrao) => { const m = t.pinturaSe && Object.keys(t.pinturaSe).find(k => temMarca(c, k)); return m ? t.pinturaSe[m] : t.pintura !== undefined ? t.pintura : padrao; };
  function telasDe(c, it) {
    const p = it.ref.split('.'), g = it.geral || geralDe(c), o = { geral: g, fora: !inverno(dataDoItem(c, it)) }, a = p[0] === 'ATOS' ? D.ATOS[p[1]] : null; let x = p.reduce((q, k) => q && q[k], D);
    if (typeof x === 'string') x = { texto: x, pintura: p[0] === 'UNICAS' ? D.UNICAS[p[1]].pintura || D.AMBIENTE.pinturaDerrota : ULTIMO.pintura };
    const telas = [].concat(x || []); MEC.cada('telas', c, it, telas);
    return telas.filter(t => !t.so || t.so === g).map((t, i) => ({ antes: !i && a && p[2] === 'saida' && a.prazo && indice(dataDoItem(c, it)) > indice(a.prazo) ? D.lacunas(CAL.atraso, { ano: a.prazo.ano }) : null, pintura: pinturaDe(c, t, a ? a.pintura : null), ano: t.ano, quem: t.quem, retrato: t.retrato, texto: comMais(c, t, variante(c, t, o)), fala: falaDe(c, t), margem: (t.margemGeral && t.margemGeral[g]) || t.margem, margemAssina: t.margemAssina }));
  }
  /* Fecha a cena da vez. Devolve eventos para o mapa. */
  function passarCena(c) {
    const it = c.fila[0], ev = []; if (!it || !(['telas', 'salto', 'pagina', 'vala'].includes(it.k) || (it.k === 'carta' && it.zero))) return ev; c.fila.shift();
    if (it.k === 'telas') {
      const x = it.ref.split('.').reduce((q, k) => q && q[k], D); [].concat(x || []).forEach(t => { if (!t.efeito) return; MEC.cada('efeitoDeCena', c, t.efeito, ev); if (t.efeito.moral) mudarMoral(c, t.efeito.moral); ev.push({ t: 'moralMuda', v: t.efeito.moral || 0 }); });
      disparar(c, 'cena', ev, { cena: it.ref });
    }
    if (it.k === 'pagina') ev.push({ t: 'pagina', no: it.no }); return ev;
  }
  /* O que estava marcado para este mês entra na fila; "tudo" adianta o resto, para nenhuma cena chegar depois de outra que a cita */
  function soltarAgenda(c, ev, tudo) {
    for (let i = 0; i < 9 && c.agenda.length; i++) { const k = c.agenda.findIndex(a => tudo || a.dia <= c.dia); if (k < 0) return; const a = c.agenda.splice(k, 1)[0]; if (!MEC.algum('naAgenda', c, a, ev)) { if (a.carta) porCarta(c, a.carta); else por(c, { k: 'telas', ref: a.ref }); c.portaDia = c.dia; } }
  }

  function tomarNo(c, i, ev, ex) {
    const n = c.nos[i], N = NOS[i], primeiro = !n.jaTomado, geral = ex ? ex.general : undefined; n.dono = 0; n.tropa = []; n.jaTomado = true; c.avanco = c.dia; ev.push({ t: 'tomado', no: i, primeiro });
    c.incursoes.filter(x => x.no === i && x.espera > 0).forEach(x => { ev.push({ t: 'incursaoDesfeita', id: x.id, no: i }); anotar(c, `A incursão que esperava em ${N.nome} se desfez.`); }); c.incursoes = c.incursoes.filter(x => !(x.no === i && x.espera > 0)); // sem o lugar, quem ainda se juntava ali vai embora
    anotar(c, primeiro ? N.tomado || D.txt('tomado', { no: N.nome }) : `${N.nome} foi retomado.`); if (!primeiro) return; n.tomadoEm = c.dia;
    if (i === D.FINAL) { c.fim = { venceu: true, geral }; c.fila = []; c.agenda = []; ev.push({ t: 'fim' }); return; }
    if (N.chefe && D.ATOS[N.chefe] && D.ATOS[N.chefe].saida) por(c, { k: 'telas', ref: `ATOS.${N.chefe}.saida`, geral });
    const v = Object.keys(D.ATOS).find(a => D.ATOS[a].virada && D.ATOS[a].virada.no === i); if (v) por(c, { k: 'telas', ref: `ATOS.${v}.virada`, geral });
    abrirMoldura(c); if (N.casaDepois) { if (D.CASAS[N.casaDepois].aguarda) { ev.push({ t: 'fala', quem: D.NARRADOR, texto: D.txt('casaGuardada') }); } else por(c, { k: 'pagina', no: i }); }
    if (N.chefe) { if (D.CONSELHOS[N.chefe]) por(c, { k: 'conselho', n: N.chefe }); c.treguaAte = c.dia + R.treguaChefe; c.proxIncursao = Math.max(c.proxIncursao, c.dia + R.treguaChefe); }
    const V = (N.chefe && D.ATOS[N.chefe] && D.ATOS[N.chefe].aoVencer) || {}; if (V.segundo && c.exercitos.length < 2 && Object.keys(D.GENERAIS).length > 1) por(c, { k: 'segundo' }); if (V.limpaIncursoes) c.incursoes = []; // quem estava na estrada perde o contrato
    MEC.cada('aoTomar', c, i, ev, geral);
    const im = Object.keys(D.CARTAS).find(k => D.CARTAS[k].classe === 'imediata' && (D.CARTAS[k].quando || {}).depois === i && !c.cartasUsadas.includes(k)), cap = c.agenda.find(a => a.ref); if (im) { if (cap) c.agenda.push({ dia: cap.dia, carta: im }); else porCarta(c, im); } // a captura vem antes de qualquer outra carta
    else if (v && +v === NATOS[0] && !c.cartasUsadas.length && PRIMEIRA) porCarta(c, PRIMEIRA); // quem correu até aqui ainda não leu a primeira carta
    disparar(c, 'tomado', ev, { no: i });
  }
  function abrirMoldura(c) { if (c.moldura || !D.MOLDURA) return; c.moldura = true; por(c, { k: 'telas', ref: 'MOLDURA' }); }
  function escolherConselho(c, id) {
    const it = c.fila[0]; if (!it || it.k !== 'conselho') return false; const k = D.CONSELHOS[it.n], o = k.opcoes.find(x => x.id === id); if (!o) return false;
    c.conselhos.push(id); c.fila.shift(); c.est.escolhas.push({ de: k.titulo, nome: o.nome, eco: '' }); anotar(c, `${o.nome}.`, k.titulo); return true;
  }
  function escolherSegundo(c, id) {
    const it = c.fila[0]; if (!it || it.k !== 'segundo' || c.generais[id]) return false; const nv = Math.max(1, c.generais[c.exercitos[0].general].nivel - 1); novoGeneral(c, id, nv); c.generais[id].pendentes = nv - 1;
    c.exercitos.push(exercitoNovo(c, id, R.segundoExercito.map(e => e.slice()))); c.fila.shift(); anotar(c, `${D.GENERAIS[id].nome} assume o segundo exército.`); return true;
  }

  /* ---------- Depois de cada batalha: a conta dos de pé e quem comenta ---------- */
  function depoisDaBatalha(c, rel, ex) {
    const antes = rel.esq.reduce((t, e) => t + e.antes, 0), mortos = rel.esq.reduce((t, e) => t + (e.origem === 'milicia' ? 0 : e.perdeu - e.volta), 0), muito = mortos >= antes * 0.25; rel.mortos = mortos;
    MEC.cada('aposBatalha', c, rel, ex, { mortos, muito });
    if (c.fim) return; const ev = rel.eventos; if (rel.venceu && c.est.vitorias === 1) abrirMoldura(c); else if (rel.venceu) { if (muito) disparar(c, 'muitasBaixas', ev); else if (!mortos) disparar(c, 'semBaixas', ev); }
    else if (!rel.recuo) disparar(c, 'derrota', ev);
  }

  /* ---------- Falas soltas: no máximo uma por mês; as que só tocam uma vez esperam a vez delas ---------- */
  function falar(c, quem, id, ev) {
    const f = D.FALAS[quem][id], k = quem + '.' + id, F = c.falas; if (f.uma) { if (F.ditas.includes(k)) return; F.ditas.push(k); } if (F.dia === c.dia) { if (f.uma) F.fila.push(k); return; } dizer(c, k, ev);
  }
  function dizer(c, k, ev) { const [quem, id] = k.split('.'), l = D.FALAS[quem][id].falas, g = c.falas.giro[k] || 0; c.falas.giro[k] = g + 1; c.falas.dia = c.dia; ev.push({ t: 'fala', quem, texto: l[g % l.length] }); anotar(c, `“${l[g % l.length]}”`, D.PESSOAS[quem].nome); } // fica no diário para quem não leu a tempo
  /* Gatilhos: quem fala, ou o que acontece, em cada momento da campanha. A lista é da campanha (D.GATILHOS); a ordem dela é a ordem aqui.
     quando: vitoria, derrota, muitasBaixas, semBaixas, lugarPerdido, marchaParada, obra, leva, cena, tomado, mes.
     Condições: no, obra, cena, total, depoisDe (lugar já tomado, há "meses" ou mais), antesDe, desde (data), mes, ato, marca, semBatalha, incursaoEm.
     O que faz: fala [quem, id], carta (id) ou mostra (caminho de uma cena). */
  const GATILHOS = {}; D.GATILHOS.forEach(g => { (GATILHOS[g.quando] = GATILHOS[g.quando] || []).push(g); });
  function disparar(c, quando, ev, o) {
    o = o || {}; for (const g of GATILHOS[quando] || []) {
      if (['no', 'obra', 'cena', 'total'].some(k => g[k] !== undefined && g[k] !== o[k])) continue; const p = g.depoisDe !== undefined && c.nos[g.depoisDe]; if (p && !(p.jaTomado && c.dia - p.tomadoEm >= (g.meses || 0))) continue;
      if ((g.antesDe !== undefined && c.nos[g.antesDe].jaTomado) || (g.desde && indice(dataDe(c)) < indice(g.desde)) || (g.mes && dataDe(c).mes !== g.mes) || (g.ato && !g.ato.includes(ato(c))) || (g.marca && !g.marca.some(m => temMarca(c, m))) || (g.semBatalha && c.batalhas.length) || (g.incursaoEm && !c.incursoes.some(x => etaIncursao(c, x) <= g.incursaoEm))) continue;
      if (g.fala) falar(c, g.fala[0], g.fala[1], ev); if (g.carta && !c.cartasUsadas.includes(g.carta)) porCarta(c, g.carta); if (g.mostra && !c.mostradas.includes(g.mostra)) { c.mostradas.push(g.mostra); por(c, { k: 'telas', ref: g.mostra }); }
    }
  }
  function falasDoMes(c, ev) {
    disparar(c, 'mes', ev);
    if (c.falas.fila.length && c.falas.dia !== c.dia) dizer(c, c.falas.fila.shift(), ev);
  }
  /* Frase que acompanha uma carta, ou null */
  function falaDaCarta(id, data) { const f = D.FALA_NA_CARTA[id]; if (!f || (f[2] && f[2].soInverno && !inverno(data))) return null; return { quem: f[0], texto: D.FALAS[f[0]][f[1]].falas[0] }; }

  /* ---------- Incursões ---------- */
  function regiaoAtual(c) { const i = NOS.findIndex((n, k) => n.chefe && c.nos[k].dono === 1 && !c.nos[k].jaTomado); return NOS[i < 0 ? D.FINAL : i].regiao; }
  /* Quem vem apanhando recebe incursões menores até se levantar: nenhuma campanha fica presa num ciclo de derrotas */
  const folga = c => Math.max(regra(c, 'folgaMin'), 1 - regra(c, 'folgaPasso') * c.sufoco), cobrar1 = (c, inc) => { if (!inc.cobrou) { inc.cobrou = true; c.sufoco = Math.min(4, c.sufoco + 1); } };
  function criarIncursao(c, ev) {
    const reg = regiaoAtual(c), cand = NOS.map((n, i) => i).filter(i => NOS[i].regiao === reg && c.nos[i].dono === 1 && !c.nos[i].jaTomado && !c.batalhas.some(q => q.no === i)).sort((a, b) => valorDe(guarnicaoPlena(NOS[b], dif(c), leva(c)).filter(e => !U[e[0]].chefe)) - valorDe(guarnicaoPlena(NOS[a], dif(c), leva(c)).filter(e => !U[e[0]].chefe)));
    if (!cand.length) return null; const o = cand[0], mx = c.efeitos.find(e => e.id === 'incursaoMaior'), f = (mx ? 1 + mx.v / 100 : 1) * (1 - regra(c, 'incursaoVaria') + 2 * regra(c, 'incursaoVaria') * sorte(c)); c.efeitos = c.efeitos.filter(e => e !== mx);
    // o inimigo mede o seu maior exército: a incursão é uma parte dele, entre um mínimo e um teto dados pela maior guarnição da região
    const base = guarnicaoPlena(NOS[o], dif(c), leva(c)).filter(e => !U[e[0]].chefe), vb = valorDe(base), nosso = Math.max(...c.exercitos.map(e => valorDe(e.esq))), total = lim(nosso * dif(c).incursaoMede, vb * dif(c).incursaoPiso, vb * regra(c, 'incursaoTeto')) * f * folga(c) * (dif(c).incursaoRampa[c.seqInc] || 1) * ((dif(c).incursaoPorAto || [])[ato(c) - 1] || 1) * (1 + modDecreto(c, 'incursao') / 100), tipos = base.slice().sort((a, b) => b[1] * U[b[0]].ouro - a[1] * U[a[0]].ouro).slice(0, 4), soma = valorDe(tipos);
    const esq = tipos.map(([t, n]) => [t, Math.max(1, Math.round(n * total / soma))]);
    const inc = { id: ++c.seqInc, origem: o, no: o, esq, espera: 1, vista: false }; c.incursoes.push(inc); inc.espera += Math.max(0, 3 - etaIncursao(c, inc)); // ninguém chega à base sem três meses de aviso
    c.proxIncursao = Math.max(c.proxIncursao, c.dia) + dif(c).incursaoIntervalo; verIncursao(c, inc, ev); anotar(c, `Uma incursão deixa ${NOS[o].nome}.`); return inc;
  }
  function rotaIncursao(c, inc) { const d = NOS.map((_, i) => distNos(c, i, 0)); let k = inc.no; const r = []; while (k !== 0) { k = viz(c, k).slice().sort((a, b) => d[a] - d[b] || (c.nos[b].dono === 1) - (c.nos[a].dono === 1) || a - b)[0]; r.push(k); } return r; }
  function etaIncursao(c, inc) { const r = rotaIncursao(c, inc); return inc.espera + r.length + r.slice(0, -1).filter(i => c.nos[i].dono === 0).length; }
  function verIncursao(c, inc, ev) { if (!inc.vista) { inc.vista = true; ev.push({ t: 'incursao', id: inc.id, dias: etaIncursao(c, inc) }); } }
  function chegadaIncursao(c, inc, ev) { // toma o nó onde está, se for nosso
    if (inc.no !== 0 && c.nos[inc.no].dono === 0) { cobrar1(c, inc); c.nos[inc.no].dono = 1; c.nos[inc.no].tropa = []; inc.espera = 1; inc.esq.forEach(e => { e[1] = Math.max(1, Math.round(e[1] * (1 - regra(c, 'incursaoDesgaste') / 100))); }); const m = perderMoral(c, regra(c, 'moralNo')); ev.push({ t: 'perdido', no: inc.no, moral: m }); anotar(c, `${NOS[inc.no].nome} caiu.`); disparar(c, 'lugarPerdido', ev, { no: inc.no }); }
  }
  function moverIncursoes(c, ev) {
    for (const inc of c.incursoes.slice()) {
      if (c.batalhas.some(b => b.inc === inc.id)) continue; if (inc.espera > 0) { inc.espera--; continue; }
      const p = rotaIncursao(c, inc)[0]; if (p === undefined) continue; const de = inc.no; inc.no = p; ev.push({ t: 'incursaoAnda', id: inc.id, de, para: p });
      const ex = c.exercitos.find(e => e.no === p && e.esq.length);
      if (p === 0) { novaBatalha(c, { tipo: 'capital', no: 0, ex: ex ? ex.id : null, inc: inc.id }, ev); if (ex) ex.rota = []; }
      else if (ex) { ex.rota = []; novaBatalha(c, { tipo: 'incursao', no: p, ex: ex.id, inc: inc.id }, ev); }
      else chegadaIncursao(c, inc, ev);
    }
  }

  /* ---------- Cartas ---------- */
  /* Condições de cartas, boatos, festas, vozes e estrofes: a mesma lista para tudo. Sem condição, serve sempre.
     ato, mes, estacao (listas ou um só), ano (o mínimo), depois e antes (lugar tomado), marca (uma delas), semMarca (nenhuma), cartaAntes, mesesDepois { carta, n },
     valas (o mínimo), baixas, unica (alguma viva), moral (id da faixa), decreto (em vigor), exercitoEm (lugar), venceu (a campanha acabou bem).
     o.naPorta: ato não conta; o.semPrazo: mesesDepois não conta */
  function serve(c, q, o) {
    if (!q) return true; o = o || {}; const L = x => [].concat(x), d = dataDe(c), usou = id => c.cartasUsadas.includes(id), ha = id => (usou(id) ? c.dia - ((c.cartasDia || {})[id] || 0) : -1);
    return !((q.ato && !o.naPorta && !L(q.ato).includes(ato(c))) || (q.mes && !L(q.mes).includes(d.mes)) || (q.estacao && !L(q.estacao).includes(infoMes(d).estacao)) || (q.ano && d.ano < q.ano)
      || (q.depois !== undefined && !c.nos[q.depois].jaTomado) || (q.antes !== undefined && c.nos[q.antes].jaTomado) || (q.marca && !L(q.marca).some(m => temMarca(c, m))) || (q.semMarca && L(q.semMarca).some(m => temMarca(c, m)))
      || (q.cartaAntes && !usou(q.cartaAntes)) || (q.mesesDepois && (o.semPrazo ? !usou(q.mesesDepois.carta) : ha(q.mesesDepois.carta) < q.mesesDepois.n)) || (q.valas && !(c.cerco && c.cerco.valas >= q.valas)) || (q.baixas && !c.est.baixas)
      || (q.unica && !Object.values(c.unicas || {}).some(u => u.viva)) || (q.moral && faixaMoral(c).id !== q.moral) || (q.decreto && !(decretoAtivo(c) && c.decreto.id === q.decreto)) || (q.exercitoEm !== undefined && !c.exercitos.some(e => e.no === q.exercitoEm)) || (q.venceu && !(c.fim && c.fim.venceu)));
  }
  /* Uma carta pode sair? Na porta, o ato e a data não contam; o resto conta. */
  function cartaPode(c, id, naPorta, semPrazo) {
    const k = D.CARTAS[id]; return !c.cartasUsadas.includes(id) && (naPorta || !k.data || indice(dataDe(c)) >= indice(k.data)) && serve(c, k.quando, { naPorta, semPrazo });
  }
  function porCarta(c, id, data, zero) {
    const k = D.CARTAS[id], it = { k: 'carta', id }; if (data) it.data = data; if (zero) it.zero = true; c.cartasUsadas.push(id); c.ultimaCarta = c.dia; c.ultimaId = id; (c.cartasDia = c.cartasDia || {})[id] = c.dia;
    if (k.aoAbrir) for (const m in k.aoAbrir) if (temMarca(c, m)) { aplicarEf(c, k.aoAbrir[m], k.titulo, []); it.abriu = m; break; } por(c, it);
  }
  /* No fim do mês, sem batalha nem cena à espera, sai no máximo uma carta: vale a primeira regra que servir.
     A campanha pode trocar as classes, a ordem e o intervalo: MECANICA.cartas.classes = [['porta', 1], ['fio', 2], ['encontro', 1], ['solta', 4]] */
  const CLASSES = M.cartas.classes || [['porta', M.cartas.intervaloPorta], ['fio', M.cartas.intervaloFio], ['solta', M.cartas.intervaloSolta]];
  function sairCarta(c) {
    if (c.batalhas.length || c.fila.length || c.portaDia === c.dia) return; const O = D.ORDEM_CARTAS, faz = c.dia - c.ultimaCarta, seria = !((D.CARTAS[c.ultimaId] || {}).comica), pode = id => cartaPode(c, id) && (seria || !D.CARTAS[id].comica), acha = l => l.find(pode); // nunca duas cartas cômicas seguidas
    if (!c.cartasUsadas.length && PRIMEIRA) return porCarta(c, PRIMEIRA); const im = acha(Object.keys(D.CARTAS).filter(k => D.CARTAS[k].classe === 'imediata')); if (im) return porCarta(c, im);
    const REGRAS_ = CLASSES.map(([k, meses]) => ({ classe: k, acha: () => (faz >= meses ? acha(O[k] || []) : null) })); MEC.cada('regrasDeCarta', c, REGRAS_, { faz, pode }); // uma mecânica pode pôr as dela na ordem
    for (const r of REGRAS_) { const id = r.acha(); if (id) { porCarta(c, id); MEC.cada('saiuCarta', c, r.classe, id); return; } }
  }
  const PRIMEIRA = (D.ORDEM_CARTAS.fio || [])[0]; // a carta que abre a história
  const cartaAtual = c => { const it = c.fila[0]; return it && it.k === 'carta' ? D.CARTAS[it.id] : null; };
  /* A carta como o jogador a lê, com variantes, datas e a linha que lembra o que ele fez */
  function lerCarta(c) {
    const it = c.fila[0], k = cartaAtual(c); if (!k) return null; const g = geralDe(c), data = dataDoItem(c, it), fora = !inverno(data), eco = k.ecoMarca && Object.keys(k.ecoMarca).find(m => temMarca(c, m));
    return { id: it.id, titulo: k.titulo, arte: k.arte, data, texto: variante(c, k, { geral: g, fora, zero: it.zero }), lembra: eco ? k.ecoMarca[eco] : null, fala: it.zero ? null : falaDaCarta(it.id, data), abriu: it.abriu ? k.aoAbrir[it.abriu] : null, zero: !!it.zero, faixa: k.faixa, costume: k.costume,
      opcoes: it.zero ? [] : k.opcoes.map((o, i) => ({ nome: (k.nomeGeral && k.nomeGeral[g] && k.nomeGeral[g][i]) || o.nome, ef: o.unidadeUnica ? Object.assign({ unica: o.unidadeUnica }, o.ef) : o.ef, nota: i === fiado(c) ? 'Não há com que pagar tudo. A coluna dá o que tem.' : o.nota, voz: o.voz, volta: o.volta, motivo: motivoOpcao(c, i) })) };
  }
  const quantos = (l, t) => (l.find(x => x[0] === t) || [0, 0])[1];
  const doExercito = (ex, t) => Math.max(0, quantos(ex.esq, t) - (ex.esq.length === 1 ? 1 : 0)); // o exército nunca fica vazio
  const disponiveis = (c, ex, t) => doExercito(ex, t) + quantos(c.guarnicao, t);
  function cobrar(c, ex, t, n) { const a = Math.min(n, doExercito(ex, t)); somar(ex.esq, t, -a); somar(c.guarnicao, t, -(n - a)); }
  /* Por que uma opção está fechada, ou null. Rede de segurança: uma carta nunca prende a campanha. Se nenhuma opção cabe no bolso,
     abre a que menos falta, e a coluna paga com o que tiver (afiado). */
  function motivoOpcao(c, i) { const m = motivoSeco(c, i); return m && i === fiado(c) ? null : m; }
  function fiado(c) {
    const k = cartaAtual(c); if (!k) return -1; const l = k.opcoes.map((_, j) => j); if (l.some(j => !motivoSeco(c, j))) return -1; const un = o => o.unidadeUnica || o.ef.unica, ex = c.exercitos[0];
    const falta = j => { const o = k.opcoes[j], e = o.ef; let v = (o.exige && !temPredio(c, o.exige) ? 1e6 : 0) + (un(o) && (c.unicas || {})[un(o)] ? 1e6 : 0); for (const [r, peso] of [['ouro', 1], ['material', 8], ['graca', 60]]) v += Math.max(0, -(e[r] || 0) - c[r]) * peso; for (const t in e.tropas || {}) v += Math.max(0, -e.tropas[t] - disponiveis(c, ex, t)) * U[t].ouro; return v; };
    return l.sort((a, b) => falta(a) - falta(b) || a - b)[0];
  }
  function motivoSeco(c, i) {
    const k = cartaAtual(c), o = k && k.opcoes[i]; if (!o) return 'Sem carta.'; const e = o.ef, ex = c.exercitos[0];
    for (const r of ['ouro', 'material', 'graca']) if (e[r] < 0 && c[r] < -e[r]) return `${-e[r] - c[r] === 1 ? 'Falta' : 'Faltam'} ${-e[r] - c[r]} de ${D.RECURSOS[r].nome}.`; if (o.exige && !temPredio(c, o.exige)) return `Exige ${ED[o.exige].nome}.`;
    if (e.tropas) for (const t in e.tropas) if (e.tropas[t] < 0 && disponiveis(c, ex, t) < -e.tropas[t]) return `Precisa de ${-e.tropas[t]} ${U[t].nome}. Disponíveis: ${disponiveis(c, ex, t)}. Pelo menos um soldado deve permanecer no exército.`;
    const un = o.unidadeUnica || e.unica; if (un && (c.unicas || {})[un]) return `${U[un].um} já passou por aqui.`;
    return null;
  }
  function aplicarEf(c, e, nome, ev) {
    const ex = c.exercitos[0], g = c.generais[ex.general];
    if (e.ouro) c.ouro = Math.max(0, c.ouro + e.ouro); if (e.ouroPct) c.ouro = Math.round(c.ouro * (1 + e.ouroPct / 100)); if (e.material) c.material = Math.max(0, c.material + e.material); if (e.graca) c.graca = Math.max(0, c.graca + e.graca); if (e.moral) mudarMoral(c, e.moral); if (e.moralFixa) { c.moral = e.moralFixa; c.moralZero = 0; }
    if (e.tropas) for (const t in e.tropas) if (e.tropas[t] < 0) cobrar(c, ex, t, -e.tropas[t]); else receber(c, ex, t, e.tropas[t], ev);
    if (e.atq) c.efeitos.push({ id: 'atq', v: e.atq.v, ate: c.dia + e.atq.dias, nome }); if (e.def) c.efeitos.push({ id: 'def', v: e.def.v, ate: c.dia + e.def.dias, nome });
    if (e.emboscada) c.efeitos.push({ id: 'emboscada', nome }); if (e.obraMetade) c.efeitos.push({ id: 'obraMetade', nome }); if (e.cavMais) c.efeitos.push({ id: 'cavMais', v: e.cavMais, nome });
    if (e.incursaoMaior) c.efeitos.push({ id: 'incursaoMaior', v: e.incursaoMaior, nome }); if (e.vigorMax) { c.permanente.vigorMax += e.vigorMax; g.vigor += e.vigorMax; } if (e.atqPerm) c.permanente.atq += e.atqPerm;
    if (e.vigor) g.vigor = Math.min(vigorMax(c, ex.general), g.vigor + e.vigor); if (e.parar) ex.parado += e.parar;
    if (e.recrutasOuro) voluntarios(c, e.recrutasOuro, ev); if (e.unica) ganharUnica(c, e.unica, ev); if (e.baixas) { const m = ex.esq.filter(x => !unica(x[0])).sort((a, b) => b[1] * U[b[0]].ouro - a[1] * U[a[0]].ouro)[0]; if (m) { const q = Math.min(m[1] - 1, Math.max(1, Math.round(m[1] * e.baixas / 100))); m[1] -= q; c.est.baixas += q; } }
    if (e.revelar) NOS.map((_, k) => k).filter(k => c.nos[k].dono === 1 && !c.nos[k].revelado && !NOS[k].chefe).slice(0, e.revelar).forEach(k => { c.nos[k].revelado = true; ev.push({ t: 'revelado', no: k }); });
  }
  /* Devolve { eco, ev, extra }: a frase do diário, os eventos para o mapa e, se houve sorteio, o efeito que saiu */
  function decidirCarta(c, i) {
    if (motivoOpcao(c, i)) return null; const it = c.fila[0], k = cartaAtual(c), g = geralDe(c), o = k.opcoes[i], nome = (k.nomeGeral && k.nomeGeral[g] && k.nomeGeral[g][i]) || o.nome, ev = []; let eco = (k.ecoGeral && k.ecoGeral[g] && k.ecoGeral[g][i]) || o.eco, marca = o.marca, extra = null;
    aplicarEf(c, o.ef, nome, ev); if (o.unidadeUnica) ganharUnica(c, o.unidadeUnica, ev); if (o.guarnicaoInimiga) mexerGuarnicao(c, o.guarnicaoInimiga); if (o.sorteio) { const x = sorte(c) < o.sorteio.chance ? o.sorteio.sim : o.sorteio.nao; aplicarEf(c, x.ef, nome, ev); eco = x.eco; marca = x.marca; extra = x.ef; } marcar(c, marca);
    c.est.escolhas.push({ id: `${it.id}.${chaveOpcao(k.opcoes, i)}`, de: k.titulo, nome, eco }); anotar(c, eco, k.titulo); c.fila.shift(); const depois = []; if (k.cena) depois.push({ k: 'telas', ref: `CARTAS.${it.id}.cena` });
    NOS.forEach((n, no) => { if (n.casaDepois && D.CASAS[n.casaDepois].aguarda === it.id && c.nos[no].jaTomado) depois.push({ k: 'pagina', no, revelada: true }); }); c.fila.unshift(...depois.map(x => datado(c, x))); return { eco, ev, extra };
  }

  /* ---------- Criaturas únicas ----------
     Moram em D.UNICAS, com a ficha inteira de uma tropa e mais: n (quantos chegam, 1 se nada disser), chegada, morte (a cena da perda), vivo e morto (para o fim).
     Entram só por carta: "unidadeUnica: id" na opção, ou "unica: id" no efeito. Não se recrutam nem se dividem. A primeira de cada exército tem lugar de honra;
     sem lugar, fica na guarnição. Quando a última cai, a história conta e ela não volta, a não ser que o traço dela diga outra coisa (MECANICAS.traco).
     O estado guarda { dia, viva, caiu, vet (chefes vencidos com ela), volta (mês em que reaparece), voltou }. */
  const doTraco = (t, g) => U[t].tracos.map(k => MECANICAS.tracos[k]).filter(q => q && q[g]).map(q => q[g]), veterana = (c, t) => { const q = unica(t) && (c.unicas || {})[t]; return q && q.vet ? { vet: q.vet } : null; };
  function ganharUnica(c, id, ev) {
    c.unicas = c.unicas || {}; if (c.unicas[id]) return; c.unicas[id] = { dia: c.dia, viva: true }; const x = D.UNICAS[id], onde = receber(c, c.exercitos[0], id, (x && x.n) || 1, ev); if (ev) ev.push({ t: 'unica', id, onde });
    anotar(c, (x && x.chegada) || `${U[id].nome} ${(x && x.n) > 1 ? 'se juntam' : 'se junta'} ${onde === 'exercito' ? 'ao exército' : 'à guarnição'}.`);
  }
  function perderUnica(c, id, rel) {
    const x = D.UNICAS[id], q = c.unicas && c.unicas[id]; if (!q || !q.viva) return; q.viva = false; q.caiu = c.dia; (rel.unicas = rel.unicas || []).push(id); rel.luto = (rel.luto || 0) + mudarMoral(c, R.moralUnica); anotar(c, (x && (x.diario || (typeof x.morte === 'string' && x.morte))) || `${U[id].nome}: ${(x && x.n) > 1 ? 'caíram' : 'caiu'}.`, U[id].nome);
    if (x && x.morte) por(c, { k: 'telas', ref: `UNICAS.${id}.morte` });
  }
  /* Todo mês: quem prometeu voltar volta, e quem se refaz se refaz */
  function mesDasUnicas(c, ev) {
    for (const id in c.unicas || {}) {
      const q = c.unicas[id], max = (D.UNICAS[id] || {}).n || 1; if (q.volta && c.dia >= q.volta) { delete q.volta; somar(c.guarnicao, id, q.n || max); ev.push({ t: 'unicaVolta', id }); anotar(c, `${U[id].nome}: de volta a ${NOS[0].nome}.`); }
      if (!q.viva) continue; const l = [c.guarnicao, ...c.exercitos.map(e => e.esq)].find(l => quantos(l, id)); if (l) doTraco(id, 'mes').forEach(f => f(c, id, q, { n: quantos(l, id), max, repor: k => somar(l, id, k) }));
    }
  }
  /* O perigo de uma batalha para cada criatura única que entra nela: [{ id, n, chance }], chance de não voltar, de 0 a 1. Para avisar antes de lutar */
  function riscoDasUnicas(c, cfg, vezes) {
    const n = vezes || 16, l = cfg.lados[0].esq.filter(e => unica(e[0])).map(e => ({ id: e[0], n: e[1], chance: 0 })); if (!l.length) return l;
    for (let i = 0; i < n; i++) { const b = B.resolver(B.criar(Object.assign({}, cfg, { semente: (cfg.semente + 7919 * (i + 1)) | 0 }))); b.esq.forEach(s => { if (s.lado || s.n > 0) return; const u = l.find(q => q.id === s.tipo); if (u && !doTraco(u.id, 'caiu').some(f => f(c, u.id, Object.assign({}, c.unicas && c.unicas[u.id]), { venceu: b.vencedor === 0 }))) u.chance += 1 / n; }); } return l;
  }

  /* ---------- A faixa do mês: uma linha por mês, sem parar o avanço nem tocar no sorteio da campanha ----------
     Na ordem: festa, dia menor, boato. c.faixa = { dia, tipo, nome, povo, texto, pintura } fica até o mês seguinte, e tudo vai para o diário.
     D.CALENDARIO.festas[id]: { nome, povo, mes, ef, pintura, aCada (anos), texto, anos: { ano: { texto, quando } }, outros: [textos] }
     D.CALENDARIO.dias[id]:   { nome, mes, dia, texto, quando }
     D.RUMORES: [{ tipo, texto, quem, quando }]; nenhum se repete, e os que dependem de lugar ou de escolha passam na frente. */
  function vidaDoMes(c, ev) {
    const d = dataDe(c), poe = f => { c.faixa = Object.assign({ dia: c.dia }, f); ev.push(Object.assign({ t: f.tipo === 'boato' ? 'rumor' : 'festa' }, f)); anotar(c, f.texto, f.nome || 'Boato'); }; delete c.faixa;
    const festas = Object.values(CAL.festas || {}).filter(f => f.mes === d.mes && (!f.aCada || d.ano % f.aCada === 0) && serve(c, f.quando)).sort((a, b) => (b.aCada || 0) - (a.aCada || 0));
    festas.forEach(f => { if (f.ef) aplicarEf(c, f.ef, f.nome, ev); }); // a mais rara dá a frase; todas dão o efeito
    if (festas.length) { const f = festas[0], a = (f.anos || {})[d.ano], l = f.outros || []; poe({ tipo: 'festa', nome: f.nome, povo: f.povo, pintura: f.pintura, texto: a && serve(c, a.quando) ? a.texto : l.length ? l[d.ano % l.length] : f.texto }); return; }
    const dia = Object.values(CAL.dias || {}).find(x => x.mes === d.mes && serve(c, x.quando)); if (dia) { poe({ tipo: 'dia', nome: dia.nome, texto: dia.texto }); return; }
    if (!D.RUMORES.length) return; c.rumores = c.rumores || []; const l = D.RUMORES.map((r, i) => i).filter(i => !c.rumores.includes(i) && serve(c, D.RUMORES[i].quando)), raro = l.filter(i => ['marca', 'depois', 'mesesDepois'].some(k => (D.RUMORES[i].quando || {})[k] !== undefined)), m = raro.length ? raro : l; if (!m.length) return;
    const i = m[c.dia * 7 % m.length], r = D.RUMORES[i]; c.rumores.push(i); poe({ tipo: 'boato', assunto: r.tipo, quem: r.quem, texto: r.texto });
  }
  /* Frases que os soldados dizem agora, das mais presas ao momento às gerais. D.VOZES: [{ quando, falas }] */
  const vozes = c => [].concat(...(D.VOZES || []).filter(v => serve(c, v.quando)).sort((a, b) => Object.keys(b.quando || {}).length - Object.keys(a.quando || {}).length).map(v => v.falas));
  /* As estrofes da canção que a coluna já canta. D.CANCAO: { titulo, nota, estrofes: [{ quando, versos }] } */
  const cancao = c => (D.CANCAO ? Object.assign({}, D.CANCAO, { estrofes: D.CANCAO.estrofes.filter(e => serve(c, e.quando)) }) : null);

  /* ---------- Guarnição inimiga: uma escolha pode reforçar ou enfraquecer um lugar que ainda não é nosso ----------
     { no, tropas: { mid: 12 } } ou { no, pct: -10 }. O reforço entra uma vez e não cresce na leva; o chefe não perde nada; no cerco, muda também a base das valas. */
  function mexerGuarnicao(c, g) {
    const n = c.nos[g.no]; if (n.dono === 0) return; const muda = l => { for (const t in g.tropas || {}) somar(l, t, g.tropas[t]); if (g.pct) l.forEach(e => { if (!U[e[0]].chefe) e[1] = Math.max(1, e[1] + (g.pct < 0 ? -1 : 1) * Math.ceil(e[1] * Math.abs(g.pct) / 100)); }); };
    muda(n.tropa); if (g.no === D.FINAL && c.cerco) muda(c.cerco.base); (n.extra = n.extra || []).push(g);
  }

  /* ---------- Bênçãos ---------- */
  function motivoBencao(c, id) {
    const b = D.BENCAOS[id], e = b.ef; if (c.bencaoDia === c.dia) return 'Um pedido por mês.'; if (c.graca < b.graca) return `${b.graca - c.graca === 1 ? 'Falta' : 'Faltam'} ${b.graca - c.graca} de ${D.RECURSOS.graca.nome}.`; if (e.obra && !c.obra) return 'Nenhuma obra em andamento.'; if (e.moral && c.moral >= 100) return 'A moral já está no máximo.'; return null;
  }
  function bencao(c, id, exId) {
    if (motivoBencao(c, id)) return null; const ev = [], ex = c.exercitos[exId || 0], e = D.BENCAOS[id].ef; if (e.vigor) { const g = c.generais[ex.general]; if (g.vigor >= vigorMax(c, ex.general)) return null; g.vigor = Math.min(vigorMax(c, ex.general), g.vigor + e.vigor); }
    if (e.moral) mudarMoral(c, e.moral); if (e.obra) concluirObra(c, ev); for (const t in e.tropas || {}) receber(c, ex, t, e.tropas[t], ev);
    c.graca -= D.BENCAOS[id].graca; c.bencaoDia = c.dia; return ev;
  }

  /* ---------- Tempo ---------- */
  /* Estado vindo de um salvamento: confere cada campo, porque o arquivo pode estar velho ou estragado */
  const num = (v, a, z) => Number.isFinite(v) && v >= (a === undefined ? -Infinity : a) && v <= (z === undefined ? Infinity : z), int = (v, a, z) => Number.isInteger(v) && num(v, a, z);
  const tropas = l => Array.isArray(l) && l.every(e => Array.isArray(e) && U[e[0]] && int(e[1], 1)), lista = (l, f) => Array.isArray(l) && l.every(f), noOk = i => int(i, 0, NOS.length - 1);
  const objeto = x => !!x && typeof x === 'object' && !Array.isArray(x), refOk = ref => typeof ref === 'string' && ref.split('.').reduce((q, k) => q && q[k], D) !== undefined, falaOk = k => { const [q, i] = String(k).split('.'); return !!(D.FALAS[q] && D.FALAS[q][i]); };
  const filaOk = it => !!it && ({ telas: () => refOk(it.ref) && (!it.geral || !!D.GENERAIS[it.geral]), salto: () => !!D.PORTAS[it.porta] && int(it.meses, 1) && int(it.mes, 1, 12) && int(it.ano), carta: () => !!D.CARTAS[it.id] && (!it.data || int(it.data.mes, 1, 12)), pagina: () => noOk(it.no) && !!NOS[it.no].casaDepois, conselho: () => !!D.CONSELHOS[it.n], segundo: () => true }[it.k] || (() => MEC.algum('filaOk', it)))();
  function valido(c) {
    try {
      return !!c && c.v === 2 && (c.campanha === undefined || c.campanha === D.ID) && !!D.DIFICULDADES[c.dif] && int(c.rng) && int(c.dia, 1) && num(c.ouro, 0) && num(c.material, 0) && num(c.graca, 0) && num(c.moral, 0, 100) && [c.contaGraca, c.moralZero, c.avanco, c.proxIncursao, c.seqInc, c.treguaAte, c.bencaoDia, c.guia, c.ultimaCarta, c.portaDia, c.sufoco].every(v => Number.isFinite(v)) && int(c.salto, 0) && int(c.levas, 0)
        && Array.isArray(c.nos) && c.nos.length === NOS.length && c.nos.every(n => (n.dono === 0 || n.dono === 1) && tropas(n.tropa))
        && !!c.generais && Object.keys(c.generais).length > 0 && Object.keys(c.generais).every(id => { const g = c.generais[id]; return D.GENERAIS[id] && int(g.nivel, 1, D.NIVEIS.max) && num(g.xp, 0) && num(g.vigor, 0) && num(g.ferido, 0) && int(g.pendentes, 0, D.NIVEIS.max) && Array.isArray(g.melhorias); })
        && lista(c.exercitos, (e, i) => e.id === i && D.GENERAIS[e.general] && c.generais[e.general] && noOk(e.no) && noOk(e.antes) && num(e.parado, 0) && lista(e.rota, noOk) && tropas(e.esq) && e.esq.length > 0) && c.exercitos.length > 0
        && tropas(c.guarnicao) && lista(c.comboios, k => c.exercitos[k.ex] && U[k.tipo] && int(k.n, 1) && num(k.dias)) && !!c.reserva && Object.keys(U).every(t => !U[t].cresc || num(c.reserva[t], 0))
        && Array.isArray(c.predios) && c.predios.length === 9 && c.predios.every(p => !p || ED[p.id]) && (!c.obra || (ED[c.obra.id] && int(c.obra.slot, 0, 8) && num(c.obra.dias) && num(c.obra.ouro) && num(c.obra.material))) && Array.isArray(c.erguidos)
        && lista(c.incursoes, i => noOk(i.no) && noOk(i.origem) && int(i.id) && num(i.espera) && tropas(i.esq) && i.esq.length > 0) && lista(c.batalhas, p => ['assalto', 'incursao', 'capital'].includes(p.tipo) && noOk(p.no) && int(p.semente) && (p.ex === null || p.ex === undefined || !!c.exercitos[p.ex]) && (!p.inc || c.incursoes.some(i => i.id === p.inc)))
        && lista(c.efeitos, e => e && typeof e.id === 'string') && lista(c.conselhos, x => typeof x === 'string') && lista(c.marcas, x => typeof x === 'string') && lista(c.portas, n => !!D.PORTAS[n]) && lista(c.cartasUsadas, k => !!D.CARTAS[k]) && lista(c.fila, filaOk) && lista(c.agenda, a => num(a.dia) && (a.porta ? !!D.PORTAS[a.porta] : a.carta ? !!D.CARTAS[a.carta] : refOk(a.ref)))
        && MEC.todos('valido', c) && (c.unicas === undefined || (objeto(c.unicas) && Object.keys(c.unicas).every(t => U[t] && unica(t) && num(c.unicas[t].dia)))) && (c.cartasDia === undefined || objeto(c.cartasDia)) && lista(c.mostradas, x => typeof x === 'string') && (c.encontros === undefined || (objeto(c.encontros) && Object.values(c.encontros).every(l => lista(l, k => !!D.CARTAS[k])))) && (c.rumores === undefined || lista(c.rumores, x => int(x, 0))) && !!c.falas && lista(c.falas.ditas, falaOk) && lista(c.falas.fila, falaOk) && num(c.falas.dia) && !!c.falas.giro && typeof c.falas.giro === 'object' && !!c.contagem && !!c.contagem.giro && typeof c.contagem.giro === 'object'
        && (!c.decreto || (!!D.DECRETOS[c.decreto.id] && num(c.decreto.ate))) && !!c.permanente && num(c.permanente.atq) && num(c.permanente.vigorMax) && lista(c.diario, x => num(x.dia) && typeof x.texto === 'string') && !!c.est && ['batalhas', 'vitorias', 'derrotas', 'baixas', 'recuperados', 'abatidos', 'incursoes', 'recrutas', 'maior'].every(k => Number.isFinite(c.est[k])) && lista(c.est.escolhas, x => typeof x.nome === 'string');
    } catch (e) { return false; }
  }
  /* Completa o que uma versão mais nova acrescentou e devolve o estado pronto para jogar, ou null. Campanhas de outro formato não abrem. */
  function restaurar(c) {
    try {
      if (!c || typeof c !== 'object' || c.v !== 2) return null; if (c.campanha === undefined ? !D.MANIFESTO.legado : c.campanha !== D.ID) return null; // de outra campanha
      if (c.campanha === undefined) { c.campanha = D.ID; c.pacote = 1; } if (c.pacote !== D.VERSAO) { if (!(c.pacote < D.VERSAO) || !D.migrar) return null; c = D.migrar(c, c.pacote); if (!c) return null; c.pacote = D.VERSAO; } // o pacote mudou: só abre se ele souber converter
      if (!D.DIFICULDADES[c.dif]) return null; const m = novo({ semente: 1, dif: c.dif, general: c.exercitos && c.exercitos[0] && D.GENERAIS[c.exercitos[0].general] ? c.exercitos[0].general : undefined });
      for (const k of ['decreto', 'erguidos', 'efeitos', 'conselhos', 'cartasUsadas', 'permanente', 'comboios', 'guarnicao', 'diario', 'contaGraca', 'moralZero', 'bencaoDia', 'guia', 'fila', 'agenda', 'marcas', 'portas', 'portaDia', 'ultimaCarta', 'cerco', 'capturada', 'falas', 'contagem', 'sufoco', 'mostradas', 'encontros']) if (c[k] === undefined) c[k] = m[k];
      if (Array.isArray(c.incursoes)) c.incursoes = c.incursoes.filter(i => i && Array.isArray(i.esq) && i.esq.length); // incursão sem ninguém não existe
      if (Array.isArray(c.batalhas) && Array.isArray(c.nos)) c.batalhas = c.batalhas.filter(b => b && !(b.inc && !c.incursoes.some(i => i.id === b.inc)) && !(b.tipo === 'assalto' && c.nos[b.no] && Array.isArray(c.nos[b.no].tropa) && !c.nos[b.no].tropa.length)); // batalha contra ninguém também não
      if (c.resumo !== undefined && !(objeto(c.resumo) && int(c.resumo.dia) && objeto(c.resumo.ev) && objeto(c.resumo.ev.novos))) delete c.resumo;
      if (c.avanco === undefined) c.avanco = c.dia; if (c.est) for (const k in m.est) if (c.est[k] === undefined) c.est[k] = m.est[k]; return valido(c) ? c : null;
    } catch (e) { return null; }
  }
  /* O que precisa ser resolvido antes de o mês passar: a cena da vez, uma batalha ou uma melhoria */
  function pendencia(c) { return c.fim ? 'fim' : c.fila.length ? c.fila[0].k : c.batalhas.length ? 'batalha' : melhoriaPendente(c) ? 'nivel' : null; }
  function marchar(c, ex, ev) {
    if (ex.parado > 0) { ex.parado--; return; } if (!ex.rota.length || c.generais[ex.general].ferido > 0) return;
    let passos = mods(c, ex.general).marcha ? 2 : 1; const de = ex.no, trilha = [de];
    while (passos-- > 0 && ex.rota.length) {
      const p = ex.rota[0]; if (!viz(c, ex.no).includes(p)) { ex.rota = []; break; } if (trilha.length > 1 && (c.nos[p].dono !== 0 || c.nos[ex.no].dono !== 0)) break;
      ex.antes = ex.no; ex.no = p; ex.rota.shift(); trilha.push(p); const inc = c.incursoes.find(i => i.no === p);
      if (inc) { ex.rota = []; ev.push({ t: 'marcha', ex: ex.id, trilha }); novaBatalha(c, { tipo: 'incursao', no: p, ex: ex.id, inc: inc.id, buscou: true }, ev); return; }
      if (c.nos[p].dono === 1) {
        ex.rota = []; ev.push({ t: 'marcha', ex: ex.id, trilha });
        if (c.nos[p].tropa.length) assaltar(c, p, ex, ev); else { tomarNo(c, p, ev, ex); mudarMoral(c, 2); } return;
      }
    }
    if (trilha.length > 1) { ev.push({ t: 'marcha', ex: ex.id, trilha }); if (!ex.rota.length) ev.push({ t: 'chegada', ex: ex.id, no: ex.no }); }
  }
  /* Entre duas levas chegam alguns voluntários por mês: uma parte da leva, sem fração perdida. Quem tem Ouro e espera não fica seis meses parado */
  function voluntariosDoMes(c) { const q = R.voluntariosMes; if (!q) return; for (const t in c.reserva) { const v = crescimento(c, t) * q; if (v) c.reserva[t] += Math.floor((c.dia + 1) * v) - Math.floor(c.dia * v); } }
  /* A leva: recrutas para nós, reforço para quem ainda não caiu. O lugar sitiado e o que está para ser assaltado num salto não crescem. */
  function chegarLeva(c, ev, menos) {
    c.levas++; const novos = {}; for (const t in c.reserva) { const n = crescimento(c, t); if (n) { novos[t] = n; c.reserva[t] += n; } } c.efeitos = c.efeitos.filter(e => e.id !== 'cavMais');
    c.nos.forEach((n, i) => { if (n.dono === 1 && !n.jaTomado && i !== menos && !MEC.algum('naoCresce', c, i)) reforcar(n, guarnicaoPlena(NOS[i], dif(c), leva(c))); });
    disparar(c, 'leva', ev); return novos;
  }
  function avancarDia(c) {
    if (pendencia(c)) return null; const ev = []; c.dia++; const r = renda(c); c.ouro += r.ouro; c.material += r.material;
    c.contaGraca++; if (c.contaGraca >= R.gracaDias) { c.contaGraca = 0; c.graca += r.graca; ev.push({ t: 'graca', v: r.graca }); }
    ev.push({ t: 'dia', dia: c.dia, ouro: r.ouro, material: r.material });
    if (c.moral > R.moralMeio) c.moral--; else if (c.moral < R.moralMeio && c.moral > 0) c.moral++; if (modDecreto(c, 'moral')) mudarMoral(c, modDecreto(c, 'moral'));
    const par = marchaParada(c); if (par.perda) { mudarMoral(c, -Math.min(par.perda, c.moral - pisoParada(c))); if (par.dias === par.limite + 1) { ev.push({ t: 'parada', perda: par.perda }); disparar(c, 'marchaParada', ev); } } // sozinha, nunca encerra a campanha
    if (c.decreto && c.dia > c.decreto.ate) { ev.push({ t: 'decretoFim', id: c.decreto.id }); c.decreto = null; }
    c.efeitos = c.efeitos.filter(e => !e.ate || c.dia <= e.ate);
    for (const id in c.generais) { const g = c.generais[id], ex = c.exercitos.find(e => e.general === id); if (g.ferido > 0 && --g.ferido === 0) ev.push({ t: 'recuperado', general: id }); g.vigor = Math.min(vigorMax(c, id), ex && ex.no === 0 ? 999 : g.vigor + R.vigorDia); }
    MEC.cada('antesDosComboios', c, ev); c.comboios.forEach(k => { k.dias--; if (k.dias <= 0) { if (receber(c, c.exercitos[k.ex], k.tipo, k.n, ev) === 'exercito') ev.push({ t: 'reforco', ex: k.ex, tipo: k.tipo, n: k.n }); } }); c.comboios = c.comboios.filter(k => k.dias > 0);
    if (c.obra && --c.obra.dias <= 0) concluirObra(c, ev);
    if (mesDeLeva(dataDe(c))) ev.push({ t: 'leva', novos: chegarLeva(c, ev) }); else voluntariosDoMes(c);
    c.exercitos.forEach(ex => marchar(c, ex, ev)); if (c.fim) return ev;
    moverIncursoes(c, ev);
    if (c.dia >= c.proxIncursao - aviso(c) && c.dia > c.treguaAte - aviso(c) && c.incursoes.length < 2 && regiaoAtual(c)) { const i = criarIncursao(c, ev); if (i) i.espera += aviso(c); }
    if (c.moral <= 0) {
      c.moralZero++; ev.push({ t: 'moralZero', dias: 3 - c.moralZero }); const ch = D.ORDEM_CARTAS.moralZero; if (ch && !c.cartasUsadas.includes(ch)) porCarta(c, ch); else if (c.moralZero >= 3) { c.fim = { venceu: false, motivo: 'moral' }; ev.push({ t: 'fim' }); }
    } else c.moralZero = 0;
    if (c.fim) { c.batalhas = []; c.fila = []; return ev; } soltarAgenda(c, ev); sairCarta(c); falasDoMes(c, ev); vidaDoMes(c, ev); mesDasUnicas(c, ev); return ev;
  }
  const PARA = ['batalha', 'obra', 'carta', 'incursao', 'perdido', 'leva', 'comboio', 'semVaga', 'chegada', 'tomado', 'fim', 'reforco', 'recuperado', 'moralZero', 'nivel', 'decretoFim', 'parada'];
  const interrompe = ev => ev.some(e => PARA.includes(e.t));
  function avancarAte(c, max) { // até algo acontecer; devolve lista de dias (cada um com seus eventos)
    const dias = []; for (let i = 0; i < (max || 14); i++) { const ev = avancarDia(c); if (!ev) break; dias.push(ev); if (interrompe(ev) || pendencia(c) || c.incursoes.some(x => etaIncursao(c, x) === 1)) break; } return dias;
  }

  /* ---------- Objetivo e fim ---------- */
  const comArtigo = i => NOS[i].artigo + NOS[i].nome;
  function objetivo(c) {
    if (c.fim) return { texto: 'A campanha terminou.' }; const perigo = c.incursoes.map(i => [etaIncursao(c, i), i]).sort((a, b) => a[0] - b[0])[0];
    if (perigo && perigo[0] <= 3) return { texto: D.txt('defenda', { dias: meses(perigo[0]) }), no: perigo[1].no, perigo: true };
    const ab = NOS.map((_, i) => i).filter(i => c.nos[i].dono === 1 && viz(c, i).some(v => c.nos[v].dono === 0)), ret = ab.find(i => c.nos[i].jaTomado && !NOS[i].opcional); if (ret !== undefined) return { texto: `Retomar ${comArtigo(ret)}`, no: ret };
    const ch = ab.find(i => NOS[i].chefe); if (ch !== undefined) return { texto: ch === D.FINAL ? D.txt('objetivoFinal') : D.txt('objetivoNinho', { no: comArtigo(ch) }), no: ch };
    const pr = ab.filter(i => !NOS[i].opcional), l = pr.length ? pr : ab; return l.length ? { texto: D.txt('objetivoNinho', { no: l.map(comArtigo).join(' ou ') }), no: l[0] } : { texto: 'Avance.' };
  }
  const nosso = (c, i) => c.nos[i].dono === 0 && MEC.todos('territorio', c, i);
  function balanco(c) {
    const nos = NOS.filter((n, i) => i && nosso(c, i)).length, total = NOS.filter((n, i) => i && MEC.todos('territorio', c, i)).length, d = c.dia; let tit; const T = D.TEXTOS.titulos, L = R.titulos;
    if (!c.fim || !c.fim.venceu) tit = nos / total >= L.quase ? T.quase : nos / total >= L.brasa ? T.brasa : T.nome;
    else tit = c.est.derrotas === 0 && d <= L.rapida ? T.limpa : d <= L.rapida ? T.rapida : c.est.baixas < c.est.recuperados ? T.nomes : d <= L.media ? T.media : T.longa;
    return { titulo: tit, dias: d, nos, total, nomes: c.est.baixas + MEC.soma('nomesAMais', c) };
  }

  /* ---------- Epílogo ---------- */
  function pessoa(c, id) { const x = ((D.EPILOGOS.pessoas || {})[id] || []).find(p => (!p.se || temMarca(c, p.se)) && (p.no === undefined || c.nos[p.no].jaTomado)); return x ? (x.geral && x.geral[geralDe(c)]) || x.texto : null; }
  /* As paradas do fim, com as variantes desta campanha */
  function montagem(c) {
    const b = c.est.baixas, n = Math.max(1, Math.ceil(b / (D.EPILOGOS.nomesPorNoite || 120))), total = balanco(c).nomes, v = { memorial: total === 1 ? '1 nome' : `${total.toLocaleString('pt-BR')} nomes`, baixas: b === 1 ? '1 nome' : `${b.toLocaleString('pt-BR')} nomes`, noites: n === 1 ? 'uma noite' : `${n} noites` }, F = D.EPILOGOS.fim, atraso = !!F && indice(dataDe(c)) > indice(F), falta = NOS.some((x, i) => i && !c.nos[i].jaTomado);
    return (D.EPILOGOS.montagem || []).map((p, i) => ({ data: atraso && p.data.endsWith(` de ${F.ano}`) ? String(dataDe(c).ano) : p.data, pintura: pinturaDe(c, p), quem: p.quem, fala: p.fala, mapa: !!p.mapa, segundos: p.segundos, antes: !i && atraso ? D.lacunas(CAL.atraso, { ano: F.ano }) : null,
      texto: p.texto || p.geral ? D.lacunas(variante(c, p, { geral: (c.fim && c.fim.geral) || geralDe(c), zero: !b }) || '', v) + (falta && p.seFaltaLugar ? ' ' + p.seFaltaLugar : '') : null, pessoas: p.pessoas ? p.pessoas.map(([id]) => pessoa(c, id)).filter(Boolean) : null }));
  }
  /* "Ler o livro inteiro": lugares, escolhas e quem não coube na montagem */
  const livro = c => ({ lugares: NOS.map((n, i) => { const l = (D.EPILOGOS.lugares || {})[i] || { nome: n.nome, casa: n.lar || null, texto: n.depois || n.texto }, k = l.casa && D.CASAS[l.casa]; return { no: +i, nome: l.nome, casa: l.casa, texto: l.texto, lorde: k && k.lorde, fala: k && falaDaCasa(c, l.casa), tomado: +i === 0 || c.nos[i].jaTomado }; }), escolhas: c.est.escolhas, pessoas: (D.EPILOGOS.noLivro || []).map(id => pessoa(c, id)).concat(Object.keys(c.unicas || {}).map(id => (D.UNICAS[id] || {})[c.unicas[id].viva ? 'vivo' : 'morto'])).concat(Object.keys(D.EPILOGOS.ecos || {}).filter(m => temMarca(c, m)).map(m => D.EPILOGOS.ecos[m])).filter(Boolean) });
  /* O lorde de 1522 fala diferente se o antepassado dele comandou */
  const falaDaCasa = (c, id) => { const k = D.CASAS[id]; return k.seGeneral && D.GENERAIS[geralDe(c)].casa === id ? k.seGeneral : k.fala; };

  /* ---------- Resumo da partida: o que as conquistas, a conta e o histórico leem ---------- */
  /* Chave estável de uma opção de carta: `id` da opção, se houver; senão a marca, se só ela a tiver na carta; senão a posição. Trocar a ordem de opções sem marca própria pede `id`. */
  const chaveOpcao = (l, i) => l[i].id || (l[i].marca && l.filter(o => o.marca === l[i].marca).length === 1 ? l[i].marca : `op${i + 1}`);
  /* As cartas resolvidas, "carta.opcao", sem repetir. Campanha começada antes deste registro: acha pelo título e pelo nome da opção, ou pela marca */
  function decisoes(c) {
    const r = {}; c.est.escolhas.forEach(e => { if (e.id) { const k = e.id.split('.')[0]; r[k] = r[k] || e.id; return; } for (const k in D.CARTAS) { const K = D.CARTAS[k]; if (r[k] || K.titulo !== e.de) continue; const i = (K.opcoes || []).findIndex((o, j) => o.nome === e.nome || Object.values(K.nomeGeral || {}).some(l => l && l[j] === e.nome)); if (i >= 0) r[k] = `${k}.${chaveOpcao(K.opcoes, i)}`; } });
    for (const k in D.CARTAS) if (!r[k]) (D.CARTAS[k].opcoes || []).forEach((o, i, l) => { if (!r[k] && o.marca && temMarca(c, o.marca) && l.filter(x => x.marca === o.marca).length === 1) r[k] = `${k}.${chaveOpcao(l, i)}`; });
    return Object.values(r);
  }
  function resumoFinal(c) {
    const b = balanco(c), u = c.unicas || {}, vivas = v => Object.keys(u).filter(t => !!u[t].viva === v), e = c.est, r = {
      campanha: D.ID, versao: D.VERSAO, geral: geralDe(c), dif: c.dif, venceu: !!(c.fim && c.fim.venceu), motivo: !c.fim ? 'emCurso' : c.fim.venceu ? 'vitoria' : c.fim.motivo, meses: c.dia, ano: dataDe(c).ano, batalhas: e.batalhas, vitorias: e.vitorias, derrotas: e.derrotas, batalhasAMao: e.batalhasAMao || 0,
      baixas: e.baixas, recuperados: e.recuperados, abatidos: e.abatidos, incursoes: e.incursoes, lugares: b.nos, lugaresTotal: b.total, marcas: c.marcas.slice(), decisoes: decisoes(c), unicas: vivas(true), unicasPerdidas: vivas(false), decretos: e.decretos || 0, valas: 0, titulo: b.titulo };
    MEC.cada('resumo', c, r); return r;
  }
  /* Conquista: { id, nome, texto, icone, escopo: 'comum' ou o id da campanha, secreta, todos: [{ campo, op, valor }] }.
     campo é do resumo, ou da conta do jogador (campanhas, vitoriasPorDif.recruta, geraisVencedores). Campo que não existe não cumpre. */
  const OPS = { '=': (a, v) => a === v, '!=': (a, v) => a !== v, '>=': (a, v) => a >= v, '<=': (a, v) => a <= v, tem: (a, v) => Array.isArray(a) && a.includes(v), naoTem: (a, v) => Array.isArray(a) && !a.includes(v) };
  const cumpre = (k, r) => (k.escopo === 'comum' || k.escopo === r.campanha) && k.todos.every(q => { const a = q.campo.split('.').reduce((o, p) => (o === undefined || o === null ? undefined : o[p]), r); return a !== undefined && !!OPS[q.op] && OPS[q.op](a, q.valor); });
  /* As conquistas que esta partida cumpre. conta: os números do jogador, se houver */
  const conquistas = (c, conta) => { const r = Object.assign({}, conta, resumoFinal(c)); return D.CONQUISTAS.filter(k => cumpre(k, r)); };

  /* Respostas para a tela quando a mecânica não está ligada */
  const SEM = { ponteAberta: () => true, naPonte: () => false, ceuAberto: () => false, motivoCavar: () => 'Nesta campanha não há cerco.', cavar: () => null, perdaDaVala: () => 0, moralDaVala: () => 0, textosDaVala: () => [], falaDaVala: () => null, portaDoAssalto: () => 0 };
  /* O que as mecânicas podem usar do motor */
  MEC = MECANICAS.ligar({ D, U, R, NOS, ORDEM, MEC: () => MEC, sorte, temMarca, variante, geralDe, ato, anotar, mudarMoral, somar, quantos, por, porCarta, cartaPode, soltarAgenda, chegarLeva, avancarDia, pendencia, disparar, falar, indice, dataDe, lerData, mesDeLeva, inverno, meses, int, tropas });
  return Object.assign({ poupaDecreto, uniaoDe, serve, vozes, cancao, mexerGuarnicao, restaurar, linhaDaGuarnicao, marchaParada, faixaCurta, decretoAtivo, motivoDecreto, decretar, comandante, ORDEM, novo, valido, viz, VIZINHOS, valorDe, leva, dif, dataDe, infoMes, nomeData, inverno, mesesAteLeva, meses, temMarca, geralDe, variante, falaDe, ato, dataDoItem, telasDe, passarCena, lerCarta, cartaPode, falaDaCarta, milicia, miliciaPorLeva, nosso, montagem, livro, falaDaCasa, falar, soltarAgenda, resumoFinal, conquistas, cumpre, chaveOpcao, unica, riscoDasUnicas, ocupadas, comMecanica: id => MEC.tem(id), mods, vigorMax, vagas, melhoriaPendente, escolherMelhoria, renda, faixaMoral, crescimento, taxaEnfermaria, LADOS, adjacencias, adjacenciaEm, custoObra, motivoObra, construir, motivoMelhoria, melhorar, motivoDemolir, demolir, cancelarObra, temPredio, temRecruta, cabe, destinoDe, diasReforco, motivoRecrutar, maxRecrutar, recrutar, recrutarTudo, motivoTransferir, transferir, rotaAte, motivoMarchar, definirRota, parar, diasRota, visao, faixaNumero, cfgBatalha, cfgHipotetica, cfgContraIncursao, cfgDefesaDaBase, voluntarios, defensoresCapital, concluirBatalha, motivoEvitar, evitarBatalha, escolherConselho, escolherSegundo, regiaoAtual, rotaIncursao, etaIncursao, motivoOpcao, decidirCarta, motivoBencao, bencao, pendencia, avancarDia, avancarAte, objetivo, balanco, distNos, furia, furiaIncursao, interrompe, diasPara: (c, ex, para) => { const r = rotaAte(c, ex, para); return r ? diasRota(c, ex, r) : null; } },
    SEM, MEC.acoes);
  }
  raiz.motorDeCampanha = motorDeCampanha; if (typeof module !== 'undefined' && module.exports) module.exports = motorDeCampanha;
})(typeof window !== 'undefined' ? window : globalThis);
