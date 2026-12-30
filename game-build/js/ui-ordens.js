/* Ordens no mapa. Dar uma ordem é de graça e se desfaz: só "Encerrar o mês" (js/principal.js) passa o tempo.
     focar(i)       troca o exército em foco: anel, cartão, alcance, risco e plaqueta falam sempre do mesmo
     rascunhar(no)  mostra a rota e a plaqueta, sem ordenar nada
     confirmar()    o rascunho vira ordem
   Moram no exército salvo: rota (do motor), acampado, encontra (persegue o outro exército) e cava. Rascunho, foco e desfazer são só da tela. */
(function () {
  'use strict';
  const { h, ic, plural, botao, dicaHTML } = UI, D = DADOS, C = CAMPANHA; let rasc = null, arr = null, desfazer1 = null, placa = null, ultimaTecla = [0, 0];
  const est = () => JOGO.estado, nome1 = i => D.GENERAIS[est().exercitos[i].general].nome.split(' ')[0], em = () => MAPA.exercito, de = i => est().exercitos[i], gen = i => est().generais[de(i).general];
  const artigo = no => ({ 'o ': 'ao ', 'a ': 'à ', 'os ': 'aos ', 'as ': 'às ' }[D.NOS[no].artigo] || 'a ') + D.NOS[no].nome;

  /* ---------- O que cada exército está fazendo ---------- */
  const comLuta = no => { const c = est(); return (c.nos[no].dono === 1 && c.nos[no].tropa.length > 0) || c.incursoes.some(x => x.no === no && x.esq.length); };
  const emLuta = i => est().batalhas.some(b => b.ex === i);
  const ocioso = i => { const x = de(i); return !emLuta(i) && !x.rota.length && !x.acampado && !x.cava && x.encontra === undefined && !x.parado && !gen(i).ferido && x.esq.length > 0; };
  const ociosos = () => est().exercitos.map((_, i) => i).filter(ocioso);
  const cavando = () => est().exercitos.some(x => x.cava);
  const juntos = () => est().exercitos.length > 1 && de(0).no === de(1).no;
  /* Por que não dá para ir até lá. General ferido ou coluna parada podem receber a ordem: saem quando puderem */
  function motivo(i, no) {
    const c = est(), x = de(i); if (emLuta(i)) return 'A batalha vem primeiro.'; if (x.no === no) return null; if (!x.esq.length) return 'O exército não tem tropas.';
    if (C.rotaAte(c, x, no)) return null; return C.motivoMarchar(c, x, no) || 'Nenhuma estrada livre até aqui.';
  }
  const mesesAte = (i, no) => { const n = C.diasPara(est(), de(i), no); return n === null ? null : n + gen(i).ferido; };

  /* ---------- Dar, trocar e desfazer ---------- */
  const guarda = i => { const x = de(i); return { i, estado: est(), rota: x.rota.slice(), acampado: !!x.acampado, encontra: x.encontra, cava: !!x.cava }; };
  function limpa(x) { x.rota = []; delete x.acampado; delete x.encontra; delete x.cava; }
  function feito(antes, texto, icone, som) {
    desfazer1 = antes; rasc = null; if (som) SOM.tocar(som, 0.35); JOGO.ordenou(); JOGO.salvar(); MAPA.pintarHud(); MAPA.pintarNos(); MAPA.pintarFichas(); UI.aviso(texto, icone, '', { rotulo: 'Desfazer', tempo: 4000, acao: desfazer }); GUIA.atualizar(); return true;
  }
  function recusa(texto) { SOM.tocar('erro-golpe', 0.4); UI.aviso(texto, 'portao', 'mau'); return false; }
  /* A ordem de marchar. Devolve false se não dá, e a plaqueta ou o aviso diz por quê */
  function ordenar(i, no) {
    const c = est(), x = de(i), m = motivo(i, no); if (m) return recusa(m); if (x.no === no) return acampar(i, true); const antes = guarda(i), rota = C.rotaAte(c, x, no); limpa(x); if (!C.definirRota(c, i, no)) x.rota = rota;
    const n = mesesAte(i, no); return feito(antes, `${nome1(i)} vai ${artigo(no)}: ${C.meses(n)}.`, comLuta(no) ? 'combate' : 'bota', 'cavalo-galope');
  }
  function cancelar(i) { i = i === undefined ? em() : i; const x = de(i); if (!x.rota.length && !x.acampado && !x.cava && x.encontra === undefined) return recusa(`${nome1(i)} não tem ordem para cancelar.`); const antes = guarda(i); limpa(x); return feito(antes, `Ordem de ${nome1(i)} cancelada.`, 'cancelar', 'selecionar'); }
  function acampar(i, liga) { i = i === undefined ? em() : i; const x = de(i), v = liga === undefined ? !x.acampado : liga, antes = guarda(i); limpa(x); if (v) x.acampado = true; return feito(antes, v ? `${nome1(i)} acampa e espera. O jogo não pergunta mais por ele.` : `${nome1(i)} levanta acampamento.`, 'esperar', 'selecionar'); }
  function encontrar(i) {
    const o = i ? 0 : 1; if (est().exercitos.length < 2) return recusa('Só há um exército em campo.'); if (juntos()) return trocar(); if (de(o).encontra === i) { const antes = guarda(i), x = de(i); limpa(x); x.acampado = true; return feito(antes, `${nome1(o)} já está a caminho. ${nome1(i)} acampa e espera.`, 'esperar', 'selecionar'); } /* os dois indo só trocariam de lugar */ const m = motivo(i, de(o).no); if (m) return recusa(m); const antes = guarda(i), x = de(i), n = mesesAte(i, de(o).no); limpa(x); x.encontra = o; x.rota = C.rotaAte(est(), x, de(o).no); return feito(antes, `${nome1(i)} vai ao encontro de ${nome1(o)}: ${C.meses(n)}.`, 'exercito', 'cavalo-galope');
  }
  function cavar() { const c = est(), i = c.exercitos.findIndex(x => x.no === D.MECANICA.cerco.deOnde && x.esq.length); if (cavando()) { const j = c.exercitos.findIndex(x => x.cava), antes = guarda(j); limpa(de(j)); return feito(antes, 'As pás voltam para a carroça.', 'cancelar'); } const m = C.motivoCavar(c); if (m || i < 0) return recusa(m || 'Ninguém aqui para cavar.'); const antes = guarda(i); limpa(de(i)); de(i).cava = true; return feito(antes, `${nome1(i)} cava até segunda ordem. Uma vala por mês.`, 'oficina', 'pedra-arremesso'); }
  function desfazer() {
    const d = desfazer1; desfazer1 = null; if (!d || d.estado !== est()) return recusa('Não há ordem para desfazer.'); const x = de(d.i); limpa(x); x.rota = d.rota.length && C.viz(est(), x.no).includes(d.rota[0]) ? d.rota : []; for (const k of ['acampado', 'cava']) if (d[k]) x[k] = true; if (d.encontra !== undefined) x.encontra = d.encontra;
    rasc = null; JOGO.salvar(); SOM.tocar('selecionar', 0.5); document.querySelectorAll('.aviso.com-acao').forEach(e => e.remove()); MAPA.atualizar(); return true;
  }
  /* No começo de cada mês: quem persegue refaz o caminho; quem perdeu a estrada para no último lugar seguro */
  function antesDoMes() {
    const c = est(); desfazer1 = null; c.exercitos.forEach((x, i) => {
      if (x.encontra !== undefined) { const o = c.exercitos[x.encontra]; if (!o || o.no === x.no) { delete x.encontra; x.rota = []; } else { const r = C.rotaAte(c, x, o.no); if (r) x.rota = r; else { delete x.encontra; x.rota = []; UI.aviso(`${nome1(i)} perdeu o caminho até ${nome1(i ? 0 : 1)}.`, 'medo', 'mau'); } } }
      else if (x.rota.length) { const f = x.rota[x.rota.length - 1], r = C.rotaAte(c, x, f); if (r) { if (!x.rota.every((n, k) => (k === x.rota.length - 1 || c.nos[n].dono === 0) && C.viz(c, k ? x.rota[k - 1] : x.no).includes(n))) x.rota = r; } else { x.rota = []; UI.aviso(`O caminho de ${nome1(i)} fechou. Ele para onde está.`, 'medo', 'mau'); } }
      if (x.cava && C.motivoCavar(c)) delete x.cava;
    });
  }
  /* Depois do mês: juntou, o encontro acabou */
  function depoisDoMes() { est().exercitos.forEach((x, i) => { if (x.encontra !== undefined && juntos()) { delete x.encontra; x.rota = []; UI.aviso(`${nome1(i)} encontrou ${nome1(i ? 0 : 1)}.`, 'exercito', 'bom', { rotulo: 'Trocar tropas', tempo: 7000, acao: trocar }); } }); }

  /* ---------- Foco e rascunho ---------- */
  function focar(i, o) {
    if (!est().exercitos[i]) return; o = o || {}; const ja = i === em(); if (ja && o.toque && !largo()) MAPA.centrar(de(i).no); MAPA.exercito = i; if (!o.mudo) SOM.tocar('selecionar', 0.5);
    if (rasc && !ja) rasc = null; MAPA.pintarHud(); MAPA.pintarNos(); MAPA.pintarFichas(); if (!ja && MAPA.foraDoMeio(de(i).no, 1)) MAPA.centrar(de(i).no);
  }
  function rascunhar(no, solto) { // solto: só a plaqueta, sem abrir a ficha do lugar (arrasto)
    const i = em(), x = de(i), m = motivo(i, no); rasc = { no, motivo: m, rota: m || x.no === no ? null : C.rotaAte(est(), x, no), aqui: x.no === no, ja: x.rota.length > 0 && x.rota[x.rota.length - 1] === no && !solto }; if (rasc.ja) rasc.rota = null; MAPA.pintarRotas(); MAPA.pintarAvancos(); pintar();
  }
  function confirmar() { if (!rasc || rasc.motivo || rasc.aqui || rasc.ja) return false; const no = rasc.no; return ordenar(em(), no); }
  /* Clique num lugar que já está em rascunho confirma. Devolve true se resolveu o clique */
  function tocou(no) { if (arr) return true; return !!(rasc && rasc.no === no && rasc.rota && confirmar()); }
  const largar = () => { if (!rasc) return; rasc = null; if (MAPA.ativo) { MAPA.pintarRotas(); MAPA.pintarAvancos(); } pintar(); };
  function proximo() { const l = ociosos(), i = l.find(k => k > em()) !== undefined ? l.find(k => k > em()) : l[0]; if (i === undefined) return UI.aviso('Todos têm ordens.', 'confirmar'); focar(i); pulsar(i); }
  function pulsar(i) { const e = document.querySelector(`.ex-card[data-ex="${i}"]`); if (!e) return; e.classList.remove('pulsa'); void e.offsetWidth; e.classList.add('pulsa'); }
  const trocar = () => TELAS.exercitos(true);

  /* ---------- Cartão do exército: o que ele faz agora, e o X que cancela ---------- */
  function situacao(i) {
    const c = est(), x = de(i), g = gen(i), f = x.rota[x.rota.length - 1], X = x.rota.length || x.cava || x.acampado || x.encontra !== undefined;
    const t = emLuta(i) ? `Às portas ${D.NOS[x.no].artigo.trim() ? `d${D.NOS[x.no].artigo.trim()}` : 'de'} ${D.NOS[x.no].nome}` : x.encontra !== undefined ? `Vai ao encontro de ${nome1(i ? 0 : 1)}: ${C.meses(C.diasRota(c, x) + g.ferido)}` : f !== undefined ? `${comLuta(f) ? 'Vai atacar' : 'Vai'} ${comLuta(f) ? D.NOS[f].artigo + D.NOS[f].nome : artigo(f)}: ${C.meses(C.diasRota(c, x) + g.ferido)}` : g.ferido ? `Ferido: ${C.meses(g.ferido)}` : x.parado ? `Parado: ${C.meses(x.parado)}` : x.cava ? 'Cava valas' : x.acampado ? `Acampado em ${D.NOS[x.no].nome}` : `Sem ordens, em ${D.NOS[x.no].nome}`;
    return h('div', { class: `st ${ocioso(i) ? 'ocioso' : ''}` }, h('span', {}, t), X ? botao({ id: `cancela-${i}`, icone: 'cancelar', cls: 'redondo mini-t xis', rotulo: x.acampado ? 'Levantar acampamento' : 'Cancelar a ordem', dica: 'Atalho: Backspace', acao: () => { if (i !== em()) focar(i, { mudo: true }); cancelar(i); } }) : null);
  }
  const motivoTrocar = i => { const c = est(); return juntos() || C.temRecruta(c, de(i).no) ? null : c.exercitos.length > 1 ? `Só dá para trocar tropa com o outro exército no mesmo lugar, ou num forte. ${nome1(i)} está em ${D.NOS[de(i).no].nome}.` : D.txt('soNosFortes'); };
  function acoesDoCartao(i) {
    if (i !== em()) return null; const c = est(), x = de(i), o = i ? 0 : 1, sim = C.temRecruta(c, x.no) && c.ouro > 0 ? C.recrutarTudo(c, i, true) : {}, n = Object.values(sim).reduce((a, b) => a + b, 0);
    return h('div', { class: 'ex-acoes' },
      n ? botao({ id: 'reforcar', icone: 'recrutas', cls: 'redondo mini-t', rotulo: `Reforçar com ${plural(n, 'recruta', 'recrutas')}`, dica: dicaHTML('', 'Recruta para este exército, do mais valioso ao mais simples:', Object.entries(sim).map(([k, q]) => [D.UNIDADES[k].nome, q])), acao: () => { const r = C.recrutarTudo(c, i), q = Object.values(r).reduce((a, b) => a + b, 0); SOM.tocar('ouro', 0.7); UI.aviso(`${plural(q, 'recruta se junta', 'recrutas se juntam')} a ${nome1(i)}.`, 'recrutas', 'bom'); JOGO.mudou(); GUIA.atualizar(); } }) : null,
      botao({ id: 'trocar', icone: 'exercito', cls: 'redondo mini-t', rotulo: juntos() ? `Trocar tropas com ${nome1(o)}` : 'Trocar tropas', dica: 'Atalho: G', motivo: motivoTrocar(i), acao: trocar }),
      c.exercitos.length > 1 && !juntos() ? botao({ id: 'encontrar', icone: 'bandeira', cls: 'redondo mini-t', rotulo: `Ir ao encontro de ${nome1(o)}`, dica: 'Segue o outro exército até os dois chegarem ao mesmo lugar. Também com o botão direito nele.', motivo: motivo(i, de(o).no), acao: () => encontrar(i) }) : null,
      botao({ id: 'acampar', icone: 'esperar', cls: `redondo mini-t ${x.acampado ? 'sel' : ''}`, rotulo: x.acampado ? 'Levantar acampamento' : 'Acampar', dica: 'Fica onde está, e o jogo deixa de perguntar por ele todo mês. Atalho: F', acao: () => acampar(i) }));
  }

  /* ---------- A plaqueta: presa ao lugar no computador, folha baixa no telefone ---------- */
  const largo = () => { const r = MAPA.partes().raiz; return !r || getComputedStyle(r).getPropertyValue('--trilhos').trim() !== '0'; };
  function pintar() {
    const raiz = MAPA.partes().raiz; if (!raiz || !raiz.isConnected) return; const c = est(), i = em(), x = de(i); if (!placa || !raiz.contains(placa)) { placa = h('div', { class: 'ordem k-painel', role: 'group', 'aria-label': 'Ordem' }); raiz.append(placa); }
    const tel = !largo(), baixo = !tel && innerHeight <= 520, ver = !!rasc && (!rasc.aqui || tel); placa.classList.toggle('ver', ver || tel || baixo); placa.classList.toggle('barra-ex', baixo && !ver); if (raiz.classList.contains('tem-ordem') !== ver && tel) requestAnimationFrame(MAPA.ajustar); raiz.classList.toggle('tem-ordem', ver); placa.dataset.no = ver ? rasc.no : ''; placa.classList.toggle('perigo', ver && comLuta(rasc.no) && !rasc.motivo);
    const eu = h('span', { class: 'or-eu', style: { '--cor': D.GENERAIS[x.general].cor } }, UI.moldura(UI.retratoGeneral(x.general), 'mini', null, nome1(i)));
    if (!ver) { placa.style.translate = ''; placa.replaceChildren(...(tel || baixo ? [eu, h('div', { class: 'or-t' }, h('b', {}, nome1(i)), situacao(i)), acoesDoCartao(i)] : [])); return; }
    const n = D.NOS[rasc.no], luta = comLuta(rasc.no), t = rasc.rota || rasc.ja ? mesesAte(i, rasc.no) : 0, v = C.visao(c, rasc.no), vazio = c.nos[rasc.no].dono === 1 && !luta; let risco = null;
    if (luta && !rasc.motivo && v && c.nos[rasc.no].dono === 1) { const f = MAPA.forca(BATALHA.simular(C.cfgHipotetica(c, i, rasc.no), 12)); risco = h('em', { class: 'or-r ' + f[1] }, f[0]); }
    const linha = rasc.motivo ? h('p', { class: 'or-m' }, rasc.motivo) : rasc.aqui ? h('p', { class: 'or-m' }, `${nome1(i)} está aqui.`) : h('p', {}, h('b', {}, `${nome1(i)}, ${C.meses(t)}`), gen(i).ferido ? h('small', {}, `Sai em ${C.meses(gen(i).ferido)}`) : x.parado ? h('small', {}, `Sai em ${C.meses(x.parado)}`) : null, risco);
    const fecha = botao({ id: 'larga', icone: 'cancelar', cls: 'redondo mini-t xis', rotulo: 'Fechar', dica: 'Atalho: Esc', acao: () => MAPA.selecionar(null) });
    const b = rasc.ja ? botao({ id: 'desmarchar', texto: 'Cancelar a ordem', acao: () => { cancelar(i); rascunhar(rasc ? rasc.no : +placa.dataset.no); } }) : rasc.rota ? botao({ id: 'marchar', icone: luta ? 'combate' : 'bota', texto: luta ? 'Atacar' : vazio ? 'Retomar' : 'Marchar', cls: 'forte', dica: 'Só dá a ordem: nada anda até você encerrar o mês. Também com outro clique no lugar, com o botão direito ou arrastando o exército.', dicaTitulo: luta ? 'Ordem de ataque' : 'Ordem de marcha', som: 'selecionar', acao: confirmar }) : null;
    placa.replaceChildren(...[eu, h('div', { class: 'or-t' }, tel ? h('b', { class: 'or-n' }, n.nome) : null, linha), b, tel ? botao({ id: 'ver-lugar', icone: 'informacao', cls: 'redondo mini-t', rotulo: `Ver ${n.nome}`, acao: () => raiz.classList.toggle('ficha-aberta') }) : null, fecha].filter(Boolean)); seguirCamera(); requestAnimationFrame(seguirCamera);
  }
  /* A plaqueta fica embaixo do nome do lugar, ou em cima dele se não couber */
  function seguirCamera() {
    if (!placa || !placa.isConnected || !rasc || !placa.classList.contains('ver') || !largo()) { if (placa) placa.style.translate = ''; return; } const cam = MAPA.camera, p = MAPA.P(rasc.no), f = MAPA.livre(), w = placa.offsetWidth, a = placa.offsetHeight, inv = Math.min(2.4, Math.pow(1 / cam.z, 0.86)) * cam.z, x = cam.x + p.x * cam.z, y = cam.y + (p.y + D.NOS[rasc.no].rotulo) * cam.z, baixo = y + 40 * inv, cima = y - 92 * inv - a;
    let px = Math.max(f.l + 6, Math.min(f.r - w - 6, x - w / 2)), py = baixo + a + 6 < f.b ? baixo : Math.max(f.t + 6, cima); const z = MAPA.partes().raiz.querySelector('.zoom'); // os botões de aproximar ficam livres: a plaqueta vai para o lado ou, sem espaço, para cima deles
    if (z && z.offsetWidth && px + w > z.offsetLeft - 4 && px < z.offsetLeft + z.offsetWidth + 4 && py + a > z.offsetTop - 4 && py < z.offsetTop + z.offsetHeight + 4) { if (z.offsetLeft - w - 8 > f.l) px = z.offsetLeft - w - 8; else py = z.offsetTop - a - 8; } placa.style.translate = `${Math.round(px)}px ${Math.round(py)}px`;
  }

  /* ---------- Arrastar o exército até o lugar ---------- */
  const alvoEm = (x, y) => { const e = document.elementFromPoint(x, y), f = e && e.closest('.ficha[data-ex]'), n = e && e.closest('.no'); if (f && +f.dataset.ex !== arr.i) return { ex: +f.dataset.ex }; return n ? { no: +n.dataset.no } : null; };
  function pegavel(el, i) {
    let clique = true; el.addEventListener('click', e => { e.stopPropagation(); if (clique) focar(i, { toque: true }); clique = true; });
    el.addEventListener('pointerdown', e => {
      if (e.button || emLuta(i)) return; e.stopPropagation(); clique = true; arr = { i, id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, el, vivo: false };
      const anda = q => {
        if (!arr || q.pointerId !== arr.id) return; arr.x = q.clientX; arr.y = q.clientY; if (!arr.vivo) { if (Math.hypot(arr.x - arr.x0, arr.y - arr.y0) < 10) return; arr.vivo = true; clique = false; UI.esconderDica(); focar(i, { mudo: true }); MAPA.partes().raiz.classList.add('arrastando'); el.classList.add('pega'); }
        sombra();
      }, solta = q => {
        if (!arr || q.pointerId !== arr.id) return; removeEventListener('pointermove', anda); removeEventListener('pointerup', solta); removeEventListener('pointercancel', solta); const a = arr, al = a.vivo && q.type === 'pointerup' ? alvoEm(a.x, a.y) : null; arr = null; if (!a.vivo) return;
        MAPA.partes().raiz.classList.remove('arrastando'); el.classList.remove('pega'); el.style.removeProperty('--ax'); el.style.removeProperty('--ay'); rasc = null; if (al && al.ex !== undefined) encontrar(i); else if (al && al.no !== de(i).no) { if (!ordenar(i, al.no)) { MAPA.pintarRotas(); pintar(); } } else { MAPA.pintarRotas(); MAPA.pintarAvancos(); pintar(); }
      };
      addEventListener('pointermove', anda); addEventListener('pointerup', solta); addEventListener('pointercancel', solta);
    });
  }
  /* A peça segue o dedo, e a rota se desenha até o lugar debaixo dele */
  function sombra() {
    const z = MAPA.camera.z, r = MAPA.partes().janela.getBoundingClientRect(), f = MAPA.partes().fichas['ex' + arr.i]; if (!f) return; arr.el.style.setProperty('--ax', (arr.x - r.left - MAPA.camera.x) / z - f.x + 'px'); arr.el.style.setProperty('--ay', (arr.y - r.top - MAPA.camera.y) / z - f.y + 'px');
    const al = alvoEm(arr.x, arr.y), no = al ? (al.no !== undefined ? al.no : de(al.ex).no) : null; if (no === (rasc ? rasc.no : null)) return; if (no === null || no === de(arr.i).no) { rasc = null; MAPA.pintarRotas(); pintar(); } else rascunhar(no, true);
  }
  let antes = 0;
  function quadro(t) { // perto da borda, o mapa rola
    const dt = Math.min(50, t - antes); antes = t; if (!arr || !arr.vivo) return; const f = MAPA.livre(), v = 0.4 * dt, dx = arr.x < f.l + 48 ? v : arr.x > f.r - 48 ? -v : 0, dy = arr.y < f.t + 48 ? v : arr.y > f.b - 48 ? -v : 0; if (dx || dy) { MAPA.mover(dx, dy); sombra(); }
  }
  /* Botão direito: num lugar, ordem direta; no próprio exército em foco, cancela; no outro, vai ao encontro */
  function direito(que, k) { UI.esconderDica(); if (que === 'no') { if (k === de(em()).no) return; ordenar(em(), k); return; } if (k === em()) cancelar(k); else encontrar(em()); }

  /* ---------- Teclas do mapa. Devolve true se a tecla era daqui ---------- */
  function tecla(t) {
    if (t === '1' || t === '2') { const i = +t - 1, agora = performance.now(); if (!est().exercitos[i]) return true; if (ultimaTecla[0] === i && agora - ultimaTecla[1] < 400) MAPA.centrar(de(i).no); else focar(i); ultimaTecla = [i, agora]; return true; }
    if (t === 'enter') { if (rasc && rasc.rota) { confirmar(); return true; } return false; }
    if (t === 'escape') { if (rasc && !rasc.aqui) { const s = MAPA.selecionado; largar(); if (s !== null) MAPA.selecionar(null); return true; } if (MAPA.selecionado !== null) { MAPA.selecionar(null); return true; } return false; }
    const m = { n: proximo, backspace: () => cancelar(), z: desfazer, f: () => acampar(), g: () => { const m = motivoTrocar(em()); if (m) recusa(m); else trocar(); } }[t]; if (!m) return false; m(); return true;
  }
  window.ORDENS = { focar, rascunhar, confirmar, tocou, largar, ordenar, cancelar, acampar, encontrar, cavar, cavando, desfazer, ociosos, proximo, pulsar, situacao, acoesDoCartao, motivoTrocar, pintar, pegavel, direito, quadro, seguirCamera, tecla, antesDoMes, depoisDoMes, arrastando: () => !!arr, rascunho: () => rasc, temRascunho: () => !!(rasc && rasc.rota), zerar: () => { rasc = arr = placa = null; } };
})();
