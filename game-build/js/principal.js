/* Inicialização, navegação, tempo, salvar e carregar. */
(function () {
  'use strict';
  const D = DADOS, C = CAMPANHA, B = BATALHA, PRE = D.AMBIENTE.chave + ':'; let armazem = null, ocupado = false;
  try { const k = PRE + 'teste'; localStorage.setItem(k, '1'); localStorage.removeItem(k); armazem = localStorage; } catch (e) { armazem = null; }
  const memoria = {}, le = k => { if (memoria[k] !== undefined) return memoria[k]; try { return armazem ? armazem.getItem(PRE + k) : null; } catch (e) { return null; } }; // o que está na memória é sempre o mais novo
  let avisou = false; const avisar = () => { if (avisou || !UI.tela_ || UI.tela_.nome === 'titulo') return; avisou = true; UI.aviso(armazem ? 'O navegador está sem espaço para salvar. A campanha segue nesta aba, mas se perde ao fechar.' : 'Este navegador não deixa salvar. A campanha se perde ao fechar a aba.', 'alerta', 'mau'); };
  const grava = (k, v) => { memoria[k] = v; try { if (armazem) { armazem.setItem(PRE + k, v); return true; } } catch (e) { /* avisa abaixo */ } if (k !== 'pref') avisar(); return false; };

  const JOGO = window.JOGO = {
    estado: null, batalha: null,
    podeSalvar: () => !!armazem,
    lerVaga(v) { try { const c = JSON.parse(le(v) || 'null'); return C.restaurar(c); } catch (e) { return null; } },
    salvar(v) { if (!JOGO.estado || JOGO.estado.fim) return false; return grava(v || 'auto', JSON.stringify(JOGO.estado)); },
    apagarAuto() { delete memoria.auto; try { if (armazem) armazem.removeItem(PRE + 'auto'); } catch (e) { /* sem armazenamento */ } },
    guardarPref() { grava('pref', JSON.stringify(UI.pref)); },
    iniciarNovo(o) { JOGO.usar(C.novo(o), true); },
    usar(c, nova) { JOGO.estado = c; JOGO.batalha = null; JOGO.salvar(); MAPA.exercito = 0; MAPA.abrir(); if (nova) TELAS.abertura(() => { SOM.tema('musica-deserto'); JOGO.assistir(() => MAPA.panorama()); }); else JOGO.seguir(); },
    mudou() { JOGO.salvar(); MAPA.atualizar(); },
    /* Resolve o que estiver pendente, uma coisa por vez */
    seguir() {
      const c = JOGO.estado; if (!c) return; const p = C.pendencia(c);
      if (p === 'fim') { GUIA.esconder(); return UI.transicao(() => TELAS.fim()); } if (UI.topo() && UI.topo().fixo) return; if (p) UI.fecharTudo();
      if (p === 'batalha') TELAS.preBatalha(); else if (p) TELAS[p](); else if (c.resumo) { const e = c.resumo; if (c.dia === e.dia) TELAS.leva(e.ev); else delete c.resumo; }
      else if (!c.nota) { c.nota = true; JOGO.salvar(); TELAS.falar('korlys', D.txt('notaMapa')); }
      GUIA.atualizar();
    },
    abrirBatalha(cfg) { JOGO.batalha = B.criar(cfg); return BATALHA_UI.abrir(JOGO.batalha, cfg, fim => { const rel = C.concluirBatalha(JOGO.estado, fim); JOGO.batalha = null; JOGO.salvar(); UI.transicao(() => { MAPA.abrir(); TELAS.resultado(rel, { aceitar: () => JOGO.depoisBatalha(rel) }); }); }); },
    async depoisBatalha(rel) { JOGO.salvar(); if (JOGO.estado.fim) return JOGO.seguir(); MAPA.atualizar(); return JOGO.assistir(() => MAPA.animar(rel.eventos.filter(e => e.t !== 'batalha'))); },
    /* Cena no mapa: trava os comandos até acabar, depois resolve o que estiver pendente */
    async assistir(f) { const c = JOGO.estado; ocupado = true; MAPA.travar(true); try { await f(); } finally { ocupado = false; MAPA.travar(false); } if (JOGO.estado === c && MAPA.ativo) JOGO.seguir(); },
    acoes: {
      avancar: () => passar(1, false), avancarAte: () => passar(21, true),
      async cavar() { const c = JOGO.estado; if (ocupado) return; ocupado = true; MAPA.travar(true); GUIA.esconder(); try { const ev = C.cavar(c); if (ev) { const l = ev.find(e => e.t === 'leva'); if (l) c.resumo = { dia: c.dia, ev: l }; JOGO.salvar(); await MAPA.animar(ev, true); } } finally { ocupado = false; MAPA.travar(false); } if (JOGO.estado === c && MAPA.ativo) JOGO.seguir(); },
      async marchar(ex, no) { if (ocupado || !C.definirRota(JOGO.estado, ex, no)) return; MAPA.atualizar(); await passar(21, true, () => !JOGO.estado.exercitos[ex].rota.length); }
    }
  };
  async function passar(vezes, seguido, chegou) {
    const c = JOGO.estado; if (ocupado || !c) return; if (C.pendencia(c)) return JOGO.seguir(); ocupado = true; MAPA.travar(true); GUIA.esconder();
    try {
      for (let i = 0; i < vezes; i++) {
        const ev = C.avancarDia(c); if (!ev) break; const sem = ev.find(e => e.t === 'leva'); if (sem) c.resumo = { dia: c.dia, ev: sem }; JOGO.salvar(); await MAPA.animar(ev, seguido); if (JOGO.estado !== c || !MAPA.ativo) return;
        if (C.pendencia(c) || !seguido || C.interrompe(ev) || (chegou && chegou()) || c.incursoes.some(x => C.etaIncursao(c, x) === 1)) break;
      }
    } finally { ocupado = false; MAPA.travar(false); }
    if (JOGO.estado === c) JOGO.seguir();
  }

  addEventListener('keydown', ev => {
    if (ev.ctrlKey || ev.metaKey || ev.altKey) return; const p = UI.topo(), tecla = ev.key.toLowerCase();
    if (tecla === 'escape') { if (p) { if (!p.fixo) p.fechar(); else if (p.el.classList.contains('cena')) p.el.querySelector('[data-id=seguir]').click(); } else if (BATALHA_UI.ativa) BATALHA_UI.tecla('escape'); else if (MAPA.ativo && !ocupado) TELAS.menu(); else if (UI.tela_ && UI.tela_.nome === 'mundo') UI.transicao(() => TELAS.titulo()); return; }
    if (p) { // Enter aceita quando só há um botão principal
      if (tecla === 'enter' && !ev.repeat && !ev.target.matches('button,a,summary,input,select,textarea')) { const f = [...p.el.querySelectorAll('.k-botao.primario:not([aria-disabled=true])')]; if (f.length === 1) { ev.preventDefault(); f[0].click(); } } return;
    }
    if (ev.target.matches('input,select,textarea')) return; if (BATALHA_UI.ativa) { if (BATALHA_UI.tecla(tecla, ev)) ev.preventDefault(); return; } if (!MAPA.ativo || ocupado) return;
    const noBotao = ev.target.matches('button,[role=button],summary') && ev.target.matches(':focus-visible');
    const m = { c: () => TELAS.cidadela(), r: () => TELAS.recrutar(), e: () => TELAS.exercitos(), b: () => TELAS.bencaos(), d: () => TELAS.decretos(), j: () => TELAS.diario(), h: () => TELAS.ajuda(), ' ': () => noBotao || JOGO.acoes.avancar(), enter: () => noBotao || JOGO.acoes.avancarAte() }[tecla];
    if (m) { if (!noBotao) ev.preventDefault(); m(); }
  });

  function iniciar() {
    document.title = D.AMBIENTE.titulo; document.getElementById('carga').querySelector('b').textContent = D.AMBIENTE.logo; try { Object.assign(UI.pref, JSON.parse(le('pref') || '{}')); } catch (e) { /* preferências padrão */ }
    SOM.volume('musica', UI.pref.musica); SOM.volume('efeitos', UI.pref.efeitos); UI.montar(); document.body.classList.toggle('reduz', UI.reduzido());
    let volta = null; try { const q = window.claude && window.claude.hot; if (q && q.data) volta = C.restaurar(q.data.estado); if (q && q.dispose) q.dispose(d => { d.estado = JOGO.estado; }); } catch (e) { /* recarga a quente é opcional */ }
    const f = document.fonts && document.fonts.ready ? Promise.race([document.fonts.ready, UI.espera(1500)]) : Promise.resolve();
    // só o que a primeira tela e o mapa usam; o resto entra quando a tela pede
    const cz = Object.values(D.GENERAIS).map(g => g.casa), lista = [UI.arte(D.AMBIENTE.capa)].concat(['ornamento-titulo', 'couro-noite', 'pergaminho', 'moldura-painel', 'moldura-cartao-lirio', 'moldura-cartao-ginkgo', 'botao', 'botao-hover', 'botao-ativo', 'botao-primario', 'botao-primario-hover', 'placa-nome', 'moldura-dica', 'tapete-cormyr'].map(n => UI.arte('ui/' + n)), UI.arte(D.MAPA.antes), UI.arte(D.MAPA.imagem), UI.arte(D.MAPA.sombra), UI.arte(D.MUNDO.arte.luz), UI.arte(D.MUNDO.arte.sombra), Object.keys(D.GENERAIS).map(g => UI.retratoGeneral(g, 'lorde')), Object.keys(D.GENERAIS).map(g => UI.retratoGeneral(g)), D.ABERTURA.map(t => UI.arte(t.pintura)), cz.map(c => UI.casa(c, 'emblema'))), cx = document.getElementById('carga'), barra = cx.querySelector('.k-barra');
    Promise.all([f, UI.precarregar(lista, q => { barra.style.setProperty('--v', q); }, 20000)]).then(() => { if (volta) JOGO.usar(volta); else TELAS.titulo(); cx.classList.add('sai'); document.getElementById('cortina').classList.remove('ver'); setTimeout(() => cx.remove(), 700); });
  }
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', iniciar); else iniciar();
})();
