/* Guerras Cormyrianas: mecânicas opcionais. Cada uma é um módulo que a campanha liga pondo o nome dele em MECANICA, com os números que quiser:
     MECANICA: { ponte: {}, cerco: { deOnde: 12, maximo: 6, ... } }
   Sem o nome, a mecânica não existe naquela campanha. Nada aqui conhece um lugar, uma pessoa ou um número de história: tudo vem da configuração.

   Um módulo é uma função que recebe X (dados, motor e a configuração em X.cfg) e devolve os ganchos que usa:
     viz(c, i, lista)               filtra os vizinhos de um lugar
     aoTomar(c, i, ev, geral)       um lugar foi tomado pela primeira vez
     noAssalto(c, no, ex, ev)       um exército chegou a um lugar guardado
     naAgenda(c, item, ev)          resolve um item marcado para este mês; devolve true se resolveu
     naPorta(c, n, item)            completa a cena que uma porta abre
     telas(c, item, telas)          muda as telas de uma cena
     efeitoDeCena(c, efeito, ev)    uma cena com "efeito" foi fechada
     aposBatalha(c, rel, ex, o)     depois de cada batalha; o = { mortos, muito }
     cfgBatalha(c, p, cfg)          muda a preparação de uma batalha
     antesDosComboios(c, ev)        no mês, antes de o reforço andar
     naoCresce(c, i)                true: a guarnição do lugar não recebe reforço na leva
     territorio(c, i)               false: o lugar rende, mas não conta como nosso
     aoComecar(c, semente)          campanha nova (ou salvamento de antes da mecânica)
     regrasDeCarta(c, regras, o)    muda a ordem em que as cartas saem; regras: [{ classe, acha() }]; o = { faz, pode }
     saiuCarta(c, classe, id)       uma carta saiu por uma dessas regras
     filaOk(item), valido(c)        conferências de um salvamento
     nomesAMais(c), resumo(c, r)    contas do fim
     acoes                          funções que o módulo acrescenta a CAMPANHA
   A ordem dos módulos neste arquivo é a ordem em que os ganchos rodam. Um pacote pode registrar o seu com MECANICAS.registrar(nome, fábrica). */
