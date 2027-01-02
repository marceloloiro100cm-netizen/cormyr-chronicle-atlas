/* Base da interface: elementos, ícones, dicas, painéis, avisos, sprites. */
(function () {
  'use strict';
  const A = window.ASSETS, dicas = new WeakMap();
  const pref = { musica: 0.45, efeitos: 0.7, velocidade: 1, reduzido: null, dicasMapa: true };

  /* ---------- Elementos ---------- */
  function h(tag, at, ...filhos) {
    const e = document.createElement(tag); at = at || {};
    for (const k in at) {
      const v = at[k]; if (v === undefined || v === null || v === false) continue;
      if (k === 'class') e.className = v; else if (k === 'html') e.innerHTML = v; else if (k === 'dica') dica(e, v);
      else if (k === 'style' && typeof v === 'object') { for (const p in v) if (p.startsWith('--')) e.style.setProperty(p, v[p]); else e.style[p] = v[p]; }
      else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v === true ? '' : v);
    }
    const poe = f => { if (f === null || f === undefined || f === false) return; if (Array.isArray(f)) f.forEach(poe); else e.append(f.nodeType ? f : typeof f === 'string' && f.startsWith('<svg') ? frag(f) : document.createTextNode(f)); };
    filhos.forEach(poe); return e;
  }
  const frag = html => { const t = document.createElement('template'); t.innerHTML = html; return t.content; };
  const ic = (n, cls) => `<svg class="k-ic ${cls || ''}" aria-hidden="true"><use href="#i-${n}"></use></svg>`;
  const num = n => Math.round(n).toLocaleString('pt-BR');
  const sinal = n => (n > 0 ? '+' : n < 0 ? '−' : '') + num(Math.abs(n));
  const plural = (n, s, p) => `${num(n)} ${n === 1 ? s : p}`;
  const espera = ms => new Promise(r => setTimeout(r, ms));
  const reduzido = () => pref.reduzido === null ? matchMedia('(prefers-reduced-motion: reduce)').matches : pref.reduzido;

  /* ---------- Dicas ---------- */
  const caixa = h('div', { id: 'dica', class: 'k-dica', role: 'tooltip' }); let alvoDica = null, toque = false, tempo = 0, quieto = false, px0 = -1, py0 = -1;
  function dica(e, c) { e.setAttribute('data-dica', ''); dicas.set(e, c); return e; }
  function mostrarDica(e, x, y) {
    let c = dicas.get(e); if (typeof c === 'function') c = c(); if (!c) return esconderDica();
    alvoDica = e; caixa.innerHTML = c; caixa.classList.add('ver'); posicionarDica(caixa, e, x, y);
  }
  function posicionarDica(cx, e) {
    const r = e.getBoundingClientRect ? e.getBoundingClientRect() : e, w = cx.offsetWidth, a = cx.offsetHeight, W = innerWidth, H = innerHeight;
    // quatro lugares possíveis; fica o que menos cobre o alvo e os botões principais
    const pren = (v, m) => Math.max(6, Math.min(m - 6, v)), meioX = r.left + r.width / 2 - w / 2, meioY = r.top + r.height / 2 - a / 2, raizBt = topo() ? topo().veu : document, fortes = [...raizBt.querySelectorAll('.k-botao.primario')].filter(b => b !== e && !(e.contains && e.contains(b))).map(b => b.getBoundingClientRect());
    const cobre = (p, q) => Math.max(0, Math.min(p.x + w, q.right) - Math.max(p.x, q.left)) * Math.max(0, Math.min(p.y + a, q.bottom) - Math.max(p.y, q.top));
    const op = [[meioX, r.top - a - 10], [meioX, r.bottom + 10], [r.right + 10, meioY], [r.left - 10 - w, meioY]].map(([x, y], i) => { const p = { x: pren(x, W - w), y: pren(y, H - a) }; p.nota = cobre(p, r) * 4 + fortes.reduce((t, f) => t + cobre(p, f), 0) * 6 + i; return p; }).sort((p, q) => p.nota - q.nota)[0];
    const fx = op.x, y = op.y; cx.style.left = fx + 'px'; cx.style.top = y + 'px'; const acima = y + a <= r.top; cx.classList.toggle('seta', acima); if (acima) cx.style.setProperty('--seta', Math.max(26, Math.min(w - 26, r.left + r.width / 2 - fx)) + 'px');
  }
  function esconderDica() { alvoDica = null; caixa.classList.remove('ver'); }
  document.addEventListener('pointerdown', ev => {
    toque = ev.pointerType !== 'mouse'; const e = ev.target.closest && ev.target.closest('[data-dica]'); clearTimeout(tempo);
    if (!toque) return esconderDica(); if (!e) return esconderDica();
    const passivo = !e.matches('button:not(.k-recurso),a,[role=button]') || e.getAttribute('aria-disabled') === 'true';
    if (passivo) { if (alvoDica === e) esconderDica(); else mostrarDica(e); } else { esconderDica(); tempo = setTimeout(() => mostrarDica(e), 420); }
  }, true);
  document.addEventListener('pointerup', () => clearTimeout(tempo), true);
  document.addEventListener('scroll', esconderDica, true);
  const calar = () => { quieto = true; esconderDica(); };
  document.addEventListener('pointermove', ev => { if (ev.clientX === px0 && ev.clientY === py0) return; const parado = quieto && px0 >= 0; px0 = ev.clientX; py0 = ev.clientY; quieto = false; if (parado && ev.pointerType === 'mouse') { const e = ev.target.closest && ev.target.closest('[data-dica]'); if (e && e !== alvoDica) mostrarDica(e); } }, true);
  document.addEventListener('pointerover', ev => { if (ev.pointerType !== 'mouse' || quieto || (ev.clientX === px0 && ev.clientY === py0)) return; /* a tela mudou sob o ponteiro parado: sem dica */ const e = ev.target.closest && ev.target.closest('[data-dica]'); if (e === alvoDica) return; if (e) mostrarDica(e); else esconderDica(); });
  document.addEventListener('focusin', ev => { if (toque || !ev.target.matches || !ev.target.matches(':focus-visible')) return; const e = ev.target.closest('[data-dica]'); if (e) mostrarDica(e); });
  document.addEventListener('focusout', () => { if (!toque) esconderDica(); });
  setInterval(() => { if (alvoDica && !alvoDica.isConnected) esconderDica(); }, 300);
  const dicaHTML = (titulo, texto, linhas, nota) => `${titulo ? `<b class="k-titulo">${titulo}</b>` : ''}${texto ? `<p>${texto}</p>` : ''}${linhas && linhas.length ? `<table>${linhas.map(l => `<tr><td>${l[0]}</td><td>${l[1]}</td></tr>`).join('')}</table>` : ''}${nota ? `<p class="k-nota">${nota}</p>` : ''}`;

  /* ---------- Botão: se há motivo, fica apagado e explica por quê ---------- */
  const DO_KIT = { forte: 'primario', redondo: 'icone', sel: '' }, traduz = c => (c || '').split(/\s+/).map(k => k in DO_KIT ? DO_KIT[k] : k).join(' ').trim();
  function botao(o) {
    const b = h('button', { type: 'button', class: `k-botao ${traduz(o.cls)}`, 'aria-pressed': /(^| )sel( |$)/.test(o.cls || '') ? 'true' : null, 'aria-label': o.rotulo || null, 'data-id': o.id || null }, o.icone ? ic(o.icone) : null, o.texto ? h('span', { class: 'bt-t' }, o.texto) : null, o.extra || null);
    if (o.motivo) { b.setAttribute('aria-disabled', 'true'); dica(b, dicaHTML(o.dicaTitulo || o.texto || o.rotulo, o.dica, null, o.motivo)); }
    else if (o.dica) dica(b, typeof o.dica === 'function' ? o.dica : dicaHTML(o.dicaTitulo || o.rotulo || '', o.dica));
    b.addEventListener('click', ev => { if (b.getAttribute('aria-disabled') === 'true') { SOM.tocar('erro-golpe', 0.5); if (!toque) mostrarDica(b); return; } SOM.tocar(o.som || 'clique', 0.6); esconderDica(); if (o.acao) o.acao(ev); });
    return b;
  }

  /* Fileira de abas: [{ v, t, dica }], a atual e o que fazer ao trocar */
  function abas(ops, atual, ao, rotulo) {
    return h('div', { class: 'k-abas', role: 'tablist', 'aria-label': rotulo || null }, ops.map(o => { const b = h('button', { type: 'button', role: 'tab', class: 'k-aba', 'aria-selected': String(o.v === atual), 'data-v': o.v, onclick: () => { SOM.tocar('clique', 0.5); ao(o.v); } }, o.icone ? ic(o.icone) : null, o.t); if (o.dica) dica(b, o.dica); return b; }));
  }
  /* Barra de medida: vida, vigor, obra */
  const barra = (v, max, cls, texto) => h('span', { class: `k-barra ${cls || ''}`, role: 'meter', 'aria-valuemin': 0, 'aria-valuemax': max, 'aria-valuenow': Math.round(v), style: { '--v': Math.max(0, Math.min(1, v / Math.max(1, max))) } }, h('i', {}), texto === false ? null : h('span', {}, texto || `${num(v)} / ${num(max)}`));
  const custo = (icone, t, cls) => h('span', { class: `k-custo ${cls || ''}` }, ic(icone), typeof t === 'number' ? num(t) : t);
  const moldura = (src, cls, t, alt) => h('span', { class: `k-retrato ${cls || ''}`, style: t ? { '--t': t + 'px' } : {} }, src ? h('img', { src, alt: alt || '', draggable: 'false' }) : ic('estandarte')); // sem pintura, vale o ícone

  /* ---------- Painéis: noite (sobre o mapa), papel, cartao (o que se lê) e cena ---------- */
  /* Trava: o segundo toque de um clique duplo, ou um Enter a mais, não pode valer na tela que acabou de aparecer nem no mapa que acabou de voltar */
  const TRAVA = 350; let mudouEm = -1e4; const cedo = () => performance.now() - mudouEm < TRAVA, marcarTroca = () => { mudouEm = performance.now(); };
  addEventListener('click', e => { if (e.isTrusted && cedo() && e.target.closest && e.target.closest('.veu, .k-hud, .atalhos, .avancos, .no-acoes')) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  const pilha = [], MOLDURAS = { noite: 'k-painel', papel: 'k-painel papel', cartao: 'k-cartao', ginkgo: 'k-cartao ginkgo', cena: 'k-cena', nua: 'nua' };
  function abrir(o) {
    const fechar = () => { const i = pilha.indexOf(p); if (i < 0) return; pilha.splice(i, 1); marcarTroca(); v.classList.remove('ver'); v.inert = true; prender(); calar(); setTimeout(() => v.remove(), reduzido() ? 0 : 220); if (o.aoFechar) o.aoFechar(); const q = pilha[pilha.length - 1]; if (q) q.foco(); else setTimeout(() => { if (!pilha.length && livre) { const f = livre; livre = null; f(); } }, 0); };
    const cx = h('div', { class: `painel ${MOLDURAS[o.moldura || 'noite']} ${o.cls || ''} ${o.pe ? 'com-pe' : ''}`, role: 'dialog', 'aria-modal': 'true', 'aria-label': o.titulo || o.rotulo || 'Painel', tabindex: '-1' });
    if (o.titulo) cx.append(h('header', { class: 'painel-topo' }, h('h2', { class: 'k-titulo' }, o.icone ? ic(o.icone) : null, o.titulo), o.topo || null, o.fixo ? null : botao({ icone: 'cancelar', cls: 'redondo fechar', rotulo: 'Fechar', dica: 'Atalho: Esc', acao: fechar })));
    const corpo = h('div', { class: 'painel-corpo' }); cx.append(corpo); if (o.pe) cx.append(h('footer', { class: /^(cartao|ginkgo)$/.test(o.moldura) ? 'painel-pe k-cartao-rodape' : 'painel-pe' }, o.pe)); corpo.append(...[o.corpo].flat(Infinity).filter(Boolean)); // listas dentro de listas também servem
    const v = h('div', { class: `veu ${o.veu || ''}` }, cx); const nasceu = performance.now(); if (!o.fixo) v.addEventListener('pointerdown', e => { if (e.target === v && performance.now() - nasceu > 400) { e.preventDefault(); fechar(); } });
    document.getElementById('avisos').replaceChildren(); document.querySelectorAll('.falador').forEach(e => e.remove()); document.getElementById('app').append(v); const p = { fechar, el: cx, corpo, veu: v, fixo: !!o.fixo, foco: () => cx.focus({ preventScroll: true }) }; pilha.push(p); marcarTroca(); prender(); calar();
    requestAnimationFrame(() => { v.classList.add('ver'); p.foco(); }); avisarMais(cx, corpo); return p;
  }
  /* Leitura paginada: o texto flui por colunas do tamanho exato da área útil.
     Não mover a janela, não truncar texto e não interferir nas ações fora do leitor. */
  function paginar(rotulo, cls = '') {
    const fluxo = h('div', { class: 'pagina-fluxo' });
    const visor = h('div', { class: 'pagina-visor', 'aria-label': rotulo }, fluxo);
    let pagina = 0, total = 1, pendente = false;
    const anterior = botao({ texto: 'Anterior', cls: 'mini', acao: () => ir(pagina - 1) });
    const seguinte = botao({ texto: 'Próxima', cls: 'mini', acao: () => ir(pagina + 1) });
    const numero = h('span', { class: 'pagina-numero', role: 'status', 'aria-live': 'polite' }, '1 / 1');
    const el = h('div', { class: 'paginador ' + cls }, visor,
      h('nav', { class: 'pagina-nav', 'aria-label': 'Páginas: ' + rotulo }, anterior, numero, seguinte));
    function ir(n) {
      pagina = Math.max(0, Math.min(total - 1, n));
      fluxo.style.transform = 'translateX(' + (-pagina * visor.clientWidth) + 'px)';
      anterior.disabled = pagina === 0;
      seguinte.disabled = pagina === total - 1;
      const t = (pagina + 1) + ' / ' + total;
      if (numero.textContent !== t) numero.textContent = t;
    }
    function medir() {
      pendente = false;
      if (!el.isConnected || !visor.clientWidth || !visor.clientHeight) return;
      total = Math.max(1, Math.ceil((fluxo.scrollWidth - 1) / visor.clientWidth));
      ir(pagina);
    }
    function pedir() {
      if (pendente) return;
      pendente = true; requestAnimationFrame(medir);
    }
    if (window.ResizeObserver) {
      const obs = new ResizeObserver(() => {
        if (!el.isConnected) { obs.disconnect(); return; }
        pedir();
      });
      obs.observe(visor);
    }
    fluxo.addEventListener('load', pedir, true);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(pedir);
    const conteudo = (...nos) => {
      pagina = 0; total = 1; fluxo.replaceChildren(...nos);
      ir(0); pedir();
    };
    return { el, conteudo, medir: pedir };
  }

  /* Quando o painel continua para baixo, uma seta pequena avisa */
  function avisarMais(cx, corpo) {
    const s = h('i', { class: 'k-mais', 'aria-hidden': 'true' }); cx.append(s); let marcado = 0;
    const medir = () => {
      marcado = 0; if (!cx.isConnected) return; const l = [corpo, ...corpo.querySelectorAll('div, ul, ol, section, article')].find(e => e.scrollHeight - e.clientHeight > 16 && /auto|scroll/.test(getComputedStyle(e).overflowY)), falta = l ? l.scrollHeight - l.scrollTop - l.clientHeight : 0; s.classList.toggle('ver', falta > 16); if (!l) return;
      const a = l.getBoundingClientRect(), b = cx.getBoundingClientRect(), k = b.width / cx.offsetWidth || 1; s.style.left = (a.left - b.left) / k + l.clientWidth - 24 + 'px'; s.style.top = (a.bottom - b.top) / k + (l === cx ? l.scrollTop : 0) + 'px';
    }, pedir = () => { if (!marcado) marcado = requestAnimationFrame(medir); };
    corpo.addEventListener('scroll', pedir, { capture: true, passive: true }); cx.addEventListener('click', pedir); if (window.ResizeObserver) { const o = new ResizeObserver(pedir); o.observe(corpo); [...corpo.children].forEach(f => o.observe(f)); } pedir(); setTimeout(pedir, 260);
  }
  /* Faz f assim que o último painel fechar */
  let livre = null; const quandoLivre = f => { livre = f; };
  const topo = () => pilha[pilha.length - 1] || null;
  function prender() { const t = topo(), app = document.getElementById('app'); [...app.children].forEach(f => { f.inert = t ? f !== t.veu : !!f.classList.contains('veu'); }); } // só a janela de cima recebe foco e clique
  const fecharTudo = () => pilha.slice().forEach(p => p.fechar());
  /* Pergunta antes. Com apaga: true, Enter e o botão de destaque voltam, porque a ação não tem volta */
  function confirmar(titulo, texto, sim, acao, apaga) { const p = abrir({ titulo, moldura: 'papel', cls: 'estreito confirma-p', corpo: h('p', { class: 'texto' }, texto), pe: [botao({ id: 'voltar', texto: 'Voltar', cls: apaga ? 'forte' : '', acao: () => p.fechar() }), botao({ id: 'sim', texto: sim, cls: apaga ? '' : 'forte', acao: () => { p.fechar(); acao(); } })] }); return p; }

  /* ---------- Avisos ---------- */
  /* o: { rotulo, acao, tempo }: um botão dentro do aviso */
  function aviso(texto, icone, cls, o) {
    const lugar = document.getElementById('avisos'); const e = h('div', { class: `aviso k-dica ${cls || ''}`, role: 'status' }, ic(icone || 'informacao'), h('span', {}, texto), o && o.acao ? h('button', { type: 'button', class: 'aviso-b', onclick: () => { e.remove(); o.acao(); } }, o.rotulo) : null); if (o && o.acao) { e.classList.add('com-acao'); lugar.querySelectorAll('.com-acao').forEach(x => x.remove()); } lugar.append(e); while (lugar.children.length > 4) lugar.firstChild.remove();
    requestAnimationFrame(() => e.classList.add('ver')); setTimeout(() => { e.classList.remove('ver'); setTimeout(() => e.remove(), 400); }, (o && o.tempo) || 3600);
  }

  /* ---------- Imagens e sprites ---------- */
  const existe = {}, COMUM = { unidades: A.unidades, sprites: A.sprites }, poeArquivos = (l, pasta) => l.forEach(f => { existe[f.replace(/\.\w+$/, '')] = pasta + '/' + f; }); poeArquivos(A.arquivos, 'assets');
  /* A arte da campanha escolhida entra por cima da comum: mesma imagem com o mesmo nome, vale a dela */
  let minhas = []; JOGOS.aoTrocar(() => {
    const E = DADOS.ARTE || {}; minhas.forEach(k => { delete existe[k]; }); poeArquivos(A.arquivos, 'assets'); minhas = (E.arquivos || []).map(f => f.replace(/\.\w+$/, '')); if (E.arquivos) poeArquivos(E.arquivos, E.pasta);
    A.unidades = Object.assign({}, COMUM.unidades, E.unidades); A.sprites = Object.assign({}, COMUM.sprites, E.sprites); simbolosDaCampanha(E.simbolos || '');
  });
  function simbolosDaCampanha(s) { const v = document.getElementById('simbolos-c'); if (v) v.remove(); if (s && document.body) document.body.insertAdjacentHTML('afterbegin', `<svg id="simbolos-c" width="0" height="0" style="position:absolute" aria-hidden="true">${s}</svg>`); }
  /* Caminho da primeira candidata que existe em assets/ ('map/x', 'casas/y'), ou null */
  const arte = l => { for (const n of [].concat(l || [])) if (existe[n]) return existe[n]; return null; };
  const casa = (id, parte) => arte(`casas/${id}-${parte}`) || (parte === 'castelo' ? arte(DADOS.AMBIENTE.cidadela) : null), retratoGeneral = (id, parte) => arte(parte === 'lorde' ? DADOS.GENERAIS[id].retrato : DADOS.GENERAIS[id].rosto);
  /* Fundo da batalha; no inverno, ravina e campo ganham neve */
  const fundoDe = (no, inverno) => { const n = DADOS.NOS[no]; return arte((n.fundo || []).concat(DADOS.REGIOES[n.regiao].fundo).map(f => 'terrain/' + (inverno && /ravinas|campo/.test(f) ? 'batalha-neve' : f))); };
  const folhaDe = t => A.unidades[t].sprite;
  const imgs = {}; const imagem = src => imgs[src] || (imgs[src] = (() => { const i = new Image(); i.src = src; return i; })());
  /* Baixa uma lista de imagens; nunca trava a tela por mais que o limite */
  function precarregar(lista, aoPasso, limite) {
    const l = [...new Set(lista.filter(Boolean))]; let n = 0; const um = src => new Promise(ok => { const i = imagem(src), fim = () => { n++; if (aoPasso) aoPasso(n / l.length); ok(); }; if (i.complete) return fim(); i.addEventListener('load', fim, { once: true }); i.addEventListener('error', fim, { once: true }); });
    return Promise.race([Promise.all(l.map(um)), espera(limite || 15000)]);
  }
  function quadro(ctx, folha, i, x, y, esc, vira, alfa) { // desenha o quadro i com os pés (centro do corpo) em x,y
    const s = A.sprites[folha], im = imagem(s.src); if (!im.complete || !im.naturalWidth) return; const cx = (s.corpo[0] + s.corpo[2]) / 2, py = s.corpo[3];
    ctx.save(); ctx.translate(x, y); if (vira) ctx.scale(-1, 1); if (alfa !== undefined) ctx.globalAlpha *= alfa;
    ctx.drawImage(im, (i % s.cols) * s.w, Math.floor(i / s.cols) * s.h, s.w, s.h, -cx * esc, -py * esc, s.w * esc, s.h * esc); ctx.restore();
  }
  function spriteEl(folha, alt, cls) { // elemento com a animação parada do sprite
    const s = A.sprites[folha], b = s.corpo, bw = b[2] - b[0], bh = b[3] - b[1], k = alt / bh, f = s.anims.idle.frames;
    const e = h('i', { class: `spr ${cls || ''}`, style: { width: bw * k + 'px', height: alt + 'px', backgroundImage: `url(${s.src})`, backgroundSize: `${s.cols * s.w * k}px auto` } });
    const poe = i => { e.style.backgroundPosition = `${-((i % s.cols) * s.w + b[0]) * k}px ${-(Math.floor(i / s.cols) * s.h + b[1]) * k}px`; }; poe(f[0]); e.quadros = f; e.poe = poe; e.ms = s.anims.idle.ms; return e;
  }
  /* Retrato da unidade: pintura, ou o próprio sprite quando não há pintura */
  function retrato(t, cls) {
    const u = DADOS.UNIDADES[t], c = `k-retrato ${/redondo|quadrado/.test(cls || '') ? '' : 'mini'} ${u.lado ? 'horda' : 'aliado'} ${(cls || '').replace('redondo', '')}`, pint = A.unidades[t].retrato; if (pint) return h('span', { class: c }, h('img', { src: arte('portraits/' + pint), alt: u.nome, draggable: 'false' }));
    const s = A.sprites[folhaDe(t)], b = s.corpo, lado = Math.max(b[2] - b[0], b[3] - b[1]), z = 1.12; // recorte em porcentagem: serve a qualquer tamanho
    return h('span', { class: `${c} de-sprite`, role: 'img', 'aria-label': u.nome }, h('i', { style: { backgroundImage: `url(${s.src})`, backgroundSize: `${s.cols * s.w / lado * 100 / z}% auto`, backgroundPosition: '1.5% 4%' } }));
  }
  /* Retrato com a contagem no canto */
  const contado = (t, n, cls) => { const r = retrato(t, cls); if (n !== null && n !== undefined) r.append(h('span', { class: 'k-num' }, typeof n === 'number' ? num(n) : n)); return r; };
  /* Ficha de uma tropa. Se ela nasceu de outra (UNIDADES[id].vemDe), as duas aparecem lado a lado: verde melhorou, vermelho piorou */
  function fichaUnidade(t, extra) {
    const D = DADOS, u = D.UNIDADES[t], v = u.vemDe && D.UNIDADES[u.vemDe], est = window.JOGO && JOGO.estado, virou = est && est.doutrina && est.doutrina[t];
    const lin = [['Ataque', x => x.atq], ['Defesa', x => x.def], ['Dano', x => `${x.min} a ${x.max}`, x => x.min + x.max], ['Vida', x => x.pv], ['Velocidade', x => x.vel], ['Iniciativa', x => x.inic], [u.lado ? 'Ameaça' : u.companhia ? 'Valor' : 'Custo', x => `${x.ouro}${u.lado || u.companhia ? '' : ' de ouro'}`, x => -x.ouro]];
    const cor = f => { const a = f(u), b = f(v); return a === b ? '' : a > b ? 'ganho' : 'perda'; };
    const filhos = Object.keys(D.UNIDADES).filter(k => D.UNIDADES[k].vemDe === t).map(k => D.UNIDADES[k].nome), nota = u.tracos.map(k => `<b>${D.TRACOS[k].nome}.</b> ${D.TRACOS[k].texto}`);
    if (virou && virou !== t) nota.push(`<b>Nesta guerra</b> já são ${D.UNIDADES[virou].nome}.`); else if (filhos.length && !virou) nota.push(`<b>Pode virar</b> ${filhos.join(' ou ')}.`); if (u.companhia) nota.push('<b>Companhia única.</b> Não se recruta. Se todos caírem, não volta.');
    if (!v) return dicaHTML(u.nome, u.papel, lin.map(l => [l[0], l[1](u)]).concat(extra || []), nota.join('<br>'));
    return dicaHTML(u.nome, u.papel, null, '') + `<table class="compara"><tr><th></th><th>${v.nome}</th><th>${u.nome}</th></tr>${lin.map(l => `<tr><td>${l[0]}</td><td>${l[1](v)}</td><td class="${cor(l[2] || l[1])}">${l[1](u)}</td></tr>`).join('')}${(extra || []).map(l => `<tr><td>${l[0]}</td><td></td><td>${l[1]}</td></tr>`).join('')}</table><p class="k-nota">${nota.join('<br>')}</p>`;
  }

  /* ---------- Nome de tropa escrito em qualquer texto abre a ficha ----------
     Vale para tudo o que entra na tela, nas duas campanhas; quem escreve texto não precisa fazer nada. Só com inicial maiúscula, uma vez por trecho.
     Ficam de fora: botões, o que já tem dica própria, chefes (a ficha estragaria a surpresa) e tropas cujo nome é palavra comum (nomeComum). */
  let nomes = null, ache = null;
  function nomesDeTropa() {
    const U = DADOS.UNIDADES; nomes = new Map(); const curto = {}, poe = (n, t) => { if (n && !nomes.has(n)) nomes.set(n, t); };
    for (const t in U) { const u = U[t]; if (u.chefe || u.nomeComum) continue; [u.nome, u.um].concat(u.apelidos || []).forEach(n => poe(n, t)); if (!u.unica) [u.nome, u.um].forEach(n => { const m = /^(\p{Lu}\p{L}{3,}) d[eao]s? /u.exec(n); if (m) (curto[m[1]] = curto[m[1]] || new Set()).add(t); }); }
    for (const n in curto) if (curto[n].size === 1 && !Object.values(U).some(u => u.nome !== n && u.nome.startsWith(n + ' ') && !curto[n].has(Object.keys(U).find(k => U[k] === u)))) poe(n, [...curto[n]][0]); // "Paladinos" basta para "Paladinos de Torm"
    ache = new RegExp(`(?<![\\p{L}])(${[...nomes.keys()].sort((a, b) => b.length - a.length).map(n => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})(?![\\p{L}])`, 'gu');
  }
  // Nomes de campanhas e navegação nunca são nomes de unidades.
  // Dicas explícitas de unidades continuam funcionando onde foram declaradas.
  const FORA = '[data-dica], .k-botao, .k-dica, x-t, .geo, .placa, svg, canvas, script, style, textarea, input, select, h1, h2, h3, .k-num, .sem-ficha, .tela-mundo, .tela-titulo, nav, button, [role="tablist"], [role="tab"]';
  function marcarNomes(raiz) {
    if (!ache) { if (!window.DADOS || !DADOS.UNIDADES) return; nomesDeTropa(); } if (raiz.nodeType === 3 ? !raiz.parentElement : raiz.nodeType !== 1) return;
    const l = []; if (raiz.nodeType === 3) l.push(raiz); else { const w = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT); while (w.nextNode()) l.push(w.currentNode); }
    for (const n of l) {
      const s = n.nodeValue; if (s.length < 4) continue; ache.lastIndex = 0; if (!ache.test(s) || !n.parentElement || n.parentElement.closest(FORA)) continue;
      const cx = document.createElement('x-t'), viu = new Set(); let p = 0, m; ache.lastIndex = 0; // um invólucro só: em linha flexível, o texto continua sendo uma peça
      while ((m = ache.exec(s))) { const t = nomes.get(m[1]); if (viu.has(t)) continue; viu.add(t); cx.append(s.slice(p, m.index)); const e = document.createElement('x-u'); e.textContent = m[1]; e.dataset.tropa = t; dica(e, () => fichaUnidade(t)); cx.append(e); p = m.index + m[1].length; }
      cx.append(s.slice(p)); n.replaceWith(cx);
    }
  }
  function vigiarNomes() { JOGOS.aoTrocar(() => { ache = null; }); const app = document.getElementById('app'); marcarNomes(app); new MutationObserver(l => { for (const r of l) for (const n of r.addedNodes) if (n.isConnected) marcarNomes(n); }).observe(app, { childList: true, subtree: true }); }

  function montar() { document.body.insertAdjacentHTML('afterbegin', `<svg width="0" height="0" style="position:absolute" aria-hidden="true">${A.simbolos}</svg>`); document.body.append(caixa); vigiarNomes(); }
  /* Troca de tela com escurecimento */
  let telaAtual = null;
  function tela(nome, el, aoSair) { const app = document.getElementById('app'); if (telaAtual) { if (telaAtual.sair) telaAtual.sair(); telaAtual.el.remove(); } fecharTudo(); calar(); el.classList.add('tela', `tela-${nome}`); app.prepend(el); telaAtual = { nome, el, sair: aoSair }; prender(); app.dataset.tela = nome; }
  async function transicao(f) { const c = document.getElementById('cortina'); if (reduzido()) return f(); c.classList.add('ver'); try { await espera(260); await f(); await espera(60); } finally { c.classList.remove('ver'); } }

  window.UI = { h, ic, num, sinal, plural, espera, reduzido, dica, dicaHTML, mostrarDica, esconderDica, calar, posicionarDica, botao, abas, barra, custo, moldura, contado, paginar, avisarMais, quandoLivre, abrir, topo, fecharTudo, cedo, marcarTroca, confirmar, aviso, imagem, precarregar, arte, casa, retratoGeneral, fundoDe, folhaDe, quadro, spriteEl, retrato, fichaUnidade, montar, tela, transicao, pref, get tela_() { return telaAtual; }, get toque() { return toque; } };
})();
