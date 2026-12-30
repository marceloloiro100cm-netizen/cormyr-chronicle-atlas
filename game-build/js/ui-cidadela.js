/* Cidadela 3x3 com linhas de adjacência. */
(function () {
  'use strict';
  const { h, ic, num, plural, botao, abrir, dicaHTML } = UI, D = DADOS, C = CAMPANHA;
  let ED; JOGOS.aoTrocar(() => { ED = D.EDIFICIOS; });
  let pn = null, slot = null, id = null, patio, lado, rec;
  const centro = i => [(i % 3) * 100 / 3 + 100 / 6, Math.floor(i / 3) * 100 / 3 + 100 / 6];
  const pred = k => UI.arte('map/' + ED[k].arte);
  const ajuda = e => e.tropas.map(t => [D.UNIDADES[t].nome, `${D.UNIDADES[t].cresc} por leva`]);
  const textoAdj = k => (ED[k].adj || (Object.values(ED).find(x => x.adj && x.adj.com === k) || {}).adj || {}).texto;
  function custos(k, c) { return h('span', { class: 'k-custos' }, UI.custo('ouro', k.ouro, c.ouro < k.ouro ? 'perda' : ''), UI.custo('materiais', k.material, c.material < k.material ? 'perda' : ''), UI.custo('calendario', C.meses(k.dias))); }
  const mudou = () => { JOGO.mudou(); pintar(); GUIA.atualizar(); };

  function pintar() {
    const c = JOGO.estado, ad = C.adjacencias(c), linhas = [];
    rec.replaceChildren(UI.custo('ouro', c.ouro), UI.custo('materiais', c.material));
    c.predios.forEach((p, i) => { if (!p) return; C.LADOS(i).forEach(j => { if (j > i && c.predios[j]) { const a = ED[p.id].adj, b = ED[c.predios[j].id].adj; if ((a && a.com === c.predios[j].id) || (b && b.com === p.id)) linhas.push([i, j, 'ativa']); } }); });
    if (c.obra && !c.obra.melhoria) C.adjacenciaEm(c, c.obra.id, c.obra.slot).forEach(j => linhas.push([c.obra.slot, j, 'futura']));
    if (id && !c.obra) (slot !== null ? [slot] : c.predios.map((p, i) => p ? -1 : i).filter(i => i >= 0)).forEach(s => { if (!c.predios[s]) C.adjacenciaEm(c, id, s).forEach(j => linhas.push([s, j, 'futura'])); });
    const sv = `<svg class="lig" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${linhas.map(([a, b, k]) => { const p = centro(a), q = centro(b), at = `x1="${p[0]}" y1="${p[1]}" x2="${q[0]}" y2="${q[1]}"`; return `<line class="halo ${k}" ${at}/><line class="${k}" ${at}/>`; }).join('')}</svg>`;
    const lotes = c.predios.map((p, i) => {
      const ob = c.obra && c.obra.slot === i ? c.obra : null, e = p ? ED[p.id] : null, livre = id && !p && !c.obra, bom = livre && C.adjacenciaEm(c, id, i).length > 0;
      const b = h('button', { type: 'button', class: `lote ${p ? 'cheio' : 'vago'} ${slot === i ? 'sel' : ''} ${ob ? 'em-obra' : ''} ${bom ? 'bom' : ''} ${livre ? 'livre' : ''}`, 'data-slot': i, 'aria-label': e ? e.nome : ob ? `${ED[ob.id].nome} em obra` : 'Terreno livre', onclick: () => { SOM.tocar('selecionar', 0.5); slot = slot === i && !id ? null : i; if (p) id = null; pintar(); GUIA.atualizar(); } },
        h('span', { class: 'chao' }), p || ob ? h('img', { class: 'predio', src: pred(e ? p.id : ob.id), alt: '', draggable: 'false' }) : id && slot === i && !c.obra ? h('img', { class: 'predio fantasma', src: pred(id), alt: '' }) : h('span', { class: 'estaca' }, ic('oficina')),
        ob ? h('span', { class: 'andaime' }) : null, h('span', { class: 'lote-n' }, e ? e.nome : ob ? ED[ob.id].nome : 'Terreno livre'), p && p.melhorado ? h('span', { class: 'estrela' }, ic('nivel')) : null, ob ? h('span', { class: 'prazo' }, ic('esperar'), C.meses(ob.dias)) : null);
      return UI.dica(b, () => e ? dicaHTML(e.nome, e.texto, ajuda(e), textoAdj(p.id) ? `${textoAdj(p.id)}${linhas.some(l => l[2] === 'ativa' && (l[0] === i || l[1] === i)) ? ' <b>Ativo.</b>' : ''}` : null) : ob ? dicaHTML(ED[ob.id].nome, `Conclusão em ${C.meses(ob.dias)}.`) : dicaHTML('Terreno livre', 'Escolha um edifício e construa aqui.'));
    });
    patio.replaceChildren(...lotes); patio.insertAdjacentHTML('beforeend', sv); pintarLado(c, ad);
  }
  function pintarLado(c) {
    const rolagem = lado.querySelector('.obras') ? lado.querySelector('.obras').scrollTop : 0; lado.replaceChildren(); const p = slot !== null ? c.predios[slot] : null;
    if (c.obra) lado.append(h('div', { class: 'obra-atual' }, h('img', { src: pred(c.obra.id), alt: '' }), h('div', {}, h('small', {}, 'Em obra'), ' ', h('b', {}, `${ED[c.obra.id].nome}${c.obra.melhoria ? ' (melhoria)' : ''}`), UI.barra(c.obra.total - c.obra.dias, c.obra.total, 'obra fina', false), h('small', {}, `Conclusão em ${C.meses(c.obra.dias)}`)), botao({ texto: 'Cancelar', cls: 'mini-t', dica: 'Devolve todo o custo.', acao: () => { C.cancelarObra(c); mudou(); } })));
    if (p) {
      const e = ED[p.id], k = C.custoObra(c, 'melhoria'), adj = textoAdj(p.id), on = C.LADOS(slot).some(j => c.predios[j] && ((e.adj && e.adj.com === c.predios[j].id) || (ED[c.predios[j].id].adj && ED[c.predios[j].id].adj.com === p.id)));
      lado.append(h('div', { class: 'det' }, h('h3', { class: 'k-titulo' }, e.nome), h('p', {}, e.texto), e.tropas.length ? h('ul', { class: 'lista-t' }, e.tropas.map(t => UI.dica(h('li', {}, UI.retrato(t), h('span', {}, D.UNIDADES[t].nome), h('b', {}, `${C.crescimento(c, t)}/leva`)), () => UI.fichaUnidade(t)))) : null, adj ? h('p', { class: `adj ${on ? 'ok' : ''}` }, ic(on ? 'confirmar' : 'informacao'), h('span', {}, adj)) : null,
        e.tropas.length && !p.melhorado ? custos(k, c) : null,
        h('div', { class: 'det-pe' }, e.tropas.length ? botao({ id: 'melhorar', icone: 'nivel', texto: p.melhorado ? 'Melhorado' : 'Melhorar', cls: 'forte', motivo: C.motivoMelhoria(c, slot), dica: '+50% de recrutas por leva.', som: 'machado', acao: () => { C.melhorar(c, slot); mudou(); } }) : null, e.inicial ? null : botao({ texto: 'Demolir', motivo: C.motivoDemolir(c, slot), dica: `Devolve ${Math.round(e.ouro / 2)} de Ouro e ${Math.round(e.material / 2)} de Material.`, acao: () => UI.confirmar(`Demolir ${e.nome}?`, 'A tropa já recrutada continua, e metade do custo volta.', 'Demolir', () => { C.demolir(c, slot); slot = null; mudou(); }) })),
        botao({ texto: 'Ver obras disponíveis', cls: 'mini-t', acao: () => { slot = null; pintar(); } }))); return;
    }
    const lista = h('div', { class: 'obras' }); Object.keys(ED).filter(k => !ED[k].inicial).forEach(k => {
      const e = ED[k], q = c.predios.filter(x => x && x.id === k).length, feito = q >= (e.maximo || 1), m = C.motivoObra(c, k), adj = slot !== null && !c.predios[slot] && C.adjacenciaEm(c, k, slot).length > 0;
      const b = h('button', { type: 'button', class: `obra-op k-linha ${id === k ? 'sel' : ''} ${m ? 'nao' : ''} ${feito ? 'feito' : ''}`, 'data-obra': k, onclick: () => { SOM.tocar('selecionar', 0.5); id = id === k ? null : k; pintar(); GUIA.atualizar(); } }, h('img', { src: pred(k), alt: '' }), h('span', { class: 'obra-t' }, h('b', { class: 'nome' }, e.nome, q && !feito ? ` (${q} de ${e.maximo})` : ''), h('small', {}, e.texto), feito ? h('small', { class: 'ok' }, 'Construído') : custos(C.custoObra(c, k), c)), adj ? h('span', { class: 'elo' }, ic('confirmar')) : null);
      lista.append(UI.dica(b, dicaHTML(e.nome, e.texto, ajuda(e).concat(e.tropas.map(t => ['Função', D.UNIDADES[t].papel])), [textoAdj(k), m && !feito ? `<b>${m}</b>` : ''].filter(Boolean).join('<br>'))));
    });
    lado.append(h('h3', { class: 'k-titulo' }, slot !== null ? 'O que erguer neste terreno?' : 'Obras'), lista); lista.scrollTop = rolagem;
    if (id) {
      const m = C.motivoObra(c, id) || (slot === null ? 'Escolha um terreno livre no pátio.' : null), adj = slot !== null && C.adjacenciaEm(c, id, slot).length;
      lado.append(h('div', { class: 'confirma' }, h('p', { class: adj ? 'ok' : '' }, m ? m : adj ? `Bônus neste terreno. ${textoAdj(id)}` : textoAdj(id) ? `Sem bônus aqui. ${textoAdj(id)}` : 'Este edifício não depende de vizinhos.'), botao({ id: 'construir', icone: 'oficina', texto: 'Construir', extra: h('span', { class: 'longo' }, ' ' + ED[id].nome), cls: 'forte', motivo: m, som: 'machado', acao: () => { C.construir(c, id, slot); id = null; slot = null; mudou(); } })));
    }
  }
  /* A cidade tem gente: uma linha por mês, tirada do que já foi construído, da estação e do que o jogador decidiu; e o prato do dia */
  function vida() {
    const V = D.VIDA_HAWKHAR; if (!V) return null; const c = JOGO.estado, dt = C.dataDe(c), l = [].concat(...c.predios.filter(Boolean).map(p => (V.obras || {})[p.id] || []), (V.estacoes || {})[C.infoMes(dt).estacao] || [], Object.keys(V.marcas || {}).filter(m => C.temMarca(c, m)).map(m => V.marcas[m])), prato = (V.cozinha || {})[dt.mes];
    return h('div', { class: 'vida' }, prato ? h('p', {}, h('b', {}, 'Hoje na cozinha: '), prato + '.') : null, l.length ? h('p', {}, l[(c.dia * 7) % l.length]) : null);
  }
  TELAS.cidadela = () => {
    if (pn) return; slot = null; id = null; const c = JOGO.estado; patio = h('div', { class: 'patio' }); lado = h('div', { class: 'cid-lado' }); rec = h('div', { class: 'k-custos' });
    if (!c.obra && ED.forja && !C.temPredio(c, 'forja') && c.guia >= 0) id = 'forja'; pintar();
    pn = abrir({ titulo: D.txt('cidadela'), topo: rec, cls: 'enorme cidadela', corpo: [h('div', { class: 'patio-cx', style: { '--fundo': `url(${document.baseURI ? new URL(UI.arte(D.AMBIENTE.cidadela), document.baseURI).href : UI.arte(D.AMBIENTE.cidadela)})` } }, patio), lado, vida()].filter(Boolean), aoFechar: () => { pn = null; GUIA.atualizar(); } }); GUIA.atualizar();
  };
})();