(function (raiz) {
  'use strict';
  const fabricas = {}, ordem = [];
  const MECANICAS = {
    registrar(id, fabrica) { if (!fabricas[id]) ordem.push(id); fabricas[id] = fabrica; },
    existe: id => !!fabricas[id], nomes: () => ordem.slice(),
    /* Liga os módulos de uma campanha. X: ver o fim de js/campanha.js */
    ligar(X) {
      const M = X.D.MECANICA, ativas = ordem.filter(id => M[id]), mods = ativas.map(id => fabricas[id](Object.assign({ cfg: M[id] }, X))), por = {};
      const com = g => por[g] || (por[g] = mods.filter(m => m[g]).map(m => m[g].bind(m)));
      return {
        ativas, tem: id => ativas.includes(id), acoes: Object.assign({}, ...mods.map(m => m.acoes)),
        cada: (g, ...a) => { for (const f of com(g)) f(...a); }, algum: (g, ...a) => com(g).some(f => f(...a)), todos: (g, ...a) => com(g).every(f => f(...a)), soma: (g, ...a) => com(g).reduce((t, f) => t + f(...a), 0), usa: g => com(g).length > 0,
        filtra: (g, c, i, l) => com(g).reduce((r, f) => f(c, i, r), l)
      };
    }
  };

  /* ---------- Ponte: estradas que só existem depois que um lugar é tomado pela primeira vez ----------
     D.PONTE = { estradas: ['0-4', '0-5'], abreComLugar: 4 }; textos: ponteAberta, estradaFechada */
  MECANICAS.registrar('ponte', X => {
    const { D } = X, P = Object.assign({}, D.PONTE, X.cfg), ch = (a, b) => [a, b].sort((p, q) => p - q).join('-'), fechadas = P.estradas.map(k => ch(...k.split('-').map(Number)));
    const naPonte = (a, b) => fechadas.includes(ch(a, b)), ponteAberta = c => c.nos[P.abreComLugar].jaTomado;
    return { viz: (c, i, l) => (ponteAberta(c) ? l : l.filter(v => !naPonte(i, v))), aoTomar(c, i, ev) { if (i !== P.abreComLugar) return; ev.push({ t: 'ponte' }); X.anotar(c, D.txt('ponteAberta')); }, acoes: { naPonte, ponteAberta } };
  });

  /* ---------- Cidade livre: lugar com "livre: true" rende e dá passagem, mas não é território ---------- */
  MECANICAS.registrar('cidadeLivre', X => ({ territorio: (c, i) => !X.D.NOS[i].livre }));

  /* ---------- Céu inimigo: comboio na estrada pode ser atacado no primeiro mês ----------
     doLugar e ateOLugar: vale entre a tomada de um e a do outro; chance; perda (parte do comboio);
     protecoes: [{ marca, perda, texto }], a primeira marca que o jogador tiver manda; golpeMenor: { marca, usos }, no lugar onde o dono do céu cai.
     perda e usos aceitam o nome de outro número da mesma configuração. Texto comum: comboioAtacado */
  MECANICAS.registrar('ceu', X => {
    const { D, U, cfg } = X, valor = v => (typeof v === 'string' ? cfg[v] : v), ceuAberto = c => c.nos[cfg.doLugar].jaTomado && !c.nos[cfg.ateOLugar].jaTomado;
    return {
      antesDosComboios(c, ev) {
        c.comboios.forEach(k => {
          if (k.testado) return; k.testado = true; if (!ceuAberto(c) || X.sorte(c) >= cfg.chance || k.n < 2) return; const g = (cfg.protecoes || []).find(p => X.temMarca(c, p.marca)), p = g ? valor(g.perda) : cfg.perda, n = Math.min(k.n - 1, Math.max(1, Math.floor(k.n * p)));
          k.n -= n; c.est.baixas += n; const texto = D.txt(g ? g.texto : 'comboioAtacado', { n: `${n} ${n === 1 ? U[k.tipo].um : U[k.tipo].nome}` }); ev.push({ t: 'comboio', ex: k.ex, texto }); X.anotar(c, texto);
        });
      },
      cfgBatalha(c, p, b) { const g = cfg.golpeMenor; if (g && p.no === cfg.ateOLugar && X.temMarca(c, g.marca)) b.eclipseUsos = valor(g.usos); },
      acoes: { ceuAberto }
    };
  });

  /* ---------- Cerco: um exército ao lado da última fortaleza pode cavar em vez de assaltar ----------
     deOnde, maximo, perda, perdaComSapadores, moral, moralSemAgua; maisPerda e semAgua: marcas; porta: a porta que recebe a tela da água se ninguém cavou.
     D.CERCO: titulo, botao, dica, meses (um texto por vala), agua, semAgua, sapadores, pinturas, falas { vala: [quem, fala, { sem: marca }] } */
  MECANICAS.registrar('cerco', X => {
    const { D, NOS, U, cfg } = X, T = D.CERCO, seca = c => !!cfg.semAgua && X.temMarca(c, cfg.semAgua);
    const perdaDaVala = c => (cfg.maisPerda && X.temMarca(c, cfg.maisPerda) ? cfg.perdaComSapadores : cfg.perda), moralDaVala = c => (seca(c) ? cfg.moralSemAgua : cfg.moral);
    function motivoCavar(c) {
      if (c.nos[D.FINAL].dono === 0) return D.txt('cercoNosso'); if (c.nos[cfg.deOnde].dono !== 0 || !c.exercitos.some(e => e.no === cfg.deOnde && e.esq.length)) return `Leve um exército a ${NOS[cfg.deOnde].nome}.`;
      if (c.batalhas.length || c.fila.length) return 'Resolva antes o que está pendente.'; if (c.cerco && c.cerco.valas >= cfg.maximo) return D.txt('cercoPronto'); return null;
    }
    function cavar(c) {
      if (motivoCavar(c) || X.pendencia(c)) return null; const n = c.nos[D.FINAL], p = perdaDaVala(c); if (!c.cerco) c.cerco = { valas: 0, base: n.tropa.filter(e => !U[e[0]].chefe).map(e => e.slice()) };
      c.cerco.base.forEach(([t, q]) => { const e = n.tropa.find(x => x[0] === t); if (e) e[1] = Math.max(1, e[1] - Math.ceil(q * p)); }); c.cerco.valas++; X.mudarMoral(c, moralDaVala(c)); c.avanco++;
      const v = c.cerco.valas, ev = X.avancarDia(c); if (!c.fim) c.fila.unshift({ k: 'vala', n: v, em: X.dataDe(c) }); X.anotar(c, T.meses[v - 1] ? X.variante(c, T.meses[v - 1]) : ''); return ev;
    }
    /* Os textos da vala n, na ordem */
    function textosDaVala(c, n) { const l = T.meses[n - 1] ? [X.variante(c, T.meses[n - 1])] : []; if (n === 1) l.push(seca(c) ? T.semAgua : T.agua); if (n === 2 && cfg.maisPerda && X.temMarca(c, cfg.maisPerda)) l.push(T.sapadores); return l.filter(Boolean); }
    function falaDaVala(c, n) { const f = (T.falas || {})[n]; if (!f || (f[2] && f[2].sem && X.temMarca(c, f[2].sem))) return null; return { quem: f[0], texto: D.FALAS[f[0]][f[1]].falas[0] }; }
    return {
      naPorta(c, n, item) { if (n === cfg.porta && !(c.cerco && c.cerco.valas)) item.agua = true; },
      telas(c, it, telas) { if (it.agua) telas.unshift({ texto: T[seca(c) ? 'semAgua' : 'agua'] }); }, // ninguém cavou: a água abre a véspera
      naoCresce: (c, i) => i === D.FINAL && !!c.cerco,
      filaOk: it => it.k === 'vala' && X.int(it.n, 1, cfg.maximo), valido: c => !c.cerco || (X.int(c.cerco.valas, 0, cfg.maximo) && X.tropas(c.cerco.base)),
      resumo(c, r) { r.valas = c.cerco ? c.cerco.valas : 0; },
      acoes: { motivoCavar, cavar, perdaDaVala, moralDaVala, textosDaVala, falaDaVala }
    };
  });

  /* ---------- Captura: uma cena com efeito { captura: n } leva n soldados do primeiro exército ----------
     primeiro: tipos que saem antes, na ordem; depois, do mais barato ao mais caro; ficam: quantos sobram no mínimo */
  MECANICAS.registrar('captura', X => {
    const { cfg } = X, P = cfg.primeiro || [];
    function capturar(c, n, ev) {
      if (cfg.patrulha) {
        if (!c.capturada) ev.push({ t: 'captura', n, patrulha: true });
        c.capturada = true;
        return;
      }
      const l = c.exercitos[0].esq, de = P.concat(X.ORDEM.slice().reverse().filter(t => !P.includes(t))), tot = () => l.reduce((t, e) => t + e[1], 0); let falta = n;
      for (const t of de) { const q = Math.min(falta, X.quantos(l, t), Math.max(0, tot() - (cfg.ficam || 0))); if (q > 0) { X.somar(l, t, -q); falta -= q; } } c.capturada = true; ev.push({ t: 'captura', n: n - falta });
    }
    return { efeitoDeCena(c, e, ev) { if (e.captura) capturar(c, e.captura, ev); }, acoes: { capturar } };
  });

  /* ---------- Contagem: alguém conta os de pé depois de cada batalha de um exército ----------
     exercito (índice), pessoa (o rosto), nomeAMais (soma na lista do fim). D.CONTAGEM: quem, primeira, normal, muitasBaixas, semBaixas, derrota,
     chefe (fortaleza de chefe tomada; pode faltar), sozinho e ninguem (se sobrou um, ou nenhum, além de quem conta; podem faltar),
     e, depois da captura, semHolt (uma vez) e depois. {m} são todos; {n}, todos menos quem conta */
  MECANICAS.registrar('contagem', X => ({
    aposBatalha(c, rel, ex, o) {
      if (!ex || ex.id !== (X.cfg.exercito || 0)) return; const P = X.D.CONTAGEM, m = ex.esq.reduce((t, e) => t + e[1], 0), diz = (k, quem) => { const l = P[k], g = Math.abs(c.contagem.giro[k] | 0); c.contagem.giro[k] = g + 1; return { texto: X.D.lacunas(l[g % l.length], { m, n: m - 1 }), quem }; };
      if (c.capturada) { rel.contagem = diz(c.contagem.papel ? 'depois' : 'semHolt', null); c.contagem.papel = true; }
      else { const k = rel.venceu && !c.contagem.primeira ? 'primeira' : rel.venceu && P.chefe && rel.tipo === 'assalto' && X.D.NOS[rel.no].chefe ? 'chefe' : !rel.venceu ? 'derrota' : o.muito ? 'muitasBaixas' : !o.mortos ? 'semBaixas' : 'normal'; if (rel.venceu) c.contagem.primeira = true; rel.contagem = diz(m === 2 && P.sozinho ? 'sozinho' : m < 2 && P.ninguem ? 'ninguem' : k, P.quem); }
    },
    nomesAMais: c => (c.fim && c.fim.venceu ? X.cfg.nomeAMais || 0 : 0)
  }));

  /* ---------- Encontros: eventos sorteados no começo da campanha, entre as cartas da história ----------
     garantidas (sempre saem), comeco (ordem do ato I), sorteio { ato: { quantas, de } }, continuacoes (fecham uma história começada),
     intervalo { ato: meses }, maximoUnicas (com tantas ganhas, evento que dá criatura única deixa de sair), umPorAto [[ids]]: no máximo um de cada grupo por ato.
     O sorteio usa uma sorte própria, tirada da semente: não mexe nas batalhas. Encontro comum alterna com carta de fio, e carta de mês certo passa na frente. */
  MECANICAS.registrar('encontros', X => {
    const { D, cfg } = X, grupoDe = id => (cfg.umPorAto || []).find(g => g.includes(id)), dado = n => { let a = (n * 2654435761) | 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
    const daUnica = id => D.CARTAS[id].opcoes.some(o => o.unidadeUnica), doMes = id => !!(D.CARTAS[id].quando || {}).mes;
    return {
      aoComecar(c, semente) {
        const r = dado(semente || 1), ja = new Set(); c.encontros = {}; for (const a in cfg.sorteio || {}) { const l = cfg.sorteio[a].de.filter(id => !ja.has(id)), v = []; while (l.length && v.length < cfg.sorteio[a].quantas) { const id = l.splice(Math.floor(r() * l.length), 1)[0], g = grupoDe(id); if (g && v.some(q => g.includes(q))) continue; v.push(id); ja.add(id); } c.encontros[a] = v; }
      },
      regrasDeCarta(c, regras, o) {
        const ato = X.ato(c), no = (l, f) => (l || []).find(id => o.pode(id) && (!f || f(id))), cheio = Object.keys(c.unicas || {}).length >= (cfg.maximoUnicas || Infinity), livre = id => { const g = grupoDe(id); return !(cheio && daUnica(id)) && !(g && g.some(q => (c.atoDaCarta || {})[q] === ato)); };
        const lista = ato === 1 && cfg.comeco ? cfg.comeco : (c.encontros || {})[ato] || [], fio = regras.findIndex(r => r.classe === 'fio'), i = fio < 0 ? regras.length : fio;
        const comum = { classe: 'encontro', acha: () => (o.faz >= ((cfg.intervalo || {})[ato] || 1) ? no(lista, id => doMes(id) && livre(id)) || no(lista, livre) : null) };
        regras.splice(i, 0, { classe: 'continuacao', acha: () => (o.faz >= 1 ? no(cfg.continuacoes) : null) }, { classe: 'garantida', acha: () => (o.faz >= 1 ? no(cfg.garantidas) : null) }); const j = i + 2; if (c.ultimaComum === 'encontro' && fio >= 0) regras.splice(j + 1, 0, comum); else regras.splice(j, 0, comum);
        regras.splice(i, 0, { classe: 'encontro', acha: () => (o.faz >= 1 ? no(lista, id => doMes(id) && livre(id)) : null) }); // carta com mês certo tem só uma chance por ano
      },
      saiuCarta(c, classe, id) { if (classe === 'fio' || classe === 'encontro') c.ultimaComum = classe; if (grupoDe(id)) (c.atoDaCarta = c.atoDaCarta || {})[id] = X.ato(c); }
    };
  });

  /* ---------- Portas: pontos do calendário que a campanha não atravessa antes da data ----------
     D.PORTAS[n] = { gatilho: { assalto: lugar } ou { tomado: lugar }, data, cartas, datas, cena, espera (meses até abrir), cenaEspera (meses até a cena),
     antes (cartas que ainda não saíram e saem agora, sem olhar o prazo), soltaAgenda (adianta o que estava marcado), pinturaSalto }. Quem chega antes da data passa o tempo nos quartéis: o calendário salta. */
  MECANICAS.registrar('portas', X => {
    const { D } = X, ref = P => P.cena.replace(/\[(\d+)\]/, '.$1'), acha = (g, no) => +Object.keys(D.PORTAS).find(n => D.PORTAS[n].gatilho[g] === no) || 0, portaDoAssalto = no => acha('assalto', no);
    function abrirPorta(c, n, ev, o) {
      if (!n || c.portas.includes(n)) return; o = o || {}; const P = D.PORTAS[n]; c.portas.push(n); c.portaDia = c.dia; const abriu = X.dataDe(c), falta = X.indice(P.data) - X.indice(abriu); let saltou = false;
      (P.antes || []).forEach(id => { if (X.cartaPode(c, id, true, true)) X.porCarta(c, id); }); // o que ainda faltava contar, sem olhar o prazo
      if (falta > 0) {
        c.salto += falta; saltou = true; const d = X.dataDe(c), novos = X.mesDeLeva(d) ? X.chegarLeva(c, ev, o.no) : null, t = D.CALENDARIO.salto.porta; ev.push({ t: 'salto', meses: falta });
        if (t[n] !== null) X.por(c, { k: 'salto', porta: n, meses: falta, mes: d.mes, ano: d.ano, novos });
      }
      (P.cartas || []).forEach((id, i) => { const zero = !!D.CARTAS[id].zero && !c.est.baixas; if (!c.cartasUsadas.includes(id) && (zero || X.cartaPode(c, id, true))) X.porCarta(c, id, saltou ? [X.lerData(P.datas[i]), abriu].sort((a, b) => X.indice(b) - X.indice(a))[0] : null, zero); });
      if (P.cena && P.cenaEspera) c.agenda.push({ dia: c.dia + P.cenaEspera, ref: ref(P) }); // a história respira: a cena vem no fim de um mês seguinte
      else if (P.cena) { const it = { k: 'telas', ref: ref(P), geral: o.geral }; X.MEC().cada('naPorta', c, n, it); X.por(c, it); }
    }
    return {
      noAssalto(c, no, ex, ev) { const n = portaDoAssalto(no); if (n && !c.portas.includes(n)) { if (D.PORTAS[n].soltaAgenda) X.soltarAgenda(c, ev, true); abrirPorta(c, n, ev, { no, geral: ex.general }); } },
      aoTomar(c, i, ev, geral) { const n = acha('tomado', i); if (!n) return; if (D.PORTAS[n].espera) c.agenda.push({ dia: c.dia + D.PORTAS[n].espera, porta: n }); else abrirPorta(c, n, ev, { geral }); },
      naAgenda(c, a, ev) { if (!a.porta) return false; abrirPorta(c, a.porta, ev); return true; },
      acoes: { abrirPorta, portaDoAssalto }
    };
  });

  /* ---------- Traços por código ----------
     Para um traço que não cabe em TRACOS[id].regra (só multiplicador). MECANICAS.traco(id, ganchos), num arquivo do pacote. Ganchos, todos opcionais:
       aoComecar(b, s, x)          antes da 1ª rodada
       aoComecarRodada(b, s, x)    no começo de cada rodada, com s de pé
       aoComecarVez(b, s, x)       antes da vez dele; devolver true faz perder a vez
       conta(b, s, a, o, f, lado)  f(rótulo, multiplicador); lado é 'ataca' (o dono é s) ou 'sofre' (o dono é a)
       aura(b, dono, s, a, o, f)   o mesmo, para golpes entre outros dois
       moral(b, s, m), velocidade(s, v), defesa(b, s, d)      devolvem o novo valor
       defesaDeOutro(b, dono, s, d)                           idem, para um vizinho
       iniciativa(b, s, v)          idem, para a ordem da rodada
       golpeMarcado(b, s, d, x)     o dano do golpe anunciado do chefe em s; golpeMarcadoEmOutro(b, dono, s, d) para um vizinho
       aoAtirar(b, s, a, x)         depois de um tiro; notaTiro(b, s, a, x) diz à inteligência quanto isso vale
       aoCair(b, s, x)             devolver true (e deixar s.n maior que zero) impede a queda
     x traz { ev, curar, ferir, golpe(s, alvo, o), ganho, distancia, vivos, pvTotal, U }. O que o traço quiser lembrar vai em s.memoria = s.memoria || {} (JSON).
     Fora da batalha, para criatura única (js/campanha.js):
       caiu(c, id, q, o)           a última caiu; o = { venceu }. Devolver 'viva' a levanta depois da batalha, ou { volta: meses } a traz de volta à guarnição
       mes(c, id, q, x)            todo mês, com ela viva; x = { n, max, repor(quantos) }
       segura: true                se o exército recua com ela de pé, ela fica: os caídos são socorridos como numa vitória e a moral não cai */
  const tracos = {}; MECANICAS.traco = (id, ganchos) => { tracos[id] = ganchos; }; MECANICAS.tracos = tracos;

  const lembra = s => (s.memoria = s.memoria || {}), T = MECANICAS.traco;
  T('sopa', { aoComecar(b, s) { b.lados[s.lado].moral += 1; } });
  T('sabao', { aoComecarRodada(b, s, x) { if (b.rodada === 1) x.vivos(b, 1 - s.lado).forEach(e => { if (!x.U[e.tipo].voa) { e.ef.lento = { v: 0.5, r: 1 }; x.ev.push({ t: 'efeito', id: e.id, ef: 'lento' }); } }); } });
  T('raiz', { aoComecarVez(b, s, x) { const m = lembra(s), aqui = s.x + ',' + s.y, max = s.n0 * x.U[s.tipo].pv; if (m.casa === aqui && x.pvTotal(s) < max) x.curar(b, s, 50, x.ev, { traco: 'raiz' }); m.casa = aqui; } });
  T('ferro', { golpeMarcado(b, s) { lembra(s).choque = true; return 0; }, aoComecarVez(b, s) { const m = lembra(s), v = !!m.choque; m.choque = false; return v; } });
  T('mula', { golpeMarcado: () => 0, golpeMarcadoEmOutro: (b, dono, s, d, x) => (dono.lado === s.lado && x.distancia(dono, s) === 1 ? 0 : d) });
  T('passocerto', { defesaDeOutro: (b, dono, s, d) => d + (dono.lado === s.lado && Math.max(Math.abs(dono.x - s.x), Math.abs(dono.y - s.y)) === 1 ? 2 : 0) });
  T('pena', { aoComecarRodada(b, s, x) { const max = s.n0 * x.U[s.tipo].pv; if (b.rodada > 1 && s.queimado !== b.rodada - 1 && x.pvTotal(s) < max) x.curar(b, s, Math.round(max / 4), x.ev, { traco: 'pena' }); }, caiu: (c, id, q, o) => (o.venceu ? 'viva' : null) });
  T('faro', { iniciativa: (b, s, v) => (b.rodada === 1 ? 99 : v), conta(b, s, a, o, f, lado) { if (lado === 'ataca' && b.rei !== null && b.esq[b.rei].lado !== s.lado && b.esq[b.rei].n > 0 && b.rufo && b.rufo >= b.rodada) f('Não gosta de tambor', 2); } });
  T('vazia', { moral: () => 0, mes(c, id, q, x) { if (x.n > 0 && x.n < x.max) x.repor(1); } });
  T('fica', { segura: true });
  T('opiniao', {
    aoAtirar(b, s, a, x) { x.vivos(b).filter(e => e !== a && e !== s && x.distancia(e, a) === 1).forEach(e => x.ferir(b, e, x.golpe(s, e, { tiro: true, area: true }), x.ev, { de: s.id, area: true })); lembra(s).carrega = true; },
    aoComecarVez(b, s) { const m = lembra(s), v = !!m.carrega; m.carrega = false; return v; },
    notaTiro: (b, s, a, x) => x.vivos(b).filter(e => e !== a && e !== s && x.distancia(e, a) === 1).reduce((t, e) => t + (e.lado === s.lado ? -1.3 : 1) * x.ganho(s, e, { tiro: true, area: true }), 0)
  });
  T('doisemum', { aoCair(b, s, x) { const m = lembra(s); if (m.apeado) return false; m.apeado = true; s.n = 1; s.topo = Math.ceil(x.U[s.tipo].pv / 2); s.vel = 4; return true; } });
  const dorme = (b, s, x) => b.rodada < 3 && x.pvTotal(s) >= s.n0 * x.U[s.tipo].pv;
  T('sono', { aoComecarVez: (b, s, x) => dorme(b, s, x), conta(b, s, a, o, f, lado, x) { if (lado === 'ataca' && !dorme(b, s, x)) f('Mau humor', 1.3); } });
  T('acesa', { aura(b, dono, s, a, o, f, x) { if (o.tiro && dono.lado === s.lado && x.distancia(dono, a) === 1) { f('Lampião Aceso', 1.25); if (x.distancia(s, a) > x.longe) f('Alvo iluminado', 2); } } });
  T('voltasozinho', { caiu(c, id, q) { if (q.voltou) return null; q.voltou = true; return { volta: 2 }; } });

  raiz.MECANICAS = MECANICAS; if (typeof module !== 'undefined' && module.exports) module.exports = MECANICAS;
})(typeof window !== 'undefined' ? window : globalThis);

/* Motor de Cerco: núcleo independente de cenário, sem dependência de interface. */
(function (raiz) {
  'use strict';
  const MINUTES=1440,HOUR=60;
  function advance(from,amount,handlers) {
    if(!Number.isSafeInteger(from)||from<0||from>=MINUTES||!Number.isSafeInteger(amount)||amount<=0)throw Error('Intervalo inválido');
    const stop=Math.min(MINUTES,from+amount);let cursor=from;
    while(cursor<stop){const end=Math.min(stop,(Math.floor(cursor/HOUR)+1)*HOUR);handlers.work(cursor,end);cursor=end;if(cursor%HOUR===0&&handlers.hour(cursor/HOUR-1)===false&&cursor<MINUTES)break;}
    return cursor;
  }
  function rate(total,residue=0,parts=24){
    if(!Number.isSafeInteger(total)||total<0||!Number.isSafeInteger(residue)||residue<0||residue>=parts)throw Error('Taxa inválida');
    const n=total+residue;return {amount:Math.floor(n/parts),residue:n%parts};
  }
  function allocate(pool,requests){
    const remaining=pool.map(n=>Math.max(0,Math.floor(n))),assignments={};
    for(const {id,number,priority=[]} of requests){
      const row=remaining.map(()=>0);let missing=Math.max(0,Math.floor(number));
      for(const g of [...new Set([...priority,...remaining.keys()])]){if(!Number.isInteger(g)||g<0||g>=remaining.length)continue;const take=Math.min(missing,remaining[g]);remaining[g]-=take;row[g]+=take;missing-=take;if(!missing)break;}
      assignments[id]={row,missing};
    }return {remaining,assignments};
  }
  function commit(target,source){for(const k of Object.keys(target))if(!Object.hasOwn(source,k))delete target[k];Object.assign(target,source);}
  raiz.MOTOR_CERCO=Object.freeze({MINUTES,HOUR,advance,rate,allocate,commit});
})(typeof window!=='undefined'?window:globalThis);
