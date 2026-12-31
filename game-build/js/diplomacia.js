/* Guerras Cormyrianas: a diplomacia das campanhas de frente. PURO (sem DOM). Só existe onde há D.DIPLOMACIA.
   Fábrica: motorDeDiplomacia(D, K). K são as peças de js/frente.js que ela usa. Nenhum nome de casa ou história mora aqui.

   Estado, em c.dip:
     envios    delegações na estrada: { id, casa, p, volta, pago, espera? }. O custo sai na partida e volta inteiro se a conversa falhar
     acordos   { id, casa, p, tipo: contrato | credito | pacto, ... }          demandas  { id, tipo, casa, ate, sede, ... }
     reserva   { casa: { tropa: n } }: o mesmo contingente serve à convocação da milícia, às cartas e aos pedidos daqui
     bons      { vista, guias, caravanas: dia em que acaba }                    hist      [{ dia, casa, texto, bom }]
   Tudo anda uma vez por dia, em dia(c, ev), e nada anda ao abrir uma tela. */
(function (raiz) {
  'use strict';
  function motorDeDiplomacia(D, K) {
    const DP = D.DIPLOMACIA, R = DP.REGRAS, F = D.FRENTE, U = D.UNIDADES, { LUG, IDS, lim } = K, T = F.CONTINGENTES || {}, REC = F.RECURSOS;
    const nomeCasa = h => (F.CASAS[h] || {}).nome || h, dias = n => `${n} ${n === 1 ? 'dia' : 'dias'}`, sedeDe = h => IDS.filter(k => LUG[k].casa === h).sort((a, b) => (LUG[b].valor || 0) - (LUG[a].valor || 0))[0] || null;
    const SEDE = {}; for (const h in F.CASAS) SEDE[h] = F.CASAS[h].nobre ? sedeDe(h) : null; const NOBRES = Object.keys(F.CASAS).filter(h => F.CASAS[h].nobre);
    const cheio = h => { const r = {}; for (const t in (T[h] || {}).tropas || {}) r[t] = T[h].tropas[t] * R.reserva; return r; };
    function garantir(c) { if (!c.dip) { c.dip = { v: 1, prox: 1, envios: [], acordos: [], demandas: [], reserva: {}, bons: {}, hist: [], pediu: {}, ultima: c.dia, renovou: c.dia, feitos: 0, palavras: 0 }; NOBRES.forEach(h => { c.dip.reserva[h] = cheio(h); if (c.casasMobilizadas && c.casasMobilizadas.includes(h)) for (const t in c.dip.reserva[h]) c.dip.reserva[h][t] -= T[h].tropas[t]; }); } return c.dip; }
    const nota = (c, casa, texto, bom) => { const d = garantir(c); d.hist.unshift({ dia: c.dia + c.salto, casa, texto, bom: !!bom }); if (d.hist.length > 60) d.hist.pop(); K.anotar(c, texto, SEDE[casa] || undefined); };

    /* ---------- Consultas ---------- */
    const postura = v => DP.POSTURAS.find(p => v >= p[0])[1];
    const facilita = (c, cat) => { const g = Object.keys(DP.FACILITA).find(k => DP.FACILITA[k] === cat && c.exercitos.some(x => x.general === k && !c.generais[k].ferido && !K.posGrodd(x))); return g || null; };
    const minimo = (c, p) => Math.max(0, p.min - (p.min > 25 && facilita(c, p.cat) ? R.facilita : 0));
    const conhece = (c, h) => h !== 'grodd' || c.casas.grodd > 0 || !!c.marcas['achou:porta'];
    /* A sede está ao alcance de uma delegação? null se sim */
    function fechada(c, h) { const k = SEDE[h]; if (!k) return h === 'grodd' && K.emPaz(c) ? 'A fronteira já foi decidida.' : null; const l = c.lugares[k]; if (l.dono === 1) return `${LUG[k].nome} está em mãos inimigas.`; if (l.cerco) return `${LUG[k].nome} está sob cerco.`; return null; }
    /* Há estrada livre da casa até uma base? */
    const rota = (c, h) => !!K.baseViva(c) && (!SEDE[h] || K.ligados(c).has(SEDE[h])) && !(K.baseViva(c) && c.lugares[K.baseViva(c)].cerco);
    const contingente = (h, p) => { const r = {}; for (const t in (T[h] || {}).tropas || {}) r[t] = T[h].tropas[t] * p.tropas; return r; };
    const custoDe = (c, h, p) => { if (!p.tropas) return p.custo || {}; const t = contingente(h, p); return { ouro: Math.round(Object.keys(t).reduce((s, k) => s + t[k] * U[K.hoje(c, k)].ouro, 0) * R.preco / 5) * 5 }; };
    const alvoLicenca = (c, h) => IDS.filter(k => LUG[k].casa === h && LUG[k].grade && c.lugares[k].dono === 0 && !c.lugares[k].gere && !K.secreto(c, k)).sort((a, b) => (LUG[b].valor || 0) - (LUG[a].valor || 0))[0] || null;
    const pontesCaidas = c => Object.keys(c.marcas).filter(m => m.startsWith('ponte:'));
    const propostas = h => DP.PROPOSTAS[h] || {}, daProposta = (h, id) => (id === 'auxilio' ? Object.assign({ min: 0, cat: 'nenhuma', da: { casa: { [h]: DP.AUXILIO.v } } }, DP.AUXILIO, { texto: DP.AUXILIO.texto.replace('{v}', DP.AUXILIO.v) }) : propostas(h)[id]);
    const devendo = (c, h) => c.dip.acordos.filter(a => a.tipo === 'credito' && (!h || a.casa === h));
    function motivo(c, h, id, naVolta) {
      const d = garantir(c), p = daProposta(h, id); if (!p) return 'Proposta desconhecida.'; if (c.fim) return 'A campanha terminou.'; if (!conhece(c, h)) return 'Ninguém sabe a quem escrever.'; const f = fechada(c, h); if (f) return f;
      if (c.casas[h] < minimo(c, p)) return `Pede ${minimo(c, p)} de confiança. Hoje há ${Math.round(c.casas[h])}.`; if (p.se && !K.vale(c, p.se)) return p.porque;
      if (p.licenca && !alvoLicenca(c, h)) return IDS.some(k => LUG[k].casa === h && LUG[k].grade && !c.lugares[k].gere) ? 'A terra não está em nossas mãos.' : 'A licença já foi dada.'; if (p.faz === 'pontes' && !pontesCaidas(c).length) return 'Nenhuma ponte caiu.'; if (p.faz === 'feridos' && !Object.values(c.generais).some(g => g.ferido > 0)) return 'Nenhum general está ferido.';
      if (p.pacto && c.dip.acordos.some(a => a.tipo === 'pacto' && a.casa === h)) return 'O pacto já vale.'; if (p.contrato && d.acordos.some(a => a.casa === h && a.p === id)) return 'O contrato está em vigor.';
      if (p.credito) { if (devendo(c, h).length) return 'Primeiro, a dívida que já existe.'; if (devendo(c).length >= R.dividas) return `Já há ${R.dividas} dívidas em aberto.`; if (c.marcas['dip-calote']) return 'Ninguém empresta a quem já deixou de pagar.'; }
      if (naVolta) return null;
      if (p.tropas) { const t = contingente(h, p), r = d.reserva[h] || {}; if (Object.keys(t).some(k => (r[k] || 0) < t[k])) return 'A casa não tem mais gente para mandar.'; }
      if (d.envios.some(e => e.casa === h)) return 'Uma delegação já está com esta casa.'; if (d.envios.filter(e => !e.entrega).length >= R.delegacoes) return `As ${R.delegacoes} delegações estão na estrada.`; const u = d.pediu[h + '.' + id]; if (u !== undefined && c.dia - u < p.espera) return `De novo em ${dias(p.espera - (c.dia - u))}.`;
      const cu = custoDe(c, h, p); for (const q in cu) if (c[q] < cu[q]) return `Falta ${REC[q].nome.toLowerCase()}.`; return null;
    }
    /* O que a proposta traz, na língua de efeitos das cartas. É o mesmo objeto que a tela mostra e que o motor aplica */
    function traz(c, h, p) {
      const e = Object.assign({}, p.da), b = K.baseViva(c), gente = p.tropas ? contingente(h, p) : e.reforco || e.guarnBase; delete e.reforco; delete e.guarnBase; if (gente && b) e.guarn = { [b]: gente }; if (p.licenca) { const k = alvoLicenca(c, h); if (k) e.gere = k; } if (p.credito) e.ouro = p.credito.ouro;
      if (p.faz === 'patrulha' || p.faz === 'tregua') { e.pressao = {}; for (const f in c.frentes) if (c.frentes[f].ativa && !c.frentes[f].fechada) e.pressao[f] = p.faz === 'tregua' ? -25 : -12; } if (p.faz === 'pontes' && pontesCaidas(c).length) e.ponte = { [pontesCaidas(c)[0].slice(6)]: false }; return e;
    }
    const oferta = (c, h, id) => { const p = daProposta(h, id), g = facilita(c, p.cat); return { id, casa: h, nome: p.nome, icone: p.icone, texto: p.texto, min: minimo(c, p), ajuda: p.min > 25 && g ? g : null, dias: p.dias, espera: p.espera, custo: custoDe(c, h, p), da: traz(c, h, p), contrato: p.contrato, credito: p.credito, pacto: p.pacto, bonus: p.bonus, motivo: motivo(c, h, id) }; };
    const ofertas = (c, h) => ['auxilio'].filter(() => h !== 'coroa' && h !== 'grodd').concat(Object.keys(propostas(h))).map(id => oferta(c, h, id));
    function ficha(c, h) { const d = garantir(c); return { id: h, nome: nomeCasa(h), nobre: !!F.CASAS[h].nobre, sede: SEDE[h], confianca: Math.round(c.casas[h]), postura: postura(c.casas[h]), fechada: fechada(c, h), reserva: d.reserva[h] || null, propostas: ofertas(c, h), demandas: d.demandas.filter(q => q.casa === h).map(q => verDemanda(c, q)), envio: d.envios.find(e => e.casa === h) || null, acordos: d.acordos.filter(a => a.casa === h), hist: d.hist.filter(z => z.casa === h) }; }
    const lista = c => { garantir(c); return Object.keys(F.CASAS).filter(h => conhece(c, h)).map(h => ({ id: h, nome: nomeCasa(h), nobre: !!F.CASAS[h].nobre, sede: SEDE[h], confianca: Math.round(c.casas[h]), postura: postura(c.casas[h]), fechada: fechada(c, h), pede: c.dip.demandas.some(q => q.casa === h), fora: c.dip.envios.some(e => e.casa === h) })); };

    /* ---------- Delegações ---------- */
    function negociar(c, h, id) {
      if (motivo(c, h, id)) return false; const d = c.dip, p = daProposta(h, id), cu = custoDe(c, h, p); for (const q in cu) c[q] -= cu[q]; const e = { id: d.prox++, casa: h, p: id, volta: c.dia + p.dias, pago: cu };
      if (p.tropas) { e.gente = contingente(h, p); for (const t in e.gente) d.reserva[h][t] -= e.gente[t]; } d.envios.push(e); d.pediu[h + '.' + id] = c.dia; nota(c, h, `Delegação enviada a ${nomeCasa(h)}: ${p.nome}.`); return true;
    }
    const devolve = (c, e) => { for (const q in e.pago) c[q] += e.pago[q]; if (e.gente) for (const t in e.gente) c.dip.reserva[e.casa][t] += e.gente[t]; };
    function chamar(c, id) { const d = garantir(c), i = d.envios.findIndex(e => e.id === id && !e.entrega); if (c.fim || i < 0) return false; const e = d.envios[i]; devolve(c, e); delete d.pediu[e.casa + '.' + e.p]; d.envios.splice(i, 1); nota(c, e.casa, `A delegação a ${nomeCasa(e.casa)} foi chamada de volta.`); return true; }
    function entregar(c, e, ev) {
      const h = e.casa, p = daProposta(h, e.p), ef = traz(c, h, p); K.aplicar(c, ef, {}, ev); const livres = c.exercitos.filter(x => x.via || !c.lugares[x.em].cerco);
      if (p.faz === 'folego') livres.forEach(x => { x.fadiga = lim(x.fadiga - 25, 0, 100); }); else if (p.faz === 'ferro') c.exercitos.forEach(x => { x.ferro = true; }); else if (p.faz === 'provisoes') livres.forEach(x => { x.prov = Math.max(x.prov, K.provCheia(c, x)); x.fome = 0; });
      else if (p.faz === 'feridos') { for (const g in c.generais) if (c.generais[g].ferido > 0) c.generais[g].ferido = Math.max(1, c.generais[g].ferido - 4); } else if (p.faz === 'muros') { const li = K.ligados(c); for (const k of li) if (LUG[k].muro && c.lugares[k].dono === 0) c.lugares[k].muro = Math.min(K.muroMax(c, k), c.lugares[k].muro + 15); }
      else if (p.faz === 'medianeiro') { const m = NOBRES.slice().sort((a, b) => c.casas[a] - c.casas[b])[0]; K.mudarCasa(c, m, 10); nota(c, m, `O arauto do rei visitou a casa ${nomeCasa(m)}: +10 de confiança.`, true); }
      if (p.bonus) c.dip.bons[p.bonus.chave] = Math.max(c.dia, c.dip.bons[p.bonus.chave] || 0) + p.bonus.dias;
      const a = { id: c.dip.prox++, casa: h, p: e.p, desde: c.dia }; if (p.contrato) c.dip.acordos.push(Object.assign(a, { tipo: 'contrato', feitas: 0, vezes: p.contrato.vezes, prox: c.dia + p.contrato.cada, parado: 0 })); if (p.credito) c.dip.acordos.push(Object.assign(a, { tipo: 'credito', deve: p.credito.volta, vence: c.dia + p.credito.prazo, atrasos: 0 })); if (p.pacto) c.dip.acordos.push(Object.assign(a, { tipo: 'pacto', ate: c.dia + p.pacto.dias, vezes: p.pacto.vezes, falta: 0 }));
      c.dip.feitos++; nota(c, h, `${nomeCasa(h)}: ${p.nome}. Acertado.`, true); ev.push({ t: 'acordo', casa: h, nome: p.nome });
    }
    function andarEnvios(c, ev) {
      const d = c.dip; for (const e of d.envios.slice()) { if (c.dia < e.volta) continue; const tira = () => { d.envios = d.envios.filter(z => z !== e); }, m = motivo(c, e.casa, e.p, true), p = daProposta(e.casa, e.p);
        if (m && !(p.licenca && !alvoLicenca(c, e.casa) && e.entrega)) { devolve(c, e); tira(); nota(c, e.casa, `${nomeCasa(e.casa)} recusou: ${p.nome}. ${m} O que foi levado voltou.`); ev.push({ t: 'recusa', casa: e.casa, nome: p.nome, porque: m }); continue; }
        const cargo = p.tropas || (p.da && ['comida', 'material', 'remedio', 'ouro', 'reforco', 'guarnBase'].some(q => p.da[q])) || p.credito; if (cargo && !rota(c, e.casa)) { e.entrega = e.entrega || c.dia; if (c.dia - e.entrega >= R.tolera) { devolve(c, e); tira(); nota(c, e.casa, `A remessa de ${nomeCasa(e.casa)} não encontrou estrada e voltou. O pagamento foi devolvido.`); ev.push({ t: 'recusa', casa: e.casa, nome: p.nome, porque: 'A estrada continuou fechada.' }); } continue; }
        tira(); entregar(c, e, ev); }
    }

    /* ---------- Acordos ---------- */
    const paga = (c, cu) => { for (const q in cu) if (c[q] < cu[q]) return false; for (const q in cu) c[q] -= cu[q]; return true; }, tiraAcordo = (c, a) => { c.dip.acordos = c.dip.acordos.filter(z => z !== a); };
    function pagar(c, id) { const a = garantir(c).acordos.find(z => z.id === id && z.tipo === 'credito'); if (c.fim || !a || c.ouro < a.deve) return false; c.ouro -= a.deve; tiraAcordo(c, a); K.mudarCasa(c, a.casa, 4); c.dip.palavras++; nota(c, a.casa, `Dívida com ${nomeCasa(a.casa)} quitada.`, true); return true; }
    function romper(c, id) { const a = garantir(c).acordos.find(z => z.id === id && z.tipo !== 'credito'); if (c.fim || !a) return false; tiraAcordo(c, a); K.mudarCasa(c, a.casa, R.rompe); c.marcas['dip-rompeu'] = c.marcas['dip-rompeu'] || c.dia; nota(c, a.casa, `Você rompeu o acordo com ${nomeCasa(a.casa)}.`); return true; }
    function andarAcordos(c, ev) {
      for (const a of c.dip.acordos.slice()) { const p = daProposta(a.casa, a.p), h = a.casa, acaba = (t, bom, v) => { tiraAcordo(c, a); if (v) K.mudarCasa(c, h, v); if (bom) c.dip.palavras++; nota(c, h, t, bom); ev.push({ t: bom ? 'acordo' : 'recusa', casa: h, nome: p.nome, porque: t, fim: true }); };
        if (a.tipo === 'contrato') {
          if (c.dia < a.prox) continue; if (c.casas[h] < 20) { acaba(`${nomeCasa(h)} suspendeu as entregas: ${p.nome}.`); continue; } const livre = !fechada(c, h) && rota(c, h), sem = livre && Object.keys(p.contrato.paga).some(q => c[q] < p.contrato.paga[q]);
          if (livre && !sem) { paga(c, p.contrato.paga); K.aplicar(c, p.contrato.recebe, {}, ev); a.feitas++; a.parado = 0; a.prox += p.contrato.cada; if (a.prox <= c.dia) a.prox = c.dia + p.contrato.cada; ev.push({ t: 'remessa', casa: h, nome: p.nome, n: a.feitas, de: a.vezes }); nota(c, h, `${p.nome}: entrega ${a.feitas} de ${a.vezes}.`, true); if (a.feitas >= a.vezes) acaba(`${p.nome}: contrato cumprido.`, true, 4); continue; }
          a.parado++; a.porque = sem ? 'Falta com que pagar.' : 'A estrada está fechada.'; if (a.parado > R.tolera) acaba(sem ? `${p.nome}: sem pagamento, ${nomeCasa(h)} encerrou o contrato.` : `${p.nome}: a estrada não abriu, e o contrato foi desfeito sem culpa de ninguém.`, false, sem ? R.rompe : 0);
        } else if (a.tipo === 'credito') {
          if (c.dia < a.vence) continue; if (c.ouro >= a.deve) { pagar(c, a.id); ev.push({ t: 'acordo', casa: h, nome: 'Dívida quitada' }); continue; }
          if (a.atrasos >= 2) { acaba(`${nomeCasa(h)} desistiu de cobrar e começou a contar a história a todos.`, false, -20); c.marcas['dip-calote'] = c.dia; c.legit = lim(c.legit - 6, 0, 100); continue; }
          a.atrasos++; a.deve = Math.ceil(a.deve * (1 + R.juro)); a.vence = c.dia + 8; K.mudarCasa(c, h, -8); nota(c, h, `Dívida com ${nomeCasa(h)} em atraso: agora são ${a.deve} de ouro, em 8 dias.`); ev.push({ t: 'recusa', casa: h, nome: 'Dívida em atraso', porque: `Agora são ${a.deve} de ouro, em 8 dias.` });
        } else if (a.tipo === 'pacto') {
          if (c.dia >= a.ate) { acaba(`${p.nome} com ${nomeCasa(h)}: cumprido até o último dia.`, true, 4); continue; } const s = SEDE[h], l = c.lugares[s], gente = K.homens(l.guarn) + K.noLugar(c, s).reduce((t, x) => t + K.homens(x.esq), 0);
          if (l.dono !== 0) { acaba(`${LUG[s].nome} caiu, e o pacto com ${nomeCasa(h)} caiu junto.`, false, 0); continue; } a.falta = gente < R.minHomens ? a.falta + 1 : 0; if (a.falta > 6) { acaba(`Você deixou ${LUG[s].nome} sem gente. ${nomeCasa(h)} deu o pacto por rompido.`, false, R.rompe); continue; }
          if (a.vezes > 0) { const k = IDS.find(i => i !== s && c.lugares[i].dono === 0 && c.lugares[i].cerco && c.lugares[i].cerco.dias <= 2 && !(a.fez || []).includes(i + c.lugares[i].cerco.coluna)), r = c.dip.reserva[h], q = {}; if (k && !l.cerco) { for (const t in T[h].tropas) { const n = Math.min(r[t] || 0, T[h].tropas[t] * 2); if (n > 0) { q[t] = n; r[t] -= n; } } if (Object.keys(q).length) { for (const t in q) K.somar(c.lugares[k].guarn, K.hoje(c, t), q[t]); a.vezes--; a.fez = (a.fez || []).concat(k + c.lugares[k].cerco.coluna); nota(c, h, `Gente de ${nomeCasa(h)} furou o cerco e entrou em ${LUG[k].nome}.`, true); ev.push({ t: 'acordo', casa: h, nome: `Socorro a ${LUG[k].nome}` }); } } }
        } }
    }

    /* ---------- Pedidos ---------- */
    const gente = (c, k) => K.homens(c.lugares[k].guarn) + K.noLugar(c, k).reduce((t, x) => t + K.homens(x.esq), 0), ligadasBases = c => { const li = K.ligados(c); return F.REGRAS.bases.every(b => c.lugares[b].dono === 0 && !c.lugares[b].cerco && li.has(b)) && K.unidas(c, F.REGRAS.bases[0], F.REGRAS.bases[1]); };
    function verDemanda(c, q) {
      const M = DP.DEMANDAS[q.tipo], s = q.sede ? LUG[q.sede].nome : '', enche = t => t.replace(/\{(\w+)\}/g, (_, k) => ({ sede: s, casa: nomeCasa(q.casa), homens: M.homens, lei: q.lei ? F.LEIS[q.lei].nome : '' }[k] || '')); let anda = ''; if (M.meta === 'homens') anda = `${gente(c, q.sede)} de ${M.homens} homens`; else if (M.meta === 'estrada') anda = `${q.seguidos || 0} de ${M.seguidos} dias seguidos`;
      const falta = M.meta === 'paga' ? Object.keys(M.paga).find(r => c[r] < M.paga[r]) : null; return { id: q.id, casa: q.casa, sede: q.sede, nome: enche(M.nome), texto: enche(M.texto), resta: q.ate - c.dia, meta: M.meta, paga: M.paga || null, anda, sim: M.sim, nao: M.nao, premio: M.premio || null, motivo: c.fim ? 'A campanha terminou.' : falta ? `Falta ${REC[falta].nome.toLowerCase()}.` : null };
    }
    function fecha(c, q, ok, ev, recusa) { const M = DP.DEMANDAS[q.tipo], v = verDemanda(c, q); c.dip.demandas = c.dip.demandas.filter(z => z !== q); c.dip.pediu['d.' + q.casa + q.tipo] = c.dia; const n = ok ? M.sim : recusa ? Math.ceil(M.nao / 2) : M.nao; K.mudarCasa(c, q.casa, n); if (ok) { c.dip.palavras++; if (M.premio) K.aplicar(c, M.premio, {}, ev); } nota(c, q.casa, `${v.nome}: ${ok ? 'cumprido' : recusa ? 'recusado' : 'o prazo passou'}. ${nomeCasa(q.casa)}: ${n > 0 ? '+' : '−'}${Math.abs(n)} de confiança.`, ok); ev.push({ t: 'pedido', casa: q.casa, nome: v.nome, ok, recusa: !!recusa }); }
    function atender(c, id) { const q = garantir(c).demandas.find(z => z.id === id), M = q && DP.DEMANDAS[q.tipo]; if (c.fim || !M || M.meta !== 'paga' || !paga(c, M.paga)) return false; fecha(c, q, true, []); return true; }
    function recusar(c, id) { const q = garantir(c).demandas.find(z => z.id === id); if (c.fim || !q) return false; fecha(c, q, false, [], true); return true; }
    function andarDemandas(c, ev) {
      const d = c.dip; for (const q of d.demandas.slice()) { const M = DP.DEMANDAS[q.tipo], l = q.sede && c.lugares[q.sede]; let ok = false, nao = c.dia >= q.ate; if (M.meta === 'homens') { ok = l.dono === 0 && gente(c, q.sede) >= M.homens; nao = nao || l.dono === 1; } else if (M.meta === 'livre') { ok = l.dono === 0 && !l.cerco; nao = nao || l.dono === 1; } else if (M.meta === 'nossa') ok = l.dono === 0; else if (M.meta === 'estrada') { q.seguidos = ligadasBases(c) ? (q.seguidos || 0) + 1 : 0; ok = q.seguidos >= M.seguidos; } if (ok || nao) fecha(c, q, ok, ev); }
      if (d.demandas.length >= R.demandas || c.dia - d.ultima < R.entre || c.ato < 2 && c.dia < 12) return; const pode = (h, t) => !d.demandas.some(q => q.casa === h) && !(c.dia - (d.pediu['d.' + h + t] === undefined ? -99 : d.pediu['d.' + h + t]) < 25), ops = [];
      for (const h of NOBRES) { const s = SEDE[h], l = c.lugares[s]; if (K.secreto(c, s)) continue; if (l.cerco && pode(h, 'cerco')) ops.push([9, 'cerco', h]); else if (l.dono === 1 && pode(h, 'retomar')) ops.push([4, 'retomar', h]); else if (l.dono === 0 && !l.cerco) { const lei = (d.queixas || []).find(z => z.casa === h); if (lei && c.leis[lei.lei] && pode(h, 'queixa')) ops.push([8, 'queixa', h, lei.lei]); if (LUG[s].desde !== undefined ? LUG[s].desde <= c.ato : true) if (gente(c, s) < 14 && pode(h, 'guarnicao')) ops.push([3, 'guarnicao', h]); if (c.casas[h] < 65) { if (pode(h, 'comida')) ops.push([2, 'comida', h]); if (pode(h, 'material')) ops.push([1.5, 'material', h]); } } }
      if (!ligadasBases(c) && F.REGRAS.bases.every(b => c.lugares[b].dono === 0) && pode('coroa', 'estrada')) ops.push([7, 'estrada', 'coroa']); if (!ops.length) return; const [, tipo, casa, lei] = K.pesado(c, ops.map(o => [o, o[0]])), M = DP.DEMANDAS[tipo], q = { id: d.prox++, tipo, casa, sede: SEDE[casa], ate: c.dia + M.prazo }; if (lei) { q.lei = lei; d.queixas = d.queixas.filter(z => z.casa !== casa); } d.demandas.push(q); d.ultima = c.dia; ev.push({ t: 'demanda', casa, nome: verDemanda(c, q).nome });
    }
    /* Uma lei que ofende uma casa vira conversa. Chamado por quem assina */
    function assinou(c, lei) { const x = (F.LEIS[lei].ef || {}).casa; if (!x) return; const d = garantir(c); d.queixas = d.queixas || []; for (const h in x) if (x[h] < 0 && F.CASAS[h] && F.CASAS[h].nobre && !d.queixas.some(q => q.casa === h)) d.queixas.push({ casa: h, lei }); }
    /* Tropa que a casa pode mandar agora a uma carta: nunca mais do que há na reserva. Com "gasta", a reserva desce */
    function daReserva(c, h, t, n, gasta) { const r = garantir(c).reserva[h]; if (!r || r[t] === undefined) return n; const v = Math.min(n, r[t]); if (gasta) r[t] -= v; return v; }

    function dia(c, ev) {
      const d = garantir(c); if (c.fim) return; if (c.dia - d.renovou >= R.renova) { d.renovou = c.dia; NOBRES.forEach(h => { if (c.lugares[SEDE[h]].dono !== 0) return; for (const t in d.reserva[h]) d.reserva[h][t] = Math.min(T[h].tropas[t] * R.reserva, d.reserva[h][t] + T[h].tropas[t]); }); }
      andarEnvios(c, ev); andarAcordos(c, ev); andarDemandas(c, ev); for (const k in d.bons) if (d.bons[k] <= c.dia) delete d.bons[k];
      if (d.feitos >= 6) c.marcas['dip-alianca'] = c.marcas['dip-alianca'] || c.dia; if (d.palavras >= 5) c.marcas['dip-palavra'] = c.marcas['dip-palavra'] || c.dia;
    }
    const bonus = (c, k) => !!(c.dip && c.dip.bons[k] > c.dia);
    /* Quantas coisas esperam resposta: vai no selo do atalho */
    const pendentes = c => { const d = garantir(c); return d.demandas.length; };
    return { garantir, lista, ficha, oferta, negociar, chamar, pagar, romper, atender, recusar, verDemanda, dia, bonus, assinou, daReserva, pendentes, propostaDe: daProposta, nomeCasa, SEDE, alvoLicenca, livres: c => R.delegacoes - garantir(c).envios.filter(e => !e.entrega).length };
  }
  raiz.motorDeDiplomacia = motorDeDiplomacia; if (typeof module !== 'undefined' && module.exports) module.exports = motorDeDiplomacia;
})(typeof window !== 'undefined' ? window : globalThis);
