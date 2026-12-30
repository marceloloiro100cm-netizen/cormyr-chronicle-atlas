/* Guerras Cormyrianas: conquistas e patentes. PURO (sem DOM, sem rede).
   Conquista é só DADO, no contrato do projeto:
     { id, nome, texto, icone, escopo: 'comum' | '<campanha>', secreta?, dica?, todos: [{ campo, op, valor }] }
   op: '=', '!=', '>=', '<=', 'tem', 'naoTem'. Todas as linhas de "todos" precisam valer.
   "campo" é do RESUMO da partida (C.resumoFinal) ou da CONTA do jogador (campanhas, vitoriasPorDif, geraisVencedores).
   Ponto entra no objeto ('vitoriasPorDif.implacavel'). Em lista, '>=' e '<=' comparam quantos itens há.
   O servidor do Atlas recebe estes dados pelo script de cópia e confere tudo de novo: não ponha funções aqui. */
(function (raiz) {
  'use strict';
  const CAMPANHAS = {}, COMUNS = [], OPS = ['=', '!=', '>=', '<=', 'tem', 'naoTem'];
  /* Todos os campos do resumo. O que faltar vira zero, vazio ou nulo. */
  const CAMPOS = {
    texto: ['campanha', 'geral', 'dif', 'motivo', 'titulo'],
    numero: ['versao', 'meses', 'ano', 'batalhas', 'vitorias', 'derrotas', 'batalhasAMao', 'baixas', 'recuperados', 'abatidos', 'incursoes', 'lugares', 'lugaresTotal', 'decretos', 'valas'],
    lista: ['marcas', 'decisoes', 'unicas', 'unicasPerdidas']
  };

  /* ---------- Patentes: a escada dos Dragões Púrpura ----------
     Pontos = conquistas x 10 + vitórias (até 10 por dificuldade) + um pouco por campanha perdida (até 5). */
  const PATENTES = [
    { id: 'lamina', nome: 'Lâmina', pontos: 0, texto: 'Marcha na fileira e carrega a própria panela.' },
    { id: 'espada-de-ronda', nome: 'Espada de Ronda', pontos: 10, texto: 'Leva cinco de noite e volta com cinco.' },
    { id: 'primeira-espada', nome: 'Primeira Espada', pontos: 40, texto: 'Os recrutas copiam o nó da bota dela.' },
    { id: 'espada-capita', nome: 'Espada-Capitã', pontos: 80, texto: 'Sabe o nome de todos, e o apelido também.' },
    { id: 'leonar', nome: 'Leonar', pontos: 130, texto: 'Cem lanças param quando essa mão se levanta.' },
    { id: 'ornrion', nome: 'Ornrion', pontos: 190, texto: 'Já não pergunta o caminho. Perguntam a quem usa este manto.' },
    { id: 'condestavel', nome: 'Condestável', pontos: 260, texto: 'Tem mesa própria na tenda e nunca se sentou nela.' },
    { id: 'alto-marechal', nome: 'Alto Marechal de Cormyr', pontos: 350, texto: 'Acima, só o trono. O trono pede conselho.' }
  ];
  const PONTOS_PATENTE = { conquista: 10, vitoria: { recruta: 10, veterano: 20, implacavel: 30 }, vitoriaOutra: 10, maximoPorDificuldade: 10, derrota: 3, maximoDerrotas: 5 };
  function pontosDePatente(quantas, conta) {
    const P = PONTOS_PATENTE, v = (conta && conta.vitoriasPorDif) || {}; let t = quantas * P.conquista, ganhas = 0;
    for (const d in v) { ganhas += v[d]; t += Math.min(v[d], P.maximoPorDificuldade) * (P.vitoria[d] === undefined ? P.vitoriaOutra : P.vitoria[d]); }
    return t + Math.min(P.maximoDerrotas, Math.max(0, ((conta && conta.campanhas) || 0) - ganhas)) * P.derrota;
  }
  /* { ...patente, total, proxima } */
  function patente(quantas, conta) {
    const total = pontosDePatente(quantas, conta), i = PATENTES.reduce((m, p, j) => p.pontos <= total ? j : m, 0);
    return Object.assign({}, PATENTES[i], { total, proxima: PATENTES[i + 1] || null });
  }

  /* ---------- Campanhas ---------- */
  function registrar(c) { CAMPANHAS[c.id] = c; }
  /* Campanha sem conquistas.js, ou com o que faltar nele: completa com os dados do jogo (D). Chamado quando a campanha abre. */
  function completar(D) {
    if (!D || !D.ID) return; const c = CAMPANHAS[D.ID] || (CAMPANHAS[D.ID] = { id: D.ID, nome: (D.MANIFESTO || {}).nome || D.ID, conquistas: [] }), nomes = o => { const r = {}; for (const k in o || {}) if (o[k]) r[k] = o[k].nome; return r; }, marcas = {};
    for (const k in D.CARTAS || {}) (D.CARTAS[k].opcoes || []).forEach(o => [o.marca].concat(Object.values(o.sorteio || {}).map(s => s && s.marca)).filter(Boolean).forEach(m => { if (!marcas[m]) marcas[m] = `${D.CARTAS[k].titulo}: ${String(o.nome).replace(/\.$/, '')}`; }));
    c.generais = Object.assign(nomes(D.GENERAIS), c.generais); c.dificuldades = Object.assign(nomes(D.DIFICULDADES), c.dificuldades); c.unicas = Object.assign(nomes(D.UNICAS), c.unicas); c.marcas = Object.assign(marcas, c.marcas);
    (D.CONQUISTAS || []).forEach(q => { if (q.escopo === D.ID && !c.conquistas.some(x => x.id === q.id)) c.conquistas.push(q); });
  }
  const lista = id => COMUNS.concat(id === undefined ? Object.values(CAMPANHAS).reduce((t, c) => t.concat(c.conquistas), []) : CAMPANHAS[id] ? CAMPANHAS[id].conquistas : []);

  /* ---------- Condições ---------- */
  const le = (o, campo) => campo.split('.').reduce((q, k) => q === null || q === undefined ? undefined : q[k], o);
  function vale(t, dados) {
    let v = le(dados, t.campo); const L = Array.isArray(v);
    if (t.op === 'tem') return L && v.includes(t.valor); if (t.op === 'naoTem') return !L || !v.includes(t.valor);
    if (t.op === '=') return v === t.valor; if (t.op === '!=') return v !== t.valor;
    if (L) v = v.length; if (v === undefined) v = 0; if (!Number.isFinite(v)) return false;
    return t.op === '>=' ? v >= t.valor : t.op === '<=' ? v <= t.valor : false;
  }
  /* Resumo e conta num objeto só. A conta já deve contar a partida que acabou. */
  const juntar = (resumo, conta) => Object.assign({}, resumo, { campanhas: (conta && conta.campanhas) || 0, vitoriasPorDif: (conta && conta.vitoriasPorDif) || {}, geraisVencedores: (conta && conta.geraisVencedores) || [] });
  const merece = (q, resumo, conta) => (q.escopo === 'comum' || q.escopo === resumo.campanha) && q.todos.length > 0 && q.todos.every(t => vale(t, juntar(resumo, conta)));
  /* Ids das conquistas que esta partida merece */
  const conferir = (resumo, conta) => lista(resumo.campanha || '').filter(q => merece(q, resumo, conta)).map(q => q.id);
  /* { atual, meta } do primeiro número que falta, ou null */
  function progresso(q, resumo, conta) {
    const t = q.todos.find(x => x.op === '>=' && x.valor > 1); if (!t) return null; let v = le(juntar(resumo || {}, conta), t.campo);
    if (Array.isArray(v)) v = v.length; return { atual: Math.max(0, Math.min(t.valor, Number.isFinite(v) ? v : 0)), meta: t.valor };
  }

  /* A conta do jogador, tirada das partidas terminadas */
  function contaDe(partidas) {
    const o = { campanhas: partidas.length, vitoriasPorDif: {}, geraisVencedores: [] };
    partidas.forEach(p => { if (!p.venceu) return; o.vitoriasPorDif[p.dif] = (o.vitoriasPorDif[p.dif] || 0) + 1; if (p.geral && !o.geraisVencedores.includes(p.geral)) o.geraisVencedores.push(p.geral); });
    return o;
  }
  /* Resumo tirado direto do estado, para enquanto C.resumoFinal(c) não existir */
  function resumir(c, id) {
    const s = c.est || {}, n = v => Number.isFinite(v) ? Math.max(0, Math.round(v)) : 0, f = c.fim || {}, nos = Array.isArray(c.nos) ? c.nos : [], ex = Array.isArray(c.exercitos) ? c.exercitos : [], o = {};
    CAMPOS.numero.forEach(k => { o[k] = n(s[k]); }); CAMPOS.lista.forEach(k => { o[k] = Array.isArray(c[k]) ? c[k].filter(x => typeof x === 'string') : []; });
    return Object.assign(o, { campanha: id || c.campanha || Object.keys(CAMPANHAS)[0] || null, versao: n(c.versao) || 1, geral: f.geral || (ex[0] && ex[0].general) || null, dif: c.dif || null, venceu: !!f.venceu, motivo: f.motivo || null, titulo: null, meses: n(c.dia), lugares: nos.filter((x, i) => i && x && x.jaTomado).length, lugaresTotal: Math.max(0, nos.length - 1) });
  }

  /* ---------- Comuns: valem em qualquer campanha ----------
     "dica" aparece antes de ganhar (nas secretas, nem ela); "texto", depois. */
  const VENCEU = { campo: 'venceu', op: '=', valor: true };
  COMUNS.push(
    { id: 'contar-cabecas', nome: 'Contar Cabeças', icone: 'recrutas', escopo: 'comum', dica: 'Vença uma batalha e leve a campanha até o fim, bom ou ruim.', texto: 'Primeira batalha vencida. Antes do primeiro brinde, alguém passou pela fileira contando cabeças.', todos: [{ campo: 'vitorias', op: '>=', valor: 1 }] },
    { id: 'guarda-da-estrada', nome: 'Guarda da Estrada', icone: 'espiar', escopo: 'comum', dica: 'Destrua três incursões na mesma campanha.', texto: 'Três bandos saíram para queimar carroças e não voltaram. Os carroceiros agora acenam sem pressa.', todos: [{ campo: 'incursoes', op: '>=', valor: 3 }] },
    { id: 'mais-cobertores', nome: 'Mais Cobertores que Covas', icone: 'hospital', escopo: 'comum', dica: 'Vença uma campanha com quinhentos feridos de volta à fileira.', texto: 'Faltou cobertor na enfermaria a guerra inteira. É a única falta de que ninguém reclama.', todos: [VENCEU, { campo: 'recuperados', op: '>=', valor: 500 }] },
    { id: 'de-pe-outra-vez', nome: 'De Pé Outra Vez', icone: 'bandeira', escopo: 'comum', dica: 'Vença uma campanha depois de perder quatro batalhas.', texto: 'Quatro vezes dobraram as tendas no escuro. Na quinta manhã, a bandeira estava no mastro antes do sol.', todos: [VENCEU, { campo: 'derrotas', op: '>=', valor: 4 }] },
    { id: 'tres-maos-no-mapa', nome: 'Três Mãos no Mapa', icone: 'conselho', escopo: 'comum', dica: 'Vença com três generais diferentes.', texto: 'A mesma guerra, contada por três pessoas que não concordam em nada, a não ser no lugar onde ela acabou.', todos: [{ campo: 'geraisVencedores', op: '>=', valor: 3 }] },
    { id: 'nenhum-passo-atras', nome: 'Nenhum Passo Atrás', icone: 'muralha', escopo: 'comum', dica: 'Vença sem perder nenhuma batalha, acima da dificuldade Recruta.', texto: 'Uma guerra inteira sem uma derrota. Os veteranos dizem que foi sorte. Os recrutas pedem para tocar na sua lança.', todos: [VENCEU, { campo: 'derrotas', op: '=', valor: 0 }, { campo: 'dif', op: '!=', valor: 'recruta' }] }
  );

  const API = { CAMPANHAS, COMUNS, PATENTES, PONTOS_PATENTE, CAMPOS, OPS, registrar, completar, lista, vale, merece, conferir, progresso, contaDe, resumir, pontosDePatente, patente };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else raiz.CONQUISTAS = API;
})(typeof window !== 'undefined' ? window : globalThis);
