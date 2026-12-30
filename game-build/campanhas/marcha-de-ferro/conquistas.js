/* A Marcha de Ferro: conquistas e o que a conta do jogador precisa saber desta campanha. Só dados.
   Campanha nova: copie este arquivo para a pasta dela e troque tudo. Entra depois de js/conquistas.js.
   "limites" e "pontos" são do servidor: recusam resultado impossível e montam a classificação. */
(function (raiz) {
  'use strict';
  const Q = typeof module !== 'undefined' && module.exports ? require('../../js/conquistas.js') : raiz.CONQUISTAS;
  const ID = 'marcha-de-ferro', VENCEU = { campo: 'venceu', op: '=', valor: true }, tem = m => ({ campo: 'marcas', op: 'tem', valor: m }), semMarca = m => ({ campo: 'marcas', op: 'naoTem', valor: m });
  Q.registrar({
    id: ID, nome: 'A Marcha de Ferro', epoca: 'Stonelands, 1455 a 1460',
    generais: { odila: 'Amaury Downshield', caio: 'Rashid Braelbane', ysolda: 'Marco Sorndrake' },
    dificuldades: { recruta: 'Recruta', veterano: 'Veterano', implacavel: 'Implacável' },
    limites: {
      vitoria: { meses: 15, vitorias: 9, lugares: 9, abatidos: 500 }, // menos que isto não é vitória possível
      teto: { versao: 999, meses: 600, ano: 1600, batalhas: 600, vitorias: 600, derrotas: 300, batalhasAMao: 600, baixas: 60000, recuperados: 60000, abatidos: 120000, incursoes: 400, lugares: 13, lugaresTotal: 13, decretos: 200, valas: 12 }
    },
    /* pontos = (base + tempo + nomes - derrotas) x dificuldade */
    pontos: { base: 1000, tempo: { rapido: 30, lento: 130, vale: 600 }, nomes: { teto: 1500, vale: 400 }, derrota: { cada: 40, teto: 200 }, dificuldade: { recruta: 1, veterano: 1.5, implacavel: 2.2 } },
    /* Tropas únicas que podem aparecer em "unicas" e "unicasPerdidas": { id: nome } */
    unicas: {},
    /* Escolhas que ficam no histórico do jogador, com a frase que as descreve */
    marcas: {
      'tobin-casa': 'Tobin Marl foi mandado para casa', 'tobin-ponte': 'Tobin Marl foi trabalhar na ponte', 'tobin-perdao': 'Tobin Marl foi perdoado',
      bebeu: 'A coluna bebeu do poço fora do mapa', oferta: 'Pão e sal ficaram ao lado do copo', espiou: 'Uma sentinela vigiou o poço',
      recibo: 'O cobrador do rei foi pago, e deu recibo', bota: 'O rei recebeu uma bota velha', 'cobrador-preso': 'O cobrador e o livro ficaram presos',
      'bebeu-vayle': 'O brinde de Vayle foi bebido', cobre: 'O filho de Marco levou o cobre', lavoura: 'Soldados ficaram morando com as famílias', sozinhas: 'As famílias receberam a terra e ficaram sós', adiou: 'As famílias voltaram para Arabel',
      agarrou: 'A mão da lanterna foi agarrada', ninhos: 'Os ninhos da colina foram poupados', queimou: 'Os ninhos baixos foram queimados', soltou: 'O grifo foi solto',
      soltos: 'Os escravos do túnel saíram livres', sapadores: 'Os escravos do túnel viraram sapadores, com soldo', ficaram: 'Os escravos do túnel ficaram na beira do lago',
      bobinas: 'As panelas viraram mastros', ficou: 'Todos os nomes foram ouvidos', escrito: 'O nome de Debor foi escrito', choveu: 'No lugar do nome, ficou escrito que choveu',
      assinou: 'A carta dos lordes foi assinada', entregou: 'A carta dos lordes foi entregue à Rainha', confiou: 'O sargento Garrick ficou com a barra do portão',
      'cerca-roca': 'A roça teve razão', 'cerca-pasto': 'O pasto teve razão', 'cerca-juntos': 'Os dois levantaram a cerca', emenda: 'Os termos do rei foram aceitos, com uma emenda', enganou: 'A conversa com o rei foi só para ganhar tempo'
    },
    /* De cada grupo, no máximo uma */
    exclusivas: [['tobin-casa', 'tobin-ponte', 'tobin-perdao'], ['bebeu', 'oferta', 'espiou'], ['recibo', 'bota', 'cobrador-preso'], ['lavoura', 'sozinhas', 'adiou'], ['ninhos', 'queimou'], ['soltos', 'sapadores', 'ficaram'], ['escrito', 'choveu'], ['assinou', 'entregou'], ['cerca-roca', 'cerca-pasto', 'cerca-juntos'], ['emenda', 'enganou']],
    conquistas: [
      { id: 'ate-o-ultimo-nome', nome: 'Até o Último Nome', icone: 'livro', escopo: ID, dica: 'Na noite de Hawkhar, fique até a Rainha fechar o livro.', texto: 'A Rainha leu os mortos no pátio, de pé, na neve. Você ficou até o fim, e os barris esperaram.', todos: [tem('ficou')] },
      { id: 'viga-de-tobin', nome: 'A Viga de Tobin', icone: 'materiais', escopo: ID, dica: 'Dê um rapaz ao sargento e, quando o portão cair, confie nos dois.', texto: 'O aríete partiu a tranca, e quem segurou a viga foram um sargento e o desertor que ele pediu emprestado. O apito nunca tocou.', todos: [tem('tobin-ponte'), tem('confiou')] },
      { id: 'troco-certo', nome: 'Troco Certo', icone: 'ouro', escopo: ID, secreta: true, dica: 'Pague o que o rei cobra, guarde o recibo e tome o castelo dele.', texto: 'No trono vazio de Neidlig havia um cobre em cima do nosso recibo: o troco do pedágio.', todos: [VENCEU, tem('recibo')] },
      { id: 'soldo-igual', nome: 'Soldo Igual', icone: 'oficina', escopo: ID, dica: 'Contrate quem saiu do túnel de Teerac e leve a marcha até o fim.', texto: 'Quarenta e um goblins cavaram ao nosso lado e receberam o mesmo soldo, com carta de baixa. Um deles emoldurou a carta.', todos: [VENCEU, tem('sapadores')] },
      { id: 'linha-em-branco', nome: 'A Linha em Branco', icone: 'pergaminho', escopo: ID, secreta: true, dica: 'Há um nome que pede para não ser escrito. Termine a marcha sem escrevê-lo.', texto: 'No livro da Marcha há uma linha só com a data. Os eruditos acham que foi esquecimento. No deserto, sabem a quem agradecer.', todos: [VENCEU, semMarca('escrito'), semMarca('choveu')] },
      { id: 'cinco-invernos', nome: 'Cinco Invernos de Ferro', icone: 'gelo', escopo: ID, dica: 'Vença A Marcha de Ferro em Implacável.', texto: 'O inimigo teve mais gente, mais comida e mais tempo. Mesmo assim, no mapa novo, o norte está pintado de púrpura.', todos: [VENCEU, { campo: 'dif', op: '=', valor: 'implacavel' }] }
    ]
  });
  if (typeof module !== 'undefined' && module.exports) module.exports = Q;
})(typeof window !== 'undefined' ? window : globalThis);
