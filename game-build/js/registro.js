/* Guerras Cormyrianas: registro de campanhas. Só junta dados; não sabe nada de regra nem de tela.

   Uma campanha é uma pasta com um manifesto e alguns arquivos de dados. Os dados finais saem de camadas, e a de cima manda:
     1. o que é comum a todas (js/comum.js e js/comum-textos.js, por CAMPANHAS.comum)
     2. cada arquivo do pacote, na ordem de "arquivos" do manifesto (por CAMPANHAS.parte)
     3. as funções "ajustar" do pacote, para o que não cabe em dados

   Como duas camadas se juntam:
     objetos            chave por chave
     listas de objetos  item a item, na mesma ordem; a lista de cima dá o tamanho
     o resto            a de cima troca a de baixo
     null               num dicionário de peças (tropa, obra, poder...) tira a peça comum
     listas que somam   GATILHOS, RUMORES, VOZES, CONQUISTAS e CREDITOS: as de cima entram depois das de baixo

   No navegador, window.CAMPANHAS. No Node, require('./registro.js'). */
(function (raiz) {
  'use strict';
  const camadas = [], manifestos = {}, partes = {}, copia = x => (x === undefined ? undefined : JSON.parse(JSON.stringify(x)));
  /* Dicionários em que null quer dizer "esta campanha não usa" */
  const PECAS = ['UNIDADES', 'EDIFICIOS', 'PODERES', 'GENERAIS', 'BENCAOS', 'TRACOS', 'DECRETOS', 'DIFICULDADES', 'CARTAS', 'UNICAS'];
  /* O que uma campanha pode deixar de fora */
  const VAZIOS = { ABERTURA: [], CARTAS: {}, ORDEM_CARTAS: {}, PORTAS: {}, CONSELHOS: {}, DECRETOS: {}, BENCAOS: {}, CASAS: {}, COMANDANTES: {}, ATOS: {}, FALAS: {}, PESSOAS: {}, FALA_NA_CARTA: {}, GATILHOS: [], MECANICA: {}, EPILOGOS: {}, UNICAS: {}, RUMORES: [], CONQUISTAS: [], CREDITOS: [], VOZES: [], DOCUMENTOS: {}, CHANCELARIA: {}, COSTUME_DO_LUGAR: {}, DESENHO_ESTRADAS: {} };

  const SOMAM = ['GATILHOS', 'RUMORES', 'VOZES', 'CONQUISTAS', 'CREDITOS'];
  const empilha = (D, c) => { for (const k in c) D[k] = SOMAM.includes(k) ? (D[k] || []).concat(copia(c[k])) : junta(D[k], c[k]); return D; };

  function junta(a, b) {
    if (Array.isArray(b)) return Array.isArray(a) && b.length && typeof b[0] === 'object' && b[0] !== null ? b.map((x, i) => junta(a[i], x)) : copia(b);
    if (!b || typeof b !== 'object') return b === undefined ? a : b;
    const o = Object.assign({}, a && typeof a === 'object' && !Array.isArray(a) ? a : {}); for (const k in b) o[k] = junta(o[k], b[k]); return o;
  }

  function manifesto(m) {
    if (!m || !/^[a-z0-9-]+$/.test(m.id || '')) throw new Error('Manifesto sem "id", ou com id fora do padrão (letras minúsculas, números e hífen).');
    manifestos[m.id] = Object.assign({ versao: 1, situacao: 'disponivel', arquivos: [], pasta: CAMPANHAS.lendo || 'campanhas/' + m.id }, m); return manifestos[m.id]; // "lendo": a pasta que o carregador está abrindo
  }
  function parte(id, dados) {
    if (!manifestos[id]) throw new Error(`Os dados de "${id}" chegaram antes do manifesto.`); (partes[id] = partes[id] || []).push(dados);
  }

  /* Estradas e lugares: o desenho vem de GEO (mapa.js do pacote). Sem desenho, a estrada sai reta. */
  const chave = (a, b) => [a, b].sort((p, q) => p - q).join('-');
  function geografia(D) {
    const G = D.GEO, W = G.largura, H = G.altura, usado = D.NOS.map((n, i) => (n.geo === undefined ? i : n.geo));
    D.NOS.forEach((n, i) => { Object.assign(n, copia(G.nos[usado[i]])); n.artigo = n.artigo ? n.artigo.trim() + ' ' : ''; n.renda = n.renda || {}; n.saque = n.saque || {}; n.casaDepois = n.casaDepois || n.casa1522 || null; if (n.casaDepois) n.lar = n.casaDepois; else if (n.casa) n.lar = n.casa; });
    D.ESTRADAS.forEach((e, k) => {
      if (!D.NOS[e[0]] || !D.NOS[e[1]]) throw new Error(`ESTRADAS[${k}] liga os lugares ${e[0]} e ${e[1]}, e a campanha tem lugares de 0 a ${D.NOS.length - 1}.`);
      const nova = e.join('-'), velha = D.DESENHO_ESTRADAS[nova], d = velha ? G.estradas[velha] : (G.novas || {})[nova], reto = () => { const [p, q] = [e[0], e[1]].map(i => D.NOS[i]); return `M${(p.x * W / 100).toFixed(1)} ${(p.y * H / 100).toFixed(1)}L${(q.x * W / 100).toFixed(1)} ${(q.y * H / 100).toFixed(1)}`; };
      if (velha && +velha.split('-')[0] !== usado[e[0]]) e.reverse(); e.push(d || reto()); // o desenho pode vir no sentido contrário: o par segue o desenho
    });
    D.MAPA = Object.assign({ largura: W, altura: H, terra: G.terra || [], rotulos: G.rotulos || [], vizinhas: G.vizinhas || [] }, D.MAPA);
  }

  const prontas = {};
  /* Os dados finais de uma campanha, prontos para os motores */
  function montar(id, semGuardar) {
    if (prontas[id] && !semGuardar) return prontas[id]; const M = manifestos[id], P = partes[id]; if (!M) throw new Error(`Campanha desconhecida: ${id}`); if (!P) throw new Error(`Os arquivos da campanha "${M.nome || id}" não foram carregados.`);
    const D = {}; camadas.forEach(c => empilha(D, c)); const ajustes = [];
    for (const p of P) { const dados = Object.assign({}, p); if (dados.ajustar) { ajustes.push(dados.ajustar); delete dados.ajustar; } empilha(D, dados); }
    for (const k in VAZIOS) if (!D[k]) D[k] = copia(VAZIOS[k]); for (const k of PECAS) for (const i in D[k]) if (D[k][i] === null) delete D[k][i];
    if (!D.NOS || !D.GEO) throw new Error(`A campanha "${M.nome || id}" não tem mapa: faltam NOS ou GEO.`);
    for (const u in D.UNICAS) if (D.UNICAS[u].pv) D.UNIDADES[u] = Object.assign({ lado: 0, tracos: [], escala: 1, icone: 'medalha' }, D.UNIDADES[u], D.UNICAS[u], { unica: true, cresc: undefined }); // criatura única: a ficha inteira pode morar em UNICAS
    geografia(D); D.ID = id; D.VERSAO = M.versao; D.MANIFESTO = M; mundo(D, M);
    // a última fortaleza decide a campanha
    const chefes = D.NOS.map((n, i) => i).filter(i => D.NOS[i].chefe).sort((a, b) => D.NOS[a].chefe - D.NOS[b].chefe), fim = chefes[chefes.length - 1], posto = D.NOS.find((n, i) => i && n.recruta); D.FINAL = fim === undefined ? D.NOS.length - 1 : fim;
    D.AMBIENTE.abertura = D.AMBIENTE.abertura || D.NOS[0].casa || null; D.REGRAS.uniao.regiao = Math.min(D.REGRAS.uniao.regiao, D.REGIOES.length - 1);
    ajustes.forEach(f => f(D, { junta, copia, chave }));
    const senhor = D.COMANDANTES[D.FINAL], rei = (D.NOS[D.FINAL].guarnicao || []).map(e => e[0]).find(t => D.UNIDADES[t] && D.UNIDADES[t].chefe), ultimo = rei ? D.UNIDADES[rei].nome : senhor ? senhor.nome : D.AMBIENTE.inimigo;
    const BASE = { capital: D.NOS[0].nome, posto: posto ? posto.nome : D.NOS[0].nome, ninho1: (D.NOS[chefes[0]] || D.NOS[D.FINAL]).nome, final: D.NOS[D.FINAL].nome, chefe: ultimo, campanha: M.nome, levas: D.MECANICA.calendario.mesesDeLeva.map(m => D.CALENDARIO.meses[m - 1].nome).join(' e em ') };
    const lacunas = (t, v) => t.replace(/\{(\w+)\}/g, (x, k) => v && v[k] !== undefined ? v[k] : BASE[k] !== undefined ? BASE[k] : x);
    /* Texto do cenário com as lacunas preenchidas */
    const txt = (k, v) => lacunas(D.TEXTOS[k], v);
    /* Traço com os números do golpe anunciado; usos muda com o que a campanha decidiu */
    const traco = (k, usos) => ({ nome: D.TRACOS[k].nome, texto: lacunas(D.TRACOS[k].texto, { eclipseDano: D.REGRAS.eclipseDano, eclipseUsos: usos || D.REGRAS.eclipseUsos }) });
    return (prontas[id] = Object.assign(D, { txt, lacunas, traco }));
  }
  /* O mapa do reino é de todas; a região desta campanha fala pelo manifesto */
  function mundo(D, M) {
    if (!D.MUNDO || !D.MUNDO.regioes) return; const r = D.MUNDO.regioes[M.regiao]; if (M.era) D.MUNDO.titulo = M.era; if (r) { r.aberta = true; if (M.resumo) r.texto = M.resumo; D.MUNDO.entrar = `Abrir ${r.nome}`; }
  }
  /* Só o que é comum, para o título, o mapa do reino e as ferramentas */
  const comumMontado = () => camadas.reduce(empilha, {});

  const CAMPANHAS = {
    comum: c => { camadas.push(c); }, manifesto, parte, montar, junta, copia, chave, comumMontado, PECAS, VAZIOS,
    lista: () => Object.values(manifestos), manifestoDe: id => manifestos[id] || null, carregada: id => !!partes[id], partesDe: id => partes[id] || [],
    indice: [], lendo: null, // pastas das campanhas instaladas (campanhas/indice.js)
    esquecer: id => { delete partes[id]; delete prontas[id]; }
  };
  raiz.CAMPANHAS = raiz.CAMPANHAS || CAMPANHAS; if (typeof module !== 'undefined' && module.exports) module.exports = raiz.CAMPANHAS;
})(typeof window !== 'undefined' ? window : globalThis);
