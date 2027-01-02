/* A Guerra dos Goblins: conquistas e o que a conta do jogador precisa saber desta campanha. Só dados. */
(function (raiz) {
  'use strict';
  const Q = typeof module !== 'undefined' && module.exports ? require('../../js/conquistas.js') : raiz.CONQUISTAS;
  const ID = 'guerra-dos-goblins', VENCEU = { campo: 'venceu', op: '=', valor: true }, tem = m => ({ campo: 'marcas', op: 'tem', valor: m }), q = (id, nome, icone, dica, texto, todos, x) => Object.assign({ id, nome, icone, escopo: ID, dica, texto, todos }, x);
  Q.registrar({
    id: ID, nome: 'A Guerra dos Goblins', epoca: 'Helmlands, 1370 a 1371',
    generais: { aldren: 'Aldren Emmarask', helena: 'Helena Marliir', ulisses: 'Ulisses, o Desbravador' }, dificuldades: { recruta: 'Recruta', veterano: 'Veterano', implacavel: 'Implacável' },
    limites: { vitoria: { meses: 3, vitorias: 2, lugares: 0, abatidos: 40 }, teto: { versao: 999, meses: 60, ano: 1400, batalhas: 600, vitorias: 600, derrotas: 300, batalhasAMao: 600, baixas: 60000, recuperados: 60000, abatidos: 120000, incursoes: 600, lugares: 24, lugaresTotal: 24, decretos: 60, valas: 0 } },
    pontos: { base: 1200, tempo: { rapido: 8, lento: 24, vale: 500 }, nomes: { teto: 1500, vale: 500 }, derrota: { cada: 40, teto: 200 }, dificuldade: { recruta: 1, veterano: 1.5, implacavel: 2.2 } },
    /* Marcas que não vêm da frase de uma opção: finais, legados e desdobramentos */
    marcas: {
      'final-prisao': 'Final: A Segunda Prisão', 'final-nome': 'Final: O Nome Devolvido', 'final-paz': 'Final: A Paz dos Inimigos', 'final-dragoa': 'Final: Matador de Dragões', 'final-renascida': 'Final: Cidade Renascida', 'final-escudo': 'Final: Escudo de Cormyr', 'final-cinzas': 'Final: Coroa de Cinzas', 'final-cilada': 'Final: A Toalha de Mesa', 'final-fronteira': 'Final: O Que Ficou de Pé', 'final-retirada': 'Final: A Última Retirada', 'final-tempo': 'Final: A Guerra que Ficou', 'final-perdida': 'Final: Os Últimos de Arabel',
      'legado-seis': 'Seis colunas permaneceram em campo', 'legado-povo': 'Sete tavernas receberam seu nome', 'legado-bandeiras': 'Quatro casas penduraram o seu estandarte', 'cativos-livres': 'Os presos de Grodd voltaram para casa', 'depois-taverna': 'Todos foram apagar o próprio nome do quadro', 'mula-promovida': 'A mula virou cabo', 'taverna-arabel': 'A Tábua de Carvalho abriu as portas', 'zelador-paz': 'O zelador de Vorik soube que o mestre jantou', 'riscou-nome': 'Um nome foi riscado da lista de Crag',
      /* Nomes antigos: há partidas em andamento que ainda os levam ao Hall */
      'achou-blip': 'Onde Está Blip?: Pegar outra lanterna', 'deixou-blip': 'Onde Está Blip?: A coluna não pode esperar'
    },
    /* Companhias que podem ou não surgir (companhias.js) */
    unicas: { ogros: 'Brugg, Nanna e Toco', pat: 'Patrulheiros de Maeve', lad: 'Os Dedos Leves', drg: 'Ssarkhun, o dragão azul', leg: 'Os Vinte e Dois', mat: 'A Matilha de Blip', gpo: 'A Guarda do Segundo Portão', gan: 'Os Quatro Ganchos' },
    conquistas: [
      q('segunda-prisao', 'A Segunda Prisão', 'grimorio', 'Feche o círculo nas Sequoias.', 'A guarda passa de pai para filho.', [tem('final-prisao')]),
      q('quatro-tigelas', 'Quatro Tigelas', 'calice', 'Há quem lute por um caldeirão. Chegue ao fim com eles de pé.', 'O último da fila come primeiro. Ninguém explicou a regra.', [VENCEU, { campo: 'unicas', op: 'tem', valor: 'ogros' }]),
      q('casa-fecha', 'A Casa Fecha às Seis', 'forja', 'Desça uma escada que o rei proibiu e converse com quem a varre.', 'Ele perguntou se o mestre tinha jantado.', [tem('zelador-paz')], { secreta: true }),
      q('clausula-nona', 'Cláusula Nona', 'raio', 'Vença a guerra com um dragão na folha de pagamento.', 'Pagam em dia. Escrevem mal. Recomendo.', [VENCEU, { campo: 'unicas', op: 'tem', valor: 'drg' }]),
      q('ultima-carroca', 'A Última Rodada', 'calice', 'Erga a taverna de Brisa e, na véspera do fim, lembre-se dela.', 'Fizeram fila diante do quadro para apagar os próprios nomes. O seu, quem apagou foi ela.', [VENCEU, tem('taverna-arabel'), tem('depois-taverna')]),
      q('nome-devolvido', 'O Nome Devolvido', 'pergaminho', 'Uma oferenda, uma pergunta e uma página esquecida podem mudar o destino da dragoa.', 'Diante do rei, você leu em voz alta o nome que a Coroa tentou apagar.', [tem('final-nome')], { secreta: true }),
      q('artigo-quarto', 'O Artigo Quarto', 'justica', 'Ganhe a confiança de quem não quis marchar.', 'Era sobre poços. Pareceu comprido. É que eles nunca tinham tido um.', [tem('final-paz')]),
      q('cabo-mula', 'Cabo Mula', 'estabulo', 'Os livros de Osric precisam de transporte até no inverno.', 'Dois soldos, porque ela come por duas. Osric fez questão.', [tem('mula-promovida')], { secreta: true }),
      q('trinta-e-um', 'Trinta e Um', 'livro', 'Guarde uma lista, empreste uma pena e vá buscar os outros.', 'Nove voltaram, e cada um riscou o próprio nome com a mesma pena.', [tem('riscou-nome'), tem('cativos-livres')]),
      q('seis-bandeiras', 'Seis Bandeiras', 'bandeira', 'Termine a guerra com seis exércitos em campo.', 'Seis comandantes assinaram o último despacho da campanha.', [VENCEU, tem('legado-seis')]),
      q('nada-caiu', 'Nenhuma Pedra a Menos', 'muralha', 'Vença mantendo pelo menos 19 localidades habitadas sob seu controle.', 'Mesmo durante a invasão, as comunidades do norte mantiveram os laços com Cormyr.', [VENCEU, { campo: 'lugares', op: '>=', valor: 19 }]),
      q('noite-comprida', 'A Noite Mais Comprida', 'gelo', 'Vença a campanha na dificuldade Implacável.', 'Ninguém chegaria a todos a tempo. Você sabia, e escolheu mesmo assim.', [VENCEU, { campo: 'dif', op: '=', valor: 'implacavel' }])
    ]
  });
  if (typeof module !== 'undefined' && module.exports) module.exports = Q;
})(typeof window !== 'undefined' ? window : globalThis);
