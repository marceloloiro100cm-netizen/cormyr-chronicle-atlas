/* Guerras Cormyrianas: junta dados e motores. JOGOS.abrir(id) devolve { D, B, C }: dados, batalha e campanha prontos para jogar.
   No navegador, js/carregador.js traz antes os arquivos do pacote. No Node, este arquivo traz tudo sozinho:
     const { D, B, C } = require('./js/jogo.js').abrir('marcha-de-ferro');   ou   .abrirPasta('testes/campanhas/helmlands-exemplo') */
(function (raiz) {
  'use strict';
  const node = typeof module !== 'undefined' && module.exports, prontos = {};
  if (node) for (const f of ['registro', 'comum', 'comum-textos', 'mundo', 'mecanicas', 'batalha', 'campanha', 'diplomacia', 'frente']) require('./' + f + '.js');
  const CP = raiz.CAMPANHAS;
  /* Só no Node: lê o manifesto e os arquivos de uma pasta, a partir da raiz do projeto. Devolve o manifesto */
  function lerPasta(pasta, soManifesto) {
    const caminho = require('path').join(__dirname, '..', pasta), ja = CP.lista().find(m => m.pasta === pasta); let M = ja;
    if (!M) { const antes = CP.lista().map(m => m.id); CP.lendo = pasta; try { require(caminho + '/manifesto.js'); } finally { CP.lendo = null; } M = CP.lista().find(m => !antes.includes(m.id)); if (!M) throw new Error(`${pasta}/manifesto.js não registrou nenhuma campanha.`); }
    if (!soManifesto && !CP.carregada(M.id)) for (const a of M.arquivos) require(caminho + '/' + a); return M;
  }
  function abrir(id) {
    if (prontos[id]) return prontos[id]; if (node && !CP.carregada(id)) { const m = CP.manifestoDe(id); if (m) lerPasta(m.pasta); }
    const D = CP.montar(id);
    if (D.MANIFESTO.motor === 'cerco') return (prontos[id] = { id, D, B: null, C: D.criarCerco(D), X: null });
    const B = raiz.motorDeBatalha(D), X = D.MANIFESTO.motor === 'frente' ? raiz.motorDeFrente(D, B) : null, C = X ? raiz.ponteDeFrente(D, X) : raiz.motorDeCampanha(D, B); return (prontos[id] = { id, D, B, C, X }); // X: o motor de mundo aberto, só para quem pede
  }
  /* No navegador, DADOS, BATALHA e CAMPANHA são sempre os mesmos objetos; o conteúdo é que troca com a campanha.
     Quem guarda uma parte deles numa variável refaz a conta aqui: JOGOS.aoTrocar(() => { U = DADOS.UNIDADES; }) */
  const ouvintes = [], troca = (alvo, novo) => { for (const k in alvo) delete alvo[k]; Object.assign(alvo, novo); };
  function usar(id) {
    if (JOGOS.atual === id) return prontos[id]; const J = abrir(id); troca(raiz.DADOS, J.D); troca(raiz.BATALHA, J.B); troca(raiz.CAMPANHA, J.C); raiz.FRENTE = J.X; JOGOS.atual = id; ouvintes.forEach(f => f(id)); return J;
  }
  function aoTrocar(f) { ouvintes.push(f); if (JOGOS.atual) f(JOGOS.atual); }
  if (!node) { raiz.DADOS = Object.assign({}, CP.comumMontado()); raiz.BATALHA = {}; raiz.CAMPANHA = {}; }
  const JOGOS = { abrir, abrirPasta: p => abrir(lerPasta(p).id), lerPasta, usar, aoTrocar, atual: null, esquecer: id => { delete prontos[id]; CP.esquecer(id); } };
  if (node) { require('../campanhas/indice.js'); CP.indice.forEach(p => lerPasta(p, true)); module.exports = JOGOS; } raiz.JOGOS = JOGOS;
})(typeof window !== 'undefined' ? window : globalThis);
