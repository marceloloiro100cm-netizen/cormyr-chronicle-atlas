/* Guerras Cormyrianas, campanha "A Marcha de Ferro": números, ícones e arte do jogo (só dados, sem lógica).
   Os TEXTOS não moram aqui: vêm de js/dados-marcha.js, gerado de docs/roteiro/textos.js por tools/gerar-marcha.js.
   No fim do arquivo os dois se juntam em DADOS. Listas de melhorias se juntam item a item, na mesma ordem. */
(function (raiz) {
  'use strict';
  const node = typeof module !== 'undefined' && module.exports, GEO = node ? require('./dados-mapa.js') : raiz.GEO, MARCHA = node ? require('./dados-marcha.js') : raiz.MARCHA;

  /* ---------- Tropas ----------
     lado 0 = aliado, 1 = inimigo; ouro = custo (ou valor de ameaça); cresc = recrutas por leva, antes do ajuste do calendário.
     arte.sprite e arte.retrato: candidatos em ordem; vale o primeiro que existir em assets/ (tools/gerar-assets.js resolve). */
  const UNIDADES = {
    mil: { lado: 0, atq: 5, def: 5, min: 2, max: 3, pv: 10, vel: 4, inic: 5, ouro: 12, cresc: 24, edificio: 'quartel', icone: 'infantaria', escala: 1, tracos: [], arte: { sprite: ['milicia'], retrato: ['u-milicia'] } },
    lan: { lado: 0, atq: 6, def: 6, min: 3, max: 4, pv: 15, vel: 4, inic: 6, ouro: 20, cresc: 10, edificio: 'quartel', icone: 'contra-ataque', escala: 1.05, tracos: ['parede'], arte: { sprite: ['lanceiro'], retrato: ['u-lanceiro'] } },
    arq: { lado: 0, atq: 8, def: 4, min: 3, max: 4, pv: 11, vel: 4, inic: 8, ouro: 16, cresc: 12, edificio: 'campo', icone: 'arqueiros', escala: 1, tiro: true, projetil: 'flecha', tracos: ['tiro'], arte: { sprite: ['arqueiro'], retrato: ['u-arqueiro'] } },
    gua: { lado: 0, atq: 8, def: 11, min: 5, max: 7, pv: 30, vel: 3, inic: 4, ouro: 40, cresc: 9, edificio: 'forja', icone: 'defesa', escala: 1.06, tracos: ['inabalavel'] },
    cur: { lado: 0, atq: 7, def: 8, min: 4, max: 6, pv: 24, vel: 4, inic: 7, ouro: 38, cresc: 8, edificio: 'ermida', icone: 'cura', escala: 1.05, tiro: true, projetil: 'luz', cura: 12, usosCura: 2, tracos: ['tiro', 'socorro'], arte: { sprite: ['clerigo'], retrato: ['u-clerigo'] } },
    cav: { lado: 0, atq: 12, def: 9, min: 10, max: 14, pv: 42, vel: 7, inic: 10, ouro: 75, cresc: 7, edificio: 'estrebaria', icone: 'cavalaria', escala: 1.12, tracos: ['investida'], arte: { sprite: ['cavaleiro'], retrato: ['u-cavaleiro'] } },
    pir: { lado: 0, atq: 12, def: 7, min: 11, max: 14, pv: 30, vel: 4, inic: 9, ouro: 65, cresc: 7, edificio: 'torre', icone: 'magos', escala: 1.05, tiro: true, projetil: 'bola-de-fogo', tracos: ['tiro', 'labareda'], arte: { sprite: ['arquimago'], retrato: ['u-arquimago'] } },
    sen: { lado: 0, atq: 15, def: 14, min: 22, max: 30, pv: 115, vel: 4, inic: 9, ouro: 220, cresc: 3, edificio: 'salao', icone: 'luz-sagrada', escala: 1.2, brilho: '#ffd97a', tracos: ['vontade'] },
    ras: { lado: 1, atq: 5, def: 4, min: 2, max: 3, pv: 9, vel: 4, inic: 7, ouro: 11, icone: 'erguer-mortos', escala: 0.86, tracos: ['enxame'], arte: { sprite: ['goblin'], retrato: ['u-goblin'] } },
    cus: { lado: 1, atq: 8, def: 4, min: 3, max: 4, pv: 12, vel: 3, inic: 6, ouro: 18, icone: 'veneno', escala: 0.98, tiro: true, projetil: 'acido', tracos: ['tiro', 'acido'], arte: { sprite: ['orc-arqueiro'], retrato: ['u-orc-arqueiro'] } },
    mas: { lado: 1, atq: 8, def: 5, min: 4, max: 6, pv: 17, vel: 6, inic: 11, ouro: 28, icone: 'velocidade', escala: 1.15, tracos: ['bote'], arte: { sprite: ['goblin-worg'], retrato: ['u-goblin-worg'] } },
    car: { lado: 1, atq: 11, def: 8, min: 8, max: 11, pv: 42, vel: 4, inic: 6, ouro: 58, icone: 'sangramento', escala: 1.06, tracos: ['frenesi'], arte: { sprite: ['orc-guerreiro'], retrato: ['u-orc-guerreiro'] } },
    asa: { lado: 1, atq: 11, def: 8, min: 9, max: 12, pv: 36, vel: 7, inic: 12, ouro: 65, icone: 'voar', escala: 1.4, voa: true, tracos: ['voo'], arte: { sprite: ['wyvern'], retrato: ['u-wyvern'] } },
    sus: { lado: 1, atq: 11, def: 7, min: 9, max: 13, pv: 32, vel: 4, inic: 8, ouro: 64, icone: 'medo', escala: 1.05, tiro: true, projetil: 'missil-sombrio', tracos: ['tiro', 'pavor'], arte: { sprite: ['zhent-mago'], retrato: ['u-zhent-mago'] } },
    col: { lado: 1, atq: 14, def: 14, min: 21, max: 29, pv: 135, vel: 3, inic: 3, ouro: 210, icone: 'muralha', escala: 1.32, tracos: ['couraca'] },
    ara: { lado: 1, atq: 18, def: 16, min: 60, max: 80, pv: 1500, vel: 5, inic: 10, ouro: 1500, icone: 'demonio', escala: 3.4, chefe: true, tracos: ['voo', 'varredura', 'eclipse', 'vontade'], voa: true, gigante: true },
    gri: { lado: 0, atq: 13, def: 10, min: 16, max: 21, pv: 62, vel: 8, inic: 12, ouro: 130, cresc: 4, edificio: 'grifos', voa: true, tracos: ['voo'], icone: 'voar', escala: 1.35, arte: { sprite: ['grifo'], retrato: ['u-grifo'] } },
    mid: { lado: 1, atq: 9, def: 8, min: 5, max: 7, pv: 26, vel: 4, inic: 5, ouro: 36, tracos: ['vontade', 'ossos', 'parede'], icone: 'erguer-mortos', escala: 1.06 },
    sru: { lado: 1, chefe: true, atq: 14, def: 12, min: 30, max: 40, pv: 380, vel: 4, inic: 8, ouro: 600, tracos: ['tambores'], icone: 'coroa', escala: 2.08, arte: { sprite: ['orc-senhor'], retrato: ['u-orc-senhor'] } }
  };

  /* ---------- Generais e poderes ---------- */
  const PODERES = {
    avanco: { icone: 'avancar', vigor: 7, alvo: 'aliado' },
    muralha: { icone: 'defender', vigor: 8, alvo: 'aliado' },
    brado: { icone: 'moral', vigor: 8, alvo: 'nenhum' },
    reserva: { icone: 'ressurreicao', vigor: 14, alvo: 'aliado', usos: 1 },
    presa: { icone: 'objetivo', vigor: 8, alvo: 'inimigo' },
    fosso: { icone: 'flanquear', vigor: 10, alvo: 'casa' },
    chuva: { icone: 'municao', vigor: 12, alvo: 'inimigo' },
    emboscada: { icone: 'espiar', vigor: 14, alvo: 'nenhum', usos: 1 },
    lanca: { icone: 'raio', vigor: 10, alvo: 'inimigo' },
    nevoa: { icone: 'atordoado', vigor: 8, alvo: 'inimigo' },
    veu: { icone: 'escudo-magico', vigor: 10, alvo: 'aliado' },
    estrela: { icone: 'tempestade', vigor: 16, alvo: 'casa', usos: 1 }
  };

  const GENERAIS = {
    odila: { foco: '52% 0', rosto: 'portraits/rosto-marechal', recomendado: 'Recomendado', cor: '#5E7F4E', icone: 'defesa', passiva: { mods: { def: 2 } }, poderes: ['avanco', 'muralha', 'brado', 'reserva'], melhorias: [[{ id: 'o1a', icone: 'defesa', mods: { defTipo: { mil: 2, lan: 2, gua: 2 } } }, { id: 'o1b', icone: 'bota', mods: { velTipo: { mil: 1, lan: 1, gua: 1 }, inicTipo: { mil: 1, lan: 1, gua: 1 } } }], [{ id: 'o2a', icone: 'energia', mods: { vigorMax: 10 } }, { id: 'o2b', icone: 'hospital', mods: { enfermaria: 8 } }], [{ id: 'o3a', icone: 'defender', mods: { muralha: 15 } }, { id: 'o3b', icone: 'avancar', mods: { avancoDano: 25 } }], [{ id: 'o4a', icone: 'ataque', mods: { atq: 1 } }, { id: 'o4b', icone: 'moral', mods: { moral: 1 } }], [{ id: 'o5a', icone: 'ressurreicao', mods: { usosReserva: 1 } }, { id: 'o5b', icone: 'muralha', mods: { def: 2 } }]] },
    caio: { foco: '19% 0', rosto: 'portraits/rosto-espadachim-deserto', cor: '#B23A35', icone: 'arqueiros', passiva: { mods: { marcha: 1, batedor: 1 } }, poderes: ['presa', 'fosso', 'chuva', 'emboscada'], melhorias: [[{ id: 'c1a', icone: 'arqueiros', mods: { atqTipo: { arq: 2 } } }, { id: 'c1b', icone: 'iniciativa', mods: { inic: 1, velTipo: { cav: 1 } } }], [{ id: 'c2a', icone: 'ouro', mods: { saque: 30 } }, { id: 'c2b', icone: 'energia', mods: { vigorMax: 10 } }], [{ id: 'c3a', icone: 'objetivo', mods: { presa: 15 } }, { id: 'c3b', icone: 'flanquear', mods: { fosso: 50 } }], [{ id: 'c4a', icone: 'ataque', mods: { atq: 1 } }, { id: 'c4b', icone: 'municao', mods: { alvosChuva: 1, chuva: 15 } }], [{ id: 'c5a', icone: 'espiar', mods: { emboscadaDano: 15 } }, { id: 'c5b', icone: 'muralha', mods: { def: 2 } }]] },
    ysolda: { foco: '24% 40%', rosto: 'portraits/rosto-arquimago', cor: '#3F64A8', icone: 'magia', passiva: { mods: { vigorMax: 5 } }, poderes: ['lanca', 'nevoa', 'veu', 'estrela'], melhorias: [[{ id: 'y1a', icone: 'defesa', mods: { defTipo: { arq: 2, cur: 2, pir: 2 } } }, { id: 'y1b', icone: 'energia', mods: { vigorMax: 10 } }], [{ id: 'y2a', icone: 'escudo-magico', mods: { veu: 40 } }, { id: 'y2b', icone: 'hospital', mods: { enfermaria: 8 } }], [{ id: 'y3a', icone: 'bola-de-fogo', mods: { lanca: 15 } }, { id: 'y3b', icone: 'gelo', mods: { rodadasNevoa: 1 } }], [{ id: 'y4a', icone: 'ataque', mods: { atq: 1 } }, { id: 'y4b', icone: 'moral', mods: { moral: 1 } }], [{ id: 'y5a', icone: 'meteoro', mods: { estrelaDocil: 1 } }, { id: 'y5b', icone: 'muralha', mods: { def: 2 } }]] }
  };
  const NIVEIS = { xp: [0, 1200, 3500, 8000, 16000, 28000], vagas: [4, 5, 5, 6, 7, 7], max: 6 };

  /* ---------- Obras ---------- */
  const EDIFICIOS = {
    quartel: { arte: 'tenda-de-guerra', icone: 'quartel', inicial: true, tropas: ['mil', 'lan'] },
    campo: { arte: 'cabana', icone: 'campo-de-tiro', inicial: true, tropas: ['arq'] },
    forja: { arte: 'oficina', icone: 'forja', ouro: 250, material: 15, dias: 3, tropas: ['gua'] },
    ermida: { arte: 'igreja-aldeia', icone: 'igreja', ouro: 300, material: 15, dias: 3, tropas: ['cur'] },
    mercado: { arte: 'tenda-mercado', icone: 'mercado', ouro: 250, material: 12, dias: 2, maximo: 2, tropas: [] },
    estrebaria: { arte: 'vila-2', icone: 'estabulo', ouro: 450, material: 20, dias: 4, tropas: ['cav'] },
    torre: { arte: 'cidade', icone: 'torre-de-mago', ouro: 400, material: 20, dias: 4, tropas: ['pir'] },
    enfermaria: { arte: 'cidade-2', icone: 'hospital', ouro: 300, material: 15, dias: 3, tropas: [] },
    vigia: { arte: 'farol-torre', icone: 'torre', ouro: 200, material: 12, dias: 2, tropas: [] },
    salao: { arte: 'templo', icone: 'luz-sagrada', ouro: 700, material: 30, dias: 5, tropas: ['sen'], exige: ['forja', 'ermida'] },
    grifos: { icone: 'voar', ouro: 550, material: 25, dias: 4, tropas: ['gri'], arte: 'torre-redonda' }
  };
  const MELHORIA_EDIFICIO = { ouro: 250, material: 15, dias: 2, bonus: 50 };
  const CIDADELA_INICIAL = [null, null, null, 'quartel', null, 'campo', null, null, null];

  /* ---------- Regiões e mapa ---------- */
  const REGIOES = [
    { fundo: ['batalha-campo'], furia: 0 },
    { cor: '#8C6A9E', rotulo: { x: 41, y: 95, tam: 25 }, poligono: null, fundo: ['batalha-ravinas'], furia: 0, nevoa: '214,178,120' },
    { cor: '#B5653A', rotulo: { x: 80, y: 75, tam: 24 }, poligono: null, fundo: ['batalha-ravinas'], furia: 2, nevoa: '168,84,46' },
    { cor: '#D9A441', rotulo: { x: 48, y: 11, tam: 22 }, poligono: null, fundo: ['batalha-deserto'], furia: 4, nevoa: '150,38,24' }
  ];
  const MAPA = { imagem: ['map/stonelands'], antes: ['map/stonelands-1455', 'map/stonelands'], sombra: ['map/stonelands-sombra'], largura: GEO.largura, altura: GEO.altura, terra: GEO.terra, rotulos: GEO.rotulos, vizinhas: GEO.vizinhas };

  /* ---------- Dificuldades ----------
     guarnicao: tamanho das guarnições; crescimento: por leva; fortaleza: multiplicador extra das três fortalezas; ataque: bônus de Ataque do inimigo; ouro: renda mensal da base;
     enfermaria: % de baixas que voltam após vitória; retirada: idem após derrota; incursaoMede: força das incursões, sobre o valor do seu maior exército;
     incursaoIntervalo: meses entre elas; parada: meses sem tomar um lugar até a moral cair, e quanto cai por mês */
  /* incursaoRampa: tamanho das primeiras incursões, para Hawkhar aprender a se defender antes de precisar */
  const DIFICULDADES = {
    recruta: { icone: 'recrutas', milicia: 1, guarnicao: 0.85, crescimento: 0.03, fortaleza: 1, ataque: 0, ouro: 130, enfermaria: 55, incursaoRampa: [0.7, 0.85], incursaoMede: 0.4, incursaoPiso: 0.3, incursaoIntervalo: 9, parada: { dias: 12, moral: 1 }, retirada: 55 },
    veterano: { icone: 'medalha', milicia: 1, guarnicao: 1.25, crescimento: 0.045, fortaleza: 1, ataque: 0, ouro: 125, enfermaria: 45, incursaoRampa: [], incursaoMede: 1.45, incursaoPiso: 0.35, incursaoIntervalo: 7, parada: { dias: 7, moral: 2 }, retirada: 45 },
    implacavel: { icone: 'caveira', milicia: 0.3, guarnicao: 1.3, crescimento: 0.05, fortaleza: 1, ataque: 3, ouro: 125, enfermaria: 35, incursaoRampa: [0.95], incursaoMede: 1.55, incursaoPiso: 0.5, incursaoIntervalo: 9, parada: { dias: 7, moral: 2 }, retirada: 35 }
  };

  const RECURSOS = {
    ouro: { icone: 'ouro' },
    material: { icone: 'materiais' },
    graca: { icone: 'influencia' },
    moral: { icone: 'moral' }
  };

  const REGRAS = {
    largura: 9,
    altura: 7,
    moralPct: 8,
    exaustaoRodada: 8,
    exaustaoPct: 35,
    rodadaMax: 20,
    tiroLongo: 6,
    velCarga: 6,
    debandada: 0.5,
    esquadroesCampo: 12,
    uniao: { muitos: 5, poucos: 2, regiao: 2 },
    inicio: { ouro: 400, material: 20, graca: 2, moral: 60, exercito: [['mil', 40], ['arq', 15], ['lan', 8]] },
    materialDia: 2,
    gracaDias: 3,
    folegoPonte: 3,
    incursaoDia: 10,
    vigorBase: 20,
    vigorNivel: 5,
    vigorDia: 5,
    guarnicaoCapital: 42,
    guarnicaoLeva: 6,
    moralVitoria: 5,
    moralChefe: 15,
    moralDerrota: -8,
    moralNo: -3,
    moralRecuo: -4,
    folegoDerrota: 5,
    paradaPiso: 20,
    incursaoDesgaste: 15,
    incursaoTeto: 1.8,
    incursaoVaria: 0.4,
    folgaPasso: 0.25, // cada incursão que nos vence encolhe as seguintes; cada uma destruída devolve o tamanho
    folgaMin: 0.4,
    levasCresce: 7,
    recompoe: 20,
    eclipseDano: 220,
    eclipseUsos: 4
  };

  /* ---------- Arte do cenário ---------- */
  const AMBIENTE = { ornamento: 'ui/ornamento-titulo', estandarte: ['map/estandarte-phelles', 'map/estandarte-cormyr'], estandarteInimigo: ['map/estandarte-horda', 'map/estandarte-inimigo'], estandarteLivre: ['map/estandarte-livre', 'map/estandarte-cormyr'], fumaca: ['map/ocupado'], capa: 'olivier/muralha-largo' }; const FUNDOS_FIM = { pinturaVitoria: 'olivier/conselho-largo', pinturaDerrota: 'art/cena-campo' }; // as versões largas mostram o rosto ao lado do cartão
  const MARCOS = [null, 'mina', 'marco-black-crater', 'cidade-2', 'cidade-ruina', 'fortim-ruina', 'ruinas', 'marco-gnoll-pass', 'castelo-ruina', 'covil-de-ossos', 'marco-wyvernwatch', 'marco-portal-netherese', 'marco-startop-peak', 'fortaleza-demoniaca']; // figura de cada lugar na ficha, enquanto ele não tem casa
  const ARTIGOS = { 1: 'os', 9: 'o', 11: 'o', 13: 'a' }; // "tomar os Picos", "tomar o Covil"; os outros nomes vão sem artigo
  const TEXTOS = { mundoAno: 'A Marcha de Ferro, 1455' }; // rótulo da tela de escolha; o resto vem do roteiro
  const MUNDO = { arte: { luz: ['map/cormyr'], sombra: ['map/cormyr-sombra'] }, largura: GEO.mundo.largura, altura: GEO.mundo.altura, regioes: { stonelands: { aberta: true } } };
  const FOCO_CASTELO = {}; // enquadramento da pintura, se a do meio não servir: { casa: '50% 40%' }

  /* Quem fala e que rosto aparece ao lado. Sem retrato que sirva, vale o emblema da casa ou as iniciais. */
  const PESSOAS = {
    olivier: { nome: 'Rainha Olivier Phelles', rosto: 'olivier/rosto' }, garrick: { nome: 'Sargento Garrick', rosto: 'portraits/rosto-garrick' }, holt: { nome: 'Cabo Wenna Holt', rosto: 'portraits/rosto-holt' },
    margareth: { nome: 'Lady Margareth Rowanmantle', rosto: 'portraits/rosto-margareth' }, harun: { nome: 'Sheikh Harun Indesm', rosto: 'portraits/rosto-harun' }, zaynab: { nome: 'Lady Zaynab al-Qadir', rosto: 'portraits/rosto-zaynab' },
    regard: { nome: 'Lorde Regard Warblade', rosto: 'portraits/rosto-regard' }, hassan: { nome: 'Emir Hassan Braelbane', rosto: 'portraits/rosto-capitao-deserto' }, erina: { nome: 'Lady Erina Huntingdown', rosto: 'portraits/rosto-erina' },
    tobin: { nome: 'Tobin Marl', rosto: 'portraits/rosto-tobin' }, vayle: { nome: 'Sor Orlan Vayle', rosto: 'portraits/rosto-vayle' }, hild: { nome: 'Hild Marrow', rosto: 'portraits/rosto-hild' }, olvir: { nome: 'Olvir Helstallion', rosto: 'casas/helstallion-emblema' }, unais: { nome: 'Unais Helstallion', rosto: 'casas/helstallion-emblema' },
    yurislav: { nome: 'Yurislav, de Rashemen', rosto: 'portraits/rosto-yurislav' }, debor: { nome: 'Debor Misrim', rosto: 'portraits/rosto-debor' }, mahin: { nome: 'Mahin Misrim', rosto: 'casas/misrim-emblema' }, korlys: { nome: 'Korlys Sorndrake', rosto: 'casas/sorndrake-rosto' }, srubaash: { nome: 'Rei Srubaash', rosto: 'portraits/rosto-rei-goblin' }
  };
  /* Fala que aparece dentro da carta */
  const FALA_NA_CARTA = { desertor: ['tobin', 'fuga'], mesa: ['vayle', 'brinde'], fortalezas: ['hild', 'pergunta'], pastores: ['olvir', 'dedos'], asas: ['unais', 'corrente'], brinde: ['yurislav', 'arco'], linha: ['debor', 'nome'] };

  /* ---------- Junção com os textos ---------- */
  const TROCA = ['CARTAS', 'NOS', 'ESTRADAS', 'CASAS', 'DECRETOS', 'CONSELHOS', 'COMANDANTES'], copia = x => JSON.parse(JSON.stringify(x));
  function junta(a, b) { // b manda; listas de objetos se juntam item a item, as outras são trocadas
    if (Array.isArray(b)) return Array.isArray(a) && b.length && typeof b[0] === 'object' && b[0] !== null ? b.map((x, i) => junta(a[i], x)) : copia(b);
    if (!b || typeof b !== 'object') return b === undefined ? a : b; const o = Object.assign({}, a && typeof a === 'object' && !Array.isArray(a) ? a : {}); for (const k in b) o[k] = junta(o[k], b[k]); return o;
  }
  const DADOS = { MAPA, MUNDO, AMBIENTE, RECURSOS, UNIDADES, PODERES, GENERAIS, NIVEIS, EDIFICIOS, MELHORIA_EDIFICIO, CIDADELA_INICIAL, REGIOES, DIFICULDADES, REGRAS, PESSOAS, FALA_NA_CARTA, TEXTOS };
  for (const k in MARCHA) DADOS[k] = TROCA.includes(k) ? copia(MARCHA[k]) : junta(DADOS[k], MARCHA[k]);
  for (const k in DADOS.MUNDO.regioes) Object.assign(DADOS.MUNDO.regioes[k], GEO.mundo.regioes[k]);
  Object.assign(DADOS.AMBIENTE, FUNDOS_FIM);
  for (const k in FOCO_CASTELO) DADOS.CASAS[k].foco = FOCO_CASTELO[k];

  // lugares: posição pelo id da pintura; estradas: o desenho pode vir no sentido contrário, então o par segue o desenho
  const { NOS, ESTRADAS, PONTE } = DADOS, chave = (a, b) => [a, b].sort((p, q) => p - q).join('-');
  NOS.forEach((n, i) => Object.assign(n, GEO.nos[n.geo], { marco: MARCOS[i], artigo: ARTIGOS[i] ? ARTIGOS[i] + ' ' : '' })); NOS.forEach(n => { if (n.casa1522) n.lar = n.casa1522; else if (n.casa) n.lar = n.casa; });
  ESTRADAS.forEach(e => { const nova = e.join('-'), velha = DADOS.DESENHO_ESTRADAS[nova], d = velha ? GEO.estradas[velha] : GEO.novas[nova]; if (velha && +velha.split('-')[0] !== NOS[e[0]].geo) e.reverse(); e.push(d); });
  PONTE.estradas = PONTE.estradas.map(k => chave(...k.split('-').map(Number)));
  const naPonte = (a, b) => PONTE.estradas.includes(chave(a, b));

  // números que o roteiro manda
  const { ceu, cerco } = DADOS.MECANICA, U = DADOS.UNIDADES;
  Object.assign(U.ara, { pv: ceu.pvGhondalaath, min: ceu.danoGhondalaath[0], max: ceu.danoGhondalaath[1], ouro: ceu.ouroGhondalaath }); Object.assign(U.sru, { pv: cerco.pvSrubaash, ouro: cerco.ouroSrubaash });

  const posto = NOS.find(n => n.recruta), final = NOS.find(n => n.chefe === 3);
  const BASE = { capital: NOS[0].nome, posto: posto ? posto.nome : NOS[0].nome, ninho1: NOS.find(n => n.chefe === 1).nome, final: final.nome, chefe: U.sru.nome };
  const lacunas = (t, v) => t.replace(/\{(\w+)\}/g, (x, k) => v && v[k] !== undefined ? v[k] : BASE[k] !== undefined ? BASE[k] : x);
  /* Texto do cenário com as lacunas preenchidas */
  const txt = (k, v) => lacunas(DADOS.TEXTOS[k], v);
  /* Traço com os números do sopro; usos muda com os mastros de cobre */
  const traco = (k, usos) => ({ nome: DADOS.TRACOS[k].nome, texto: lacunas(DADOS.TRACOS[k].texto, { eclipseDano: ceu.eclipseDano, eclipseUsos: usos || ceu.eclipseUsos }) });
  Object.assign(DADOS, { txt, lacunas, traco, naPonte, FINAL: NOS.indexOf(final) });
  if (node) module.exports = DADOS; else raiz.DADOS = DADOS;
})(typeof window !== 'undefined' ? window : globalThis);
