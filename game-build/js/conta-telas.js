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
  const fins = new WeakMap(), confirmadas = new Set();
  CT.confirmada = id => confirmadas.has(id);
  CT.em('registrada', id => confirmadas.add(id));
  function registrar(c, r, consentiu = false) {
    if (!/^[A-Za-z0-9_-]{12,40}$/.test(c.partida || '')) return Promise.resolve({ ok: false, motivo: 'sem_id' });
    if (CT.dono() && !c.contaHall && !consentiu) return Promise.resolve({ ok: false, motivo: 'confirmar' });
    if (consentiu && !c.contaHall) {
      c.contaHall = CT.dono();
      if (JOGO.estado === c) JOGO.salvar();
    }
    if (c.contaHall && CT.dono() && c.contaHall !== CT.dono()) return Promise.resolve({ ok: false, motivo: 'conta_original' });
    const tarefa = CT.registrarFim(r, { partida: c.partida, estado: c });
    CT.guardarLivro(c.partida, c);
    return tarefa;
  }
  JOGO.ouvir('fim', ({ estado: c, resumo: r }) => fins.set(c, registrar(c, r)));
  function exportar(c) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(c)], { type: 'application/json' }));
    a.download = 'campanha-' + c.partida + '.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  }
  TELAS.statusHall = (lugar, c) => {
    const caixa = h('section', { class: 'ct-fim', 'aria-live': 'polite' });
    lugar.append(caixa);
    const pintar = async tarefa => {
      caixa.textContent = 'Registrando campanha…';
      const r = await tarefa;
      const confirmado = () => { caixa.textContent = 'Campanha registrada no Hall dos Comandantes.'; };
      if (r.enviado || CT.confirmada(c.partida)) return confirmado();
      if (r.ok) { caixa.textContent = 'Campanha registrada neste aparelho.'; return; }
      caixa.textContent = r.salvo === false ? 'Falha ao salvar. Exporte o resultado antes de sair.' :
        r.pendente ? 'Sincronização pendente. Resultado preservado neste aparelho.' :
        r.motivo === 'confirmar' ? 'Final antigo. Confirme a conta antes de registrar.' :
        r.motivo === 'sem_id' ? 'Identificador original ausente.' : CT.motivo(r.motivo) + ' (' + r.motivo + ')';
      if (r.motivo !== 'sem_id') caixa.append(botao({ texto: r.motivo === 'confirmar' ? 'Confirmar conta' : 'Tentar novamente', acao: () => {
        if (!c.contaHall && CT.dono() && !confirm('Registrar esta partida na conta atual (' + (CT.estado().nome || CT.dono()) + ')?')) return;
        pintar(registrar(c, resumo(c), true));
      } }));
      caixa.append(botao({ texto: 'Exportar resultado', acao: () => exportar(c) }));
      const soltar = CT.em('registrada', id => { if (!caixa.isConnected || id === c.partida) soltar(); if (id === c.partida) confirmado(); });
    };
    if (fins.has(c)) pintar(fins.get(c));
  };
  TELAS.recuperarHall = async () => {
    const conta = CT.dono(), camp = JOGOS.atual;
    if (!conta) return aviso('Entre na conta da partida para recuperar o resultado.');
    const lista = h('div', {}), msg = h('p', { class: 'nota' }, 'Buscando resultados…');
    const painel = abrir({ titulo: 'Recuperar partida', corpo: [msg, lista] });
    const vistos = new Set();
    function incluir(c, item) {
      if (conta !== CT.dono() || camp !== JOGOS.atual || !painel.el.isConnected) return;
      const id = item?.id || c?.partida;
      if (!id || vistos.has(id) || (!item && (!c?.fim || c.campanha !== camp || (c.contaHall && c.contaHall !== conta)))) return;
      vistos.add(id);
      const linha = h('div', {}), status = h('p', { class: 'nota' }, item?.erro ? CT.motivo(item.erro) : '');
      const r = item?.resumo || resumo(c);
      const bot = botao({ texto: 'Registrar no Hall', acao: async () => {
        if (conta !== CT.dono() || !confirm('Esta partida é sua? Registrar na conta ' + (CT.estado().nome || conta) + '?')) return;
        bot.disabled = true;
        const res = await (item ? item.tentar() : registrar(c, r, true));
        status.textContent = res.enviado ? 'Registro confirmado.' : CT.motivo(res.motivo);
        bot.disabled = !!res.enviado;
      } });
      linha.append(h('p', {}, r.campanha + ' · ' + r.geral + ' · ' + r.meses + ' meses · ' + (r.venceu ? 'Vitória' : 'Derrota') + ' · ' + id), status, bot);
      if (c) linha.append(botao({ texto: 'Exportar resultado', acao: () => exportar(c) }));
      lista.append(linha);
    }
    CT.pendencias().forEach(i => incluir(i.estado, i));
    for (const v of ['auto','1','2','3']) incluir(JOGO.lerVaga(v));
    for (const c of CT.finaisLocais()) if (c.campanha === camp) incluir(C.restaurar(c));
    const salvos = await CT.listar(camp);
    let falha = !salvos.ok;
    for (const s of salvos.vagas) for (const anterior of s.anterior ? [false,true] : [false]) {
      if (!painel.el.isConnected || conta !== CT.dono() || camp !== JOGOS.atual) return;
      const x = await CT.carregar(s.vaga, camp, anterior, true);
      if (!x.ok) falha = true;
      else if (x.estado.fim) incluir(C.restaurar(x.estado));
    }
    msg.textContent = (vistos.size ? 'Confira a conta e o resultado antes de reenviar.' : 'Nenhum final recuperável na campanha aberta. Confira as outras campanhas e os salvos anteriores.') + (falha ? ' A busca na nuvem ficou incompleta.' : '');
  };
  const fimCartao = TELAS.fimCartao;
  TELAS.fimCartao = () => {
    fimCartao(); const voce = document.querySelector('.tela-fim .f-voce'), lugar = voce || document.querySelector('.tela-fim .carta-t'); if (!lugar) return; const cx = h('section', { class: 'ct-fim', 'aria-live': 'polite' }); if (voce) voce.append(cx); else lugar.insertBefore(cx, lugar.querySelector('dl.fichas'));
    TELAS.statusHall(lugar, JOGO.estado);
    fins.get(JOGO.estado)?.then(r => {
      if (!cx.isConnected) return; if (!r.ok) return;
      if (voce) return cx.append(...[h('p', { class: 'ct-patente' }, insignia(r.patente.id, 44), h('span', {}, r.subiu ? 'Nova patente: ' : 'Sua patente: ', h('b', {}, r.patente.nome))), r.novas.length ? h('ul', { class: 'f-medalhas' }, r.novas.slice(0, 3).map((q, i) => h('li', { style: { '--n': i } }, medalha(q, true, 58), q.nome))) : null, r.novas.length > 3 ? h('button', { type: 'button', class: 'ct-elo', onclick: () => TELAS.conta('conquistas') }, `E mais ${plural(r.novas.length - 3, 'conquista', 'conquistas')}`) : null, r.pendente ? h('p', { class: 'nota' }, 'Sem conexão agora. O resultado vai para a sua conta quando a rede voltar.') : null].filter(Boolean));
      cx.append(...[h('p', { class: 'ct-patente' }, ic('medalha'), r.subiu ? 'Nova patente: ' : 'Sua patente: ', h('b', {}, r.patente.nome)), r.novas.length ? h('ul', { class: 'ct-novas' }, r.novas.map(q => h('li', {}, ic(q.icone), h('div', {}, h('b', {}, q.nome), h('span', {}, q.texto))))) : null, r.pendente ? h('p', { class: 'nota' }, 'Sem conexão agora. O resultado vai para a sua conta quando a rede voltar.') : null].filter(Boolean));
    });
  };

  /* ---------- Título, menu e carregar ---------- */
  const titulo = TELAS.titulo, vagas = TELAS.vagas;
  async function pintarTitulo() {
    const nav = document.querySelector('.tela-titulo .titulo-menu'); if (!nav || !CT.estado().carregado) return; const r = await CT.listar(), nova = r.vagas.filter(s => s.situacao === 'nuvem-nova').sort((a, b) => a.salvoEm < b.salvoEm ? 1 : -1)[0]; if (!nav.isConnected) return;
    nav.querySelectorAll('[data-id=da-nuvem]').forEach(e => e.remove());
    // só há campanha na nuvem: "Carregar" deixa de estar apagado
    const apagado = [...nav.querySelectorAll('.k-botao[aria-disabled=true]')].find(b => b.textContent.trim() === 'Carregar'); if (apagado && r.vagas.length) apagado.replaceWith(botao({ texto: 'Carregar', cls: 'largo', acao: () => TELAS.vagas('carregar') })); if (!nova) return;
    nav.prepend(botao({ id: 'da-nuvem', icone: 'carregar', texto: 'Continuar da nuvem', cls: JOGO.lerVaga('auto') ? 'largo' : 'forte largo', dicaTitulo: deQuem(nova), dica: `${quando(nova.resumo)}. Salvo em ${DIA(nova.salvoEm)}, ${nova.aparelho}.`, acao: async () => abrirDaNuvem(await CT.carregar(nova.vaga, nova.campanha), nova.vaga, nova.campanha) }));
  }
  TELAS.titulo = () => { titulo(); pintarTitulo(); };
  TELAS.vagas = modo => {
    vagas(modo); if (modo !== 'carregar' || !CT.estado().logado) return; const p = UI.topo(), cx = h('div', { class: 'pilha ct-nuvem' }, h('h3', { class: 'k-titulo' }, 'Na nuvem'), h('p', { class: 'nota' }, 'Procurando…')); p.corpo.append(cx);
    CT.listar().then(r => { if (cx.isConnected) cx.replaceChildren(h('h3', { class: 'k-titulo' }, 'Na nuvem'), ...(r.vagas.length ? r.vagas.sort((a, b) => a.vaga === 'auto' ? -1 : a.vaga < b.vaga ? -1 : 1).map(linhaNuvem) : [h('p', { class: 'nota' }, r.ok ? 'Nada na nuvem ainda. O jogo guarda sozinho enquanto você joga.' : CT.motivo(r.motivo))])); });
  };
  const linhaNuvem = s => h('div', { class: 'vaga k-linha' }, DADOS.GENERAIS[s.resumo.geral] ? UI.moldura(UI.retratoGeneral(s.resumo.geral), 'mini') : h('span', { class: 'vaga-r' }, ic('pergaminho')), h('div', {}, h('b', {}, nomeVaga(s.vaga) + (variasCampanhas() && s.nomes ? `: ${s.nomes.campanha}` : '')), h('small', {}, `${deQuem(s)}, ${quando(s.resumo)}`), h('small', {}, `${DIA(s.salvoEm)}, ${s.deste ? 'este aparelho' : s.aparelho}`), s.anterior ? h('button', { type: 'button', class: 'ct-elo', onclick: async () => abrirDaNuvem(await CT.carregar(s.vaga, s.campanha, true), null, s.campanha) }, `Abrir a cópia anterior (${DIA(s.anterior.salvoEm)})`) : null), botao({ texto: 'Carregar', acao: async () => abrirDaNuvem(await CT.carregar(s.vaga, s.campanha), s.vaga, s.campanha) }));

  /* Patente, conquistas e histórico moram num lugar só: o Hall (js/ui-hall.js) */
  TELAS.conta = qual => TELAS.hall(qual === 'conquistas' ? 'conquistas' : 'carreira');
  CT.em('mudou', pintarTitulo);
  CT.em('conquista', l => { if (UI.tela_ && UI.tela_.nome !== 'fim') l.forEach(q => aviso(`Conquista: ${q.nome}`, q.icone, 'bom')); });
})();
