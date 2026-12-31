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
    ['soldo-dobro', { nome: 'Soldo em Dobro', icone: 'ouro', texto: 'Osric contou as moedas duas vezes. Na segunda, suspirou.', ef: { moralTodos: 12 }, vale: { soldo: 60, recrutas: 15, moralDia: .3 } }],
    ['terras', { nome: 'Promessa de Terras', icone: 'escrever', via: 'voz', texto: 'Cada soldado recebe um papel com um pedaço do norte. O norte ainda está ocupado.', ef: { legit: -3, casa: { emmarask: -3, wyrvar: -3, marliir: -3 } }, vale: { soldo: -30, recrutas: 10 } }]);

  /* ---------- As Leis Maiores: o fim de cada linha ---------- */
  const maior = (id, area, nome, pergunta, voz, ferro) => q(id, area, nome, pergunta, 'Ninguém ousou perguntar ainda.', [voz[0], Object.assign({ via: 'voz' }, voz[1])], [ferro[0], Object.assign({ via: 'ferro' }, ferro[1])], { maior: true, rumo: 4 });
  maior('pao-maior', 'pao', 'De quem é o trigo?', 'As conchas, as filas e os porões levaram a esta pergunta.',
    ['celeiro-povo', { nome: 'Celeiro do Povo', icone: 'castelo', texto: 'Um celeiro só, no meio da cidade, com vinte e seis chaves. Os padeiros sorteiam quem abre.', ef: { ouro: -100, material: -120, casa: { marliir: -10 } }, vale: { consumo: -15, comidaDia: 12, esperancaDia: .2 }, acao: { nome: 'Banquete da Muralha', texto: 'Mesas de ponta a ponta das ameias. Do outro lado, sentem o cheiro.', espera: 18, ef: { comida: -90, esperanca: 12, insatisf: -12, moralTodos: 8 } } }],
    ['intendencia', { nome: 'Intendência de Guerra', icone: 'suprimentos', texto: 'Todo pão passa por uma mesa, um carimbo e um soldado. Osric tem quarenta ajudantes e nenhum amigo.', ef: { legit: -6, esperanca: -6 }, vale: { consumo: -25, provisoes: 4, insatisfDia: .2 }, acao: { nome: 'Requisição Geral', texto: 'Portas, porões, telhados e colchões. Tudo num dia.', espera: 18, ef: { comida: 220, insatisf: 10, legit: -3 } } }]);
  maior('trabalho-maior', 'trabalho', 'De quem é a obra?', 'A cidade trabalha como nunca. Falta dizer para quem.',
    ['guildas', { nome: 'Carta das Guildas', icone: 'forja', texto: 'Quem faz decide como se faz. A Coroa paga, os mestres assinam e os aprendizes finalmente comem à mesa.', ef: { ouro: -180, legit: 4 }, vale: { custoObra: -20, obra: -10, cidadeOuro: 15, materialDia: 4 }, acao: { nome: 'Dia da Obra', texto: 'A cidade inteira sobe no andaime, com pão, vinho e um alaúde.', espera: 16, ef: { ouro: -60, obrasDias: -3, esperanca: 4 } } }],
    ['servico', { nome: 'Serviço Obrigatório', icone: 'mina', texto: 'Dos catorze aos sessenta, todos têm um número, uma ferramenta e um turno.', ef: { insatisf: 10, esperanca: -6 }, vale: { obra: -30, materialDia: 12, insatisfDia: .25 }, acao: { nome: 'Noite Branca', texto: 'Ninguém dorme até a última pedra. O sino toca de hora em hora.', espera: 16, ef: { obrasDias: -4, insatisf: 9 } } }]);
  maior('ordem-maior', 'ordem', 'Quem governa o norte?', 'O rei está longe. A pergunta, não.',
    ['carta-norte', { nome: 'Carta do Norte', icone: 'escrever', texto: 'Doze artigos, lidos em todas as praças. O primeiro diz que a Coroa também obedece aos outros onze.', ef: { ouro: -100, legit: 8, casa: { coroa: -8 } }, vale: { legitDia: .25, insatisfDia: -.25, milicia: 20 }, acao: { nome: 'Grande Assembleia', texto: 'Cada vila manda uma cadeira e alguém para sentar nela.', espera: 18, ef: { ouro: -50, insatisf: -18, esperanca: 8, legit: 4 } } }],
    ['regencia', { nome: 'Regência de Arabel', icone: 'coroa', texto: 'Em nome do rei, até que o rei diga o contrário. As cartas dele têm chegado atrasadas.', ef: { legit: -10, casa: { coroa: 6, marliir: -8 } }, vale: { espera: -1, folga: 12, moral: 1, legitDia: -.15 }, acao: { nome: 'Decreto de Regente', texto: 'Uma assinatura, sem leitura e sem perguntas.', espera: 18, ef: { ouro: 150, material: 100, legit: -5 } } }]);
  maior('povo-maior', 'povo', 'Quem é dos nossos?', 'Chegou gente de seis vilas. Ninguém foi embora.',
    ['casa-comum', { nome: 'Casa Comum', icone: 'igreja', texto: 'Quem entra pelo portão é daqui. A sacerdotisa tirou a palavra “refugiado” dos livros.', ef: { material: -150, casa: { templos: 8 } }, vale: { civis: -35, cura: 10, esperancaDia: .3, ouroDia: -8 }, acao: { nome: 'Portas Abertas', texto: 'Por três dias, nenhuma porta de Arabel fica trancada.', espera: 16, ef: { comida: -60, remedio: 15, esperanca: 8 } } }],
    ['registro', { nome: 'Registro Geral', icone: 'decreto', texto: 'Nome, ofício, rua e uma marca de tinta no pulso. A tinta sai em um mês. O livro fica.', ef: { legit: -5, esperanca: -4 }, vale: { recrutas: 15, civis: -25, ouroDia: 6, insatisfDia: .15 }, acao: { nome: 'Recontagem', texto: 'Todos na rua, em fila, com o pulso à mostra.', espera: 16, ef: { ouro: 80, tropas: { mil: 12 }, insatisf: 6 } } }]);
  maior('exercito-maior', 'exercito', 'Que exército é este?', 'Começaram como patrulha. Já não cabem na palavra.',
    ['exercito-povo', { nome: 'Exército do Povo', icone: 'bandeira', texto: 'Os sargentos são eleitos. O primeiro foi um tanoeiro, e ele chorou.', ef: { ouro: -150, casa: { emmarask: -6 } }, vale: { recrutas: 30, milicia: 30, moralDia: .4 }, acao: { nome: 'Levante do Norte', texto: 'Tochas de colina em colina, até onde alguém souber responder.', espera: 20, ef: { ouro: -90, tropas: { mil: 30, lan: 10 } } } }],
    ['legiao-norte', { nome: 'Legião do Norte', icone: 'cavaleiro', texto: 'Um estandarte, um passo, uma voz. Os veteranos já não perguntam de que vila alguém veio.', ef: { material: -120, esperanca: -4 }, vale: { moral: 1, marcha: 1, recrutas: 10, soldo: 30 }, acao: { nome: 'Ordem de Ferro', texto: 'Uma ordem lida três vezes, ao amanhecer, diante de todas as colunas.', espera: 16, ef: { moralTodos: 20, insatisf: 6 } } }]);

  /* ---------- O que as leis fazem com a cidade ---------- */
  const carta = (id, lei, dias, arte, titulo, quem, texto, opcoes) => { CARTAS['lei-' + id] = { rara: true, titulo, quem, arte: 'helmlands/' + arte, quando: { lei, depois: ['lei:' + lei, dias] }, texto, opcoes: opcoes.map(([oid, rotulo, ef, resposta]) => ({ id: oid, rotulo, ef, texto: resposta })) }; };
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
  carta('voto', 'conselho', 9, 'conselho', 'O Voto do Coveiro', 'Conselho Civil', 'O conselho votou se a muralha norte recebia pedra ou se o hospital recebia camas. O padeiro votou na muralha. A parteira, nas camas.\n\nO coveiro demorou. “Sou o único que trabalha com os dois resultados”, disse. “Quero ouvir o general.”', [
    ['muralha', 'Pedra para a muralha', { material: -40, muro: { arabel: 30 }, legit: 2 }, 'O coveiro votou com você. À parteira, disse que ia arranjar as camas por fora. Ninguém perguntou de onde.'],
    ['camas', 'Camas para o hospital', { ouro: -40, remedio: 20, esperanca: 4 }, 'O padeiro resmungou e doou os lençóis.'],
    ['calar', 'O voto é dele', { legit: 6, insatisf: -4 }, 'Ele votou nas camas. Depois foi carregar pedra, a noite toda, sem que ninguém pedisse.']]);
  carta('rua', 'marcial', 7, 'queda', 'A Rua Quieta', 'Capitão da guarda', '“Nenhuma ocorrência”, lê o capitão. É o sétimo relatório igual.\n\nEle vira a folha. Do outro lado há uma lista, escrita a lápis: as famílias que foram embora sem avisar. “Isso não é ocorrência”, explica. “Ninguém proibiu.”', [
    ['afrouxar', 'Mandar a guarda baixar as lanças', { insatisf: 5, esperanca: 8, legit: 5 }, 'Na mesma noite houve uma briga de vizinhos por causa de um cachorro. A rua inteira foi à janela, aliviada.'],
    ['fechar', 'Fechar os portões da cidade', { insatisf: -6, legit: -6, esperanca: -5 }, 'O relatório seguinte também veio limpo. A lista a lápis parou de crescer.'],
    ['procurar', 'Ir buscar as famílias, uma por uma', { ouro: -50, esperanca: 5, insatisf: -5 }, 'Voltaram dez das dezesseis. As outras deixaram a chave debaixo da pedra e mandaram dizer onde.']]);
  carta('filho', 'compulsorio', 6, 'desertor', 'Um Homem por Casa', 'Mesa de alistamento', 'Na última casa da rua da Muralha há um homem só. Tem quinze anos.\n\nA mãe trouxe o pai na lista, embora o pai esteja morto desde a primavera. “Ele sempre foi pontual”, ela diz.', [
    ['pai', 'Alistar o pai', { esperanca: 5, legit: 3, tropas: { mil: -1 } }, 'O morto responde à chamada todas as manhãs. A coluna inteira grita “presente”.'],
    ['filho', 'A lei diz um homem por casa', { tropas: { mil: 12 }, insatisf: 8, esperanca: -4 }, 'O menino foi pontual. Outras onze casas entenderam o recado.'],
    ['ela', 'Oferecer o lugar a ela', { tropas: { mil: 6 }, insatisf: -4, esperanca: 3 }, 'Ela pediu para ver a lança antes. Trouxe cinco vizinhas no dia seguinte.']]);
  carta('volta', 'anistia', 7, 'lista2', 'Os que Voltaram', 'Pátio do quartel', 'Os desertores anistiados comem numa mesa separada. Ninguém mandou. Também ninguém os convidou para a outra.\n\nUm veterano se levanta com o prato na mão e olha para você, como quem pede licença.', [
    ['sentar', 'Fazer que sim com a cabeça', { moralTodos: 6, esperanca: 3 }, 'Ele se sentou entre dois deles e perguntou quem jogava dados. Na semana seguinte, havia uma mesa só.'],
    ['frente', 'Pôr os que voltaram na primeira fila', { moralTodos: 3, tropas: { mil: -4 }, casa: { emmarask: 6 } }, 'Quatro não voltaram da patrulha seguinte. Os outros foram chamados pelo nome.'],
    ['mesa', 'Cada um senta onde quiser', { insatisf: -3 }, 'O veterano voltou para o lugar dele. Deixou o pão na mesa dos outros, ao passar.']]);
  carta('missa', 'abrigos', 7, 'milagre', 'A Missa dos Refugiados', 'Templo de Arabel', 'Há duzentas pessoas dormindo no templo. De manhã, os fiéis não têm onde ajoelhar.\n\n“Eles roncam durante a oração”, reclama um deles. A sacerdotisa responde que Torm já ouviu coisa pior.', [
    ['juntos', 'Rezar entre as camas', { casa: { templos: 6 }, esperanca: 5 }, 'Os fiéis passaram a trazer sopa. Alguns refugiados passaram a acordar na hora do hino.'],
    ['armazem', 'Abrir mais um armazém', { material: -50, insatisf: -8 }, 'O armazém ficou cheio na primeira noite. No templo, sobrou lugar para ajoelhar e um travesseiro que ninguém reclamou.'],
    ['turno', 'O templo é dos fiéis até o meio-dia', { casa: { templos: 3 }, insatisf: 5 }, 'Duzentas pessoas esperaram na rua, de cobertor nos ombros. A sacerdotisa rezou depressa.']]);

  /* A pintura de cada página do livro */
  'racoes corredor|fartas lei-fartas|igualitaria lei-igualitaria|prioridade blisterfoot|cozinhas panelas|quintais lei-quintais|indenizada contrato|compulsoria trigo|turno retomada|descanso lei-descanso|abrigo-trabalho lei-abrigo-trabalho|oficios forja|tabela padre|livre flores|dividas dedos-contrato|bonus mula|guarda border|vizinhos lei-vizinhos|toque lei-toque|lampioes lei-lampioes|tribunal desertor|juri nila-reconhece|marcial praca|conselho estandartes|abrigos milagre|aposento redspring|maos-templo tessaril|triagem lei-triagem|familias ponte|memoria lei-memoria|vigilia vespera|capelaes lei-capelaes|voluntarios lista2|compulsorio filhos|anistia crag|corda comandante|marcha tambores|comboios lei-comboios|soldo-dobro nila-conta|terras sete-estradas|celeiro-povo lei-celeiro-povo|intendencia lei-intendencia|guildas lei-guildas|servico lei-servico|carta-norte lei-carta-norte|regencia lei-regencia|casa-comum lei-casa-comum|registro lei-registro|exercito-povo lei-exercito-povo|legiao-norte lei-legiao-norte'.split('|').forEach(z => { const [k, arte] = z.split(' '); LEIS[k].arte = 'helmlands/' + arte; });

  CAMPANHAS.parte('guerra-dos-goblins', { FRENTE: { LEIS, QUESTOES, AREAS_LEI: AREAS, VIAS, CARTAS } });
})();
