/* Hall dos Comandantes: os resultados de todos os que jogaram no Atlas, para comparar. Só tela; os números vêm de CONTA.hall().
   Não conhece campanha nenhuma: nomes, cartas e tropas chegam no pacote de dados. O que não foi registrado aparece como "—".
   Sem conta ou sem rede, mostra só o que este aparelho guardou. */
(function () {
  'use strict';
  const { h, ic, num, botao, abrir, abas, aviso, plural } = UI, CT = window.CONTA;
  const VAZIO = '—', n = v => (v === null || v === undefined ? VAZIO : num(v)), pct = (a, b) => (b ? `${Math.round(100 * a / b)}%` : VAZIO), DIA = t => new Date(t).toLocaleDateString('pt-BR'), SEM = 'Comandante sem nome';
  const nome = p => (p.voce ? (p.nome ? `${p.nome} (você)` : 'Você') : p.nome || SEM), divisor = () => h('hr', { class: 'k-divisor' }), nota = t => h('p', { class: 'nota' }, t);
  const taxa = r => (r.batalhas ? r.vitorias / r.batalhas : null);
  /* Cada placar: valor da partida, sentido e quem pode entrar. Só vitórias se comparam; baixas não somam campanhas diferentes */
  const PLACARES = {
    honra: { t: 'Honra da campanha', d: 'Pontos da melhor vitória. Rapidez, poucas baixas e dificuldade contam.', v: r => r.pontos, maior: true },
    perdas: { t: 'Menos perdas', d: 'Baixas definitivas. Quem voltou da enfermaria não entra na conta.', v: r => r.baixas },
    batalhas: { t: 'Melhor estrategista', d: 'Batalhas vencidas entre as lutadas, a partir de cinco.', v: r => (r.batalhas >= 5 ? taxa(r) : null), maior: true, f: (v, r) => `${Math.round(v * 100)}%, ${r.vitorias} de ${r.batalhas}` },
    marcha: { t: 'Marcha mais rápida', d: 'Meses de campanha, não horas de jogo.', v: r => r.meses, f: v => plural(v, 'mês', 'meses') },
    vitorias: { t: 'Mais vitórias', d: 'Campanhas vencidas por comandante.', pessoa: p => p.vitorias, maior: true },
    conquistas: { t: 'Mais conquistas', d: 'Conquistas de toda a carreira.', pessoa: p => p.conquistas, maior: true }
  };
  /* Uma linha por comandante, com a melhor partida dele no critério. Quem ainda não tem resultado fica no fim, em branco */
  function placar(H, qual, dif) {
    const P = PLACARES[qual], s = P.maior ? -1 : 1, linhas = H.jogadores.map(p => {
      const l = p.partidas.filter(r => r.venceu && (!dif || r.dif === dif)); if (P.pessoa) return { p, r: l[0] || null, v: P.pessoa(p) || null };
      const r = l.filter(x => P.v(x) !== null && P.v(x) !== undefined).sort((a, b) => s * (P.v(a) - P.v(b)) || (a.em < b.em ? -1 : 1))[0]; return { p, r: r || null, v: r ? P.v(r) : null };
    });
    const com = linhas.filter(x => x.v !== null).sort((a, b) => s * (a.v - b.v) || ((a.r || {}).em < (b.r || {}).em ? -1 : 1)); com.forEach((x, i) => { x.pos = i && com[i - 1].v === x.v ? com[i - 1].pos : i + 1; });
    return com.concat(linhas.filter(x => x.v === null).sort((a, b) => ((b.p.emCurso || {}).lugares || 0) - ((a.p.emCurso || {}).lugares || 0)));
  }

  TELAS.hall = qual => {
    let aba = qual || 'geral', H = null, erro = null, met = 'honra', dif = null, carta = null, ato = null, rival = null, camp = window.JOGOS ? JOGOS.atual : null; const corpo = h('div', { class: 'hl' });
    const eu = () => H.jogadores.find(p => p.voce) || null, vai = a => { aba = a; pintar(); }, difNome = d => H.dificuldades[d] || VAZIO, geral = g => H.generais[g] || VAZIO, terminei = () => !!(eu() && eu().campanhas);
    const ABAS = [['geral', 'Visão geral'], ['campanhas', 'Campanhas'], ['placar', 'Classificação'], ['decisoes', 'Decisões'], ['comparar', 'Comparar'], ['memorial', 'Memorial']];
    const papel = (cls, ...f) => h('section', { class: `hl-papel ${cls || ''}` }, ...f), ficha = (v, t) => h('div', { class: 'hl-num' }, h('b', {}, v), h('small', {}, t));
    const estado = p => { const u = p.partidas[0]; return u ? `${u.venceu ? 'Vitória' : 'Derrota'}, ${difNome(u.dif)}` : p.emCurso ? `Em marcha, ${difNome(p.emCurso.dif)}` : 'Sem registro'; };

    function verGeral() {
      const e = CT.estado(), p = eu(), l = placar(H, 'honra'), x = l.find(y => y.p.voce), com = l.filter(y => y.v !== null), u = p && p.partidas[0], total = H.jogadores.reduce((t, q) => t + q.campanhas, 0), vit = H.jogadores.reduce((t, q) => t + q.vitorias, 0);
      return h('div', { class: 'hl-geral' },
        papel('hl-eu', TELAS.insignia(e.patente.id, 112), h('h3', { class: 'k-titulo' }, e.patente.nome), h('p', {}, (p && p.nome) || e.nome || 'Sua carreira'), divisor(), h('p', {}, `${plural(e.conta.campanhas, 'campanha concluída', 'campanhas concluídas')}, ${plural(p ? p.vitorias : 0, 'vitória', 'vitórias')}`), h('p', {}, plural(e.conquistas, 'conquista', 'conquistas')), botao({ texto: 'Ver minha carreira', cls: 'forte', acao: () => TELAS.conta() }), e.logado && !e.nome && !(p && p.nome) ? botao({ texto: 'Escolher apelido', acao: () => CT.abrirPainel() }) : null),
        h('div', { class: 'hl-col' },
          h('div', { class: 'hl-tres' }, papel('', ficha(x && x.v !== null ? `${x.pos}º de ${com.length}` : VAZIO, 'Sua posição')), papel('', ficha(x && x.v !== null ? num(x.v) : VAZIO, 'Melhor pontuação')), papel('', ficha(String(H.jogadores.length), 'Comandantes no Hall'))),
          papel('', h('h3', { class: 'k-titulo' }, 'Sua última campanha'), u ? [h('p', {}, `${H.nome}, ${difNome(u.dif)}, ${u.venceu ? 'vitória' : 'derrota'}`), h('div', { class: 'hl-nums' }, ficha(n(u.meses), 'Meses'), ficha(n(u.baixas), 'Baixas'), ficha(`${n(u.lugares)} de ${n(u.lugaresTotal)}`, 'Lugares'), ficha(pct(u.vitorias, u.batalhas), 'Batalhas vencidas'))] : p && p.emCurso ? h('p', {}, `Em marcha há ${plural(p.emCurso.meses, 'mês', 'meses')}, com ${p.emCurso.lugares} de ${p.emCurso.lugaresTotal} lugares tomados.`) : h('p', {}, 'Nenhuma campanha registrada ainda. A primeira que você terminar aparece aqui.'),
            h('div', { class: 'hl-bts' }, botao({ texto: 'Minhas campanhas', icone: 'livro', acao: () => vai('campanhas') }), botao({ texto: 'Comparar', icone: 'justica', motivo: H.jogadores.some(q => !q.voce) ? null : 'Ainda não há outro comandante para comparar.', acao: () => vai('comparar') }))),
          papel('', h('h3', { class: 'k-titulo' }, 'Todos os comandantes'), h('div', { class: 'hl-nums' }, ficha(num(total), 'Campanhas encerradas'), ficha(num(vit), 'Vitórias'), ficha(pct(vit, total), 'Terminam em vitória'), ficha(num(H.jogadores.filter(q => q.emCurso && !q.campanhas).length), 'Em marcha, sem fim ainda')))));
    }
    function verPlacar() {
      const P = PLACARES[met], l = placar(H, met, P.pessoa ? null : dif), num1 = (x, k) => (x.r ? n(x.r[k]) : VAZIO), meu = l.find(x => x.p.voce);
      return papel('hl-placar', h('div', { class: 'hl-filtros' }, h('label', {}, 'Critério ', escolhe(Object.keys(PLACARES).map(k => [k, PLACARES[k].t]), met, v => { met = v; pintar(); })), P.pessoa ? null : h('label', {}, 'Dificuldade ', escolhe([['', 'Todas']].concat(Object.entries(H.dificuldades)), dif || '', v => { dif = v || null; pintar(); }))), nota(P.d), divisor(),
        h('div', { class: 'hl-rola' }, h('table', { class: 'hl-tab plac' }, h('thead', {}, h('tr', {}, [['Pos.'], ['Comandante'], [met === 'honra' ? 'Pontos' : P.t, 1], ['Dificuldade'], ['Meses', 1], ['Baixas', 1], ['Derrotas', 1], ['']].map(([t, d]) => h('th', { scope: 'col', class: d ? 'dir' : '' }, t)))),
          h('tbody', {}, l.map(x => h('tr', { class: x.p.voce ? 'eu' : '' }, h('td', {}, x.pos ? `${x.pos}º` : VAZIO), h('th', { scope: 'row' }, h('span', { class: 'hl-quem' }, TELAS.insignia(x.p.patente.id, 30), h('span', {}, nome(x.p), h('small', {}, x.r || P.pessoa ? x.p.patente.nome : estado(x.p))))), h('td', { class: 'dir forte' }, x.v === null ? VAZIO : P.f ? P.f(x.v, x.r) : num(x.v), met === 'honra' && x.r && !x.r.conferida ? UI.dica(h('sup', { tabindex: '0' }, '*'), 'O servidor não acompanhou esta partida desde o começo.') : null), h('td', {}, x.r ? difNome(x.r.dif) : VAZIO), h('td', { class: 'dir' }, num1(x, 'meses')), h('td', { class: 'dir' }, num1(x, 'baixas')), h('td', { class: 'dir' }, num1(x, 'derrotas')),
            h('td', {}, x.p.voce ? null : h('button', { type: 'button', class: 'ct-elo', 'aria-label': `Comparar com ${nome(x.p)}`, onclick: () => { rival = x.p.id; vai('comparar'); } }, 'Comparar'))))))), l.length ? null : nota('Ninguém terminou uma campanha ainda. O primeiro lugar está vago.'),
        h('p', { class: 'hl-meu' }, meu && meu.pos ? `Sua posição: ${meu.pos}º de ${l.filter(x => x.pos).length}.` : 'Você ainda não tem resultado neste placar.', l.some(x => x.r && !x.r.conferida) && met === 'honra' ? h('small', {}, ' * partida não acompanhada desde o começo.') : null));
    }
    const escolhe = (ops, atual, ao) => { const s = h('select', { class: 'hl-sel', onchange: () => ao(s.value) }, ops.map(([v, t]) => h('option', { value: v }, t))); s.value = atual; return s; };

    /* Decisões: enquanto a primeira campanha não termina, o que você não viu fica trancado */
    const minhas = () => { const o = {}; ((eu() || {}).partidas || []).forEach(r => Object.entries(r.decisoes || {}).forEach(([k, v]) => { (o[k] = o[k] || []).push(v); })); return o; };
    function verDecisoes() {
      const M = minhas(), aberto = terminei(), atos = [...new Set(H.decisoes.flatMap(d => d.atos))].sort(); if (carta) return verCarta(H.decisoes.find(d => d.id === carta), M);
      const l = H.decisoes.filter(d => !ato || d.atos.includes(+ato)), vistas = H.decisoes.filter(d => M[d.id]).length;
      return papel('', h('div', { class: 'hl-filtros' }, h('p', {}, h('b', {}, `${vistas} de ${H.decisoes.length}`), ' decisões encontradas por você'), h('label', {}, 'Ato ', escolhe([['', 'Todos']].concat(atos.map(a => [String(a), `Ato ${['I', 'II', 'III', 'IV', 'V', 'VI'][a - 1] || a}`])), ato || '', v => { ato = v || null; pintar(); }))), nota(aberto ? 'Abra uma decisão para ver o que os outros comandantes fizeram. Nenhuma escolha vale mais pontos que outra.' : 'As decisões se abrem quando você terminar a sua primeira campanha.'), divisor(),
        h('ul', { class: 'hl-cartas' }, l.map(d => { const viu = M[d.id], livre = aberto || viu; return h('li', {}, h('button', { type: 'button', class: `hl-carta ${viu ? 'viu' : ''}`, disabled: livre ? null : '', onclick: () => { carta = d.id; pintar(); } }, ic(livre ? 'pergaminho' : 'portao'), h('span', {}, h('b', {}, livre ? d.titulo : 'Ainda trancada'), h('small', {}, viu ? 'Você decidiu' : livre ? 'Você não encontrou' : 'Termine a campanha')), h('small', { class: 'hl-n' }, livre && d.total ? plural(d.total, 'comandante', 'comandantes') : ''))); })));
    }
    function verCarta(d, M) {
      const meu = (M[d.id] || [])[M[d.id] ? M[d.id].length - 1 : 0], outras = (M[d.id] || []).filter(x => x !== meu), pouca = d.total < H.amostraMinima, img = d.arte && UI.arte(d.arte);
      return h('div', { class: 'hl-det' }, img ? papel('hl-arte', h('img', { src: img, alt: '' })) : null, papel('', h('h3', { class: 'k-titulo' }, d.titulo), h('p', {}, pouca ? d.total ? `Só ${plural(d.total, 'comandante decidiu', 'comandantes decidiram')} até agora. As porcentagens aparecem a partir de ${H.amostraMinima}.` : 'Ninguém registrou esta decisão ainda.' : `Resolvida por ${num(d.total)} de ${num(H.primeiras)} comandantes (${pct(d.total, H.primeiras)}).`), divisor(),
        h('ol', { class: 'hl-arvore' }, d.opcoes.map(o => h('li', { class: o.id === meu ? 'meu' : '' }, h('div', {}, h('b', {}, o.nome), h('small', {}, o.id === meu ? 'Sua escolha' : outras.includes(o.id) ? 'Você já fez em outra campanha' : '', o.n === null ? '' : `${o.id === meu || outras.includes(o.id) ? ', ' : ''}${num(o.n)} de ${num(d.total)}`)), h('span', { class: 'hl-pct' }, o.n === null ? VAZIO : pct(o.n, d.total)), UI.barra(o.n || 0, d.total || 1, 'vigor', false)))),
        nota('Conta a primeira campanha encerrada de cada comandante, só entre quem chegou a esta decisão.'), botao({ texto: 'Voltar às decisões', acao: () => { carta = null; pintar(); } })));
    }

    function verComparar() {
      const outros = H.jogadores.filter(p => !p.voce), a = eu(); if (!outros.length) return papel('', h('p', {}, 'Ainda não há outro comandante para comparar.'));
      const b = outros.find(p => p.id === rival) || outros.slice().sort((x, y) => y.campanhas - x.campanhas)[0], melhor = p => (p ? p.partidas.slice().sort((x, y) => y.venceu - x.venceu || (y.pontos || 0) - (x.pontos || 0))[0] || null : null); rival = b.id;
      const A = melhor(a), B = melhor(b), dA = (A && A.decisoes) || null, dB = B && B.decisoes, lin = (t, x, y, d) => h('tr', {}, h('th', { scope: 'row' }, t), h('td', { class: 'dir forte' }, x), h('td', { class: 'dir' }, y), h('td', { class: 'dir' }, d || ''));
      const conta = (t, k, un) => { const x = A && A[k], y = B && B[k], ok = Number.isFinite(x) && Number.isFinite(y); return lin(t, x === null || x === undefined ? VAZIO : num(x) + (un || ''), y === null || y === undefined ? VAZIO : num(y) + (un || ''), ok ? (x === y ? 'igual' : (x > y ? '+' : '−') + num(Math.abs(x - y))) : VAZIO); };
      const comuns = dA && dB ? H.decisoes.filter(d => dA[d.id] && dB[d.id]) : [], op = (d, v) => (d.opcoes.find(o => o.id === v) || {}).nome || VAZIO, dif2 = comuns.filter(d => dA[d.id] !== dB[d.id]);
      const res = r => (r ? `${r.venceu ? 'Vitória' : 'Derrota'}, ${difNome(r.dif)}` : VAZIO), lst = l => (l && l.length ? l.join(', ') : 'nenhuma');
      return papel('', h('div', { class: 'hl-filtros' }, h('label', {}, 'Comparar com ', escolhe(outros.map((p, i) => [p.id, p.nome || `${SEM} ${i + 1}`]), rival, v => { rival = v; pintar(); }))), nota('A melhor campanha de cada um.'), divisor(),
        h('div', { class: 'hl-rola' }, h('table', { class: 'hl-tab comp' }, h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'Indicador'), h('th', { scope: 'col', class: 'dir' }, 'Você'), h('th', { scope: 'col', class: 'dir' }, b.nome || SEM), h('th', { scope: 'col', class: 'dir' }, 'Diferença'))), h('tbody', {},
          lin('Resultado', res(A), res(B)), lin('General', A ? geral(A.geral) : VAZIO, B ? geral(B.geral) : VAZIO), conta('Pontuação', 'pontos'), conta('Meses de campanha', 'meses'), conta('Baixas definitivas', 'baixas'), conta('Salvos nos curativos', 'recuperados'), lin('Batalhas vencidas', A ? pct(A.vitorias, A.batalhas) : VAZIO, B ? pct(B.vitorias, B.batalhas) : VAZIO), conta('Derrotas em batalha', 'derrotas'), conta('Incursões destruídas', 'incursoes'), conta('Lugares tomados', 'lugares'), lin('Conquistas', a ? num(a.conquistas) : VAZIO, num(b.conquistas)), lin('Campanhas vencidas', a ? num(a.vitorias) : VAZIO, num(b.vitorias)), lin('Tropas únicas perdidas', A ? lst(A.unicasPerdidas) : VAZIO, B ? lst(B.unicasPerdidas) : VAZIO)))),
        h('h3', { class: 'k-titulo' }, 'Decisões'), !B || !A ? nota('As decisões se comparam quando os dois tiverem uma campanha encerrada.') : !dB ? nota('Este comandante não abriu as próprias decisões aos outros.') : !comuns.length ? nota('Nenhuma decisão registrada pelos dois.') : [h('p', {}, `${dif2.length} de ${comuns.length} decisões em comum foram diferentes (${pct(dif2.length, comuns.length)}).`), h('ul', { class: 'hl-dec' }, dif2.map(d => h('li', {}, h('b', {}, d.titulo), h('span', {}, `Você: ${op(d, dA[d.id])}`), h('span', {}, `${b.nome || 'O outro'}: ${op(d, dB[d.id])}`))))]);
    }

    function verCampanhas() {
      const cx = papel('', nota('Abrindo o livro…')); let fd = '', fr = '';
      CT.historico().then(r => { if (!cx.isConnected) return; const pinta = () => {
        const l = r.partidas.filter(p => (!fd || p.resumo.dif === fd) && (!fr || p.resumo.venceu === (fr === 'v')));
        cx.replaceChildren(h('div', { class: 'hl-filtros' }, h('label', {}, 'Dificuldade ', escolhe([['', 'Todas']].concat(Object.entries(H.dificuldades)), fd, v => { fd = v; pinta(); })), h('label', {}, 'Resultado ', escolhe([['', 'Todos'], ['v', 'Vitórias'], ['d', 'Derrotas']], fr, v => { fr = v; pinta(); }))), divisor(),
          ...(l.length ? l.map(p => { const s = p.resumo, livro = CT.livro(p.id); return h('details', { class: 'hl-camp' }, h('summary', {}, ic(s.venceu ? 'bandeira' : 'retirada'), h('span', {}, h('b', {}, `${p.campanha}: ${s.venceu ? 'vitória' : 'derrota'}`), h('small', {}, `${p.geral}, ${p.dificuldade}${s.titulo ? `, ${s.titulo}` : ''}`)), h('time', {}, DIA(p.em))),
            h('div', { class: 'hl-nums' }, ficha(n(s.meses), 'Meses'), ficha(n(s.baixas), 'Baixas'), ficha(n(s.recuperados), 'Recuperados'), ficha(`${n(s.lugares)} de ${n(s.lugaresTotal)}`, 'Lugares'), ficha(`${n(s.vitorias)} de ${n(s.batalhas)}`, 'Batalhas vencidas'), ficha(n(p.pontos), 'Pontos')),
            p.unicas.length || p.unicasPerdidas.length ? h('p', {}, p.unicas.length ? `Voltaram: ${p.unicas.join(', ')}. ` : '', p.unicasPerdidas.length ? `Ficaram pelo caminho: ${p.unicasPerdidas.join(', ')}.` : '') : null, p.escolhas.length ? h('ul', {}, p.escolhas.map(x => h('li', {}, x))) : nota('Decisões não registradas.'),
            livro && window.JOGOS && s.campanha === JOGOS.atual && s.venceu ? botao({ texto: 'Ler o livro desta campanha', icone: 'livro', acao: () => TELAS.livroInteiro(livro) }) : null); }) : [h('p', {}, !r.ok ? CT.motivo(r.motivo) : r.partidas.length ? 'Nenhuma campanha com esses filtros.' : 'Nenhuma campanha encerrada ainda.')])); }; pinta(); });
      return cx;
    }

    function verMemorial() {
      const p = eu(), junta = k => [...new Set(((p || {}).partidas || []).flatMap(r => r[k]))], l = H.unicas.slice().sort((a, b) => b.perdidas - a.perdidas), T = H.jogadores.length, minhasU = new Set(junta('unicas').concat(junta('unicasPerdidas')));
      return h('div', { class: 'hl-col' }, papel('', h('h3', { class: 'k-titulo' }, 'Tropas únicas'), nota('Quantas vezes cada uma voltou ou ficou pelo caminho, em todas as campanhas encerradas.'), l.length ? h('ul', { class: 'hl-mem' }, l.map(u => { const ver = terminei() || minhasU.has(u.nome); return h('li', {}, h('b', {}, ver ? u.nome : 'Ainda não encontrada'), UI.barra(u.vivas, u.vivas + u.perdidas, 'vigor', false), h('small', {}, `${plural(u.vivas, 'voltou', 'voltaram')}, ${plural(u.perdidas, 'perdida', 'perdidas')} (${pct(u.vivas, u.vivas + u.perdidas)} de volta)`)); })) : h('p', {}, 'Nenhuma tropa única registrada ainda.')),
        papel('', h('h3', { class: 'k-titulo' }, 'Conquistas'), nota('Quantos comandantes do Hall já têm cada uma.'), h('ul', { class: 'ct-lista hl-conq' }, H.conquistas.slice().sort((a, b) => b.n - a.n).map(q => h('li', { class: q.sua ? 'ganha' : '' }, TELAS.medalha(q, q.sua, 56), h('div', {}, h('b', {}, q.nome), h('span', {}, q.texto), h('small', {}, `${pct(q.n, T)} dos comandantes${q.sua ? '. Você tem' : ''}`)))))));
    }

    const pintar = () => {
      if (!corpo.isConnected && H) return; const topo = abas(ABAS.map(([v, t]) => ({ v, t })), aba, v => { carta = null; vai(v); }, 'Hall dos Comandantes');
      const cs = window.CAMPANHAS ? CAMPANHAS.lista().filter(m => m.situacao === 'disponivel') : []; // com uma campanha só, não há o que escolher
      corpo.replaceChildren(topo, ...[cs.length > 1 ? h('div', { class: 'hl-filtros noite' }, h('label', {}, 'Campanha ', escolhe(cs.map(m => [m.id, m.nome]), camp, v => { camp = v; H = null; carta = null; rival = null; busca(); }))) : null, erro ? h('p', { class: 'nota hl-erro' }, erro) : null, H ? { geral: verGeral, campanhas: verCampanhas, placar: verPlacar, decisoes: verDecisoes, comparar: verComparar, memorial: verMemorial }[aba]() : nota('Abrindo o Hall…')].filter(Boolean));
      const t = topo.querySelector('[aria-selected=true]'); if (t && t.scrollIntoView) t.scrollIntoView({ block: 'nearest', inline: 'center' });
    };
    const busca = async () => { pintar(); const r = await CT.hall(camp); if (!p.el.isConnected) return; H = r.dados; erro = r.ok ? null : `${r.motivo === 'sem-conta' ? 'Entre com a sua conta do Atlas para ver os outros comandantes.' : CT.motivo(r.motivo)} Aqui está só o que este aparelho guardou.`; pintar(); };
    const p = abrir({ titulo: 'Hall dos Comandantes', icone: 'coroa', cls: 'enorme hl-painel', corpo, aoFechar: () => solta() }), solta = CT.em('mudou', () => { if (H && p.el.isConnected && aba === 'geral') busca(); }); busca(); return p;
  };

  /* ---------- Entradas: título e menu da partida ---------- */
  const entrada = () => botao({ id: 'hall', icone: 'coroa', texto: 'Hall dos Comandantes', cls: 'largo', acao: () => TELAS.hall() }), titulo = TELAS.titulo, menu = TELAS.menu;
  TELAS.titulo = () => { titulo(); const b = document.querySelector('.tela-titulo [data-id=conta]'); if (b) b.after(entrada()); };
  TELAS.menu = () => { menu(); const p = UI.topo(), b = p && p.corpo.querySelector('[data-id=conta]'); if (b) b.after(entrada()); };
})();
