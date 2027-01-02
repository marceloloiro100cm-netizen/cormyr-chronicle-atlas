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
    let aba = qual || 'carreira', H = null, erro = null, met = 'honra', dif = null, ato = null, rival = null, D = null, camp = window.JOGOS ? JOGOS.atual : null; const corpo = h('div', { class: 'hl' });
    const eu = () => H.jogadores.find(p => p.voce) || null, vai = a => { aba = a; pintar(); }, difNome = d => H.dificuldades[d] || VAZIO, geral = g => H.generais[g] || VAZIO;
    const ABAS = [['carreira', 'Carreira'], ['escolhas', 'Escolhas'], ['comandantes', 'Comandantes'], ['conquistas', 'Conquistas']]; // cada informação mora numa aba só
    const papel = (cls, ...f) => h('section', { class: `hl-papel ${cls || ''}` }, ...f), ficha = (v, t) => h('div', { class: 'hl-num' }, h('b', {}, v), h('small', {}, t));
    const estado = p => { const u = p.partidas[0]; return u ? `${u.venceu ? 'Vitória' : 'Derrota'}, ${difNome(u.dif)}` : p.emCurso ? `Em marcha, ${difNome(p.emCurso.dif)}` : 'Sem registro'; };

    /* Carreira: a sua patente e as suas campanhas, de todas as campanhas do jogo */
    function verCarreira() {
      const e = CT.estado(), t = e.patente, Q = window.CONQUISTAS, esta = Q.PATENTES.find(x => x.id === t.id), vit = Object.values(e.conta.vitoriasPorDif).reduce((a, b) => a + b, 0), p = eu();
      return h('div', { class: 'hl-geral' }, papel('hl-eu', TELAS.insignia(t.id, 112), h('h3', { class: 'k-titulo' }, t.nome), h('p', {}, (p && p.nome) || e.nome || 'Sua carreira'), h('p', { class: 'nota' }, t.texto), divisor(),
        t.proxima ? [UI.barra(t.total - esta.pontos, t.proxima.pontos - esta.pontos, 'vigor', false), h('p', { class: 'nota' }, `Faltam ${plural(t.proxima.pontos - t.total, 'ponto', 'pontos')} para ${t.proxima.nome}. Contam conquistas e campanhas terminadas.`)] : nota('Não há patente mais alta.'),
        h('div', { class: 'hl-nums' }, ficha(num(e.conta.campanhas), 'Campanhas'), ficha(num(vit), 'Vitórias')),
        e.logado ? botao({ texto: 'Nome, privacidade e saída', icone: 'engrenagem', acao: () => CT.abrirPainel() }) : e.disponivel ? botao({ texto: 'Entrar', icone: 'general', cls: 'forte', acao: () => CT.entrar() }) : nota('Guardado só neste aparelho.'),
        e.logado && e.locais ? h('div', { class: 'ct-juntar' }, nota(`Há ${plural(e.locais, 'campanha terminada', 'campanhas terminadas')} neste aparelho sem conta. ${e.locais === 1 ? 'É sua?' : 'São suas?'}`), botao({ texto: 'Levar para a minha conta', acao: () => CT.juntarLocais() })) : null), verCampanhas());
    }
    function verPlacar() {
      const P = PLACARES[met], l = placar(H, met, P.pessoa ? null : dif), num1 = (x, k) => (x.r ? n(x.r[k]) : VAZIO), meu = l.find(x => x.p.voce);
      const total = H.jogadores.reduce((t, q) => t + q.campanhas, 0), vit = H.jogadores.reduce((t, q) => t + q.vitorias, 0);
      return papel('hl-placar', h('div', { class: 'hl-nums' }, ficha(num(H.jogadores.length), 'Comandantes'), ficha(num(total), 'Campanhas encerradas'), ficha(pct(vit, total), 'Terminam em vitória'), ficha(num(H.jogadores.filter(q => q.emCurso && !q.campanhas).length), 'Em marcha')), divisor(), h('div', { class: 'hl-filtros' }, h('label', {}, 'Critério ', escolhe(Object.keys(PLACARES).map(k => [k, PLACARES[k].t]), met, v => { met = v; pintar(); })), P.pessoa ? null : h('label', {}, 'Dificuldade ', escolhe([['', 'Todas']].concat(Object.entries(H.dificuldades)), dif || '', v => { dif = v || null; pintar(); }))), nota(`${P.d} Toque num nome para comparar com você.`), divisor(),
        h('div', { class: 'hl-rola' }, h('table', { class: 'hl-tab plac' }, h('thead', {}, h('tr', {}, [['Pos.'], ['Comandante'], [met === 'honra' ? 'Pontos' : P.t, 1], ['Dificuldade'], ['Meses', 1], ['Baixas', 1], ['Derrotas', 1]].map(([t, d]) => h('th', { scope: 'col', class: d ? 'dir' : '' }, t)))),
          h('tbody', {}, l.map(x => h('tr', { class: x.p.voce ? 'eu' : '' }, h('td', {}, x.pos ? `${x.pos}º` : VAZIO), h('th', { scope: 'row' }, h('span', { class: 'hl-quem' }, TELAS.insignia(x.p.patente.id, 30), h('span', {}, x.p.voce ? nome(x.p) : h('button', { type: 'button', class: 'ct-elo', 'aria-label': `Comparar com ${nome(x.p)}`, onclick: () => { rival = x.p.id; pintar(); } }, nome(x.p)), h('small', {}, x.r || P.pessoa ? x.p.patente.nome : estado(x.p))))), h('td', { class: 'dir forte' }, x.v === null ? VAZIO : P.f ? P.f(x.v, x.r) : num(x.v), met === 'honra' && x.r && !x.r.conferida ? UI.dica(h('sup', { tabindex: '0' }, '*'), 'O servidor não acompanhou esta partida desde o começo.') : null), h('td', {}, x.r ? difNome(x.r.dif) : VAZIO), h('td', { class: 'dir' }, num1(x, 'meses')), h('td', { class: 'dir' }, num1(x, 'baixas')), h('td', { class: 'dir' }, num1(x, 'derrotas'))))))), l.length ? null : nota('Ninguém terminou uma campanha ainda. O primeiro lugar está vago.'),
        h('p', { class: 'hl-meu' }, meu && meu.pos ? `Sua posição: ${meu.pos}º de ${l.filter(x => x.pos).length}.` : 'Você ainda não tem resultado neste placar.', l.some(x => x.r && !x.r.conferida) && met === 'honra' ? h('small', {}, ' * partida não acompanhada desde o começo.') : null));
    }
    const escolhe = (ops, atual, ao) => { const s = h('select', { class: 'hl-sel', onchange: () => ao(s.value) }, ops.map(([v, t]) => h('option', { value: v }, t))); s.value = atual; return s; };

    /* Escolhas: o fluxo da campanha, como um mapa de caminhos. Três estados: o caminho de agora, o que você já viveu e o que está trancado (cinza).
       Tocar no cinza abre aquela escolha, a consequência e a porcentagem. Nada mais se revela junto.
       A porcentagem é sobre todos os que terminaram a campanha (a primeira de cada um), e não só sobre quem chegou àquela carta. */
    const abertas = () => { const v = UI.pref.caminhos = UI.pref.caminhos || {}; return v[camp] = v[camp] || {}; }, abre = k => { abertas()[k] = 1; JOGO.guardarPref(); };
    const mundial = x => { if (x === null || x === undefined || !H.primeiras) return VAZIO; const v = 100 * x / H.primeiras; return x && v < .5 ? '<1%' : `${Math.round(v)}%`; };
    const consequencia = o => { if (!o) return ''; const s = o.sorteio; return o.eco || (s && s.sim ? `Se der certo: ${s.sim.eco || ''} Se não: ${(s.nao || {}).eco || ''}` : ''); };
    let expandida = null;
    /* Redesenha sem tirar a pessoa do lugar em que ela tocou */
    const noLugar = k => { let r = corpo; while (r && !(r.scrollHeight > r.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(r).overflowY))) r = r.parentElement; const y = r && r.scrollTop; pintar(); if (r) r.scrollTop = y; const b = k && corpo.querySelector(`[data-no="${k}"]`); if (b) b.focus({ preventScroll: true }); };
    function verEscolhas() {
      const partidas = ((eu() || {}).partidas || []).map(r => r.decisoes || {}), emCurso = (() => { try { if (JOGOS.atual !== camp) return null; const c = JOGO.estado || JOGO.lerVaga('auto'); return c && !c.fim ? Object.fromEntries((CAMPANHA.resumoFinal(c).decisoes || []).map(k => k.split('.'))) : null; } catch (e) { return null; } })();
      const agora = emCurso && Object.keys(emCurso).length ? emCurso : partidas[0] || {}, antes = emCurso && Object.keys(emCurso).length ? partidas : partidas.slice(1), A = abertas(), cartas = (D && D.CARTAS) || {}, F = D && D.FRENTE, tudo = D ? JSON.stringify(F ? F : [D.CARTAS, D.ATOS, D.PORTAS, D.NOS, D.EPILOGOS, D.GATILHOS, D.VOZES, D.RUMORES, D.CANCAO, D.VITORIA]) : '';
      const vezes = m => tudo.split(`"${m}"`).length - 1, donos = m => H.decisoes.reduce((t, d) => t + ((cartas[d.id] || {}).opcoes || []).filter(o => o.marca === m).length, 0), pesa = m => m && vezes(m) > donos(m);
      const nomeAto = a => { const t = F ? F.ATOS[a - 1] : D && D.ATOS[a]; return t && t.nome; }, doAto = d => d.atos[0] || 0, atos = [...new Set(H.decisoes.map(doAto))].sort((a, b) => (a || 9) - (b || 9)); if (ato === null || !atos.includes(ato)) ato = atos[0];
      const viuOp = (d, o) => agora[d.id] === o.id || antes.some(p => p[d.id] === o.id), viu = d => agora[d.id] !== undefined || antes.some(p => p[d.id] !== undefined), conta = l => [l.reduce((t, d) => t + d.opcoes.filter(o => viuOp(d, o)).length, 0), l.reduce((t, d) => t + d.opcoes.length, 0)];
      const lista = H.decisoes.filter(d => doAto(d) === ato), [tem, todos] = conta(lista), falta = H.amostraMinima - H.primeiras;
      const arquivo=F?.CAPITULOS && h('details', {class:'hl-camp'},
        h('summary',{},'As Sequoias · Arquivo das partidas'),
        h('p',{},'As descobertas do seu histórico ficam reunidas aqui. Cada campanha mantém suas próprias decisões.'),
        F.CAPITULOS.map(([nome,central,...extras],i)=>{
          const ids=[central,...extras].sort((a,b)=>a-b);
          const lidas=ids.filter(n=>viu({id:'bosque'+n}));
          if(!lidas.length)return h('p',{},(i+1)+' · Desconhecido');
          const estado=lidas.length===ids.length?'Arquivo completo':lidas.includes(central)?'Documentado':lidas.length>1?'Investigado':'Rumor';
          return h('details',{},h('summary',{},nome+' · '+estado),
            lidas.map(n=>{
              const id='bosque'+n, k=cartas[id];
              return h('div',{},h('b',{},k.titulo),
                k.opcoes.filter(o=>viuOp({id},o)).map(o=>h('p',{},o.nome+' · '+o.eco)));
            }));
        }));
      const no = d => {
        const sabe = viu(d), titulo = sabe || A[d.id] || d.opcoes.some(o => A[`${d.id}.${o.id}`]), K = cartas[d.id];
        return h('li', { class: `fx-no ${agora[d.id] !== undefined ? 'atual' : sabe ? 'antes' : 'preso'}` },
          h('button', { type: 'button', class: 'fx-ev', disabled: titulo ? '' : null, onclick: () => { abre(d.id); noLugar(); } }, titulo ? h('b', {}, d.titulo) : [ic('portao'), h('span', {}, 'Acontecimento não encontrado')], titulo && H.primeiras >= H.amostraMinima ? h('small', {}, `${mundial(d.total)} passaram por aqui`) : titulo ? null : h('small', {}, 'Toque para ver o nome')),
          h('ol', { class: 'fx-ops' }, d.opcoes.map((o, i) => {
            const k = `${d.id}.${o.id}`, meu = agora[d.id] === o.id, ja = viuOp(d, o), livre = ja || A[k], q = K && K.opcoes.find((x, j, l) => (x.id || (x.marca && l.filter(y => y.marca === x.marca).length === 1 ? x.marca : `op${j + 1}`)) === o.id), eco = consequencia(q), aberta = expandida === k;
            return h('li', { class: `fx-op ${meu ? 'atual' : ja ? 'antes' : livre ? 'espiada' : 'preso'}` }, h('button', { type: 'button', 'aria-expanded': livre ? String(aberta) : null, 'data-no': k, onclick: () => { SOM.tocar('selecionar', .4); if (!livre) { abre(k); expandida = k; } else expandida = aberta ? null : k; noLugar(k); } },
              h('span', { class: 'fx-t' }, livre ? h('b', {}, o.nome) : [ic('portao'), h('span', {}, 'Caminho não percorrido')], livre && q && pesa(q.marca) ? h('span', { class: 'fx-volta', title: 'Esta escolha volta mais adiante' }, ic('proximo', 'fx-eco')) : null), h('span', { class: 'fx-p' }, livre ? mundial(o.n) : '?'), livre && H.primeiras >= H.amostraMinima ? h('span', { class: 'fx-b', style: { '--v': o.n / Math.max(1, H.primeiras) } }) : null,
              aberta ? h('span', { class: 'fx-c' }, eco || 'O que veio depois disto só se sabe jogando.', h('small', {}, [meu ? 'Seu caminho de agora.' : ja ? 'Você já fez isto em outra campanha.' : 'Você ainda não fez esta escolha.', o.n !== null && o.n !== undefined ? ` ${num(o.n)} de ${plural(H.primeiras, 'comandante', 'comandantes')}.` : ''].join(''))) : null)); })));
      };
      return h('div', { class: 'hl-col' }, atos.length > 1 ? abas(atos.map(a => ({ v: a, t: a ? `Ato ${['I', 'II', 'III', 'IV', 'V', 'VI'][a - 1] || a}` : 'Qualquer ato' })), ato, a => { ato = a; expandida = null; pintar(); }, 'Atos') : null,
        arquivo || null, papel('hl-fluxo', h('header', { class: 'fx-topo' }, h('div', {}, h('h3', { class: 'k-titulo' }, ato ? nomeAto(ato) || `Ato ${ato}` : 'Em qualquer ato'), h('p', {}, `${tem} de ${todos} caminhos percorridos (${pct(tem, todos)})`)), h('ul', { class: 'fx-leg' }, h('li', { class: 'atual' }, emCurso && agora === emCurso ? 'Campanha em curso' : 'Última campanha'), h('li', { class: 'antes' }, 'Já percorrido'), h('li', { class: 'preso' }, 'Não percorrido'))),
          nota(falta > 0 ? `Toque num caminho cinza para ler a escolha e a consequência. As porcentagens aparecem quando mais ${plural(falta, 'comandante terminar', 'comandantes terminarem')} a campanha.` : `Toque num caminho cinza para ler a escolha, a consequência e quantos a fizeram. As porcentagens são sobre os ${num(H.primeiras)} comandantes que terminaram; conta a primeira campanha de cada um.`), divisor(), lista.length ? h('ol', { class: 'fx-l' }, lista.map(no)) : nota('Nenhuma escolha registrada nesta campanha.')));
    }

    function verComparar() {
      const outros = H.jogadores.filter(p => !p.voce), a = eu();
      const b = outros.find(p => p.id === rival) || outros.slice().sort((x, y) => y.campanhas - x.campanhas)[0], melhor = p => (p ? p.partidas.slice().sort((x, y) => y.venceu - x.venceu || (y.pontos || 0) - (x.pontos || 0))[0] || null : null); rival = b.id;
      const A = melhor(a), B = melhor(camp==='cerco-de-hillmarch' && A ? {...b,partidas:b.partidas.filter(r=>r.versao===A.versao&&r.dif===A.dif)} : b), dA = (A && A.decisoes) || null, dB = B && B.decisoes, lin = (t, x, y, d) => h('tr', {}, h('th', { scope: 'row' }, t), h('td', { class: 'dir forte' }, x), h('td', { class: 'dir' }, y), h('td', { class: 'dir' }, d || ''));
      const conta = (t, k, un) => { const x = A && A[k], y = B && B[k], ok = Number.isFinite(x) && Number.isFinite(y); return lin(t, x === null || x === undefined ? VAZIO : num(x) + (un || ''), y === null || y === undefined ? VAZIO : num(y) + (un || ''), ok ? (x === y ? 'igual' : (x > y ? '+' : '−') + num(Math.abs(x - y))) : VAZIO); };
      const comuns = dA && dB ? H.decisoes.filter(d => dA[d.id] && dB[d.id]) : [], op = (d, v) => (d.opcoes.find(o => o.id === v) || {}).nome || VAZIO, dif2 = comuns.filter(d => dA[d.id] !== dB[d.id]);
      const res = r => (r ? `${r.venceu ? 'Vitória' : 'Derrota'}, ${difNome(r.dif)}` : VAZIO), lst = l => (l && l.length ? l.join(', ') : 'nenhuma');
      return papel('', h('div', { class: 'hl-filtros' }, botao({ id: 'voltar-placar', texto: 'Voltar à classificação', acao: () => { rival = null; pintar(); } }), h('label', {}, 'Comparar com ', escolhe(outros.map((p, i) => [p.id, p.nome || `${SEM} ${i + 1}`]), rival, v => { rival = v; pintar(); }))), nota(camp==='cerco-de-hillmarch'?'Melhores resultados da mesma versão e dificuldade. As porcentagens de escolhas ficam na aba Decisões.':'A melhor campanha de cada um.'), divisor(),
        h('div', { class: 'hl-rola' }, h('table', { class: 'hl-tab comp' }, h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'Indicador'), h('th', { scope: 'col', class: 'dir' }, 'Você'), h('th', { scope: 'col', class: 'dir' }, b.nome || SEM), h('th', { scope: 'col', class: 'dir' }, 'Diferença'))), h('tbody', {},
          lin('Resultado', res(A), res(B)), lin('General', A ? geral(A.geral) : VAZIO, B ? geral(B.geral) : VAZIO), conta('Pontuação', 'pontos'), ...(camp==='cerco-de-hillmarch'?[
          lin('Final',A?.titulo||VAZIO,B?.titulo||VAZIO),
          ...[['dias','Noites'],['presentes','Na cidade'],['evacuados','Evacuados'],['ausentes','Ausentes'],['integridade','Muralhas (%)'],['cumpridas','Promessas cumpridas'],['rompidas','Promessas rompidas']].map(([k,t])=>lin(t,A?.cerco?.[k]??VAZIO,B?.cerco?.[k]??VAZIO)),
          lin('Legado',...[A,B].map(r=>r?.cerco?.legado?.join(', ')||VAZIO)),
          lin('Leis adotadas',...[A,B].map(r=>r?.cerco?.leis?.map(id=>D?.CERCO?.laws[id]?.[0]||id).join(', ')||VAZIO))
        ]:[conta('Meses de campanha', 'meses')]), conta('Baixas definitivas', 'baixas'), conta('Salvos nos curativos', 'recuperados'), lin('Batalhas vencidas', A ? pct(A.vitorias, A.batalhas) : VAZIO, B ? pct(B.vitorias, B.batalhas) : VAZIO), conta('Derrotas em batalha', 'derrotas'), conta('Incursões destruídas', 'incursoes'), conta('Lugares tomados', 'lugares'), lin('Conquistas', a ? num(a.conquistas) : VAZIO, num(b.conquistas)), lin('Campanhas vencidas', a ? num(a.vitorias) : VAZIO, num(b.vitorias)), lin('Tropas únicas perdidas', A ? lst(A.unicasPerdidas) : VAZIO, B ? lst(B.unicasPerdidas) : VAZIO)))),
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

    /* Conquistas: as suas, as que faltam e quantos do Hall têm cada uma; embaixo, as tropas únicas */
    function verConquistas() {
      const p = eu(), junta = k => ((p || {}).partidas || []).flatMap(r => r[k]), T = H.jogadores.length, minhasU = new Set(junta('unicas').concat(junta('unicasPerdidas'))), doHall = Object.fromEntries(H.conquistas.map(q => [q.id, q])), l = CT.conquistas().filter(q => doHall[q.id] || q.ganha).sort((a, b) => b.ganha - a.ganha);
      return h('div', { class: 'hl-col' }, papel('', h('div', { class: 'hl-filtros' }, h('p', {}, h('b', {}, `${l.filter(q => q.ganha).length} de ${l.length}`), ' conquistas suas')), h('ul', { class: 'ct-lista hl-conq' }, l.map(q => h('li', { class: q.ganha ? 'ganha' : '' }, TELAS.medalha(q, q.ganha, 56), h('div', {}, h('b', {}, q.nome), h('span', {}, q.ganha ? q.texto : q.dica), h('small', {}, [q.ganha && q.em ? DIA(q.em) : '', doHall[q.id] && T > 1 ? `${pct(doHall[q.id].n, T)} dos comandantes` : ''].filter(Boolean).join('. '))))))),
        H.unicas.length ? papel('', h('h3', { class: 'k-titulo' }, 'Tropas únicas'), nota('Quantas vezes cada uma voltou para casa, em todas as campanhas encerradas.'), h('ul', { class: 'hl-mem' }, H.unicas.slice().sort((a, b) => b.perdidas - a.perdidas).map(u => h('li', {}, h('b', {}, minhasU.has(u.nome) ? u.nome : 'Ainda não encontrada'), UI.barra(u.vivas, u.vivas + u.perdidas, 'vigor', false), h('small', {}, `${plural(u.vivas, 'voltou', 'voltaram')}, ${plural(u.perdidas, 'perdida', 'perdidas')}`))))) : null);
    }

    const pintar = () => {
      if (!corpo.isConnected && H) return; const topo = abas(ABAS.map(([v, t]) => ({ v, t })), aba, v => { rival = null; vai(v); }, 'Hall dos Comandantes');
      const cs = window.CAMPANHAS ? CAMPANHAS.lista().filter(m => m.situacao === 'disponivel') : []; // com uma campanha só, não há o que escolher
      corpo.replaceChildren(topo, ...[aba === 'carreira' && CT.estado().logado ? botao({ texto: 'Recuperar partida', acao: TELAS.recuperarHall }) : null, cs.length > 1 && aba !== 'carreira' ? h('div', { class: 'hl-filtros noite' }, h('label', {}, 'Campanha ', escolhe(cs.map(m => [m.id, m.nome]), camp, v => { camp = v; H = null; D = null; ato = null; rival = null; busca(); }))) : null, erro ? h('p', { class: 'nota hl-erro' }, erro) : null, H ? { carreira: verCarreira, escolhas: verEscolhas, comandantes: rival ? verComparar : verPlacar, conquistas: verConquistas }[aba]() : nota('Abrindo o Hall…')].filter(Boolean));
      const t = topo.querySelector('[aria-selected=true]'); if (t && t.scrollIntoView) t.scrollIntoView({ block: 'nearest', inline: 'center' });
    };
    let geracao = 0; const busca = async () => { const vez = ++geracao; pintar(); const [r] = await Promise.all([CT.hall(camp), CARREGADOR.trazer(camp).then(() => { if (vez === geracao) D = CAMPANHAS.montar(camp); }).catch(() => { D = null; })]); if (vez !== geracao || !p.el.isConnected) return; H = r.dados; erro = r.ok ? null : `${r.motivo === 'sem-conta' ? 'Entre com a sua conta do Atlas para ver os outros comandantes.' : CT.motivo(r.motivo)} Aqui está só o que este aparelho guardou.`; pintar(); };
    const p = abrir({ titulo: 'Hall dos Comandantes', icone: 'coroa', cls: 'enorme hl-painel', corpo, aoFechar: () => solta() }), solta = CT.em('mudou', () => { if (p.el.isConnected) busca(); }); busca(); return p;
  };

  /* ---------- Entradas: título e menu da partida ---------- */
  const entrada = () => botao({ id: 'hall', icone: 'coroa', texto: 'Hall dos Comandantes', cls: 'largo', acao: () => TELAS.hall() }), titulo = TELAS.titulo, menu = TELAS.menu;
  TELAS.titulo = () => { titulo(); const nav = document.querySelector('.tela-titulo .titulo-menu'); if (nav) nav.insertBefore(entrada(), nav.querySelector('.linha')); };
  TELAS.menu = () => { menu(); const p = UI.topo(), l = p && p.corpo.querySelector('.pilha'); if (l) l.insertBefore(entrada(), l.querySelector('.nota')); };
})();
