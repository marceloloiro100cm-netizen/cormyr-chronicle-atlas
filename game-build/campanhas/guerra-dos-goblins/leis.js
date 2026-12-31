/* As leis de emergência. Cada uma das cinco áreas é uma linha: quatro questões que se liberam em ordem e, no fim, a Lei Maior.
   Cada questão tem duas respostas, e só uma vale por vez. A Lei Maior pede a linha inteira decidida e um rumo: quatro leis em vigor da mesma via.
   ef: o que acontece uma vez, ao assinar. vale: o que pesa todos os dias enquanto a lei estiver em vigor (os nomes estão em EFEITOS_LEI, js/frente.js).
   acao: habilidade que a lei libera. via: para onde a lei puxa o governo ('voz' ou 'ferro'). Texto de efeito não se escreve aqui: a tela o tira dos números. */
(function () {
  'use strict';
  const LEIS = {}, QUESTOES = [], CARTAS = {};
  const q = (id, area, nome, pergunta, hoje, a, b, x) => { [a, b].forEach(([k, l]) => { LEIS[k] = l; }); QUESTOES.push(Object.assign({ id, area, nome, pergunta, hoje, leis: [a[0], b[0]] }, x)); };
  const AREAS = {
    pao: { nome: 'Pão', icone: 'comida', texto: 'Quem come, quanto e de onde vem.' }, trabalho: { nome: 'Trabalho', icone: 'oficina', texto: 'Quem trabalha, até quando e por quanto.' },
    ordem: { nome: 'Ordem', icone: 'justica', texto: 'Quem guarda a rua e quem julga.' }, povo: { nome: 'Povo', icone: 'vila', texto: 'O que se deve a quem ficou.' }, exercito: { nome: 'Exército', icone: 'exercito', texto: 'Quem luta, por quê e com que botas.' }
  };
  /* Para onde as leis somadas puxam. Cada degrau vale enquanto houver leis bastantes em vigor */
  const VIAS = {
    voz: { nome: 'Voz do Povo', icone: 'conselho', texto: 'A cidade decide junto. Demora mais e dura mais.', graus: [{ n: 3, nome: 'Portas abertas', vale: { milicia: 10, esperancaDia: .1 } }, { n: 6, nome: 'Assembleia de bairro', vale: { recrutas: 10, insatisfDia: -.15 } }, { n: 10, nome: 'Assembleia do Norte', vale: { piso: 35, legitDia: .1 } }] },
    ferro: { nome: 'Mão de Ferro', icone: 'ferro', texto: 'Uma ordem só, cumprida depressa. A conta vem depois.', graus: [{ n: 3, nome: 'Ordem do dia', vale: { obra: -10, custoObra: -5 } }, { n: 6, nome: 'Estado de sítio', vale: { moral: 1, esperancaDia: -.1 } }, { n: 10, nome: 'Regência de Guerra', vale: { folga: 15, espera: -1 } }] }
  };

  /* ---------- Pão ---------- */
  q('racao', 'pao', 'A ração', 'O trigo não chega para sempre. Quanto cada um leva para casa?', 'Cada família leva o de costume.',
    ['racoes', { nome: 'Rações Reduzidas', icone: 'comida', via: 'ferro', texto: 'Uma concha a menos por pessoa. Osric mandou fundir conchas menores, para ninguém precisar olhar.', ef: { insatisf: 6 }, vale: { consumo: -20, insatisfDia: .15 } }],
    ['fartas', { nome: 'Ração Cheia', icone: 'suprimentos', via: 'voz', texto: 'Quem sobe à muralha com fome desce antes da hora. A ração fica inteira enquanto houver trigo.', ef: { insatisf: -5, esperanca: 3 }, vale: { consumo: 10, esperancaDia: .15 } }]);
  q('fila', 'pao', 'A fila', 'Há uma fila só, e todos querem saber quem fica na frente.', 'Quem chega primeiro come primeiro.',
    ['igualitaria', { nome: 'Ração Igualitária', icone: 'justica', via: 'voz', texto: 'Lorde e carregador na mesma fila, com a mesma tigela.', ef: { esperanca: 6, casa: { marliir: -8 } }, vale: { insatisfDia: -.2 }, acao: { nome: 'Mesa Comprida', texto: 'Uma mesa atravessa o mercado inteiro. Todos trazem a própria cadeira.', espera: 12, ef: { comida: -30, esperanca: 6, casa: { marliir: -2 } } } }],
    ['prioridade', { nome: 'Prioridade Militar', icone: 'exercito', via: 'ferro', texto: 'Quem carrega lança come antes. Os outros esperam com o cheiro.', ef: { esperanca: -8 }, vale: { moral: 1, insatisfDia: .1 } }]);
  q('cozinha', 'pao', 'A cozinha', 'Mil fogões acesos gastam lenha e pão. Dá para fazer melhor?', 'Cada casa cozinha o seu.',
    ['cozinhas', { nome: 'Cozinhas Comuns', icone: 'calice', via: 'voz', texto: 'Panela grande rende. E ninguém janta sozinho.', ef: { material: -40, esperanca: 2 }, vale: { consumo: -10 }, acao: { nome: 'Sopa para Todos', texto: 'As cozinhas ficam abertas até a última tigela.', espera: 10, ef: { comida: -45, insatisf: -8, esperanca: 2 } } }],
    ['quintais', { nome: 'Hortas de Quintal', icone: 'fazenda', texto: 'Nabo no cemitério, couve no telhado, feijão na varanda do conselho.', ef: { material: -30 }, vale: { comidaDia: 8 } }]);
  q('celeiro', 'pao', 'O celeiro alheio', 'Há trigo guardado em porões particulares. Todos sabem em quais.', 'O que é particular fica com o dono.',
    ['indenizada', { nome: 'Requisição Indenizada', icone: 'escrever', via: 'voz', texto: 'A Coroa leva o trigo e deixa um recibo. Osric assina cada um.', ef: { comida: 160, legit: 2, marca: 'divida-celeiros' }, vale: { ouroDia: -4 } }],
    ['compulsoria', { nome: 'Requisição Compulsória', icone: 'carregar', via: 'ferro', texto: 'A guarda bate, conta os sacos e sai com eles. Ninguém assina nada.', ef: { comida: 240, legit: -8, casa: { mercadores: -10, marliir: -4 } }, vale: { comidaDia: 4, insatisfDia: .1 } }]);

  /* ---------- Trabalho ---------- */
  q('jornada', 'trabalho', 'A jornada', 'O sol se põe e a muralha ainda tem um buraco.', 'Trabalha-se de sol a sol.',
    ['turno', { nome: 'Turno Estendido', icone: 'esperar', via: 'ferro', texto: 'Tochas nos andaimes. Quem dorme é porque caiu.', ef: { insatisf: 6 }, vale: { obra: -25, insatisfDia: .25 }, acao: { nome: 'Mutirão', texto: 'Três noites seguidas, com todos os braços da cidade.', espera: 10, ef: { obrasDias: -2, insatisf: 5 } } }],
    ['descanso', { nome: 'Dia de Descanso', icone: 'luz-sagrada', via: 'voz', texto: 'Um dia em cada dez, os martelos ficam na parede.', ef: { esperanca: 4 }, vale: { obra: 10, insatisfDia: -.3 } }]);
  q('maos', 'trabalho', 'As mãos', 'Há gente parada nos acampamentos e obra parada na cidade.', 'Quem sabe o ofício trabalha. Quem não sabe assiste.',
    ['abrigo-trabalho', { nome: 'Trabalho por Abrigo', icone: 'mina', via: 'ferro', texto: 'Um dia de pedreira vale uma noite de teto.', ef: { esperanca: -5 }, vale: { materialDia: 7, insatisfDia: .1 } }],
    ['oficios', { nome: 'Escola de Ofícios', icone: 'forja', texto: 'Cada mestre recebe três aprendizes. Um deles sempre é canhoto e tem razão.', ef: { ouro: -60, casa: { brassfinger: 5 } }, vale: { custoObra: -15 } }]);
  q('comercio', 'trabalho', 'O mercado', 'Um pão custa o dobro do que custava no mês passado.', 'Cada um cobra o que consegue.',
    ['tabela', { nome: 'Preço Tabelado', icone: 'decreto', via: 'voz', texto: 'A lista fica na porta do mercado, à altura dos olhos de uma criança.', ef: { insatisf: -4, casa: { mercadores: -10 } }, vale: { cidadeOuro: -15, insatisfDia: -.2 } }],
    ['livre', { nome: 'Mercado Livre', icone: 'mercado', texto: 'Quem trouxer mercadoria pela estrada cobra o que quiser. E eles trazem.', ef: { casa: { mercadores: 10 } }, vale: { cidadeOuro: 25, insatisfDia: .15 }, acao: { nome: 'Feira Franca', texto: 'Três dias sem imposto. A Coroa cobra pelo lugar das barracas.', espera: 12, ef: { ouro: 90, insatisf: 3 } } }]);
  q('divida', 'trabalho', 'As dívidas', 'Metade da cidade deve à outra metade.', 'Dívida é dívida.',
    ['dividas', { nome: 'Suspensão de Dívidas', icone: 'escudo-quebrado', via: 'voz', texto: 'Ninguém cobra ninguém até a paz.', ef: { esperanca: 6, casa: { mercadores: -12 } }, vale: { insatisfDia: -.2 } }],
    ['bonus', { nome: 'Títulos de Guerra', icone: 'ouro', texto: 'A Coroa pede emprestado e promete devolver com juros. Na taverna, apostam em qual rei vai pagar.', ef: { ouro: 260, legit: -2, marca: 'titulos-guerra' }, vale: { ouroDia: -5 } }]);

  /* ---------- Ordem ---------- */
  q('guarda', 'ordem', 'A guarda', 'Os soldados estão na muralha. Quem olha pelas ruas?', 'Quem gritar mais alto.',
    ['guarda', { nome: 'Guarda Civil', icone: 'defesa', via: 'ferro', texto: 'Braçadeira, apito e soldo. Metade deles nunca tinha apitado.', ef: { ouro: -60, legit: 3 }, vale: { milicia: 30 }, acao: { nome: 'Ronda Geral', texto: 'Todas as ruas, na mesma noite, de lanterna acesa.', espera: 12, ef: { ouro: -30, insatisf: -5, pressao: { passo: -10 } } } }],
    ['vizinhos', { nome: 'Ronda de Vizinhos', icone: 'recrutas', via: 'voz', texto: 'Cada rua escolhe quem vigia. A rua do Curtume escolheu a avó.', ef: { esperanca: 3 }, vale: { milicia: 12, insatisfDia: -.15 } }]);
  q('noite', 'ordem', 'A noite', 'Depois que escurece, ninguém sabe quem anda na rua.', 'Cada um volta para casa quando quer.',
    ['toque', { nome: 'Toque de Recolher', icone: 'portao', via: 'ferro', texto: 'Rua vazia, portas trancadas. Quando há ataque, a guarda sabe onde está cada um.', ef: { insatisf: 5, legit: 2 }, vale: { civis: -30 } }],
    ['lampioes', { nome: 'Lampiões Acesos', icone: 'luz-sagrada', via: 'voz', texto: 'Um lampião em cada esquina, pago pela Coroa. As crianças os contam antes de dormir.', ef: { ouro: -30 }, vale: { ouroDia: -2, esperancaDia: .15 } }]);
  q('justica', 'ordem', 'A justiça', 'Pegaram um homem com três sacos de farinha. Eram para vender.', 'O caso espera o juiz do rei, que está em Suzail.',
    ['tribunal', { nome: 'Tribunal de Guerra', icone: 'justica', via: 'ferro', texto: 'Sentença no mesmo dia, lida em pé.', ef: { insatisf: -8, legit: -6 }, vale: { insatisfDia: -.1, legitDia: -.05 }, acao: { nome: 'Julgamento Público', texto: 'O banco dos réus vai para o meio da praça.', espera: 14, ef: { insatisf: -14, esperanca: -5, legit: -2 } } }],
    ['juri', { nome: 'Júri de Moradores', icone: 'conselho', via: 'voz', texto: 'Sete nomes tirados de um chapéu. Demora, e eles discutem alto.', ef: { insatisf: -3 }, vale: { legitDia: .1 } }]);
  q('poder', 'ordem', 'A última palavra', 'Quando todos discordam, alguém decide. Quem?', 'Você decide, e ouve quem estiver perto.',
    ['marcial', { nome: 'Lei Marcial', icone: 'ferro', via: 'ferro', texto: 'Acaba com o protesto. Acaba com muita coisa.', ef: { insatisf: -15, legit: -12, esperanca: -6 }, vale: { folga: 12, legitDia: -.1 }, acao: { nome: 'Esvaziar as Ruas', texto: 'A cavalaria passa uma vez. Não precisa passar duas.', espera: 14, ef: { insatisf: -20, esperanca: -8, legit: -4 } } }],
    ['conselho', { nome: 'Conselho Civil', icone: 'conselho', via: 'voz', texto: 'Um padeiro, uma parteira e um coveiro votam ao seu lado. O coveiro vota por último.', ef: { legit: 10, casa: { marliir: -5 } }, vale: { legitDia: .15, insatisfDia: -.1 }, acao: { nome: 'Convocar o Conselho', texto: 'Portas abertas, uma pergunta por rua, e resposta na hora.', espera: 12, ef: { ouro: -20, insatisf: -10, legit: 3 } } }], { ato: 3 });

  /* ---------- Povo ---------- */
  q('teto', 'povo', 'O teto', 'Os refugiados dormem nas carroças. O frio chega antes deles.', 'Cada um se arranja.',
    ['abrigos', { nome: 'Abrigos Públicos', icone: 'igreja', via: 'voz', texto: 'Templos e armazéns abertos à noite. Os ratos reclamaram.', ef: { material: -80, esperanca: 5 }, vale: { civis: -20, insatisfDia: -.1 }, promete: 'Cumpre a promessa de dar teto em Arabel.' }],
    ['aposento', { nome: 'Aposento Obrigatório', icone: 'vila', via: 'ferro', texto: 'Casa com cama vazia recebe hóspede. A guarda conta as camas.', ef: { insatisf: 8, casa: { marliir: -5 } }, vale: { civis: -20, materialDia: 3 } }]);
  q('feridos', 'povo', 'Os feridos', 'Há mais feridos do que mãos.', 'Atende-se quem gritar.',
    ['maos-templo', { nome: 'Mãos do Templo', icone: 'hospital', texto: 'Quem não luta aprende a trocar um curativo. As sacerdotisas não elogiam ninguém.', ef: { casa: { templos: 6 } }, vale: { cura: 10, ouroDia: -3 } }],
    ['triagem', { nome: 'Triagem de Campo', icone: 'sangramento', via: 'ferro', texto: 'Uma fita verde, uma amarela, uma preta. Todos aprenderam depressa o que é a preta.', ef: { esperanca: -4 }, vale: { cura: 5, remedioDia: 1 } }]);
  q('mortos', 'povo', 'Os mortos', 'As famílias perguntam o que a Coroa deve a elas.', 'Uma carta, quando dá tempo.',
    ['familias', { nome: 'Auxílio às Famílias', icone: 'recrutas', via: 'voz', texto: 'O soldo de quem não voltou continua a ser pago. Osric leva pessoalmente.', ef: { ouro: -60, esperanca: 6, legit: 4 }, vale: { ouroDia: -4, esperancaDia: .15 } }],
    ['memoria', { nome: 'Muro dos Nomes', icone: 'escrever', texto: 'Cada nome gravado na muralha leste, na ordem em que caiu.', ef: { material: -30, moralTodos: 6 }, vale: { moralDia: .4 } }]);
  q('fe', 'povo', 'A fé', 'Os templos nunca estiveram tão cheios.', 'Reza quem quer, onde quer.',
    ['vigilia', { nome: 'Vigília dos Templos', icone: 'luz-sagrada', texto: 'Uma vela em cada janela, da primeira à última rua.', ef: { ouro: -30, casa: { templos: 5 } }, vale: { esperancaDia: .2 }, acao: { nome: 'Noite das Velas', texto: 'A cidade inteira apaga os lampiões e acende uma vela por pessoa.', espera: 12, ef: { ouro: -25, esperanca: 7 } } }],
    ['capelaes', { nome: 'Capelães de Campanha', icone: 'fe', texto: 'Cada coluna leva um sacerdote. Nem todos sabem montar.', ef: { casa: { templos: 5 } }, vale: { moral: 1, ouroDia: -3 } }]);

  /* ---------- Exército ---------- */
  q('alistamento', 'exercito', 'O alistamento', 'Faltam braços na muralha.', 'Alista-se quem aparece.',
    ['voluntarios', { nome: 'Milícia Voluntária', icone: 'bandeira', via: 'voz', texto: 'Uma mesa, um livro e uma pena. Quem assina pode ler o que assinou.', ef: { esperanca: 2 }, vale: { recrutas: 20 }, acao: { nome: 'Chamado às Armas', texto: 'Myrmeen lê a lista das vagas na praça, em voz alta.', espera: 15, ef: { ouro: -40, tropas: { mil: 18 } } } }],
    ['compulsorio', { nome: 'Recrutamento Compulsório', icone: 'infantaria', via: 'ferro', texto: 'Um homem por casa. A casa escolhe qual.', ef: { insatisf: 10, legit: -5 }, vale: { recrutas: 40, insatisfDia: .15 }, acao: { nome: 'Leva Forçada', texto: 'A guarda bate de porta em porta antes do amanhecer.', espera: 15, ef: { tropas: { mil: 32 }, insatisf: 10, esperanca: -4 } } }]);
  q('desertores', 'exercito', 'Os desertores', 'Alguns fugiram. A maioria está a um dia de marcha, em casa.', 'O capitão de cada coluna resolve.',
    ['anistia', { nome: 'Anistia de Desertores', icone: 'portal', via: 'voz', texto: 'Quem fugiu pode voltar sem corda. Traz a lança, se ainda a tiver.', ef: { tropas: { mil: 20 }, casa: { emmarask: -8 } }, vale: { recrutas: 5, insatisfDia: -.05 } }],
    ['corda', { nome: 'Disciplina de Ferro', icone: 'medo', via: 'ferro', texto: 'A forca fica à vista do pátio de formatura. Ainda não foi usada. Todos sabem que funciona.', ef: { esperanca: -5, casa: { emmarask: 5 } }, vale: { moral: 1 } }]);
  q('marcha', 'exercito', 'A marcha', 'O pedido de socorro sempre chega antes da coluna.', 'Marcha-se o que as botas aguentam.',
    ['marcha', { nome: 'Marcha Forçada', icone: 'bota', via: 'ferro', texto: 'Parte-se antes do sol e chega-se depois dele. As botas pagam.', ef: { moralTodos: -8 }, vale: { marcha: 1, moralDia: -.2 } }],
    ['comboios', { nome: 'Comboios de Carroças', icone: 'logistica', texto: 'O pão vai na frente, a coluna vai atrás e ninguém precisa bater de porta em porta.', ef: { material: -40 }, vale: { provisoes: 3, consumo: -5 } }]);
  q('soldo', 'exercito', 'O soldo', 'Lutam por Cormyr. Também lutam pelo soldo, que está atrasado.', 'Paga-se o de sempre, quando há.',
    ['soldo-dobro', { nome: 'Soldo Reforçado', icone: 'ouro', texto: 'A Coroa acrescenta uma gratificação ao soldo de campanha. O que faltar no tesouro ficará em dívida com a tropa.', ef: { moralTodos: 12 }, vale: { soldo: 60, recrutas: 15, moralDia: .3 } }],
    ['terras', { nome: 'Promessa de Terras', icone: 'escrever', via: 'voz', texto: 'Os veteranos poderão requerer terras livres à Coroa. Só o selo real confirma a concessão.', ef: { legit: -3, casa: { emmarask: -3, wyrvar: -3, marliir: -3 } }, vale: { soldo: -30, recrutas: 10 } }]);

  /* ---------- As Leis Maiores: o fim de cada linha ---------- */
  const maior = (id, area, nome, pergunta, voz, ferro) => q(id, area, nome, pergunta, 'Ninguém ousou perguntar ainda.', [voz[0], Object.assign({ via: 'voz' }, voz[1])], [ferro[0], Object.assign({ via: 'ferro' }, ferro[1])], { maior: true, rumo: 4 });
  maior('pao-maior', 'pao', 'De quem é o trigo?', 'As conchas, as filas e os porões levaram a esta pergunta.',
    ['celeiro-povo', { nome: 'Celeiro do Povo', icone: 'castelo', texto: 'Um celeiro só, no meio da cidade, com vinte e seis chaves. Os padeiros sorteiam quem abre.', ef: { ouro: -100, material: -120, casa: { marliir: -10 } }, vale: { consumo: -15, comidaDia: 12, esperancaDia: .2 }, acao: { nome: 'Banquete da Muralha', texto: 'Mesas de ponta a ponta das ameias. Do outro lado, sentem o cheiro.', espera: 18, ef: { comida: -90, esperanca: 12, insatisf: -12, moralTodos: 8 } } }],
    ['intendencia', { nome: 'Intendência de Guerra', icone: 'suprimentos', texto: 'Todo pão passa por uma mesa, um carimbo e um soldado. Osric tem quarenta ajudantes e nenhum amigo.', ef: { legit: -6, esperanca: -6 }, vale: { consumo: -25, provisoes: 4, insatisfDia: .2 }, acao: { nome: 'Requisição Geral', texto: 'Portas, porões, telhados e colchões. Tudo num dia.', espera: 18, ef: { comida: 220, insatisf: 10, legit: -3 } } }]);
  maior('trabalho-maior', 'trabalho', 'De quem é a obra?', 'A cidade trabalha como nunca. Falta dizer para quem.',
    ['guildas', { nome: 'Carta das Guildas', icone: 'forja', texto: 'Quem faz decide como se faz. A Coroa paga, os mestres assinam e os aprendizes finalmente comem à mesa.', ef: { ouro: -180, legit: 4 }, vale: { custoObra: -20, obra: -10, cidadeOuro: 15, materialDia: 4 }, acao: { nome: 'Dia da Obra', texto: 'A cidade inteira sobe no andaime, com pão, vinho e um alaúde.', espera: 16, ef: { ouro: -60, obrasDias: -3, esperanca: 4 } } }],
    ['servico', { nome: 'Serviço Obrigatório', icone: 'mina', texto: 'Dos catorze aos sessenta, todos têm um número, uma ferramenta e um turno.', ef: { insatisf: 10, esperanca: -6 }, vale: { obra: -30, materialDia: 12, insatisfDia: .25 }, acao: { nome: 'Noite Branca', texto: 'Ninguém dorme até a última pedra. O sino toca de hora em hora.', espera: 16, ef: { obrasDias: -4, insatisf: 9 } } }]);
  maior('ordem-maior', 'ordem', 'Quem governa o norte?', 'O rei está longe. A pergunta, não.',
    ['carta-norte', { nome: 'Carta do Norte', icone: 'escrever', texto: 'As vilas pactuam o socorro mútuo. Tributos e justiça aguardam a ratificação de Azoun IV.', ef: { ouro: -100, legit: 8, casa: { coroa: -8 } }, vale: { legitDia: .25, insatisfDia: -.25, milicia: 20 }, acao: { nome: 'Grande Assembleia', texto: 'Cada vila manda uma cadeira e alguém para sentar nela.', espera: 18, ef: { ouro: -50, insatisf: -18, esperanca: 8, legit: 4 } } }],
    ['regencia', { nome: 'Regência de Arabel', icone: 'coroa', texto: 'Por delegação de Azoun IV, o comando militar administra Arabel até a paz ou a revogação do mandato.', ef: { legit: -10, casa: { coroa: 6, marliir: -8 } }, vale: { espera: -1, folga: 12, moral: 1, legitDia: -.15 }, acao: { nome: 'Decreto de Regente', texto: 'Uma assinatura, sem leitura e sem perguntas.', espera: 18, ef: { ouro: 150, material: 100, legit: -5 } } }]);
  maior('povo-maior', 'povo', 'Quem é dos nossos?', 'Chegou gente de seis vilas. Ninguém foi embora.',
    ['casa-comum', { nome: 'Casa Comum', icone: 'igreja', texto: 'Quem entra pelo portão é daqui. A sacerdotisa tirou a palavra “refugiado” dos livros.', ef: { material: -150, casa: { templos: 8 } }, vale: { civis: -35, cura: 10, esperancaDia: .3, ouroDia: -8 }, acao: { nome: 'Portas Abertas', texto: 'Por três dias, nenhuma porta de Arabel fica trancada.', espera: 16, ef: { comida: -60, remedio: 15, esperanca: 8 } } }],
    ['registro', { nome: 'Registro Geral', icone: 'decreto', texto: 'Nome, ofício, rua e uma marca de tinta no pulso. A tinta sai em um mês. O livro fica.', ef: { legit: -5, esperanca: -4 }, vale: { recrutas: 15, civis: -25, ouroDia: 6, insatisfDia: .15 }, acao: { nome: 'Recontagem', texto: 'Todos na rua, em fila, com o pulso à mostra.', espera: 16, ef: { ouro: 80, tropas: { mil: 12 }, insatisf: 6 } } }]);
  maior('exercito-maior', 'exercito', 'Que exército é este?', 'Começaram como patrulha. Já não cabem na palavra.',
    ['exercito-povo', { nome: 'Exército do Povo', icone: 'bandeira', texto: 'Os sargentos são eleitos. O primeiro foi um tanoeiro, e ele chorou.', ef: { ouro: -150, casa: { emmarask: -6 } }, vale: { recrutas: 30, milicia: 30, moralDia: .4 }, acao: { nome: 'Levante do Norte', texto: 'Tochas de colina em colina, até onde alguém souber responder.', espera: 20, ef: { ouro: -90, tropas: { mil: 30, lan: 10 } } } }],
    ['legiao-norte', { nome: 'Legião do Norte', icone: 'cavaleiro', texto: 'Um estandarte, um passo, uma voz. Os veteranos já não perguntam de que vila alguém veio.', ef: { material: -120, esperanca: -4 }, vale: { moral: 1, marcha: 1, recrutas: 10, soldo: 30 }, acao: { nome: 'Ordem de Ferro', texto: 'Uma ordem lida três vezes, ao amanhecer, diante de todas as colunas.', espera: 16, ef: { moralTodos: 20, insatisf: 6 } } }]);

  /* ---------- O que as leis fazem com a cidade ---------- */
  const carta = (id, lei, dias, arte, titulo, quem, texto, opcoes) => { CARTAS['lei-' + id] = { governo: {lei,dias}, rara: true, titulo, quem, arte: 'helmlands/' + arte, quando: { lei, depois: ['lei:' + lei, dias] }, texto, opcoes: opcoes.map(([oid, rotulo, ef, resposta]) => ({ id: oid, rotulo, ef, texto: resposta })) }; };
  carta('fila', 'igualitaria', 6, 'promessa', 'O Lorde na Fila', 'Mercado de Arabel', 'Um Marliir esperou duas horas atrás de uma lavadeira. Quando chegou a vez dele, a sopa tinha acabado.\n\n“Isto é um absurdo”, disse ele.\n\n“Foi mesmo”, respondeu a lavadeira. “Ontem, comigo.”', [
    ['fila', 'A fila é a fila', { casa: { marliir: -6 }, insatisf: -8 }, 'Ele voltou no dia seguinte, uma hora mais cedo. Trouxe um banquinho. A lavadeira pediu emprestado.'],
    ['tigela', 'Dar a ele a sua tigela', { esperanca: 3, legit: 4 }, 'Você jantou pão. No dia seguinte, três pessoas ofereceram a delas a você. Nenhuma era Marliir.'],
    ['porta', 'Abrir uma porta lateral para as casas nobres', { casa: { marliir: 10 }, insatisf: 8, esperanca: -4 }, 'A porta lateral ganhou uma cortina, para ninguém ver quem entrava. Todos sabiam os nomes.']]);
  carta('cheiro', 'prioridade', 7, 'praca', 'O Cheiro do Quartel', 'Rua do Curtume', 'O vento mudou, e o cheiro da carne do quartel atravessou a rua do Curtume. As crianças foram atrás dele e ficaram olhando pela grade.\n\nOs soldados pararam de comer.', [
    ['grade', 'Mandar abrir a grade', { comida: -35, insatisf: -9, esperanca: 4 }, 'Cada soldado escolheu uma criança e dividiu o prato. O sargento fingiu contar as lanças.'],
    ['longe', 'Mudar a cozinha do quartel de lugar', { material: -15, insatisf: -3 }, 'Agora o vento leva o cheiro para o rio. As crianças ainda passam pela grade, por hábito.'],
    ['ordem', 'Mandar os soldados terminarem', { moralTodos: -5, insatisf: 5 }, 'Terminaram. Nenhum repetiu.']]);
  carta('porao', 'compulsoria', 6, 'trigo', 'O Porão da Viúva', 'Osric Penabranca', 'A guarda encontrou sessenta sacos no porão de uma viúva. Ela pediu para ficar com quatro.\n\n“São para a primavera”, explicou. “Se não plantarem, no ano que vem vocês vêm buscar o quê?”', [
    ['quatro', 'Deixar os quatro sacos', { comida: 90, esperanca: 4, marca: 'semente-viuva' }, 'Osric anotou “cinquenta e seis”. Foi o único erro de soma da vida dele.'],
    ['tudo', 'Levar os sessenta', { comida: 100, insatisf: 6, legit: -3 }, 'Ela ajudou a carregar. No fim, varreu o porão e deixou a porta aberta.'],
    ['pagar', 'Pagar pelos sacos', { comida: 90, ouro: -80, legit: 5 }, 'A viúva contou as moedas e devolveu uma. “Os ratos comeram um saco”, disse.']]);
  carta('andaime', 'turno', 8, 'retomada', 'O Andaime', 'Mestre de obras', 'Um pedreiro dormiu em pé, no quarto andar do andaime. Caiu em cima de um monte de palha, acordou e pediu desculpas.\n\n“O próximo não vai ter palha”, diz o mestre de obras.', [
    ['dormir', 'Parar tudo por uma noite', { insatisf: -10, esperanca: 3 }, 'A cidade ficou tão quieta que muita gente acordou assustada. O pedreiro dormiu catorze horas.'],
    ['palha', 'Comprar mais palha', { ouro: -40, insatisf: -3 }, 'Puseram palha embaixo de todos os andaimes. O mestre de obras pediu desculpas ao pedreiro.'],
    ['seguir', 'A muralha não dorme', { obrasDias: -2, insatisf: 7 }, 'Terminaram antes do prazo. Há uma mancha na pedra nova, à altura do quarto andar. Ninguém perguntou.']]);
  carta('feira', 'livre', 7, 'conselho', 'O Preço da Vela', 'Guilda dos mercadores', 'Uma vela custa hoje o que custava uma galinha. A guilda mandou um recado educado: “O preço sobe porque a estrada é perigosa.”\n\nMyrmeen pôs duas velas na mesa. “Uma eu comprei. A outra veio da mesma caixa, pela metade do preço, porque pedi de armadura.”', [
    ['vergonha', 'Ler os preços na praça, com os nomes', { insatisf: -8, casa: { mercadores: -8 }, legit: 4 }, 'No fim da tarde, as velas tinham voltado ao preço antigo. As galinhas também, por precaução.'],
    ['imposto', 'Cobrar um imposto sobre as velas', { ouro: 120, insatisf: 5 }, 'A guilda pagou sem reclamar. O preço subiu no dia seguinte, exatamente o valor do imposto.'],
    ['deixar', 'Preço é preço', { casa: { mercadores: 8 }, esperanca: -4 }, 'À noite, da muralha, viam-se menos janelas acesas.']]);
  carta('voto', 'conselho', 9, 'conselho', 'O Voto do Coveiro', 'Conselho Civil', 'A enfermaria já recebe doentes no chão. A água da chuva entra pela brecha da defesa norte e empoça entre os leitos. O conselho votou se a muralha norte recebia pedra ou se o hospital recebia camas. O padeiro votou na muralha. A parteira, nas camas.\n\nO coveiro demorou. “Sou o único que trabalha com os dois resultados”, disse. “Quero ouvir o general.”', [
    ['muralha', 'Pedra para a muralha', { material: -40, muro: { arabel: 30 }, legit: 2 }, 'O coveiro votou com você. À parteira, disse que ia arranjar as camas por fora. Ninguém perguntou de onde.'],
    ['camas', 'Camas para o hospital', { ouro: -40, remedio: 20, esperanca: 4 }, 'O padeiro resmungou e doou os lençóis.'],
    ['calar', 'O voto é dele', { legit: 6, insatisf: -4 }, 'Ele votou nas camas. Depois foi carregar pedra, a noite toda, sem que ninguém pedisse.']]);
  carta('rua', 'marcial', 7, 'queda', 'A Rua Quieta', 'Capitão da guarda', '“Nenhuma ocorrência”, lê o capitão. É o sétimo relatório igual.\n\nEle vira a folha. Do outro lado há uma lista, escrita a lápis: dezesseis famílias que deixaram a rua. O registro do portão confirma que saíram por vontade própria, com medo das rondas. “Isso não é ocorrência”, explica. “Ninguém proibiu.”', [
    ['afrouxar', 'Mandar a guarda baixar as lanças', { insatisf: 5, esperanca: 8, legit: 5 }, 'Na mesma noite houve uma briga de vizinhos por causa de um cachorro. A rua inteira foi à janela, aliviada.'],
    ['fechar', 'Fechar os portões da cidade', { insatisf: -6, legit: -6, esperanca: -5 }, 'O relatório seguinte também veio limpo. A lista a lápis parou de crescer.'],
    ['procurar', 'Ir buscar as famílias, uma por uma', { ouro: -50, esperanca: 5, insatisf: -5 }, 'Voltaram dez das dezesseis. As outras deixaram a chave debaixo da pedra e mandaram dizer onde.']]);
  carta('filho', 'compulsorio', 6, 'desertor', 'Um Homem por Casa', 'Mesa de alistamento', 'A última família da rua da Muralha vive do forno de uma viúva. O filho, de quinze anos, entrega o pão. Sem ele, a mãe terá de fechar o forno durante a ronda.\n\nA mãe trouxe o pai na lista, embora o pai esteja morto desde a primavera. “Ele sempre foi pontual”, ela diz.', [
    ['pai', 'Isentar a família e corrigir a lista', { esperanca: 5, legit: 3 }, 'O escrivão riscou o morto e anotou a isenção. À tarde o rapaz voltou a entregar pão.'],
    ['filho', 'A lei diz um homem por casa', { tropas: { mil: 12 }, insatisf: 8, esperanca: -4 }, 'O menino foi pontual. Outras onze casas entenderam o recado.'],
    ['ela', 'Oferecer o lugar a ela', { tropas: { mil: 6 }, insatisf: -4, esperanca: 3 }, 'Ela pediu para ver a lança antes. Trouxe cinco vizinhas no dia seguinte.']]);
  carta('volta', 'anistia', 7, 'lista2', 'Os que Voltaram', 'Pátio do quartel', 'A lista da anistia separa os desertores dos recrutas e dos prisioneiros libertados. Os que voltaram por vontade própria comem numa mesa separada. Ninguém mandou. Também ninguém os convidou para a outra.\n\nUm veterano se levanta com o prato na mão e olha para você, como quem pede licença.', [
    ['sentar', 'Fazer que sim com a cabeça', { moralTodos: 6, esperanca: 3 }, 'Ele se sentou entre dois deles e perguntou quem jogava dados. Na semana seguinte, havia uma mesa só.'],
    ['frente', 'Exigir uma investigação antes da reintegração', { legit: 3, moralTodos: -2, casa: { emmarask: 6 } }, 'O veterano entregou sua lista de testemunhas. Até a audiência, os anistiados vão descarregar carroças.'],
    ['mesa', 'Cada um senta onde quiser', { insatisf: -3 }, 'O veterano voltou para o lugar dele. Deixou o pão na mesa dos outros, ao passar.']]);
  carta('missa', 'abrigos', 7, 'milagre', 'A Missa dos Refugiados', 'Templo de Arabel', 'No templo de Arabel, as últimas famílias ocuparam os duzentos lugares entre as colunas. De manhã, os fiéis não têm onde ajoelhar.\n\n“Eles roncam durante a oração”, reclama um deles. A sacerdotisa responde que Torm já ouviu coisa pior.', [
    ['juntos', 'Rezar entre as camas', { casa: { templos: 6 }, esperanca: 5 }, 'Os fiéis passaram a trazer sopa. Alguns refugiados passaram a acordar na hora do hino.'],
    ['armazem', 'Abrir mais um armazém', { material: -50, insatisf: -8 }, 'O armazém ficou cheio na primeira noite. No templo, sobrou lugar para ajoelhar e um travesseiro que ninguém reclamou.'],
    ['turno', 'O templo é dos fiéis até o meio-dia', { casa: { templos: 3 }, insatisf: 5 }, 'Duzentas pessoas esperaram na rua, de cobertor nos ombros. A sacerdotisa rezou depressa.']]);

  /* A pintura de cada página do livro */
  'racoes corredor|fartas lei-fartas|igualitaria lei-igualitaria|prioridade blisterfoot|cozinhas panelas|quintais lei-quintais|indenizada contrato|compulsoria trigo|turno retomada|descanso lei-descanso|abrigo-trabalho lei-abrigo-trabalho|oficios forja|tabela padre|livre flores|dividas dedos-contrato|bonus mula|guarda border|vizinhos lei-vizinhos|toque lei-toque|lampioes lei-lampioes|tribunal desertor|juri nila-reconhece|marcial praca|conselho estandartes|abrigos milagre|aposento redspring|maos-templo tessaril|triagem lei-triagem|familias ponte|memoria lei-memoria|vigilia vespera|capelaes lei-capelaes|voluntarios lista2|compulsorio filhos|anistia crag|corda comandante|marcha tambores|comboios lei-comboios|soldo-dobro nila-conta|terras sete-estradas|celeiro-povo lei-celeiro-povo|intendencia lei-intendencia|guildas lei-guildas|servico lei-servico|carta-norte lei-carta-norte|regencia lei-regencia|casa-comum lei-casa-comum|registro lei-registro|exercito-povo lei-exercito-povo|legiao-norte lei-legiao-norte'.split('|').forEach(z => { const [k, arte] = z.split(' '); LEIS[k].arte = 'helmlands/' + arte; });


  // A segunda audiência conta o prazo a partir da resposta à primeira.
  const audiencias = [["As Duas Medidas", 6, "O padeiro responsável pelo depósito é acusado de reservar trigo para seus parentes. O escrivão encontra duas medidas diferentes junto ao mesmo saco."],
    ["A Última Chave", 8, "Uma das chaves sumiu. A fila cresce, mas abrir o celeiro sem todos os guardiões contraria o acordo que o criou."],
    ["O Último Saco", 7, "O capitão quer a última farinha para a muralha. A parteira pede que a concha dos enfermos não seja reduzida."],
    ["O Recibo Rasgado", 10, "Um mercador traz os recibos de três aldeias; a quarta teve o trigo tomado sem registro."],
    ["O Martelo Parado", 7, "Os mestres suspendem o trabalho depois que a Coroa muda a tabela de pagamentos. Um aprendiz traz a lista de salários devidos."],
    ["O Mestre e o Aprendiz", 10, "Um aprendiz propõe um método que economiza ferro. O mestre se recusa a permitir que um novato assine a peça."],
    ["O Sino da Décima Hora", 6, "Os trabalhadores abandonam o andaime no décimo toque. Um capataz apresenta a lista dos que não chegaram ao turno seguinte."],
    ["O Pátio Vazio", 8, "A pedreira fica silenciosa. Parte dos trabalhadores está ferida; outros foram para as lavouras sem autorização."],
    ["A Carta de Suzail", 8, "Azoun IV pede o texto integral da Carta. O selo real reconhece a necessidade do socorro, mas questiona os artigos sobre tributos e justiça."],
    ["A Cadeira Vazia", 12, "Uma casa recusa sua cadeira na assembleia, alegando que os impostos foram votados sem seu consentimento."],
    ["Dois Selos", 7, "Azoun IV manda deslocar uma força para a Estrada Alta; o comandante a quer em Arabel. O escrivão lê as duas ordens diante do conselho."],
    ["O Último Decreto", 10, "O arauto pede que se determine a data de devolução dos poderes. Os oficiais querem que a regência continue até o retorno dos refugiados."],
    ["Os Novos Vizinhos", 7, "Três famílias recuperaram casas vazias. Os antigos moradores regressam e mostram escrituras que sobreviveram ao incêndio."],
    ["O Quarto do Templo", 10, "A sacerdotisa mostra um quarto usado por feridos e recém-chegados. Não há mais espaço para ambos."],
    ["Os Nomes Riscados", 6, "Uma mãe percebe que os nomes dos filhos foram riscados do livro. O oficial afirma que se tratava de uma duplicação."],
    ["A Fila dos Ausentes", 9, "A recontagem encontrou casas fechadas, soldados em marcha e nomes de mortos que ainda constam nas listas de ração."],
    ["O Sargento Eleito", 7, "Um tanoeiro eleito sargento recusa a ordem de abandonar uma vila. O oficial veterano exige que a autoridade militar seja definida."],
    ["As Lanças da Colheita", 10, "Os milicianos pedem dispensa para colher antes das chuvas. A coluna inimiga ainda ameaça a estrada."],
    ["Um Só Estandarte", 8, "Os oficiais de uma casa se recusam a retirar o estandarte familiar. Alegam que juraram servir ao rei por meio de seu senhor."],
    ["A Lista de Dispensas", 12, "O intendente pede que separem quem volta às aldeias de quem permanecerá no serviço real. A guerra já não justifica manter todos sob o mesmo soldo."]];
  const mandatos = ['celeiro-povo','intendencia','guildas','servico','carta-norte','regencia','casa-comum','registro','exercito-povo','legiao-norte'];
  const pinturas = 'trigo panelas cerco contrato forja forja retomada praca contrato conselho conselho contrato praca templo lista2 lista2 doutrina-quartel trigo doutrina-quartel lista2'.split(' ');
  const escolhas = [
    [['Auditar as medidas',{material:-15,legit:5}],['Manter o padeiro',{legit:-4,esperanca:2}],['Eleger guardiões',{insatisf:-6,ouro:-15}]],
    [['Abrir com testemunhas',{legit:4}],['Aguardar a chave',{esperanca:-3,legit:2}],['Entregar ao quartel',{moralTodos:5,insatisf:5}]],
    [['Priorizar a guarnição',{moralTodos:6,esperanca:-4}],['Dividir a farinha',{insatisf:-4,moralTodos:-2}],['Pagar batedores para procurar passagem',{ouro:-25,esperanca:3}]],
    [['Indenizar a aldeia',{ouro:-50,casa:{mercadores:6}}],['Abrir inquérito',{ouro:-15,legit:3}],['Confirmar o confisco',{legit:-5,insatisf:4}]],
    [['Quitar atrasados',{ouro:-60,obrasDias:-2}],['Renegociar o contrato',{obrasDias:1,casa:{mercadores:6}}],['Requisitar a oficina',{obrasDias:-2,casa:{mercadores:-8}}]],
    [['Testar a peça',{material:-12,obrasDias:-2}],['Premiar o mestre',{ouro:-20,casa:{mercadores:5}}],['Gravar o nome do aprendiz',{esperanca:4,casa:{mercadores:-4}}]],
    [['Encurtar a jornada',{obrasDias:1,insatisf:-6}],['Manter o turno',{obrasDias:-2,insatisf:7}],['Pagar reforços',{ouro:-45,obrasDias:-1}]],
    [['Anistiar os ausentes',{legit:4,obrasDias:1}],['Pagar voluntários',{ouro:-35,esperanca:3}],['Insistir na convocação',{esperanca:-5,obrasDias:-1}]],
    [['Submeter os artigos ao rei',{casa:{coroa:7},legit:-2}],['Rever os tributos',{ouro:-25,legit:5}],['Manter o acordo provisório',{casa:{coroa:-9},insatisf:-5}]],
    [['Reabrir a votação',{legit:3,ouro:-10}],['Compensar a casa',{ouro:-50,casa:{marliir:7}}],['Manter o voto',{legit:4,casa:{marliir:-6}}]],
    [['Acatar a precedência real',{casa:{coroa:7},moralTodos:-3}],['Pedir revisão',{ouro:-20,legit:2}],['Sustentar a ordem local',{casa:{coroa:-10},moralTodos:4}]],
    [['Encerrar o mandato na paz',{legit:6}],['Pedir prorrogação ao rei',{ouro:-20,casa:{coroa:3}}],['Contestar o prazo',{casa:{coroa:-12},legit:-6}]],
    [['Mediar a disputa',{ouro:-20,legit:4}],['Preparar alojamentos',{material:-35,esperanca:6}],['Autorizar apenas o uso temporário',{casa:{marliir:-4},insatisf:-4}]],
    [['Ampliar o quarto',{material:-45,esperanca:5}],['Alugar uma enfermaria',{ouro:-40,insatisf:-6}],['Racionar o atendimento',{esperanca:-5,casa:{templos:-3}}]],
    [['Revisar os livros',{ouro:-20,legit:5}],['Prestar socorro provisório',{comida:-25,esperanca:5}],['Aceitar a rasura',{insatisf:6,legit:-3}]],
    [['Conferir as listas',{ouro:-15,legit:3}],['Reabrir o cadastro',{ouro:-30,legit:6}],['Manter a cobrança',{insatisf:7,legit:-4}]],
    [['Ouvir o sargento e manter a ordem',{legit:4,moralTodos:-2}],['Redesenhar a operação',{ouro:-30,esperanca:4}],['Destituir o sargento',{moralTodos:4,insatisf:6}]],
    [['Pagar ceifeiros',{ouro:-60,esperanca:5}],['Escalonar turnos',{ouro:-25,moralTodos:3}],['Manter a força reunida',{esperanca:-5,moralTodos:5}]],
    [['Permitir brasões sob a bandeira real',{casa:{marliir:4,emmarask:4}}],['Exigir o estandarte único',{moralTodos:5,casa:{marliir:-5,emmarask:-5}}],['Negociar insígnias',{ouro:-20,legit:3}]],
    [['Preparar as dispensas',{esperanca:5,moralTodos:-3}],['Pedir incorporação à Coroa',{ouro:-25,casa:{coroa:4}}],['Prorrogar contratos locais',{ouro:-55,moralTodos:6}]]
  ];
  const respostas=[["A medida menor ficou pendurada na porta do celeiro. Cada família pôde conferir o que lhe faltara.", "O padeiro voltou ao balcão. A lavadeira passou a levar a própria balança.", "Os guardiões foram eleitos de mãos erguidas. Ninguém quis ser o primeiro a guardar a chave."],
    ["O ferreiro abriu a porta diante da fila. Duas testemunhas contaram os sacos em voz alta.", "À noite, uma criança achou a chave no fundo do cesto de lenha. A fila ainda estava lá.", "A guarda tomou conta da porta. Os antigos guardiões deixaram as chaves no degrau."],
    ["Os soldados receberam pão quente. A parteira cobriu a panela para conservar o pouco calor que restava.", "O capitão quebrou o primeiro pão em dois. A parteira escolheu o pedaço menor.", "Os batedores partiram sem carroças. O intendente deixou em branco a coluna das entregas."],
    ["O mercador conferiu cada moeda e entregou o recibo à aldeia.", "Uma quarta linha foi aberta no livro. Ficou sem assinatura até que voltassem as testemunhas.", "O mercador dobrou o papel rasgado e o guardou junto ao coração."],
    ["O mestre pagou primeiro aos aprendizes. Antes do meio-dia os martelos voltaram a bater.", "Os mestres levaram a minuta para casa. A forja esfriou durante a leitura.", "A guarda abriu a oficina. Ninguém ensinou aos soldados onde ficava o melhor ferro."],
    ["O aprendiz pesou as sobras diante do mestre. A segunda barra rendeu mais dois pregos.", "O mestre recebeu a bolsa. O aprendiz guardou o desenho no forro do casaco.", "O mestre gravou as iniciais do rapaz com três golpes secos."],
    ["O último homem desceu do andaime ainda com luz para encontrar o caminho de casa.", "O capataz acendeu as tochas. Do alto vieram palavrões a cada badalada.", "Os reforços chegaram com as próprias ferramentas. A primeira turma pôde dormir."],
    ["Os ausentes voltaram ao pátio de manhã. O capataz rasgou a lista diante deles.", "O primeiro voluntário perguntou a hora do pagamento. Outros doze esperaram pela resposta.", "A guarda bateu de porta em porta. Na manhã seguinte o pátio se encheu em silêncio."],
    ["O mensageiro levou os doze artigos a Suzail. O espaço do selo real ficou vazio.", "Os delegados riscaram a cobrança mais contestada e rubricaram a emenda.", "O arauto recebeu uma cópia sem o selo do rei. Pediu duas testemunhas para registrar a entrega."],
    ["O delegado voltou com a ata debaixo do braço. Exigiu que lessem cada linha.", "A casa aceitou o pagamento. A cadeira voltou à mesa antes da próxima sessão.", "O escrivão contou a cadeira vazia entre as ausências. O voto ficou de pé."],
    ["O oficial pôs a ordem real no alto da pilha. O mapa da estrada foi aberto outra vez.", "O cavalo do correio saiu pela porta sul. Até a resposta, os dois selos ficaram sobre a mesa.", "O comandante assinou a ordem local de próprio punho. O arauto anotou seu nome."],
    ["O arauto copiou a cláusula de devolução em todas as vias do mandato.", "O pedido seguiu para Suzail. O escrivão recusou-se a anotar uma prorrogação antes da resposta.", "Os oficiais aplaudiram. O arauto pediu que a recusa constasse da ata enviada ao rei."],
    ["As famílias passaram a tarde à mesma mesa. Ao sair, cada uma sabia qual porta podia abrir.", "Os carpinteiros ergueram divisórias. Naquela noite cada família teve uma lamparina só sua.", "A chave mudou de mãos por uma estação. A escritura voltou ao bolso do proprietário."],
    ["A parede interna veio abaixo. As camas couberam em duas fileiras junto à janela.", "A estalajadeira recebeu o aluguel e mandou ferver os lençóis.", "A sacerdotisa guardou a última dose para a madrugada. Dois doentes esperaram no corredor."],
    ["As duas listas foram lidas em voz alta. A mãe reconheceu os nomes antes que o escrivão terminasse.", "A mãe levou duas porções e um vale que expirava ao fim da revisão.", "O livro foi fechado. A mãe ficou do lado de fora com os dois filhos."],
    ["O escrivão levou os livros de porta em porta. A primeira divergência apareceu na própria rua.", "A mesa ficou aberta até a última vela. Um soldado voltou da ronda a tempo de assinar.", "Os cobradores voltaram com uma pilha de avisos que ninguém recebera."],
    ["O sargento repetiu a ordem aos seus homens. Desta vez explicou por que partiriam.", "O veterano e o tanoeiro passaram a noite sobre o mapa. Pela manhã, levaram uma única proposta.", "O tanoeiro entregou a faixa. Os milicianos esperaram que saísse antes de saudar o substituto."],
    ["Os ceifeiros entraram nos campos com a neblina. Da muralha, os soldados reconheceram seus parentes.", "Cada esquadra recebeu um turno. Os irmãos trocaram de dia para que a mãe nunca ficasse sozinha.", "As lanças ficaram junto à estrada. Do outro lado da vala, as espigas começaram a tombar."],
    ["As cores das casas voltaram aos mastros menores. Acima delas ficou o estandarte do rei.", "Os porta-estandartes dobraram os panos familiares diante da tropa reunida.", "As costureiras receberam uma encomenda de pequenas insígnias para as mangas."],
    ["O intendente separou as listas por aldeia. Os homens continuaram na folha até a dispensa formal.", "Os nomes seguiram para Suzail. O espaço para a assinatura do rei permaneceu em branco.", "Os veteranos receberam a primeira parcela e assinaram por mais uma estação."]];
  const pareceres=[
    ['helena','Helena {disse} que uma medida sem o selo do celeiro não valia como prova de entrega.'],
    ['ulisses','Ulisses {disse} que os patrulheiros ainda precisariam comprar pão nas mesmas aldeias depois da guerra.'],
    ['helena','Helena {disse} que o contrato pagava por peça aceita. Pediu que trouxessem também as rejeitadas.'],
    ['aldren','Aldren {disse} que os homens escalados para o andaime também faziam a ronda da noite.'],
    ['myrmeen','Myrmeen {disse} que cada vila devia guardar uma cópia do que votara.'],
    ['elminster','Elminster {disse} que o selo emprestado continuava pertencendo ao rei.'],
    ['myrmeen','Myrmeen {disse} que quem cedesse um quarto precisaria de um recibo para reavê-lo.'],
    ['elminster','Elminster {disse} que o templo guardava uma segunda lista, escrita antes do incêndio.'],
    ['aldren','Aldren {disse} que a primeira obrigação de um sargento era saber quem voltaria com ele.'],
    ['corvin','Corvin {disse} que um cavaleiro sem soldo venderia primeiro a sela. Depois, o cavalo.']
  ];
  audiencias.forEach(([titulo,dias,texto],i)=>{
    const j=Math.floor(i/2), lei=mandatos[j], id='lei-'+lei+'-'+(i%2+1), [g,fala]=pareceres[j];
    CARTAS[id]={titulo,texto,arte:'helmlands/'+pinturas[i],quem:'Conselho de emergência',rara:true,
      governo:{lei,dias,maior:true,indice:i,anterior:i%2?'audiencia-'+lei:null,cerco:[0,1,2,3,12,13,14,15].includes(i)},
      quando:{lei},falas:[{g,texto:fala}],
      opcoes:escolhas[i].map(([rotulo,ef],n)=>({id:'voto-'+n,rotulo,texto:respostas[i][n],ef:{...ef,marca:i%2?'conclusao-'+lei:'audiencia-'+lei}}))};
  });

  CAMPANHAS.parte('guerra-dos-goblins', { FRENTE: { LEIS, QUESTOES, AREAS_LEI: AREAS, VIAS, CARTAS } });
})();
