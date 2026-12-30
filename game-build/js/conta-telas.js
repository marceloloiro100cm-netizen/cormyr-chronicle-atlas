/* Guerras Cormyrianas: telas da conta. Liga CONTA ao jogo sem mexer nos outros arquivos:
   envolve JOGO.salvar, TELAS.titulo, TELAS.menu, TELAS.vagas, TELAS.fim e TELAS.fimCartao.
   Fora do Atlas mostra só patente, conquistas e histórico deste aparelho. */
(function () {
  'use strict';
  const { h, ic, botao, abrir, abas, aviso } = UI, C = CAMPANHA, CT = window.CONTA, Q = window.CONQUISTAS;
  const DIA = t => new Date(t).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }), plural = (n, s, p) => `${n} ${n === 1 ? s : p}`;

  /* O resumo oficial é C.resumoFinal(c); enquanto ele não existir, sai daqui */
  const resumo = c => C.resumoFinal ? C.resumoFinal(c) : Object.assign(Q.resumir(c), { ano: C.dataDe(c).ano, valas: (c.cerco && c.cerco.valas) || 0, titulo: C.balanco(c).titulo, lugares: C.balanco(c).nos, lugaresTotal: C.balanco(c).total });
  CT.configurar({ resumo }); if (window.JOGOS) JOGOS.aoTrocar(() => Q.completar(DADOS));

  /* ---------- Salvar ---------- */
  const salvar = JOGO.salvar.bind(JOGO);
  JOGO.salvar = v => {
    const c = JOGO.estado; if (c && !c.fim) CT.partida(c); const ok = salvar(v); if (!c || c.fim || !CT.estado().logado) return ok;
    if (!v || v === 'auto') CT.guardar('auto', c); else CT.salvarNuvem(v, c).then(r => { if (r.ok) aviso(`Espaço ${v} também está na nuvem.`, 'salvar', 'bom'); else if (r.motivo === 'save_conflict') perguntar({ vaga: v, nuvem: r.nuvem, c }); else aviso(`Só neste aparelho. ${CT.motivo(r.motivo)}`, 'informacao', 'mau'); });
    return ok;
  };
  const quando = r => `${r.lugares} de ${r.lugaresTotal} lugares, ${plural(r.meses, 'mês', 'meses')} de marcha`;
  const nomeVaga = v => v === 'auto' ? 'Automático' : `Espaço ${v}`, general = (id, camp) => ((((camp && Q.CAMPANHAS[camp]) || {}).generais) || {})[id] || (DADOS.GENERAIS[id] || {}).nome || '', deQuem = s => (s.nomes || {}).geral || general(s.resumo.geral, s.campanha), variasCampanhas = () => !!window.CAMPANHAS && CAMPANHAS.lista().length > 1;
  const lado = (titulo, r, nota) => h('div', { class: 'ct-lado' }, h('b', { class: 'k-titulo' }, titulo), h('span', {}, general(r.geral)), h('span', {}, quando(r)), h('small', {}, nota));
  /* Dois aparelhos: mostra os dois e pergunta. Nada some: o lado que perde fica guardado como cópia anterior. */
  let perguntando = false;
  function perguntar(x) {
    if (perguntando) return; perguntando = true; const tenta = () => { if (UI.topo() || BATALHA_UI.ativa || !(MAPA.ativo || (UI.tela_ && UI.tela_.nome === 'titulo'))) return void setTimeout(tenta, 1500); mostra(); };
    const mostra = () => {
      const daqui = resumo(x.c || JOGO.estado), fecha = () => { perguntando = false; p.fechar(); };
      const usarDaqui = async () => { const r = x.c ? await CT.salvarNuvem(x.vaga, x.c, { forcar: true }) : await CT.resolver(x.campanha, x.vaga, 'aparelho'); fecha(); aviso(r.ok ? 'A nuvem agora tem a campanha deste aparelho.' : CT.motivo(r.motivo), r.ok ? 'salvar' : 'informacao', r.ok ? 'bom' : 'mau'); };
      const usarNuvem = async () => { const r = x.c ? await CT.carregar(x.vaga, daqui.campanha) : await CT.resolver(x.campanha, x.vaga, 'nuvem'); fecha(); abrirDaNuvem(r, x.vaga, daqui.campanha); };
      const p = abrir({ titulo: 'Duas campanhas, uma vaga', moldura: 'papel', cls: 'medio', fixo: true, corpo: [h('p', { class: 'texto' }, `Outro aparelho salvou em "${nomeVaga(x.vaga)}" depois deste. Qual das duas continua?`), h('div', { class: 'ct-lados' }, lado('Neste aparelho', daqui, 'A que está aberta agora'), lado('Na nuvem', x.nuvem.resumo, `${DIA(x.nuvem.salvoEm)}, ${x.nuvem.aparelho}`)), h('p', { class: 'nota' }, 'A que ficar de fora continua guardada na nuvem como cópia anterior, se ainda estiver lá.')], pe: [botao({ texto: 'Abrir a da nuvem', icone: 'carregar', acao: usarNuvem }), botao({ texto: 'Ficar com a daqui', icone: 'salvar', cls: 'forte', acao: usarDaqui })] });
    }; tenta();
  }
  CT.em('conflito', perguntar);
  async function abrirDaNuvem(r, vaga, campanha) {
    if (r.ok && campanha && window.JOGOS && JOGOS.atual !== campanha) { try { await JOGO.escolher(campanha); } catch (e) { return aviso('Esta campanha não está nesta versão do jogo.', 'informacao', 'mau'); } } // o salvo é de outra campanha: abre a dela antes
    const c = r.ok && C.restaurar(r.estado); if (!c) return aviso(r.ok ? 'Esta campanha é de outra versão do jogo.' : CT.motivo(r.motivo), 'informacao', 'mau');
    UI.transicao(() => { JOGO.usar(c); if (vaga && vaga !== 'auto') salvar(vaga); });
  }

  /* ---------- Insígnias e medalhas (assets/insignias) ---------- */
  const insignia = (id, t) => { const i = Q.PATENTES.findIndex(p => p.id === id) + 1, l = window.ASSETS.arquivos.find(f => f.startsWith(`insignias/patente-${i}-`)); return l ? h('img', { class: 'ct-ins', src: 'assets/' + l, alt: '', width: t, height: t }) : ic('medalha'); };
  const medalha = (q, ganha, t) => h('span', { class: `ct-med ${ganha ? 'ganha' : ''}`, style: { width: t + 'px', height: t + 'px', backgroundImage: `url(assets/insignias/medalha-${ganha ? q.secreta ? 'rara' : 'ganha' : 'trancada'}.svg)` } }, ic(document.getElementById('i-' + q.icone) ? q.icone : 'medalha')); // o desenho pode ser de uma campanha que não está aberta

  TELAS.insignia = insignia; TELAS.medalha = medalha; // o Hall usa as mesmas

  /* ---------- Fim de campanha ---------- */
  const fins = {};
  function registrar() { const c = JOGO.estado, id = CT.partida(c), r = resumo(c), k = id + JSON.stringify(r); if (!fins[k]) CT.guardarLivro(id, c); return fins[k] || (fins[k] = CT.registrarFim(r, { partida: id })); }
  const fim = TELAS.fim, fimCartao = TELAS.fimCartao;
  TELAS.fim = () => { registrar(); return fim(); };
  TELAS.fimCartao = () => {
    fimCartao(); const voce = document.querySelector('.tela-fim .f-voce'), lugar = voce || document.querySelector('.tela-fim .carta-t'); if (!lugar) return; const cx = h('section', { class: 'ct-fim', 'aria-live': 'polite' }); if (voce) voce.append(cx); else lugar.insertBefore(cx, lugar.querySelector('dl.fichas'));
    registrar().then(r => {
      if (!cx.isConnected) return; if (!r.ok) return cx.append(h('p', { class: 'nota' }, CT.motivo(r.motivo)));
      if (voce) return cx.append(...[h('p', { class: 'ct-patente' }, insignia(r.patente.id, 44), h('span', {}, r.subiu ? 'Nova patente: ' : 'Sua patente: ', h('b', {}, r.patente.nome))), r.novas.length ? h('ul', { class: 'f-medalhas' }, r.novas.slice(0, 3).map((q, i) => h('li', { style: { '--n': i } }, medalha(q, true, 58), q.nome))) : null, r.novas.length > 3 ? h('button', { type: 'button', class: 'ct-elo', onclick: () => TELAS.conta('conquistas') }, `E mais ${plural(r.novas.length - 3, 'conquista', 'conquistas')}`) : null, r.pendente ? h('p', { class: 'nota' }, 'Sem conexão agora. O resultado vai para a sua conta quando a rede voltar.') : null].filter(Boolean));
      cx.append(...[h('p', { class: 'ct-patente' }, ic('medalha'), r.subiu ? 'Nova patente: ' : 'Sua patente: ', h('b', {}, r.patente.nome)), r.novas.length ? h('ul', { class: 'ct-novas' }, r.novas.map(q => h('li', {}, ic(q.icone), h('div', {}, h('b', {}, q.nome), h('span', {}, q.texto))))) : null, r.pendente ? h('p', { class: 'nota' }, 'Sem conexão agora. O resultado vai para a sua conta quando a rede voltar.') : null].filter(Boolean));
    });
  };

  /* ---------- Título, menu e carregar ---------- */
  const titulo = TELAS.titulo, menu = TELAS.menu, vagas = TELAS.vagas;
  const botaoConta = cls => botao({ id: 'conta', icone: 'medalha', texto: 'Patente e conquistas', cls, acao: () => TELAS.conta() });
  async function pintarTitulo() {
    const nav = document.querySelector('.tela-titulo .titulo-menu'); if (!nav || !CT.estado().carregado) return; const r = await CT.listar(), nova = r.vagas.filter(s => s.situacao === 'nuvem-nova').sort((a, b) => a.salvoEm < b.salvoEm ? 1 : -1)[0]; if (!nav.isConnected) return;
    nav.querySelectorAll('[data-id=da-nuvem]').forEach(e => e.remove());
    // só há campanha na nuvem: "Carregar" deixa de estar apagado
    const apagado = [...nav.querySelectorAll('.k-botao[aria-disabled=true]')].find(b => b.textContent.trim() === 'Carregar'); if (apagado && r.vagas.length) apagado.replaceWith(botao({ texto: 'Carregar', cls: 'largo', acao: () => TELAS.vagas('carregar') })); if (!nova) return;
    nav.prepend(botao({ id: 'da-nuvem', icone: 'carregar', texto: 'Continuar da nuvem', cls: JOGO.lerVaga('auto') ? 'largo' : 'forte largo', dicaTitulo: deQuem(nova), dica: `${quando(nova.resumo)}. Salvo em ${DIA(nova.salvoEm)}, ${nova.aparelho}.`, acao: async () => abrirDaNuvem(await CT.carregar(nova.vaga, nova.campanha), nova.vaga, nova.campanha) }));
  }
  TELAS.titulo = () => { titulo(); const nav = document.querySelector('.tela-titulo .titulo-menu'); if (nav) nav.insertBefore(botaoConta('largo'), nav.querySelector('.linha')); pintarTitulo(); };
  TELAS.menu = () => { menu(); const p = UI.topo(), l = p && p.corpo.querySelector('.pilha'); if (l) l.insertBefore(botaoConta('largo'), l.querySelector('.nota')); };
  TELAS.vagas = modo => {
    vagas(modo); if (modo !== 'carregar' || !CT.estado().logado) return; const p = UI.topo(), cx = h('div', { class: 'pilha ct-nuvem' }, h('h3', { class: 'k-titulo' }, 'Na nuvem'), h('p', { class: 'nota' }, 'Procurando…')); p.corpo.append(cx);
    CT.listar().then(r => { if (cx.isConnected) cx.replaceChildren(h('h3', { class: 'k-titulo' }, 'Na nuvem'), ...(r.vagas.length ? r.vagas.sort((a, b) => a.vaga === 'auto' ? -1 : a.vaga < b.vaga ? -1 : 1).map(linhaNuvem) : [h('p', { class: 'nota' }, r.ok ? 'Nada na nuvem ainda. O jogo guarda sozinho enquanto você joga.' : CT.motivo(r.motivo))])); });
  };
  const linhaNuvem = s => h('div', { class: 'vaga k-linha' }, DADOS.GENERAIS[s.resumo.geral] ? UI.moldura(UI.retratoGeneral(s.resumo.geral), 'mini') : h('span', { class: 'vaga-r' }, ic('pergaminho')), h('div', {}, h('b', {}, nomeVaga(s.vaga) + (variasCampanhas() && s.nomes ? `: ${s.nomes.campanha}` : '')), h('small', {}, `${deQuem(s)}, ${quando(s.resumo)}`), h('small', {}, `${DIA(s.salvoEm)}, ${s.deste ? 'este aparelho' : s.aparelho}`), s.anterior ? h('button', { type: 'button', class: 'ct-elo', onclick: async () => abrirDaNuvem(await CT.carregar(s.vaga, s.campanha, true), null, s.campanha) }, `Abrir a cópia anterior (${DIA(s.anterior.salvoEm)})`) : null), botao({ texto: 'Carregar', acao: async () => abrirDaNuvem(await CT.carregar(s.vaga, s.campanha), s.vaga, s.campanha) }));

  /* ---------- Painel: patente, conquistas e histórico ---------- */
  TELAS.conta = qual => {
    let aba = qual || 'patente'; const corpo = h('div', { class: 'ct' }), pintar = () => { corpo.replaceChildren(abas([{ v: 'patente', t: 'Patente' }, { v: 'conquistas', t: 'Conquistas' }, { v: 'historico', t: 'Campanhas' }], aba, v => { aba = v; pintar(); }, 'Conta'), { patente: verPatente, conquistas: verConquistas, historico: verHistorico }[aba]()); };
    pintar(); const p = abrir({ titulo: 'Carreira', icone: 'medalha', cls: 'grande ct-painel', corpo, aoFechar: () => solta() }), solta = CT.em('mudou', () => { if (p.el.isConnected) pintar(); });
  };
  function verPatente() {
    const e = CT.estado(), t = e.patente, falta = t.proxima ? t.proxima.pontos - t.total : 0, vit = Object.values(e.conta.vitoriasPorDif).reduce((a, b) => a + b, 0);
    return h('div', { class: 'ct-pat' }, h('div', { class: 'ct-escada', 'aria-hidden': 'true' }, Q.PATENTES.map(x => h('span', { class: x.pontos <= t.total ? 'tem' : '' }, insignia(x.id, x.id === t.id ? 104 : 48)))), h('p', { class: 'ct-grande' }, e.nome ? h('small', {}, e.nome) : null, h('b', { class: 'k-titulo' }, t.nome)), h('p', { class: 'k-fala' }, t.texto), t.proxima ? h('div', {}, UI.barra(t.total - Q.PATENTES.find(x => x.id === t.id).pontos, t.proxima.pontos - Q.PATENTES.find(x => x.id === t.id).pontos, 'vigor', false), h('p', { class: 'nota' }, `Faltam ${plural(falta, 'ponto', 'pontos')} para ${t.proxima.nome}. Contam conquistas e campanhas terminadas.`)) : h('p', { class: 'nota' }, 'Não há patente mais alta.'),
      h('dl', { class: 'fichas' }, [['Campanhas terminadas', e.conta.campanhas], ['Vitórias', vit], ['Conquistas', `${e.conquistas} de ${Q.lista().length}`]].map(([a, b]) => h('div', {}, h('dt', {}, a), h('dd', {}, String(b))))),
      e.logado && e.locais ? h('div', { class: 'k-linha ct-juntar' }, h('span', {}, `Há ${plural(e.locais, 'campanha terminada', 'campanhas terminadas')} neste aparelho sem conta. ${e.locais === 1 ? 'É sua?' : 'São suas?'}`), botao({ texto: 'Levar para a minha conta', acao: () => CT.juntarLocais() })) : null,
      e.logado ? botao({ texto: 'Apelido, privacidade e saída', icone: 'engrenagem', acao: () => CT.abrirPainel() }) : e.disponivel ? botao({ texto: 'Entrar', icone: 'general', cls: 'forte', acao: () => CT.entrar() }) : h('p', { class: 'nota' }, 'Guardado só neste aparelho.'));
  }
  const verConquistas = () => h('ul', { class: 'ct-lista' }, CT.conquistas().sort((a, b) => b.ganha - a.ganha).map(q => h('li', { class: q.ganha ? 'ganha' : '' }, medalha(q, q.ganha, 62), h('div', {}, h('b', {}, q.nome), h('span', {}, q.ganha ? q.texto : q.dica), q.ganha ? h('small', {}, DIA(q.em)) : null))));
  function verHistorico() {
    const cx = h('div', { class: 'ct-hist' }, h('p', { class: 'nota' }, 'Abrindo o livro…'));
    CT.historico().then(r => cx.replaceChildren(...(r.partidas.length ? r.partidas.map(p => h('details', {}, h('summary', {}, ic(p.resumo.venceu ? 'bandeira' : 'retirada'), h('span', {}, h('b', {}, `${p.campanha}: ${p.resumo.venceu ? 'vitória' : 'derrota'}`), h('small', {}, `${p.geral}, ${p.dificuldade}, ${plural(p.resumo.meses, 'mês', 'meses')}, ${plural(p.resumo.baixas, 'nome', 'nomes')} na lista`)), h('time', {}, DIA(p.em))), (p.unicas || []).length || (p.unicasPerdidas || []).length ? h('p', { class: 'nota' }, [p.unicas.length ? `Voltaram: ${p.unicas.join(', ')}. ` : '', p.unicasPerdidas.length ? `Ficaram pelo caminho: ${p.unicasPerdidas.join(', ')}.` : '']) : null, p.escolhas.length ? h('ul', {}, p.escolhas.map(x => h('li', {}, x))) : h('p', { class: 'nota' }, 'Sem escolhas registradas.'))) : [h('p', { class: 'nota' }, r.ok ? 'Nenhuma campanha terminada ainda.' : CT.motivo(r.motivo))])));
    return cx;
  }
  CT.em('mudou', pintarTitulo);
  CT.em('conquista', l => { if (UI.tela_ && UI.tela_.nome !== 'fim') l.forEach(q => aviso(`Conquista: ${q.nome}`, q.icone, 'bom')); });
})();
