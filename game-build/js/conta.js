/* Guerras Cormyrianas: conta do jogador. window.CONTA. Só a interface chama; o motor não conhece.

   O jogo aberto dentro do Atlas encontra window.parent.ATLAS_CONTA, a ponte que a página do site oferece.
   Ela cuida do login e da rede; aqui não há chave, token nem endereço. Sem a ponte (arquivo aberto do disco,
   GitHub), tudo continua funcionando neste aparelho: conquistas, patente e histórico locais, sem rede e sem aviso.

   Nenhuma função lança erro nem segura a tela. As que falam com a rede devolvem uma promessa com { ok: true, ... }
   ou { ok: false, motivo }. Eventos: mudou, entrou, saiu, salvo, conflito, conquista, patente. */
(function (raiz) {
  'use strict';
  const Q = raiz.CONQUISTAS, CHAVE = 'guerras-cormyrianas:conta', ESPERA = 45000, VAGAS = ['auto', '1', '2', '3'];
  const agora = () => Date.now(), copia = x => JSON.parse(JSON.stringify(x)), sorteia = n => { const b = new Uint8Array(n); try { raiz.crypto.getRandomValues(b); } catch (e) { b.forEach((_, i) => { b[i] = Math.random() * 256; }); } return [...b].map(x => x.toString(16).padStart(2, '0')).join(''); };

  /* ---------- Memória deste aparelho ---------- */
  function nomeDoAparelho() {
    const u = (raiz.navigator && raiz.navigator.userAgent) || '', onde = /iPhone|iPad/.test(u) ? 'iPhone ou iPad' : /Android/.test(u) ? 'Android' : /Windows/.test(u) ? 'Windows' : /Mac OS/.test(u) ? 'Mac' : /Linux/.test(u) ? 'Linux' : 'aparelho';
    return `${onde} ${sorteia(2)}`; // o final só separa dois aparelhos iguais
  }
  const NOVA = () => ({ v: 1, aparelho: nomeDoAparelho(), partidas: [], conquistas: {}, fila: [], bases: {} }); let dados = null;
  function memoria() {
    if (dados) return dados; try { const d = JSON.parse(raiz.localStorage.getItem(CHAVE)); if (d && d.v === 1 && Array.isArray(d.partidas) && Array.isArray(d.fila) && d.conquistas && d.bases) dados = d; } catch (e) { /* sem armazenamento: vale até fechar */ }
    if (!dados) { dados = NOVA(); grava(); } return dados;
  }
  function grava() { try { raiz.localStorage.setItem(CHAVE, JSON.stringify(dados)); return true; } catch (e) { return false; } }

  /* ---------- Ponte e eventos ---------- */
  const ouvintes = {}, em = (ev, f) => { (ouvintes[ev] = ouvintes[ev] || []).push(f); return () => { ouvintes[ev] = ouvintes[ev].filter(x => x !== f); }; };
  const avisa = (ev, x) => (ouvintes[ev] || []).slice().forEach(f => { try { f(x); } catch (e) { /* erro da tela não derruba a conta */ } });
  let ponte = null, perfil = null, resumoDe = c => Q.resumir(c);
  function acharPonte() { try { const p = raiz.parent !== raiz && raiz.parent.ATLAS_CONTA; return p && p.versao === 1 ? p : null; } catch (e) { return null; } }
  const sessao = () => { try { return ponte ? ponte.sessao() : { entrou: false, conta: null }; } catch (e) { return { entrou: false, conta: null }; } };
  async function pedir(acao, d, op) {
    if (!sessao().entrou) return { ok: false, motivo: 'sem-conta' };
    try { const r = await ponte.pedir(acao, d || {}, op); return r.ok ? { ok: true, corpo: r.corpo } : { ok: false, motivo: r.motivo, detalhe: r.detalhe }; } catch (e) { return { ok: false, motivo: 'network' }; }
  }

  /* ---------- Quem é ---------- */
  const contaLocal = () => Q.contaDe(memoria().partidas.map(p => p.resumo)), feitas = () => perfil ? perfil.conquistas.map(q => q.id) : Object.keys(memoria().conquistas);
  const patente = () => Q.patente(feitas().length, perfil ? perfil.conta : contaLocal());
  function estado() {
    const s = sessao();
    return { disponivel: !!ponte, logado: s.entrou, carregado: !!perfil, nome: perfil ? perfil.apelido : null, publico: !!(perfil && perfil.publico), classificacao: !!(perfil && perfil.classificacao), patente: patente(), conta: perfil ? perfil.conta : contaLocal(), conquistas: feitas().length, locais: memoria().partidas.length, pendentes: memoria().fila.length };
  }
  function receber(p) { const antes = perfil && patente().id; perfil = Object.assign({}, perfil, p); avisa('mudou', estado()); if (antes && antes !== patente().id) avisa('patente', patente()); }
  async function atualizar() {
    const quem = sessao().conta, r = await pedir('perfil'); if (sessao().conta !== quem) return { ok: false, motivo: 'sem-conta' };
    if (!r.ok) return r; receber(r.corpo); await enviarFila(); return { ok: true };
  }
  let ultima = null;
  function trocou() {
    const s = sessao(); if (s.conta === ultima) { if (s.entrou) atualizar(); return; }
    const antes = ultima; ultima = s.conta; perfil = null; Object.keys(espera).forEach(k => { clearTimeout(espera[k].t); delete espera[k]; });
    if (antes) avisa('saiu', estado()); if (s.entrou) { avisa('entrou', estado()); atualizar(); } else avisa('mudou', estado());
  }
  /* A tela de login é a do Atlas: entrar() sai do jogo e volta. */
  function entrar() { if (!ponte) return { ok: false, motivo: 'fora-do-atlas' }; try { ponte.entrar(); } catch (e) { return { ok: false, motivo: 'network' }; } return { ok: true }; }
  function sair() { if (!ponte) return; despejar(); try { ponte.sair(); } catch (e) { /* a página cuida */ } }
  async function definirApelido(apelido, publico) { const r = await pedir('definirPerfil', { apelido, publico: !!publico }); if (r.ok) receber(r.corpo); return r.ok ? { ok: true } : r; }

  /* ---------- Salvos na nuvem ---------- */
  const espera = {}, campanhaDe = c => resumoDe(c).campanha, chave = (campanha, vaga) => `${campanha}__${vaga}`, primeira = () => Object.keys(Q.CAMPANHAS)[0];
  const bases = () => { const m = memoria(), id = sessao().conta || '-'; return (m.bases[id] = m.bases[id] || {}); };
  const naNuvem = k => perfil && perfil.salvos.find(s => chave(s.campanha, s.vaga) === k), trocaSalvo = (k, s) => { if (perfil) perfil.salvos = perfil.salvos.filter(x => chave(x.campanha, x.vaga) !== k).concat(s || []); };
  /* O número da partida nasce com a campanha e viaja dentro do estado. Chame antes de gravar no aparelho. */
  function partida(c) { if (!c.fim && !c.contaHall && sessao().entrou) c.contaHall = sessao().conta; if (!/^[A-Za-z0-9_-]{12,40}$/.test(c.partida || '')) c.partida = 'p' + sorteia(12); return c.partida; }
  /* op: { forcar: true } grava por cima do que está na nuvem; { urgente: true } na hora de fechar a página */
  async function salvarNuvem(vaga, c, op) {
    op = op || {}; if (!sessao().entrou) return { ok: false, motivo: 'sem-conta' }; if (!VAGAS.includes(vaga) || !c) return { ok: false, motivo: 'invalid_slot' };
    if (c.contaHall && c.contaHall !== sessao().conta) return { ok: false, motivo: 'conta_original' };
    partida(c); const resumo = resumoDe(c), k = chave(resumo.campanha, vaga), la = naNuvem(k);
    const r = await pedir('salvar', { campanha: resumo.campanha, vaga, versaoBase: op.forcar && la ? la.versao : bases()[k] || 0, aparelho: memoria().aparelho, partida: c.partida, resumo, estado: JSON.stringify(c) }, { urgente: !!op.urgente });
    if (r.ok) { const s = r.corpo.salvo; bases()[k] = s.versao; grava(); trocaSalvo(k, s); avisa('salvo', s); return { ok: true, salvo: s }; }
    const nuvem = r.detalhe && r.detalhe.nuvem; if (r.motivo === 'save_conflict' && nuvem) trocaSalvo(k, nuvem); return { ok: false, motivo: r.motivo, nuvem: nuvem || null };
  }
  /* Salvamento automático: chame à vontade. Manda no máximo um a cada 45 segundos, sempre o mais novo. */
  function guardar(vaga, c) {
    if (!sessao().entrou || !c || c.fim) return; partida(c); const k = chave(campanhaDe(c), vaga), e = espera[k] || (espera[k] = { ultimo: 0, preso: false }); e.vaga = vaga; e.c = copia(c);
    if (!e.preso && !e.t && !e.indo) e.t = setTimeout(() => soltar(k), Math.max(0, e.ultimo + ESPERA - agora()));
  }
  async function soltar(k, urgente) {
    const e = espera[k]; if (!e) return; clearTimeout(e.t); e.t = null; if (!e.c || e.preso || e.indo) return; const c = e.c, conta = sessao().conta; e.c = null; e.ultimo = agora(); e.indo = true;
    const r = await salvarNuvem(e.vaga, c, { urgente }); e.indo = false; if (espera[k] !== e || sessao().conta !== conta) return;
    if (r.motivo === 'save_conflict') { e.preso = true; e.c = e.c || c; avisa('conflito', { vaga: e.vaga, campanha: campanhaDe(e.c), nuvem: r.nuvem, aparelho: resumoDe(e.c) }); return; }
    if (!r.ok && !e.c && PASSA.includes(r.motivo)) e.c = c; if (e.c) e.t = setTimeout(() => soltar(k), ESPERA);
  }
  function despejar() { Object.keys(espera).forEach(k => soltar(k, true)); }
  /* Depois de um "conflito": 'aparelho' grava o daqui na nuvem (a de lá vira cópia anterior); 'nuvem' devolve { ok, estado } para abrir. */
  async function resolver(campanha, vaga, lado) {
    const k = chave(campanha, vaga), e = espera[k]; if (lado === 'nuvem') { const r = await carregar(vaga, campanha); if (r.ok) { if (e) clearTimeout(e.t); delete espera[k]; } return r; }
    if (!e || !e.c) return { ok: false, motivo: 'save_not_found' }; const r = await salvarNuvem(vaga, e.c, { forcar: true }); if (r.ok) { e.preso = false; e.c = null; e.ultimo = agora(); } return r;
  }
  /* [{ campanha, vaga, versao, salvoEm, aparelho, resumo, anterior, deste, situacao }]. situacao: 'igual' ou 'nuvem-nova' (outro aparelho gravou depois). */
  async function listar(campanha) {
    if (!perfil) { const r = await atualizar(); if (!r.ok) return Object.assign({ vagas: [] }, r); }
    return { ok: true, vagas: perfil.salvos.filter(s => !campanha || s.campanha === campanha).map(s => Object.assign({ situacao: bases()[chave(s.campanha, s.vaga)] === s.versao ? 'igual' : 'nuvem-nova', deste: s.aparelho === memoria().aparelho }, s)) };
  }
  async function carregar(vaga, campanha, anterior, consulta) {
    campanha = campanha || primeira(); const r = await pedir('carregar', { campanha, vaga, anterior: !!anterior }); if (!r.ok) return r;
    try { const c = JSON.parse(r.corpo.estado); if (!anterior && !consulta) { bases()[chave(campanha, vaga)] = r.corpo.versao; grava(); } return { ok: true, estado: c, salvoEm: r.corpo.salvoEm, aparelho: r.corpo.aparelho }; } catch (e) { return { ok: false, motivo: 'invalid_save' }; }
  }
  async function apagarVaga(vaga, campanha) {
    const k = chave(campanha || primeira(), vaga), s = naNuvem(k); if (!s) return { ok: false, motivo: 'save_not_found' };
    const r = await pedir('apagarSalvo', { campanha: s.campanha, vaga, versaoBase: s.versao }); if (r.ok) { trocaSalvo(k); delete bases()[k]; grava(); avisa('mudou', estado()); } return r.ok ? { ok: true } : r;
  }

  /* ---------- Fim de campanha, conquistas e histórico ---------- */
  /* Conquista de campanha que ainda não foi aberta aqui: o Atlas manda o nome e o texto dela */
  const vindas = () => perfil ? perfil.conquistas.filter(q => q.nome) : [], defs = ids => ids.map(id => Q.lista().find(q => q.id === id) || vindas().find(q => q.id === id)).filter(Boolean);
  function noAparelho(id, resumo) {
    const m = memoria(), i = m.partidas.findIndex(p => p.id === id), nova = { id, resumo: copia(resumo), em: new Date(agora()).toISOString(), conquistas: [] };
    if (i < 0) m.partidas.unshift(nova); else if (resumo.venceu || !m.partidas[i].resumo.venceu) { nova.conquistas = m.partidas[i].conquistas; m.partidas[i] = nova; }
    m.partidas = m.partidas.slice(0, 60); const novas = Q.conferir(resumo, contaLocal()).filter(q => !m.conquistas[q]); novas.forEach(q => { m.conquistas[q] = { em: nova.em }; });
    const reg = m.partidas.find(p => p.id === id); reg.conquistas = reg.conquistas.concat(novas); grava(); return novas;
  }
  const PASSA = ['network', 'game_unavailable', 'game_disabled', 'too_many_requests', 'authentication_required', 'sem-conta'];
  const ativos = new Map();
  function enviar(item) {
    if (ativos.has(item)) return ativos.get(item);
    const tarefa = (async () => {
      if (!item.conta || item.conta !== sessao().conta) return { ok: false, motivo: 'sem-conta' };
      const r = await pedir('encerrar', { partida: item.id, resumo: item.resumo });
      if (item.conta !== sessao().conta) return { ok: false, motivo: 'sem-conta' };
      const p = r.corpo?.partida;
      if (!r.ok || p?.id !== item.id || p.resumo?.campanha !== item.resumo.campanha || !Array.isArray(r.corpo.novas)) {
        item.erro = r.motivo || 'resposta_invalida';
        const salvo = grava(), pendente = PASSA.includes(item.erro);
        if (pendente && !['authentication_required', 'sem-conta'].includes(item.erro)) {
          item.tentativas = (item.tentativas || 0) + 1;
          if (item.tentativas <= 4) setTimeout(() => {
            if (memoria().fila.includes(item) && PASSA.includes(item.erro)) enviar(item);
          }, 15000 * 2 ** item.tentativas);
        }
        return { ok: false, pendente, salvo, motivo: item.erro };
      }
      const m = memoria();
      m.fila = m.fila.filter(i => i !== item);
      grava();
      receber(r.corpo);
      if (r.corpo.novas.length) avisa('conquista', defs(r.corpo.novas));
      avisa('registrada', item.id);
      return { ok: true, enviado: true, novas: r.corpo.novas, pontos: p.pontos, conferida: p.conferida };
    })().finally(() => ativos.delete(item));
    ativos.set(item, tarefa);
    return tarefa;
  }
  async function enviarFila() {
    const novas = [];
    for (const item of memoria().fila.slice()) {
      if (item.conta !== sessao().conta || (item.erro && !PASSA.includes(item.erro))) continue;
      const r = await enviar(item);
      if (r.ok) novas.push(...r.novas);
      if (r.pendente) break;
    }
    return novas;
  }
  async function registrarFim(resumo, op = {}) {
    const id = op.partida || resumo.partida || 'p' + sorteia(12), antes = patente().id;
    const m = memoria(), conta = sessao().conta, c = op.estado;
    if (c?.contaHall && !conta) {
      if (!m.fila.some(i => i.id === id && i.conta === c.contaHall))
        m.fila.push({ conta: c.contaHall, id, resumo: copia(resumo), estado: copia(c) });
      return { ok: false, pendente: true, salvo: grava(), motivo: 'sem-conta' };
    }
    if (c?.contaHall && c.contaHall !== conta) return { ok: false, motivo: 'conta_original' };
    if (!sessao().entrou) {
      const novas = noAparelho(id, resumo);
      if (novas.length) avisa('conquista', defs(novas));
      avisa('mudou', estado());
      return { ok: grava(), motivo: 'armazenamento', enviado: false, novas: defs(novas), patente: patente(), subiu: patente().id !== antes };
    }
    let item = m.fila.find(i => i.conta === conta && i.id === id);
    if (!item) {
      item = { conta, id, resumo: copia(resumo), estado: c && copia(c) };
      m.fila.push(item);
    }
    if (!grava()) return { ok: false, motivo: 'armazenamento', salvo: false };
    const r = await enviar(item);
    return { ...r, novas: defs(r.novas || []), patente: patente(), subiu: patente().id !== antes };
  }
  function pendencias() {
    return memoria().fila.filter(i => i.conta === sessao().conta).map(i => ({
      id: i.id, estado: i.estado, erro: i.erro, resumo: i.resumo, tentar: () => enviar(i)
    }));
  }
  /* Leva para a conta o que foi terminado neste aparelho sem login. Só com o sim do jogador: o aparelho pode ser de outra pessoa. */
  async function juntarLocais() {
    if (!sessao().entrou) return { ok: false, motivo: 'sem-conta' }; const m = memoria(), conta = sessao().conta;
    m.fila = m.partidas.slice().reverse().map(p => ({ conta, id: p.id, resumo: p.resumo })).filter(x => !m.fila.some(i => i.id === x.id && i.conta === conta)).concat(m.fila); m.partidas = []; m.conquistas = {}; grava(); const novas = await enviarFila(); return { ok: true, novas: defs(novas), pendentes: memoria().fila.length };
  }
  /* Todas, com { id, ganha, em, nome, dica, texto, icone, secreta, escopo }. Secreta não ganha vem sem nome nem dica. */
  function conquistas(campanha) {
    const m = memoria(), quando = id => { const q = perfil ? perfil.conquistas.find(x => x.id === id) : m.conquistas[id]; return q ? q.em : null; };
    const daqui = Q.lista(campanha), outras = vindas().filter(q => (campanha === undefined || q.escopo === campanha) && !daqui.some(x => x.id === q.id));
    return daqui.concat(outras).map(q => { const d = quando(q.id), o = { id: q.id, escopo: q.escopo, icone: q.icone, secreta: !!q.secreta, ganha: !!d, em: d }; return q.secreta && !d ? Object.assign(o, { nome: 'Conquista secreta', dica: 'A estrada conta quando chegar a hora.', texto: '', icone: 'pergaminho' }) : Object.assign(o, { nome: q.nome, dica: q.dica || '', texto: d ? q.texto : '' }); });
  }
  /* { ok, partidas: [{ id, em, campanha, resumo, conquistas, escolhas: [frases] }] }, da mais nova para a mais velha */
  async function historico() {
    const nomesDe = (c, l) => (l || []).map(u => ((c && c.unicas) || {})[u]).filter(Boolean); // o Atlas já manda os nomes prontos; isto vale para o histórico deste aparelho
    const frases = p => { const c = Q.CAMPANHAS[p.resumo.campanha]; return Object.assign({ escolhas: c ? p.resumo.marcas.map(m => c.marcas[m]).filter(Boolean) : [], unicas: nomesDe(c, p.resumo.unicas), unicasPerdidas: nomesDe(c, p.resumo.unicasPerdidas), campanha: c ? c.nome : p.resumo.campanha, geral: c ? c.generais[p.resumo.geral] : p.resumo.geral, dificuldade: c ? c.dificuldades[p.resumo.dif] : p.resumo.dif }, p); };
    if (!sessao().entrou) return { ok: true, partidas: memoria().partidas.map(frases) }; const r = await pedir('historico'); return r.ok ? { ok: true, partidas: r.corpo.partidas.map(frases) } : Object.assign({ partidas: [] }, r);
  }
  /* { ok, itens: [{ posicao, apelido, geral, dif, meses, baixas, pontos, voce }], voce } */
  async function rank(campanha) { const r = await pedir('classificacao', { campanha: campanha || primeira() }); return r.ok ? Object.assign({ ok: true }, r.corpo) : Object.assign({ itens: [], voce: null }, r); }
  /* O livro de uma campanha encerrada: o estado final das últimas seis, só neste aparelho */
  const LIVROS = 'guerras-cormyrianas:livros', livros = () => { try { return JSON.parse(raiz.localStorage.getItem(LIVROS)) || []; } catch (e) { return []; } };
  function guardarLivro(id, c) { let l = [{ id, c: copia(c) }].concat(livros().filter(x => x.id !== id)).slice(0, 6); while (l.length) { try { raiz.localStorage.setItem(LIVROS, JSON.stringify(l)); return; } catch (e) { l = l.slice(0, -1); } } }
  const livro = id => (livros().find(x => x.id === id) || {}).c || null;
  /* Hall dos Comandantes. Sempre devolve { ok, dados }: sem conta ou sem rede, "dados" traz só este aparelho, no mesmo formato e sem inventar número */
  async function hall(campanha) {
    campanha = campanha || primeira(); const r = await pedir('hall', { campanha }); return r.ok ? { ok: true, dados: r.corpo } : { ok: false, motivo: r.motivo, dados: hallLocal(campanha) };
  }
  function hallLocal(id) {
    const c = Q.CAMPANHAS[id] || {}, m = memoria(), l = m.partidas.filter(p => p.resumo.campanha === id), D = (raiz.DADOS && raiz.DADOS.ID === id && raiz.DADOS.CARTAS) || {}, un = x => (x || []).map(u => (c.unicas || {})[u]).filter(Boolean), conta = {};
    l.forEach(p => ['unicas', 'unicasPerdidas'].forEach((k, i) => (p.resumo[k] || []).forEach(u => { const o = conta[u] = conta[u] || { nome: (c.unicas || {})[u] || u, vivas: 0, perdidas: 0 }; o[i ? 'perdidas' : 'vivas']++; })));
    return { campanha: id, nome: c.nome || id, generais: c.generais || {}, dificuldades: c.dificuldades || {}, amostraMinima: 3, primeiras: l.length ? 1 : 0,
      jogadores: l.length ? [{ id: 'aqui', nome: null, voce: true, patente: { id: patente().id, nome: patente().nome }, conquistas: feitas().length, campanhas: l.length, vitorias: l.filter(p => p.resumo.venceu).length, emCurso: null, partidas: l.map(p => Object.assign({}, p.resumo, { em: p.em, pontos: null, conferida: true, unicas: un(p.resumo.unicas), unicasPerdidas: un(p.resumo.unicasPerdidas), decisoes: Object.fromEntries((p.resumo.decisoes || []).map(k => k.split('.'))) })) }] : [],
      decisoes: Object.keys(D).filter(k => (D[k].opcoes || []).length > 1).map(k => ({ id: k, titulo: D[k].titulo, atos: (D[k].quando || {}).ato || [], arte: D[k].arte, total: 0, opcoes: D[k].opcoes.map((o, i, l) => ({ id: o.id || (o.marca && l.filter(x => x.marca === o.marca).length === 1 ? o.marca : `op${i + 1}`), nome: o.nome, n: null })) })),
      unicas: Object.values(conta), conquistas: conquistas().map(q => ({ id: q.id, nome: q.nome, texto: q.ganha ? q.texto : q.dica, icone: q.icone, n: q.ganha ? 1 : 0, sua: !!q.ganha })) };
  }
  /* Apaga tudo o que o jogo guardou desta pessoa no Atlas e o rastro dela neste aparelho. As campanhas salvas no aparelho ficam. */
  async function apagarTudo() {
    const conta = sessao().conta, r = await pedir('apagarTudo', { confirmacao: 'APAGAR' }); if (!r.ok) return r;
    const m = memoria(); m.fila = m.fila.filter(i => i.conta !== conta); delete m.bases[conta]; grava(); Object.keys(espera).forEach(k => { clearTimeout(espera[k].t); delete espera[k]; }); perfil = null; await atualizar(); return { ok: true };
  }
  const MOTIVOS = {
    armazenamento: 'Sem espaço para guardar o resultado. Exporte antes de sair.',
    conta_original: 'Entre na conta original desta partida.',
    resposta_invalida: 'O Atlas não confirmou o identificador desta partida.',
    'sem-conta': 'Entre com a sua conta para usar a nuvem.', 'fora-do-atlas': 'O login só existe no jogo aberto pelo Atlas de Cormyr.', network: 'Sem conexão. O jogo segue neste aparelho.', authentication_required: 'Sua sessão expirou. Entre de novo.', access_denied: 'Esta conta não tem mais acesso ao jogo.', too_many_requests: 'Muitos pedidos seguidos. Espere um pouco.',
    save_conflict: 'Outro aparelho salvou depois deste.', save_not_found: 'Não há nada salvo neste espaço.', save_too_large: 'Esta campanha ficou grande demais para a nuvem.', nickname_taken: 'Este apelido já tem dono.', nickname_reserved: 'Este apelido é reservado.', invalid_nickname: 'Use de 3 a 24 letras.', google_required: 'A classificação exige uma conta Google.',
    impossible_result: 'O Atlas não reconheceu o resultado desta campanha.', ranking_disabled: 'O Hall da comunidade está fechado.'
  };
  const motivo = k => MOTIVOS[k] || 'Não deu certo agora. Tente de novo em instantes.';

  raiz.CONTA = {
    estado, em, entrar, sair, atualizar, definirApelido, abrirPainel: () => { if (ponte) ponte.abrirConta(); }, voltarAoAtlas: () => { if (ponte) ponte.voltar(); }, motivo,
    partida, guardar, salvarNuvem, listar, vagas: listar, carregar, apagarVaga, resolver,
    finaisLocais: () => livros().map(x => x.c).filter(Boolean), pendencias, dono: () => sessao().conta, registrarFim, registrar: registrarFim, conquistas, patente, historico, hall, guardarLivro, livro, rank, classificacao: rank, juntarLocais, apagarTudo,
    /* Diga como tirar o resumo do estado: CONTA.configurar({ resumo: c => C.resumoFinal(c) }) */
    configurar: o => { if (typeof o.resumo === 'function') resumoDe = o.resumo; }
  };

  ponte = acharPonte(); if (!ponte) return;
  try { ponte.aoMudar(trocou); } catch (e) { ponte = null; return; }
  raiz.addEventListener('visibilitychange', () => { if (raiz.document.visibilityState === 'hidden') despejar(); }, true); raiz.addEventListener('pagehide', despejar); raiz.addEventListener('online', () => { if (sessao().entrou) enviarFila(); });
  setTimeout(trocou, 0); // depois que a tela registrar os ouvintes
})(typeof window !== 'undefined' ? window : globalThis);
