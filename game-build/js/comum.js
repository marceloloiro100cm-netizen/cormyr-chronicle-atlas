/* Guerras Cormyrianas: o que é comum a todas as campanhas, em números, ícones e arte (só dados, sem lógica).
   Aqui moram o exército de Cormyr, as criaturas que qualquer campanha pode usar, poderes, obras, dificuldades e regras.
   Os textos comuns ficam em js/comum-textos.js. Uma campanha muda qualquer valor daqui no pacote dela, sem tocar neste arquivo:
   ver a ordem das camadas em js/registro.js e o passo a passo em docs/COMO-CRIAR-CAMPANHA.md. */
(function () {
  'use strict';
  /* ---------- Tropas ----------
     lado 0 = aliado, 1 = inimigo; ouro = custo (ou valor de ameaça); cresc = recrutas por leva, antes do ajuste do calendário.
     arte.sprite e arte.retrato: candidatos em ordem; vale o primeiro que existir em assets/ (tools/gerar-assets.js resolve).
     som: [golpe, voz]; a voz é uma das famílias de SONS. tribo: ouve os tambores de um chefe com esse traço. escudo: quem o traço "escudoalheio" segura na frente. */
  const ALIADOS = {
    mil: { lado: 0, atq: 5, def: 5, min: 2, max: 3, pv: 10, vel: 4, inic: 5, ouro: 12, cresc: 24, edificio: 'quartel', icone: 'infantaria', escala: 1, tracos: [], arte: { sprite: ['milicia'], retrato: ['u-milicia'] }, som: ['espada-1', 'humano'] },
    lan: { lado: 0, atq: 6, def: 6, min: 3, max: 4, pv: 15, vel: 4, inic: 6, ouro: 20, cresc: 10, edificio: 'quartel', icone: 'contra-ataque', escala: 1.05, tracos: ['parede'], arte: { sprite: ['lanceiro'], retrato: ['u-lanceiro'] }, som: ['lanca', 'humano'] },
    arq: { lado: 0, atq: 8, def: 4, min: 3, max: 4, pv: 11, vel: 4, inic: 8, ouro: 16, cresc: 12, edificio: 'campo', icone: 'arqueiros', escala: 1, tiro: true, projetil: 'flecha', tracos: ['tiro'], arte: { sprite: ['arqueiro'], retrato: ['u-arqueiro'] }, som: ['espada-1', 'humano'] },
    gua: { lado: 0, atq: 8, def: 11, min: 5, max: 7, pv: 30, vel: 3, inic: 4, ouro: 40, cresc: 9, edificio: 'forja', icone: 'defesa', escala: 1.06, tracos: ['inabalavel'], som: ['maca', 'anao'], arte: { sprite: ['anao', 'infantaria-pesada'], retrato: ['u-anao', 'u-infantaria-pesada'] } },
    cur: { lado: 0, atq: 7, def: 8, min: 4, max: 6, pv: 24, vel: 4, inic: 7, ouro: 38, cresc: 8, edificio: 'ermida', icone: 'cura', escala: 1.05, tiro: true, projetil: 'luz', cura: 12, usosCura: 2, tracos: ['tiro', 'socorro'], arte: { sprite: ['clerigo'], retrato: ['u-clerigo'] }, som: ['maca', 'humano'] },
    cav: { lado: 0, atq: 12, def: 9, min: 10, max: 14, pv: 42, vel: 7, inic: 10, ouro: 75, cresc: 7, edificio: 'estrebaria', icone: 'cavalaria', escala: 1.12, tracos: ['investida'], arte: { sprite: ['cavaleiro'], retrato: ['u-cavaleiro'] }, som: ['lanca', 'cavalo'] },
    pir: { lado: 0, atq: 12, def: 7, min: 11, max: 14, pv: 30, vel: 4, inic: 9, ouro: 65, cresc: 7, edificio: 'torre', icone: 'magos', escala: 1.05, tiro: true, projetil: 'bola-de-fogo', tracos: ['tiro', 'labareda'], arte: { sprite: ['arquimago'], retrato: ['u-arquimago'] }, som: ['maca', 'humano'] },
    sen: { lado: 0, atq: 15, def: 14, min: 22, max: 30, pv: 115, vel: 4, inic: 9, ouro: 220, cresc: 3, edificio: 'salao', icone: 'luz-sagrada', escala: 1.2, brilho: '#ffd97a', tracos: ['vontade'], som: ['espada-1', 'humano'], arte: { sprite: ['comandante-dama', 'guarda-real'], retrato: ['u-comandante-dama', 'u-guarda-real'] } },
    gri: { lado: 0, atq: 13, def: 10, min: 16, max: 21, pv: 62, vel: 8, inic: 12, ouro: 130, cresc: 4, edificio: 'grifos', voa: true, tracos: ['voo'], icone: 'voar', escala: 1.35, arte: { sprite: ['grifo'], retrato: ['u-grifo'] }, som: ['garras', 'grifo'] }
  };

  /* Criaturas que qualquer campanha pode pôr numa guarnição. As de uma história só moram no pacote dela. */
  const BESTIARIO = {
    ras: { lado: 1, atq: 5, def: 4, min: 2, max: 3, pv: 9, vel: 4, inic: 7, ouro: 11, icone: 'erguer-mortos', escala: 0.86, tracos: ['enxame'], arte: { sprite: ['goblin'], retrato: ['u-goblin'] }, tribo: true, som: ['espada-1', 'goblin'] },
    cus: { lado: 1, atq: 8, def: 4, min: 3, max: 4, pv: 12, vel: 3, inic: 6, ouro: 18, icone: 'veneno', escala: 0.98, tiro: true, projetil: 'acido', tracos: ['tiro', 'acido'], arte: { sprite: ['orc-arqueiro'], retrato: ['u-orc-arqueiro'] }, tribo: true, som: ['garras', 'orc'] },
    mas: { lado: 1, atq: 8, def: 5, min: 4, max: 6, pv: 17, vel: 6, inic: 11, ouro: 28, icone: 'velocidade', escala: 1.15, tracos: ['bote'], arte: { sprite: ['goblin-worg'], retrato: ['u-goblin-worg'] }, tribo: true, som: ['mordida', 'worg'] },
    car: { lado: 1, atq: 11, def: 8, min: 8, max: 11, pv: 42, vel: 4, inic: 6, ouro: 58, icone: 'sangramento', escala: 1.06, tracos: ['frenesi'], arte: { sprite: ['orc-guerreiro'], retrato: ['u-orc-guerreiro'] }, tribo: true, som: ['machado', 'orc'] },
    asa: { lado: 1, atq: 11, def: 8, min: 9, max: 12, pv: 36, vel: 7, inic: 12, ouro: 65, icone: 'voar', escala: 1.4, voa: true, tracos: ['voo'], arte: { sprite: ['wyvern'], retrato: ['u-wyvern'] }, som: ['garras', 'drake'] },
    sus: { lado: 1, atq: 11, def: 7, min: 9, max: 13, pv: 32, vel: 4, inic: 8, ouro: 64, icone: 'medo', escala: 1.05, tiro: true, projetil: 'missil-sombrio', tracos: ['tiro', 'pavor'], arte: { sprite: ['zhent-mago'], retrato: ['u-zhent-mago'] }, som: ['maca', 'humano'] },
    col: { lado: 1, atq: 14, def: 14, min: 21, max: 29, pv: 135, vel: 3, inic: 3, ouro: 210, icone: 'muralha', escala: 1.32, tracos: ['couraca'], som: ['pedra-arremesso', 'ogro'], arte: { sprite: ['ogro-ancestral', 'troll-guerreiro'], retrato: ['u-ogro-ancestral', 'u-troll-guerreiro'] } },
    mid: { lado: 1, atq: 9, def: 8, min: 5, max: 7, pv: 26, vel: 4, inic: 5, ouro: 36, tracos: ['vontade', 'ossos', 'parede'], icone: 'erguer-mortos', escala: 1.06, som: ['espada-1', 'orc'], arte: { sprite: ['orc-veterano', 'zhent-soldado'], retrato: ['u-orc-veterano', 'u-zhent-soldado'] } },
    ogr: { lado: 1, atq: 10, def: 8, min: 9, max: 12, pv: 48, vel: 4, inic: 4, ouro: 64, icone: 'ouro', escala: 1.16, tracos: ['escudoalheio'], escudo: ['ras'], som: ['maca', 'ogro'], arte: { sprite: ['ogro'], retrato: ['u-ogro'] } },
    tro: { lado: 1, atq: 12, def: 10, min: 14, max: 19, pv: 84, vel: 4, inic: 4, ouro: 125, icone: 'cura', escala: 1.26, tracos: ['fecha'], som: ['garras', 'troll'], arte: { sprite: ['troll'], retrato: ['u-troll'] } },
    gar: { lado: 1, atq: 12, def: 13, min: 10, max: 14, pv: 45, vel: 6, inic: 9, ouro: 85, icone: 'muralha', escala: 1.1, voa: true, tracos: ['pedra', 'voo'], som: ['garras', 'pedra'], arte: { sprite: ['gargula'], retrato: ['u-gargula'] } }
  };

  /* Traços cuja regra é só um multiplicador (ver js/batalha.js) */
  const TRACOS = { bote: { regra: { lado: 'ataca', modo: 'perto', ateRodada: 2, mult: 1.25 } }, ferro: { regra: { lado: 'sofre', modo: 'tiro', mult: 0.5 } } };

  /* Vozes: [dor, morte] */
  const SONS = {
    humano: [['humano-dor-1', 'humano-dor-2'], ['humano-morte-1', 'humano-morte-2']], anao: [['anao-dor'], ['anao-morte']], cavalo: [['cavalo-dor'], ['humano-morte-1', 'humano-morte-2']], grifo: [['grifo-dor'], ['grifo-morte']],
    goblin: [['goblin-dor'], ['goblin-morte']], orc: [['orc-dor', 'orc-dor-2'], ['orc-morte', 'orc-morte-2']], worg: [['worg-rosnado', 'worg-rosnado-2'], ['worg-morte']], drake: [['drake-dor'], ['drake-morte']], ogro: [['ogro-dor'], ['ogro-morte']], troll: [['troll-dor'], ['troll-morte']],
    pedra: [['esqueleto-golpe'], ['pedra-arremesso']], morto: [['esqueleto-golpe'], ['esqueleto-morte']], dragao: [['dragao-dor'], ['dragao-rugido']]
  };

  /* ---------- Poderes que um general pode ter: cada general escolhe quatro ---------- */
  const PODERES = {
    avanco: { icone: 'avancar', vigor: 7, alvo: 'aliado' },
    muralha: { icone: 'defender', vigor: 8, alvo: 'aliado' },
    brado: { icone: 'moral', vigor: 6, alvo: 'nenhum' },
    reserva: { icone: 'ressurreicao', vigor: 14, alvo: 'aliado', usos: 1 },
    presa: { icone: 'objetivo', vigor: 8, alvo: 'inimigo' },
    fosso: { icone: 'flanquear', vigor: 10, alvo: 'casa' },
    chuva: { icone: 'municao', vigor: 12, alvo: 'inimigo' },
    emboscada: { icone: 'espiar', vigor: 8, alvo: 'nenhum', usos: 1 },
    lanca: { icone: 'raio', vigor: 10, alvo: 'inimigo' },
    nevoa: { icone: 'atordoado', vigor: 6, alvo: 'inimigo' },
    veu: { icone: 'escudo-magico', vigor: 10, alvo: 'aliado' },
    estrela: { icone: 'tempestade', vigor: 16, alvo: 'casa', usos: 1 }
  };
  const NIVEIS = { xp: [0, 1200, 3500, 8000, 16000, 28000], vagas: [4, 5, 5, 6, 7, 7], max: 6 };

  /* ---------- Obras ----------
     renda, vigorMax, enfermaria (pontos de baixas recuperadas), aviso (meses de antecedência) e defBase valem com a obra de pé.
     adj: o que ela ganha ao lado de outra. */
  const EDIFICIOS = {
    quartel: { arte: 'tenda-de-guerra', icone: 'quartel', inicial: true, tropas: ['mil', 'lan'] },
    campo: { arte: 'cabana', icone: 'campo-de-tiro', inicial: true, tropas: ['arq'] },
    forja: { arte: 'oficina', icone: 'forja', ouro: 250, material: 15, dias: 3, tropas: ['gua'], adj: { com: 'quartel', atqTipo: { mil: 1, lan: 1, gua: 1 } } },
    ermida: { arte: 'igreja-aldeia', icone: 'igreja', ouro: 300, material: 15, dias: 3, tropas: ['cur'], renda: { graca: 1 }, adj: { com: 'enfermaria', enfermaria: 5 } },
    mercado: { arte: 'tenda-mercado', icone: 'mercado', ouro: 250, material: 12, dias: 2, maximo: 2, tropas: [], renda: { ouro: 40 } },
    estrebaria: { arte: 'vila-2', icone: 'estabulo', ouro: 450, material: 20, dias: 4, tropas: ['cav'] },
    torre: { arte: 'cidade', icone: 'torre-de-mago', ouro: 400, material: 20, dias: 4, tropas: ['pir'], vigorMax: 5, adj: { com: 'campo', atqTipo: { arq: 1, pir: 1 } } },
    enfermaria: { arte: 'cidade-2', icone: 'hospital', ouro: 300, material: 15, dias: 3, tropas: [], enfermaria: 10, adj: { com: 'ermida' } },
    vigia: { arte: 'farol-torre', icone: 'torre', ouro: 200, material: 12, dias: 2, tropas: [], aviso: 3, defBase: 2 },
    salao: { arte: 'templo', icone: 'luz-sagrada', ouro: 700, material: 30, dias: 5, tropas: ['sen'], exige: ['forja', 'ermida'] },
    grifos: { icone: 'voar', ouro: 550, material: 25, dias: 4, tropas: ['gri'], arte: 'torre-redonda' }
  };
  const MELHORIA_EDIFICIO = { ouro: 250, material: 15, dias: 2, bonus: 50 };
  const CIDADELA_INICIAL = [null, null, null, 'quartel', null, 'campo', null, null, null];

  /* ---------- Dificuldades ----------
     guarnicao: tamanho das guarnições; crescimento: por leva; fortaleza: multiplicador extra das três fortalezas; ataque: bônus de Ataque do inimigo; ouro: renda mensal da base;
     enfermaria: % de baixas que voltam após vitória; retirada: idem após derrota; incursaoMede: força das incursões, sobre o valor do seu maior exército;
     incursaoIntervalo: meses entre elas; parada: meses sem tomar um lugar até a moral cair, e quanto cai por mês */
  /* incursaoRampa: tamanho das primeiras incursões, para o jogador aprender a se defender antes de precisar */
  const DIFICULDADES = {
    recruta: { icone: 'recrutas', milicia: 1, guarnicao: 0.85, crescimento: 0.03, fortaleza: 1, ataque: 0, ouro: 130, enfermaria: 55, incursaoRampa: [0.7, 0.85], incursaoMede: 0.4, incursaoPiso: 0.3, incursaoIntervalo: 9, parada: { dias: 12, moral: 1 }, retirada: 55 },
    veterano: { icone: 'medalha', milicia: 0.4, guarnicao: 1.55, crescimento: 0.03, fortaleza: 1, ataque: 0, ouro: 145, enfermaria: 45, incursaoRampa: [0.6, 0.8], incursaoMede: 1.35, incursaoVaria: 0.3, incursaoDesgaste: 3, folgaPasso: 0.15, incursaoPiso: 0.35, incursaoIntervalo: 7, parada: { dias: 7, moral: 2 }, retirada: 45 },
    implacavel: { icone: 'caveira', milicia: 0.3, guarnicao: 1.55, crescimento: 0.05, fortaleza: 1, ataque: 3, ouro: 125, enfermaria: 35, incursaoRampa: [0.65, 0.85], incursaoMede: 1.5, incursaoTeto: 2, incursaoVaria: 0.4, incursaoDesgaste: 0, folgaPasso: 0.1, moralDerrota: -12, incursaoPiso: 0.5, incursaoIntervalo: 7, parada: { dias: 6, moral: 3, piso: 0 }, retirada: 35 }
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
    /* Faixas de moral, até que valor cada uma vai: recrutas (%), moral de combate e renda de Ouro (%) */
    faixasMoral: [{ id: 'abatida', nome: 'Abatida', ate: 39, recr: -20, comb: -1, ouro: -15 }, { id: 'firme', nome: 'Firme', ate: 69, recr: 0, comb: 0, ouro: 0 }, { id: 'inspirada', nome: 'Inspirada', ate: 100, recr: 15, comb: 1, ouro: 10 }],
    moralMeio: 45, // para onde ela volta sozinha, um ponto por mês
    mesesFerido: 3, // quanto o general fica fora depois de uma derrota
    exaustaoRodada: 7,
    exaustaoPct: 35,
    rodadaMax: 20,
    tiroLongo: 6,
    velCarga: 6, // a partir daqui a tropa é rápida; se também não voa, é montada e as lanças a barram
    lancaMontada: 1.5, // dano das lanças contra montados, em qualquer golpe corpo a corpo
    oportunidade: 0.5, // parte do dano no golpe de quem vê o inimigo sair do seu lado
    debandada: 0.5,
    esquadroesCampo: 12,
    uniao: { muitos: 5, poucos: 2, regiao: 2 },
    inicio: { ouro: 400, material: 20, graca: 2, moral: 60, exercito: [['mil', 40], ['arq', 15], ['lan', 8]], reserva: ['mil', 'lan', 'arq'] },
    voluntariosMes: 0.12, // recrutas que chegam a cada mês sem leva, como parte dela
    segundoExercito: [['mil', 24], ['arq', 12], ['lan', 8]], // tropas de quem assume o segundo exército
    sobra: ['mil', 5], // quem escapa quando um exército é destruído
    milicia: 'mil',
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
    moralUnica: -5, // quando uma criatura única cai para sempre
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
    eclipseUsos: 4,
    treguaChefe: 7, // meses sem incursão depois de vencer um chefe
    titulos: { quase: 3 / 4, brasa: 1 / 3, rapida: 45, media: 70 } // parte dos lugares, na derrota; meses, na vitória
  };

  /* ---------- Arte do cenário ---------- */
  const AMBIENTE = { ornamento: 'ui/ornamento-titulo', capa: 'olivier/muralha-largo', conselho: 'olivier/conselho-largo', estandarte: ['map/estandarte-phelles', 'map/estandarte-cormyr'], estandarteInimigo: ['map/estandarte-horda', 'map/estandarte-inimigo'], estandarteLivre: ['map/estandarte-livre', 'map/estandarte-cormyr'], fumaca: ['map/ocupado'], cidadela: 'art/cena-campo', cenaGeneral: 'art/titulo-estandartes', pinturaVitoria: 'olivier/conselho-largo', pinturaDerrota: 'art/cena-campo', pinturaSalto: 'art/muralha-inverno', cenaRetrato: 'art/cena-campo', coroa: 'olivier' }; // as versões largas mostram o rosto ao lado do cartão
  const MUNDO = { arte: { luz: ['map/cormyr'], sombra: ['map/cormyr-sombra'] } };
  /* Onde fica o assunto de cada pintura, quando a carta corta o quadro */
  const FOCOS = { 'olivier/mapa': '50% 26%', 'olivier/neve': '50% 14%', 'olivier/trono': '50% 32%', 'olivier/conselho-largo': '46% 6%', 'olivier/muralha-largo': '44% 6%', 'art/guerreiro-solitario': '24% 30%', 'art/cavaleiro-moinho': '26% 40%', 'art/retirada': '72% 40%', 'art/queda-da-cidade': '16% 40%', 'art/muralha-inverno': '72% 50%', 'art/titulo-estandartes': '92% 6%' };
  /* O que está espalhado no campo de cada terreno de batalha */
  const PEDRAS = { 'batalha-ruinas': ['coluna-quebrada', 'monolito-inclinado', 'coluna-quebrada-2', 'muro-ruina'], 'batalha-covil': ['ossada', 'rochedo-vulcanico', 'cranio-chifres', 'rochedo-vulcanico'], 'batalha-deserto': ['cacto', 'mesa-arenito', 'ossada', 'cacto-2'], 'batalha-ravinas': ['rochedo', 'monolito-inclinado', 'arbusto-seco', 'rochedo-2'], 'batalha-floresta': ['arvore-morta', 'pedra-1', 'pedra-2', 'arbusto-seco'], 'batalha-grodd': ['muro-ruina', 'coluna-quebrada-2', 'pedra-3'], 'batalha-muralha': ['muro-ruina', 'pedra-2', 'pedra-3'], padrao: ['pedra-1', 'pedra-2', 'pedra-3', 'arvore-morta'] };

  /* ---------- Calendário e ritmo das cartas: valem enquanto a campanha não disser outra coisa ---------- */
  const MECANICA = { calendario: { crescimentoLeva: 6 / 7, mesesDeLeva: [3, 9], mesesDeInverno: [12, 1, 2] }, cartas: { intervaloPorta: 1, intervaloFio: 2, intervaloSolta: 4, maximoPorPorta: 2 } };

  const REG = typeof CAMPANHAS !== 'undefined' ? CAMPANHAS : require('./registro.js');
  REG.comum({ UNIDADES: Object.assign({}, ALIADOS, BESTIARIO), TRACOS, SONS, PODERES, NIVEIS, EDIFICIOS, MELHORIA_EDIFICIO, CIDADELA_INICIAL, DIFICULDADES, RECURSOS, REGRAS, AMBIENTE, MUNDO, FOCOS, PEDRAS, MECANICA });
})();
