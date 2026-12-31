/* Guerras Cormyrianas: a ficha do comandante nas campanhas com carreira (D.CARREIRA). Três abas: habilidades, talentos e carreira.
   Sem carreira, vale a ficha de js/ui-exercito.js. Todo número e todo texto vêm do motor (js/frente.js e js/batalha.js). */
(function () {
  'use strict';
  const { h, ic, dica, dicaHTML, abrir, botao, num } = UI, D = DADOS, antiga = TELAS.comandante;
  const TIPO = { poder: 'Poder de batalha', mapa: 'No mapa', talento: 'Talento', espec: 'Especialização' }, GR = ['', 'I', 'II', 'III'], mais = n => (n > 0 ? '+' : '') + n;
  let aba = 'habilidades';
  TELAS.comandante = (id, o) => {
    if (!D.CARREIRA || !window.FRENTE) return antiga(id, o); o = o || {};
    const X = FRENTE, B = BATALHA, CR = D.CARREIRA, K = CR.GENERAIS[id], g = D.GENERAIS[id], c = JOGO.estado, q = c && c.generais && c.generais[id], lutando = o.onde === 'Em batalha.', casa = g.casa && UI.casa(g.casa, 'emblema');
    if (!q) return antiga(id, o); const N = D.NIVEIS, gg = () => ({ id, nivel: q.nivel, mods: X.mods(c, id) }), salva = () => { JOGO.salvar(); if (JOGO.mudou) JOGO.mudou(); };
    const corpo = h('div', { class: 'cmd carreira' });
    const item = (icone, nome, texto, cls, ...fim) => h('li', { class: cls || '' }, h('span', { class: 'cmd-ic' }, ic(icone)), h('div', {}, h('b', {}, nome), h('p', {}, texto), fim)), conta = (icone, v, nome, txt) => dica(h('div', {}, h('dt', {}, ic(icone), nome), h('dd', {}, v)), txt), tit = (t, nota) => h('h3', { class: 'k-titulo' }, t, nota ? h('small', {}, nota) : null);
    const textoPasso = p => (p.poder ? B.textoPoder(gg(), p.poder) : p.ordem ? X.textoOrdem(p.ordem) : p.texto);

    function habilidades() {
      const eq = X.equipados(c, id), sabe = X.conhecidos(c, id), vagas = X.espacos(q), P = X.passos(q, id), fixas = P.filter(p => !p.poder && !p.ordem && p.tipo !== 'talento' && p.tipo !== 'espec'), ord = X.ordensDe(c, id), antigas = (q.legado || []).filter(k => X.legadoMods(q, id, k)).map(k => X.melhoriaAntiga(id, k));
      const cartao = p => { const D1 = D.PODERES[p], on = eq.includes(p), cheio = !on && eq.length >= vagas, so = on && eq.length < 2; return item(D1.icone, D1.nome, B.textoPoder(gg(), p), `pod ${on ? 'sim' : ''}`, h('span', { class: 'cmd-pe' }, h('em', {}, `${B.custoPoder({ lados: [{ general: gg() }] }, 0, p)} de Vigor`), sabe.length > vagas || !on ? botao({ id: 'equipar-' + p, texto: on ? 'Guardar' : 'Levar', cls: `mini ${on ? '' : 'forte'}`, motivo: lutando ? 'Só fora da batalha.' : cheio ? `Ele leva ${vagas} poderes. Guarde um primeiro.` : so ? 'Ele precisa levar ao menos um.' : null, acao: () => { X.equipar(c, id, p); salva(); pinta(); } }) : null)); };
      return [tit('Poderes em batalha', ` leva ${eq.length} de ${vagas}`), h('ul', { class: 'cmd-l' }, sabe.map(cartao)),
        ord.length ? tit('Ordens no mapa') : null, ord.length ? h('ul', { class: 'cmd-l' }, ord.map(k => { const O = CR.ORDENS[k], alvo = O.alvo === 'exercito' ? X.alvosOrdem(c, k).sort((a, b) => a.prov - b.prov)[0] : null, m = lutando ? 'Só fora da batalha.' : X.motivoOrdem(c, id, k); return item(O.icone, O.nome, X.textoOrdem(k), m ? '' : 'sim', h('span', { class: 'cmd-pe' }, alvo && !m ? h('em', {}, `Vai para ${X.nome(alvo)}, com ${Math.floor(alvo.prov)} ${Math.floor(alvo.prov) === 1 ? 'dia' : 'dias'}`) : null, botao({ id: 'ordem-' + k, texto: 'Dar a ordem', cls: 'mini forte', motivo: m, som: 'trompa-batalha', acao: () => { if (X.darOrdem(c, id, k, alvo ? alvo.id : undefined)) { UI.aviso(`${O.nome}: ordem dada.`, O.icone, 'bom'); salva(); pinta(); } } }))); })) : null,
        tit('Sempre ativas'), h('ul', { class: 'cmd-l' }, item(g.icone, g.passiva.nome, g.passiva.texto, 'passiva'), fixas.map(p => item(p.icone, p.nome, p.texto)), antigas.map(m => item(m.icone, m.nome, m.texto, '', h('em', {}, 'de antes da carreira'))))];
    }
    function talentos() {
      const T = CR.TALENTOS, meus = Object.keys(q.tal), esp = q.espec && K.espec[q.espec], resto = Object.keys(T).filter(k => T[k].de.includes(id) && !meus.includes(k)), pontos = k => h('span', { class: 'cmd-graus', 'aria-label': `grau ${q.tal[k] || 0} de ${T[k].graus}` }, Array.from({ length: T[k].graus }, (_, i) => h('i', { class: i < (q.tal[k] || 0) ? 'cheio' : '' })));
      return [q.fila.length ? h('p', { class: 'cmd-falta' }, ic('nivel'), h('span', {}, `${q.fila.length} ${q.fila.length > 1 ? 'escolhas esperam' : 'escolha espera'} por você.`), lutando || !c.exercitos.some(x => x.general === id) ? h('small', {}, lutando ? 'Depois da batalha.' : 'Dê um exército a ele para escolher.') : botao({ id: 'escolher', texto: 'Escolher', cls: 'mini forte', acao: () => { X.adiarNivel(c, 0); UI.fecharTudo(); JOGO.seguir(); } })) : null,
        tit('Especialização'), esp ? h('ul', { class: 'cmd-l' }, item(esp.icone, esp.nome, esp.texto, 'passiva sim')) : h('ul', { class: 'cmd-l' }, Object.keys(K.espec).map(k => item(K.espec[k].icone, K.espec[k].nome, K.espec[k].texto, '', h('em', {}, 'no nível 10')))),
        tit('Talentos aprendidos'), meus.length ? h('ul', { class: 'cmd-l' }, meus.map(k => item(T[k].icone, `${T[k].nome}${T[k].graus > 1 ? ' ' + GR[q.tal[k]] : ''}`, X.textoTalento(c, id, k) + (q.tal[k] > 1 ? ` Vale ${q.tal[k]} vezes.` : ''), 'sim', T[k].graus > 1 ? pontos(k) : null))) : h('p', { class: 'nota' }, 'Nenhum ainda. O primeiro vem no nível 4.'),
        tit('Ainda pode aprender'), h('ul', { class: 'cmd-l' }, resto.map(k => item(T[k].icone, T[k].nome, X.textoTalento(c, id, k), 'nao', T[k].graus > 1 ? pontos(k) : null)))];
    }
    function carreira() {
      const T = CR.TALENTOS, esp = q.espec && K.espec[q.espec], linhas = []; let falta = null;
      for (let n = 1; n <= N.max; n++) { const p = n === 1 ? { nome: g.passiva.nome, icone: g.icone, texto: g.passiva.texto } : K.caminho[n], ok = n <= q.nivel, extra = esp && n > 10 && esp.passos[n], e = q.escolhas && q.escolhas[n]; let nome = p.nome, texto = textoPasso(p), icone = p.icone;
        if (p.tipo === 'talento') { if (e && T[e]) { nome = T[e].nome; icone = T[e].icone; texto = X.textoTalento(c, id, e); } else { nome = q.fila.includes(n) ? 'Talento a escolher' : 'Talento'; texto = p.oferta.map(k => T[k].nome).join(', ') + '.'; } } else if (p.tipo === 'espec') { if (esp) { nome = esp.nome; icone = esp.icone; texto = esp.passos[10].texto; } else texto = Object.values(K.espec).map(z => z.nome).join(' ou ') + '.'; }
        if (!ok && !falta) falta = n; linhas.push(h('li', { class: `${ok ? 'feito' : ''} ${n === q.nivel ? 'aqui' : ''} ${p.tipo === 'espec' || n === 20 ? 'marco' : ''}` }, h('span', { class: 'car-n' }, n), h('span', { class: 'cmd-ic' }, ic(icone)), h('div', {}, h('small', {}, n === 20 ? 'Habilidade suprema' : n === 1 ? 'Origem' : TIPO[p.tipo] || 'Sempre ativa'), h('b', {}, nome), h('p', {}, texto), extra ? h('p', { class: 'car-esp' }, ic(esp.icone), `${extra.nome}. ${extra.texto}`) : null), h('span', { class: 'car-xp' }, ok ? (n === q.nivel ? 'está aqui' : '') : `${num(N.xp[n - 1])} de experiência`))); }
      return [h('p', { class: 'nota' }, `A cada ${CR.comando} níveis, +1 de Ataque e +1 de Defesa para o exército. O nível também traz Vigor e mais esquadrões.`), h('ol', { class: 'car-l' }, linhas)];
    }
    function pinta() {
      const md = X.mods(c, id), topo = corpo.querySelector('.cmd-d'), y = topo ? topo.closest('.painel-corpo') : null, rol = y ? y.scrollTop : 0, ini = N.xp[q.nivel - 1], fim = N.xp[q.nivel], cheio = q.nivel >= N.max, ps = B.posto(q.nivel), x = c.exercitos.find(z => z.general === id);
      const nota = [q.ferido ? `Ferido. Volta em ${CAMPANHA.meses(q.ferido)}.` : null, o.onde || (x ? null : 'Na reserva, sem exército.')].filter(Boolean).join(' ');
      corpo.replaceChildren(
        h('div', { class: 'cmd-e' }, h('div', { class: 'k-cartao ginkgo ilustrado ger-r' }, h('div', { class: 'k-cartao-arte' }, h('img', { src: UI.retratoGeneral(id, 'lorde'), alt: '', style: { objectPosition: g.foco || '50% 0' } })), h('span', { class: 'k-placa' }, `Nível ${q.nivel}`)), h('p', { class: 'cmd-tit' }, casa ? h('img', { src: casa, alt: '' }) : null, h('span', {}, g.titulo)), h('p', { class: 'cmd-classe' }, ic(q.espec ? K.espec[q.espec].icone : g.icone), h('span', {}, h('b', {}, q.espec ? K.espec[q.espec].nome : K.classe), h('small', {}, q.espec ? K.classe : K.papel))), nota ? h('p', { class: 'cmd-onde' }, ic('marcador'), nota) : null, g.lema ? h('p', { class: 'k-fala' }, g.lema.replace(/^“|”$/g, '')) : null, h('p', { class: 'texto' }, g.sobre)),
        h('div', { class: 'cmd-d' },
          h('div', { class: 'cmd-barras' }, h('div', {}, h('small', {}, cheio ? 'Experiência' : `Rumo ao nível ${q.nivel + 1}`), UI.barra(cheio ? 1 : q.xp - ini, cheio ? 1 : fim - ini, 'obra', cheio ? 'Nível máximo' : undefined)), h('div', {}, h('small', {}, 'Vigor'), UI.barra(Math.floor(q.vigor), X.vigorMax(c, id), 'vigor'))),
          h('dl', { class: 'fichas cmd-n' }, conta('ataque', mais(ps + (md.atq || 0)), 'Ataque', `Somado ao Ataque de toda a tropa dele. O nível dá ${ps}.`), conta('defesa', mais(ps + (md.def || 0)), 'Defesa', `Somada à Defesa de toda a tropa dele. O nível dá ${ps}.`), conta('moral', mais(md.moral || 0), 'Moral', 'Moral de combate: chance de a tropa agir de novo.'), conta('hospital', mais(md.enfermaria || 0) + '%', 'Feridos', 'Quantos feridos a mais voltam depois de uma vitória.'), conta('exercito', o.esquadroes || String(N.vagas[q.nivel - 1]), 'Esquadrões', 'Quantos tipos de tropa cabem no exército dele. Cresce com o nível, até nove.')),
          UI.abas([{ v: 'habilidades', t: 'Habilidades', icone: 'combate' }, { v: 'talentos', t: `Talentos${q.fila.length ? ` (${q.fila.length})` : ''}`, icone: 'medalha' }, { v: 'carreira', t: 'Carreira', icone: 'nivel' }], aba, v => { aba = v; pinta(); }, 'Ficha do comandante'),
          aba === 'talentos' ? talentos() : aba === 'carreira' ? carreira() : habilidades()));
      if (y) y.scrollTop = rol;
    }
    pinta(); abrir({ titulo: g.nome, icone: 'general', cls: 'largo cmd-p', corpo });
  };
})();
