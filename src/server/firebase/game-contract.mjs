// Gerado por scripts/import-game-build.mjs a partir do jogo. Não edite à mão.
export const GAME_CONTRACT = {
 "campos": {
  "texto": [
   "campanha",
   "geral",
   "dif",
   "motivo",
   "titulo"
  ],
  "numero": [
   "versao",
   "meses",
   "ano",
   "batalhas",
   "vitorias",
   "derrotas",
   "batalhasAMao",
   "baixas",
   "recuperados",
   "abatidos",
   "incursoes",
   "lugares",
   "lugaresTotal",
   "decretos",
   "valas"
  ],
  "lista": [
   "marcas",
   "decisoes",
   "unicas",
   "unicasPerdidas"
  ]
 },
 "conquistas": [
  {
   "id": "contar-cabecas",
   "nome": "Contar Cabeças",
   "icone": "recrutas",
   "escopo": "comum",
   "dica": "Vença uma batalha e leve a campanha até o fim, bom ou ruim.",
   "texto": "Primeira batalha vencida. Antes do primeiro brinde, alguém passou pela fileira contando cabeças.",
   "todos": [
    {
     "campo": "vitorias",
     "op": ">=",
     "valor": 1
    }
   ]
  },
  {
   "id": "guarda-da-estrada",
   "nome": "Guarda da Estrada",
   "icone": "espiar",
   "escopo": "comum",
   "dica": "Destrua três incursões na mesma campanha.",
   "texto": "Três bandos saíram para queimar carroças e não voltaram. Os carroceiros agora acenam sem pressa.",
   "todos": [
    {
     "campo": "incursoes",
     "op": ">=",
     "valor": 3
    }
   ]
  },
  {
   "id": "mais-cobertores",
   "nome": "Mais Cobertores que Covas",
   "icone": "hospital",
   "escopo": "comum",
   "dica": "Vença uma campanha com quinhentos feridos de volta à fileira.",
   "texto": "Faltou cobertor na enfermaria a guerra inteira. É a única falta de que ninguém reclama.",
   "todos": [
    {
     "campo": "venceu",
     "op": "=",
     "valor": true
    },
    {
     "campo": "recuperados",
     "op": ">=",
     "valor": 500
    }
   ]
  },
  {
   "id": "de-pe-outra-vez",
   "nome": "De Pé Outra Vez",
   "icone": "bandeira",
   "escopo": "comum",
   "dica": "Vença uma campanha depois de perder quatro batalhas.",
   "texto": "Quatro vezes dobraram as tendas no escuro. Na quinta manhã, a bandeira estava no mastro antes do sol.",
   "todos": [
    {
     "campo": "venceu",
     "op": "=",
     "valor": true
    },
    {
     "campo": "derrotas",
     "op": ">=",
     "valor": 4
    }
   ]
  },
  {
   "id": "tres-maos-no-mapa",
   "nome": "Três Mãos no Mapa",
   "icone": "conselho",
   "escopo": "comum",
   "dica": "Vença com três generais diferentes.",
   "texto": "A mesma guerra, contada por três pessoas que não concordam em nada, a não ser no lugar onde ela acabou.",
   "todos": [
    {
     "campo": "geraisVencedores",
     "op": ">=",
     "valor": 3
    }
   ]
  },
  {
   "id": "nenhum-passo-atras",
   "nome": "Nenhum Passo Atrás",
   "icone": "muralha",
   "escopo": "comum",
   "dica": "Vença sem perder nenhuma batalha, acima da dificuldade Recruta.",
   "texto": "Uma guerra inteira sem uma derrota. Os veteranos dizem que foi sorte. Os recrutas pedem para tocar na sua lança.",
   "todos": [
    {
     "campo": "venceu",
     "op": "=",
     "valor": true
    },
    {
     "campo": "derrotas",
     "op": "=",
     "valor": 0
    },
    {
     "campo": "dif",
     "op": "!=",
     "valor": "recruta"
    }
   ]
  },
  {
   "id": "ate-o-ultimo-nome",
   "nome": "Até o Último Nome",
   "icone": "livro",
   "escopo": "marcha-de-ferro",
   "dica": "Na noite de Hawkhar, fique até a Rainha fechar o livro.",
   "texto": "A Rainha leu os mortos no pátio, de pé, na neve. Você ficou até o fim, e os barris esperaram.",
   "todos": [
    {
     "campo": "marcas",
     "op": "tem",
     "valor": "ficou"
    }
   ]
  },
  {
   "id": "viga-de-tobin",
   "nome": "A Viga de Tobin",
   "icone": "materiais",
   "escopo": "marcha-de-ferro",
   "dica": "Dê um rapaz ao sargento e, quando o portão cair, confie nos dois.",
   "texto": "O aríete partiu a tranca, e quem segurou a viga foram um sargento e o desertor que ele pediu emprestado. O apito nunca tocou.",
   "todos": [
    {
     "campo": "marcas",
     "op": "tem",
     "valor": "tobin-ponte"
    },
    {
     "campo": "marcas",
     "op": "tem",
     "valor": "confiou"
    }
   ]
  },
  {
   "id": "troco-certo",
   "nome": "Troco Certo",
   "icone": "ouro",
   "escopo": "marcha-de-ferro",
   "secreta": true,
   "dica": "Pague o que o rei cobra, guarde o recibo e tome o castelo dele.",
   "texto": "No trono vazio de Neidlig havia um cobre em cima do nosso recibo: o troco do pedágio.",
   "todos": [
    {
     "campo": "venceu",
     "op": "=",
     "valor": true
    },
    {
     "campo": "marcas",
     "op": "tem",
     "valor": "recibo"
    }
   ]
  },
  {
   "id": "soldo-igual",
   "nome": "Soldo Igual",
   "icone": "oficina",
   "escopo": "marcha-de-ferro",
   "dica": "Contrate quem saiu do túnel de Teerac e leve a marcha até o fim.",
   "texto": "Quarenta e um goblins cavaram ao nosso lado e receberam o mesmo soldo, com carta de baixa. Um deles emoldurou a carta.",
   "todos": [
    {
     "campo": "venceu",
     "op": "=",
     "valor": true
    },
    {
     "campo": "marcas",
     "op": "tem",
     "valor": "sapadores"
    }
   ]
  },
  {
   "id": "linha-em-branco",
   "nome": "A Linha em Branco",
   "icone": "pergaminho",
   "escopo": "marcha-de-ferro",
   "secreta": true,
   "dica": "Há um nome que pede para não ser escrito. Termine a marcha sem escrevê-lo.",
   "texto": "No livro da Marcha há uma linha só com a data. Os eruditos acham que foi esquecimento. No deserto, sabem a quem agradecer.",
   "todos": [
    {
     "campo": "venceu",
     "op": "=",
     "valor": true
    },
    {
     "campo": "marcas",
     "op": "naoTem",
     "valor": "escrito"
    },
    {
     "campo": "marcas",
     "op": "naoTem",
     "valor": "choveu"
    }
   ]
  },
  {
   "id": "cinco-invernos",
   "nome": "Cinco Invernos de Ferro",
   "icone": "gelo",
   "escopo": "marcha-de-ferro",
   "dica": "Vença A Marcha de Ferro em Implacável.",
   "texto": "O inimigo teve mais gente, mais comida e mais tempo. Mesmo assim, no mapa novo, o norte está pintado de púrpura.",
   "todos": [
    {
     "campo": "venceu",
     "op": "=",
     "valor": true
    },
    {
     "campo": "dif",
     "op": "=",
     "valor": "implacavel"
    }
   ]
  },
  {
   "id": "segunda-prisao",
   "nome": "A Segunda Prisão",
   "icone": "grimorio",
   "escopo": "guerra-dos-goblins",
   "dica": "Feche o círculo nas Sequoias.",
   "texto": "A guarda passa de pai para filho.",
   "todos": [
    {
     "campo": "marcas",
     "op": "tem",
     "valor": "final-prisao"
    }
   ]
  },
  {
   "id": "quatro-tigelas",
   "nome": "Quatro Tigelas",
   "icone": "calice",
   "escopo": "guerra-dos-goblins",
   "dica": "Há quem lute por um caldeirão. Chegue ao fim com eles de pé.",
   "texto": "O último da fila come primeiro. Ninguém explicou a regra.",
   "todos": [
    {
     "campo": "venceu",
     "op": "=",
     "valor": true
    },
    {
     "campo": "unicas",
     "op": "tem",
     "valor": "ogros"
    }
   ]
  },
  {
   "id": "casa-fecha",
   "nome": "A Casa Fecha às Seis",
   "icone": "forja",
   "escopo": "guerra-dos-goblins",
   "dica": "Desça uma escada que o rei proibiu e converse com quem a varre.",
   "texto": "Ele perguntou se o mestre tinha jantado.",
   "todos": [
    {
     "campo": "marcas",
     "op": "tem",
     "valor": "zelador-paz"
    }
   ],
   "secreta": true
  },
  {
   "id": "clausula-nona",
   "nome": "Cláusula Nona",
   "icone": "raio",
   "escopo": "guerra-dos-goblins",
   "dica": "Vença a guerra com um dragão na folha de pagamento.",
   "texto": "Pagam em dia. Escrevem mal. Recomendo.",
   "todos": [
    {
     "campo": "venceu",
     "op": "=",
     "valor": true
    },
    {
     "campo": "unicas",
     "op": "tem",
     "valor": "drg"
    }
   ]
  },
  {
   "id": "ultima-carroca",
   "nome": "A Última Rodada",
   "icone": "calice",
   "escopo": "guerra-dos-goblins",
   "dica": "Erga a taverna de Brisa e, na véspera do fim, lembre-se dela.",
   "texto": "Fizeram fila diante do quadro para apagar os próprios nomes. O seu, quem apagou foi ela.",
   "todos": [
    {
     "campo": "venceu",
     "op": "=",
     "valor": true
    },
    {
     "campo": "marcas",
     "op": "tem",
     "valor": "taverna-arabel"
    },
    {
     "campo": "marcas",
     "op": "tem",
     "valor": "depois-taverna"
    }
   ]
  },
  {
   "id": "nome-devolvido",
   "nome": "O Nome Devolvido",
   "icone": "pergaminho",
   "escopo": "guerra-dos-goblins",
   "dica": "Uma oferenda, uma pergunta e uma página esquecida podem mudar o destino da dragoa.",
   "texto": "Diante do rei, você leu em voz alta o nome que a Coroa tentou apagar.",
   "todos": [
    {
     "campo": "marcas",
     "op": "tem",
     "valor": "final-nome"
    }
   ],
   "secreta": true
  },
  {
   "id": "artigo-quarto",
   "nome": "O Artigo Quarto",
   "icone": "justica",
   "escopo": "guerra-dos-goblins",
   "dica": "Ganhe a confiança de quem não quis marchar.",
   "texto": "Era sobre poços. Pareceu comprido. É que eles nunca tinham tido um.",
   "todos": [
    {
     "campo": "marcas",
     "op": "tem",
     "valor": "final-paz"
    }
   ]
  },
  {
   "id": "cabo-mula",
   "nome": "Cabo Mula",
   "icone": "estabulo",
   "escopo": "guerra-dos-goblins",
   "dica": "Os livros de Osric precisam de transporte até no inverno.",
   "texto": "Dois soldos, porque ela come por duas. Osric fez questão.",
   "todos": [
    {
     "campo": "marcas",
     "op": "tem",
     "valor": "mula-promovida"
    }
   ],
   "secreta": true
  },
  {
   "id": "trinta-e-um",
   "nome": "Trinta e Um",
   "icone": "livro",
   "escopo": "guerra-dos-goblins",
   "dica": "Guarde uma lista, empreste uma pena e vá buscar os outros.",
   "texto": "Nove voltaram, e cada um riscou o próprio nome com a mesma pena.",
   "todos": [
    {
     "campo": "marcas",
     "op": "tem",
     "valor": "riscou-nome"
    },
    {
     "campo": "marcas",
     "op": "tem",
     "valor": "cativos-livres"
    }
   ]
  },
  {
   "id": "seis-bandeiras",
   "nome": "Seis Bandeiras",
   "icone": "bandeira",
   "escopo": "guerra-dos-goblins",
   "dica": "Termine a guerra com seis exércitos em campo.",
   "texto": "Seis comandantes assinaram o último despacho da campanha.",
   "todos": [
    {
     "campo": "venceu",
     "op": "=",
     "valor": true
    },
    {
     "campo": "marcas",
     "op": "tem",
     "valor": "legado-seis"
    }
   ]
  },
  {
   "id": "nada-caiu",
   "nome": "Nenhuma Pedra a Menos",
   "icone": "muralha",
   "escopo": "guerra-dos-goblins",
   "dica": "Vença mantendo pelo menos 19 localidades habitadas sob seu controle.",
   "texto": "Mesmo durante a invasão, as comunidades do norte mantiveram os laços com Cormyr.",
   "todos": [
    {
     "campo": "venceu",
     "op": "=",
     "valor": true
    },
    {
     "campo": "lugares",
     "op": ">=",
     "valor": 19
    }
   ]
  },
  {
   "id": "noite-comprida",
   "nome": "A Noite Mais Comprida",
   "icone": "gelo",
   "escopo": "guerra-dos-goblins",
   "dica": "Vença a campanha na dificuldade Implacável.",
   "texto": "Ninguém chegaria a todos a tempo. Você sabia, e escolheu mesmo assim.",
   "todos": [
    {
     "campo": "venceu",
     "op": "=",
     "valor": true
    },
    {
     "campo": "dif",
     "op": "=",
     "valor": "implacavel"
    }
   ]
  },
  {
   "id": "hillmarch-f08",
   "nome": "Uma estrada sem céu",
   "icone": "espiar",
   "escopo": "cerco-de-hillmarch",
   "dica": "Conclua a retirada pelas galerias.",
   "texto": "Conclua a retirada pelas galerias.",
   "todos": [
    {
     "campo": "marcas",
     "op": "tem",
     "valor": "F08"
    }
   ]
  },
  {
   "id": "hillmarch-f10",
   "nome": "O valor do cobre",
   "icone": "conselho",
   "escopo": "cerco-de-hillmarch",
   "dica": "Mantenha o pacto subterrâneo até o auxílio.",
   "texto": "Mantenha o pacto subterrâneo até o auxílio.",
   "todos": [
    {
     "campo": "marcas",
     "op": "tem",
     "valor": "F10"
    }
   ]
  },
  {
   "id": "hillmarch-f11",
   "nome": "O fim das hostilidades",
   "icone": "bandeira",
   "escopo": "cerco-de-hillmarch",
   "dica": "Confirme uma paz sem aliança.",
   "texto": "Confirme uma paz sem aliança.",
   "todos": [
    {
     "campo": "marcas",
     "op": "tem",
     "valor": "F11"
    }
   ]
  },
  {
   "id": "hillmarch-f12",
   "nome": "Estrada livre",
   "icone": "muralha",
   "escopo": "cerco-de-hillmarch",
   "dica": "Rompa o bloqueio antes da chegada do rei.",
   "texto": "Rompa o bloqueio antes da chegada do rei.",
   "todos": [
    {
     "campo": "marcas",
     "op": "tem",
     "valor": "F12"
    }
   ]
  },
  {
   "id": "hillmarch-socorro",
   "nome": "Trinta noites",
   "icone": "muralha",
   "escopo": "cerco-de-hillmarch",
   "dica": "Mantenha Hillmarch até a chegada do auxílio.",
   "texto": "Mantenha Hillmarch até a chegada do auxílio.",
   "todos": [
    {
     "campo": "marcas",
     "op": "tem",
     "valor": "socorro"
    }
   ]
  },
  {
   "id": "hillmarch-palavra",
   "nome": "A palavra e o pão",
   "icone": "conselho",
   "escopo": "cerco-de-hillmarch",
   "dica": "Cumpra uma promessa pública de distribuição.",
   "texto": "Cumpra uma promessa pública de distribuição.",
   "todos": [
    {
     "campo": "marcas",
     "op": "tem",
     "valor": "palavra"
    }
   ]
  },
  {
   "id": "hillmarch-f02",
   "nome": "Dois estandartes",
   "icone": "bandeira",
   "escopo": "cerco-de-hillmarch",
   "dica": "Conclua a aliança com Quendolin.",
   "texto": "Conclua a aliança com Quendolin.",
   "todos": [
    {
     "campo": "marcas",
     "op": "tem",
     "valor": "F02"
    }
   ]
  }
 ],
 "patentes": [
  {
   "id": "lamina",
   "nome": "Lâmina",
   "pontos": 0,
   "texto": "Marcha na fileira e carrega a própria panela."
  },
  {
   "id": "espada-de-ronda",
   "nome": "Espada de Ronda",
   "pontos": 10,
   "texto": "Leva cinco de noite e volta com cinco."
  },
  {
   "id": "primeira-espada",
   "nome": "Primeira Espada",
   "pontos": 40,
   "texto": "Os recrutas copiam o nó da bota dela."
  },
  {
   "id": "espada-capita",
   "nome": "Espada-Capitã",
   "pontos": 80,
   "texto": "Sabe o nome de todos, e o apelido também."
  },
  {
   "id": "leonar",
   "nome": "Leonar",
   "pontos": 130,
   "texto": "Cem lanças param quando essa mão se levanta."
  },
  {
   "id": "ornrion",
   "nome": "Ornrion",
   "pontos": 190,
   "texto": "Já não pergunta o caminho. Perguntam a quem usa este manto."
  },
  {
   "id": "condestavel",
   "nome": "Condestável",
   "pontos": 260,
   "texto": "Tem mesa própria na tenda e nunca se sentou nela."
  },
  {
   "id": "alto-marechal",
   "nome": "Alto Marechal de Cormyr",
   "pontos": 350,
   "texto": "Acima, só o trono. O trono pede conselho."
  }
 ],
 "pontosPatente": {
  "conquista": 10,
  "vitoria": {
   "recruta": 10,
   "veterano": 20,
   "implacavel": 30
  },
  "vitoriaOutra": 10,
  "maximoPorDificuldade": 10,
  "derrota": 3,
  "maximoDerrotas": 5
 },
 "campanhas": {
  "marcha-de-ferro": {
   "id": "marcha-de-ferro",
   "nome": "A Marcha de Ferro",
   "epoca": "Stonelands, 1455 a 1460",
   "generais": {
    "odila": "Amaury Downshield",
    "caio": "Rashid Braelbane",
    "ysolda": "Marco Sorndrake"
   },
   "dificuldades": {
    "recruta": "Recruta",
    "veterano": "Veterano",
    "implacavel": "Implacável"
   },
   "limites": {
    "vitoria": {
     "meses": 15,
     "vitorias": 9,
     "lugares": 9,
     "abatidos": 500
    },
    "teto": {
     "versao": 999,
     "meses": 600,
     "ano": 1600,
     "batalhas": 600,
     "vitorias": 600,
     "derrotas": 300,
     "batalhasAMao": 600,
     "baixas": 60000,
     "recuperados": 60000,
     "abatidos": 120000,
     "incursoes": 400,
     "decretos": 200,
     "valas": 12,
     "lugares": 13,
     "lugaresTotal": 13
    }
   },
   "pontos": {
    "base": 1000,
    "tempo": {
     "rapido": 30,
     "lento": 130,
     "vale": 600
    },
    "nomes": {
     "teto": 1500,
     "vale": 400
    },
    "derrota": {
     "cada": 40,
     "teto": 200
    },
    "dificuldade": {
     "recruta": 1,
     "veterano": 1.5,
     "implacavel": 2.2
    }
   },
   "unicas": {
    "colher": "Mestre Colher",
    "lavadeiras": "As Lavadeiras do Cais",
    "carvalho": "O Último Carvalho",
    "golem": "O Golem de Ferro",
    "condessa": "Condessa, a Mula",
    "bilhete": "Bilhete, o hipogrifo",
    "credores": "Os Credores de Drusk",
    "tum": "Tum, o Condenado",
    "cachorro": "Cachorro, o worg",
    "armaduras": "A Companhia Vazia",
    "penn": "Sargento Penn",
    "opiniao": "Opinião, a catapulta",
    "ninguem": "Sor Ninguém",
    "oleg": "Tio Oleg",
    "lampiao": "A Gárgula do Lampião"
   },
   "marcas": {
    "tobin-casa": "Tobin Marl foi mandado para casa",
    "tobin-ponte": "Tobin Marl foi trabalhar na ponte",
    "tobin-perdao": "Tobin Marl foi perdoado",
    "bebeu": "A coluna bebeu do poço fora do mapa",
    "oferta": "Pão e sal ficaram ao lado do copo",
    "espiou": "Uma sentinela vigiou o poço",
    "recibo": "O cobrador do rei foi pago, e deu recibo",
    "bota": "O rei recebeu uma bota velha",
    "cobrador-preso": "O cobrador e o livro ficaram presos",
    "bebeu-vayle": "O brinde de Vayle foi bebido",
    "cobre": "O filho de Marco levou o cobre",
    "lavoura": "Soldados ficaram morando com as famílias",
    "sozinhas": "As famílias receberam a terra e ficaram sós",
    "adiou": "As famílias voltaram para Arabel",
    "agarrou": "A mão da lanterna foi agarrada",
    "ninhos": "Os ninhos da colina foram poupados",
    "queimou": "Os ninhos baixos foram queimados",
    "soltou": "O grifo foi solto",
    "soltos": "Os escravos do túnel saíram livres",
    "sapadores": "Os escravos do túnel viraram sapadores, com soldo",
    "ficaram": "Os escravos do túnel ficaram na beira do lago",
    "bobinas": "As panelas viraram mastros",
    "isca-tropa": "A tropa soube da emboscada",
    "isca-segredo": "A ordem ficou em segredo",
    "isca-reforco": "A linha de Marco recebeu reforços",
    "ficou": "Todos os nomes foram ouvidos",
    "escrito": "O nome de Debor foi escrito",
    "choveu": "No lugar do nome, ficou escrito que choveu",
    "assinou": "A carta dos lordes foi assinada",
    "entregou": "A carta dos lordes foi entregue à Rainha",
    "confiou": "O sargento Garrick ficou com a barra do portão",
    "cerca-roca": "A roça teve razão",
    "cerca-pasto": "O pasto teve razão",
    "cerca-juntos": "Os dois levantaram a cerca",
    "emenda": "Os termos do rei foram aceitos, com uma emenda",
    "enganou": "A conversa com o rei foi só para ganhar tempo",
    "sela-fim": "Tiraram a sela do hipogrifo à força",
    "sela-segue": "Alguém seguiu o hipogrifo da sela vazia",
    "merrit-casa": "Merrit Dunn voltou para Arabel",
    "merrit-pedra": "Merrit Dunn ficou de frente para o forte dela",
    "sela-parou": "O mapa do alforje foi usado, e Merrit ficou para trás",
    "padeiro": "O padeiro de Halfhap ficou com a sela",
    "lugar-vayle": "Vayle jantou à direita da Rainha",
    "lugar-regard": "Regard Warblade jantou à direita da Rainha",
    "lugar-hassan": "O Emir Hassan jantou à direita da Rainha",
    "sobrinho-capitao": "O sobrinho de Vayle comandou por nove dias",
    "sobrinho-recruta": "O sobrinho de Vayle começou nas latrinas",
    "lavadeiras-soldo": "As lavadeiras do cais ganharam soldo e placa",
    "lavadeiras-placa": "As lavadeiras do cais ganharam só a placa",
    "lavadeiras-nao": "Cada um lavou a própria roupa",
    "lavadeiras-lanca": "As lavadeiras receberam lanças e estandarte",
    "lavadeiras-cais": "As lavadeiras ficaram de guarda no cais",
    "juramento": "O juramento do celeiro valeu para soldados e vilas",
    "sopa-ruim": "O cozinheiro foi mandado embora",
    "duelo-sangue": "O duelo parou no primeiro sangue",
    "duelo-corda": "Os dois do duelo foram amarrados um ao outro",
    "carvalho-sul": "O velho carvalho foi procurar uma floresta ao sul",
    "lenhador": "O velho carvalho virou dezesseis vigas da ponte",
    "golem-sentado": "O golem carregou até Hawkhar e sentou no cais",
    "golem-repousa": "O golem descansou e virou ferradura",
    "mula-pasto": "A mula ganhou o pasto da cozinha",
    "credores-rei": "Os credores foram cobrar no norte",
    "tum-livre": "Tum foi absolvido e devolveu as insígnias",
    "cachorro-casa": "O cachorro perdido voltou para o menino",
    "cachorro-morto": "O cachorro perdido não voltou",
    "perrin-verdade": "A mãe de Perrin Vale soube a verdade",
    "perrin-cartas": "As cartas de Perrin Vale continuaram chegando",
    "perrin-general": "O general escreveu à mãe de Perrin Vale",
    "espada-levou": "A espada emprestada foi para a guerra",
    "espada-vela": "A espada ficou, com uma vela acesa",
    "espada-coroa": "A espada foi mandada à Rainha, e a caixa chegou vazia",
    "jogo": "A partida de tabuleiro com o rei começou",
    "jogo-nao": "O tabuleiro do rei foi devolvido",
    "bota-seca": "A Coroa pagou a bota que não molha",
    "catorze": "Catorze casais ganharam terra",
    "casados": "Catorze casais marcharam na manhã seguinte",
    "noivos": "Catorze casamentos esperaram o fim da guerra",
    "ottilie": "A maga Ottilie foi ensinar em Hawkhar",
    "jogo-ganho": "A dama foi entregue, e a partida, ganha",
    "jogo-empate": "A partida com o rei acabou empatada",
    "jogo-aberto": "A partida com o rei ficou aberta",
    "pedra-carroca": "A pedra que flutua seguiu na carroça",
    "pedra-tilver": "A pedra que flutua foi entregue a Lady Margareth",
    "pedra-solta": "A pedra que flutua foi solta no céu",
    "pedra-caiu": "A pedra caiu sobre Neidlig",
    "pedra-monte": "A pedra repousa sob um monte, em Startop Peak",
    "pedra-arco": "A pedra ficou ao pé do Arco Netherese",
    "lampiao-aceso": "O lampião da gárgula foi cheio e aceso",
    "lampiao-feridos": "A gárgula ficou de luz para os feridos",
    "casaco": "O casaco de Perrin chegou à cabo Holt",
    "agna": "Agna passou a responder às mães"
   },
   "exclusivas": [
    [
     "tobin-casa",
     "tobin-ponte",
     "tobin-perdao"
    ],
    [
     "bebeu",
     "oferta",
     "espiou"
    ],
    [
     "recibo",
     "bota",
     "cobrador-preso"
    ],
    [
     "lavoura",
     "sozinhas",
     "adiou"
    ],
    [
     "ninhos",
     "queimou"
    ],
    [
     "soltos",
     "sapadores",
     "ficaram"
    ],
    [
     "escrito",
     "choveu"
    ],
    [
     "assinou",
     "entregou"
    ],
    [
     "cerca-roca",
     "cerca-pasto",
     "cerca-juntos"
    ],
    [
     "emenda",
     "enganou"
    ]
   ],
   "decisoes": {
    "desertor": {
     "titulo": "Tobin Marl",
     "atos": [
      1
     ],
     "arte": "art/cena-sapador",
     "opcoes": [
      {
       "id": "tobin-casa",
       "nome": "Expulsar Tobin conforme o Édito",
       "marca": "tobin-casa"
      },
      {
       "id": "tobin-ponte",
       "nome": "Comutar a pena em serviço nos sapadores",
       "marca": "tobin-ponte"
      },
      {
       "id": "tobin-perdao",
       "nome": "Perdoar",
       "marca": "tobin-perdao"
      }
     ]
    },
    "poco": {
     "titulo": "O Poço Fora do Mapa",
     "atos": [
      1
     ],
     "arte": "art/cena-poco",
     "opcoes": [
      {
       "id": "bebeu",
       "nome": "Beber, encher os odres e seguir",
       "marca": "bebeu"
      },
      {
       "id": "oferta",
       "nome": "Deixar pão e sal ao lado do copo",
       "marca": "oferta"
      },
      {
       "id": "espiou",
       "nome": "Esperar um mês com uma sentinela oculta",
       "marca": "espiou"
      }
     ]
    },
    "cobrador": {
     "titulo": "O Cobrador do Rei",
     "atos": [
      1,
      2
     ],
     "arte": "art/cena-cobrador",
     "opcoes": [
      {
       "id": "recibo",
       "nome": "Pagar só pelas botas desta coluna",
       "marca": "recibo"
      },
      {
       "id": "bota",
       "nome": "Mandá-lo de volta com uma bota velha",
       "marca": "bota"
      },
      {
       "id": "cobrador-preso",
       "nome": "Ficar com o livro e com o velho",
       "marca": "cobrador-preso"
      }
     ]
    },
    "cisterna": {
     "titulo": "A Cisterna de Halfhap",
     "atos": [
      2
     ],
     "arte": "art/cena-cisterna",
     "opcoes": [
      {
       "id": "op1",
       "nome": "Interrogar a guarnição"
      },
      {
       "id": "op2",
       "nome": "Passar um mês procurando a passagem"
      },
      {
       "id": "op3",
       "nome": "Agradecer pela chuva"
      }
     ]
    },
    "mesa": {
     "titulo": "Um Brinde no Salão",
     "atos": [
      1,
      2
     ],
     "arte": "art/cena-vayle",
     "opcoes": [
      {
       "id": "op1",
       "nome": "Recusar o brinde em defesa de Olivier"
      },
      {
       "id": "bebeu-vayle",
       "nome": "Beber em apoio a Vayle",
       "marca": "bebeu-vayle"
      },
      {
       "id": "op3",
       "nome": "Brindar aos cavalos"
      }
     ]
    },
    "vidro": {
     "titulo": "Vidro na Estrada",
     "atos": [
      1,
      2
     ],
     "arte": "art/cena-comboio",
     "opcoes": [
      {
       "id": "cobre",
       "nome": "Dar o cobre ao rapaz",
       "marca": "cobre"
      },
      {
       "id": "op2",
       "nome": "Mover os comboios à noite"
      },
      {
       "id": "op3",
       "nome": "Dobrar a escolta"
      }
     ]
    },
    "familias": {
     "titulo": "Vinte Famílias",
     "atos": [],
     "arte": "art/cena-ruina",
     "opcoes": [
      {
       "id": "lavoura",
       "nome": "Deixar soldados morando com elas",
       "marca": "lavoura"
      },
      {
       "id": "sozinhas",
       "nome": "Dar a terra e seguir em frente",
       "marca": "sozinhas"
      },
      {
       "id": "adiou",
       "nome": "Mandá-las de volta a Arabel",
       "marca": "adiou"
      }
     ]
    },
    "veu": {
     "titulo": "A Lanterna",
     "atos": [
      2
     ],
     "arte": "art/cena-lanterna",
     "opcoes": [
      {
       "id": "op1",
       "nome": "Seguir a lanterna"
      },
      {
       "id": "op2",
       "nome": "Amarrar todos na mesma corda e esperar"
      },
      {
       "id": "agarrou",
       "nome": "Agarrar quem segura a lanterna",
       "marca": "agarrou"
      }
     ]
    },
    "pastores": {
     "titulo": "Quem Come as Ovelhas",
     "atos": [
      2
     ],
     "arte": "art/cena-pasto",
     "opcoes": [
      {
       "id": "op1",
       "nome": "Pagar as ovelhas",
       "marca": "ninhos"
      },
      {
       "id": "queimou",
       "nome": "Queimar os ninhos baixos",
       "marca": "queimou"
      },
      {
       "id": "op3",
       "nome": "Prometer a colina aos Helstallion",
       "marca": "ninhos"
      }
     ]
    },
    "asas": {
     "titulo": "O Céu Escolhe",
     "atos": [
      2,
      3
     ],
     "arte": "art/cena-grifo",
     "opcoes": [
      {
       "id": "op1",
       "nome": "Soltar"
      },
      {
       "id": "op2",
       "nome": "Manter na corrente"
      },
      {
       "id": "op3",
       "nome": "Voltar aos hipogrifos"
      }
     ]
    },
    "escravos": {
     "titulo": "Os que Saíram do Túnel",
     "atos": [],
     "arte": "art/cena-tunel",
     "opcoes": [
      {
       "id": "soltos",
       "nome": "Dar pão e abrir o caminho",
       "marca": "soltos"
      },
      {
       "id": "sapadores",
       "nome": "Contratá-los como sapadores",
       "marca": "sapadores"
      },
      {
       "id": "ficaram",
       "nome": "Fechar o túnel após a saída e partir sem prestar auxílio",
       "marca": "ficaram"
      }
     ]
    },
    "fortalezas": {
     "titulo": "Duas Fortalezas",
     "atos": [
      2
     ],
     "arte": "art/cena-fortaleza",
     "opcoes": [
      {
       "id": "bobinas",
       "nome": "Derreter as panelas e erguer mastros",
       "marca": "bobinas"
      },
      {
       "id": "op2",
       "nome": "Recomeçar os muros"
      },
      {
       "id": "op3",
       "nome": "Abandonar as obras"
      }
     ]
    },
    "isca": {
     "titulo": "A Posição Mais Fraca",
     "atos": [
      2
     ],
     "arte": "olivier/mapa",
     "opcoes": [
      {
       "id": "isca-tropa",
       "nome": "Contar à tropa",
       "marca": "isca-tropa"
      },
      {
       "id": "isca-segredo",
       "nome": "Contar só a Marco",
       "marca": "isca-segredo"
      },
      {
       "id": "isca-reforco",
       "nome": "Reforçar a linha às escondidas",
       "marca": "isca-reforco"
      }
     ]
    },
    "piada": {
     "titulo": "Quantos Goblins",
     "atos": [
      2,
      3
     ],
     "arte": "art/cena-piada",
     "opcoes": [
      {
       "id": "op1",
       "nome": "Deixar que ele conte"
      },
      {
       "id": "op2",
       "nome": "Proibir a piada no acampamento"
      },
      {
       "id": "op3",
       "nome": "Perguntar por onde o escavador entraria"
      }
     ]
    },
    "celeiros": {
     "titulo": "O Pão Encolheu",
     "atos": [
      1,
      2,
      3
     ],
     "arte": "casas/indesm-castelo",
     "opcoes": [
      {
       "id": "op1",
       "nome": "Comprar o celeiro de Harun"
      },
      {
       "id": "op2",
       "nome": "Racionar"
      },
      {
       "id": "op3",
       "nome": "Requisitar nas vilas"
      }
     ]
    },
    "nomes": {
     "titulo": "Antes da Festa",
     "atos": [],
     "arte": "olivier/neve",
     "opcoes": [
      {
       "id": "ficou",
       "nome": "Ficar até o último nome",
       "marca": "ficou"
      },
      {
       "id": "op2",
       "nome": "Mandar a tropa dormir"
      },
      {
       "id": "op3",
       "nome": "Pedir que leia só os deste mês"
      }
     ]
    },
    "brinde": {
     "titulo": "A Queda de Braço",
     "atos": [],
     "arte": "olivier/conselho-largo",
     "opcoes": [
      {
       "id": "op1",
       "nome": "Apostar na Rainha"
      },
      {
       "id": "op2",
       "nome": "Apostar na cabo"
      },
      {
       "id": "op3",
       "nome": "Pagar a Yurislav pelo treinamento da tropa"
      }
     ]
    },
    "linha": {
     "titulo": "Um Nome Escrito",
     "atos": [],
     "arte": "art/cena-linha",
     "opcoes": [
      {
       "id": "escrito",
       "nome": "Escrever o nome",
       "marca": "escrito"
      },
      {
       "id": "op2",
       "nome": "Deixar a linha em branco"
      },
      {
       "id": "choveu",
       "nome": "Escrever que choveu",
       "marca": "choveu"
      }
     ]
    },
    "ovos": {
     "titulo": "Três Ovos",
     "atos": [
      3
     ],
     "arte": "art/cena-ovos",
     "opcoes": [
      {
       "id": "op1",
       "nome": "Quebrar"
      },
      {
       "id": "op2",
       "nome": "Entregar aos Magos de Guerra"
      },
      {
       "id": "op3",
       "nome": "Mandar para o fundo do deserto"
      }
     ]
    },
    "carta": {
     "titulo": "A Carta sem Assinatura",
     "atos": [
      3
     ],
     "arte": "art/cena-persuasao",
     "opcoes": [
      {
       "id": "assinou",
       "nome": "Assinar",
       "marca": "assinou"
      },
      {
       "id": "entregou",
       "nome": "Levá-la à Rainha",
       "marca": "entregou"
      },
      {
       "id": "op3",
       "nome": "Queimar a carta"
      }
     ]
    },
    "barra": {
     "titulo": "A Barra",
     "atos": [
      3
     ],
     "arte": "art/cena-portao",
     "opcoes": [
      {
       "id": "op1",
       "nome": "Levar a coluna inteira"
      },
      {
       "id": "op2",
       "nome": "Mandar só a cavalaria"
      },
      {
       "id": "confiou",
       "nome": "Confiar no sargento e seguir",
       "marca": "confiou"
      }
     ]
    },
    "cerca": {
     "titulo": "A Cerca",
     "atos": [
      3
     ],
     "arte": "art/cena-colheita",
     "opcoes": [
      {
       "id": "cerca-roca",
       "nome": "A roça tem razão",
       "marca": "cerca-roca"
      },
      {
       "id": "cerca-pasto",
       "nome": "O pasto tem razão",
       "marca": "cerca-pasto"
      },
      {
       "id": "cerca-juntos",
       "nome": "Os dois levantam uma cerca",
       "marca": "cerca-juntos"
      }
     ]
    },
    "proposta": {
     "titulo": "Os Termos do Rei",
     "atos": [
      3
     ],
     "arte": "art/cena-rei",
     "opcoes": [
      {
       "id": "emenda",
       "nome": "Exigir também a libertação dos escravizados",
       "marca": "emenda"
      },
      {
       "id": "op2",
       "nome": "Recusar: todos ou nenhum"
      },
      {
       "id": "enganou",
       "nome": "Negociar para ganhar tempo",
       "marca": "enganou"
      }
     ]
    },
    "chama": {
     "titulo": "Última Fogueira",
     "atos": [],
     "arte": "art/cena-noite",
     "opcoes": [
      {
       "id": "op1",
       "nome": "Gastar metade do ouro e restaurar a moral para 25"
      },
      {
       "id": "op2",
       "nome": "Marchar no escuro, com raiva"
      }
     ]
    },
    "sela1": {
     "titulo": "A Sela Vazia",
     "atos": [
      1
     ],
     "arte": "art/decreto-mensageiros",
     "opcoes": [
      {
       "id": "sela-fim",
       "nome": "Tirar a sela à força",
       "marca": "sela-fim"
      },
      {
       "id": "op2",
       "nome": "Mandar gente atrás dele, a pé",
       "marca": "sela-segue"
      },
      {
       "id": "op3",
       "nome": "Deixá-lo voar",
       "marca": "sela-segue"
      }
     ]
    },
    "sela2": {
     "titulo": "O Lugar da Volta",
     "atos": [
      1,
      2
     ],
     "arte": "art/cena-picos",
     "opcoes": [
      {
       "id": "merrit-casa",
       "nome": "Levá-la para a casa do pai, em Arabel",
       "marca": "merrit-casa"
      },
      {
       "id": "merrit-pedra",
       "nome": "Enterrá-la ali, de frente para o forte",
       "marca": "merrit-pedra"
      },
      {
       "id": "sela-parou",
       "nome": "Ficar com o mapa do alforje e seguir",
       "marca": "sela-parou"
      }
     ]
    },
    "sela3": {
     "titulo": "Quem Ele Escolheu",
     "atos": [
      2
     ],
     "arte": "art/decreto-mensageiros",
     "opcoes": [
      {
       "id": "padeiro",
       "nome": "Dar a sela ao padeiro",
       "marca": "padeiro"
      },
      {
       "id": "op2",
       "nome": "Dar a sela a um cavaleiro"
      },
      {
       "id": "op3",
       "nome": "Pendurar a sela no portão"
      }
     ]
    },
    "lugar1": {
     "titulo": "À Direita da Rainha",
     "atos": [
      1
     ],
     "arte": "olivier/conselho-largo",
     "opcoes": [
      {
       "id": "lugar-vayle",
       "nome": "Vayle",
       "marca": "lugar-vayle"
      },
      {
       "id": "lugar-regard",
       "nome": "Regard Warblade",
       "marca": "lugar-regard"
      },
      {
       "id": "lugar-hassan",
       "nome": "O Emir Hassan",
       "marca": "lugar-hassan"
      }
     ]
    },
    "lugar2": {
     "titulo": "A Conta do Jantar",
     "atos": [
      2
     ],
     "arte": "art/cena-vayle",
     "opcoes": [
      {
       "id": "sobrinho-capitao",
       "nome": "Dar o posto ao sobrinho",
       "marca": "sobrinho-capitao"
      },
      {
       "id": "op2",
       "nome": "Recusar e citar o Édito"
      },
      {
       "id": "sobrinho-recruta",
       "nome": "Aceitá-lo como recruta",
       "marca": "sobrinho-recruta"
      }
     ]
    },
    "lavadeiras1": {
     "titulo": "Duzentas Mil Meias",
     "atos": [
      1
     ],
     "arte": "casas/indesm-castelo",
     "opcoes": [
      {
       "id": "lavadeiras-soldo",
       "nome": "Pagar soldo de sapador",
       "marca": "lavadeiras-soldo"
      },
      {
       "id": "lavadeiras-placa",
       "nome": "Dar só a placa",
       "marca": "lavadeiras-placa"
      },
      {
       "id": "lavadeiras-nao",
       "nome": "Cada um lava a sua",
       "marca": "lavadeiras-nao"
      }
     ]
    },
    "lavadeiras2": {
     "titulo": "Uma Jangada no Cais",
     "atos": [
      1,
      2
     ],
     "arte": "casas/indesm-castelo",
     "opcoes": [
      {
       "id": "lavadeiras-lanca",
       "nome": "Dar-lhes lanças e estandarte",
       "marca": "lavadeiras-lanca"
      },
      {
       "id": "lavadeiras-cais",
       "nome": "Pagar em dobro e deixá-las no cais",
       "marca": "lavadeiras-cais"
      },
      {
       "id": "op3",
       "nome": "Pedir segredo sobre a jangada"
      }
     ]
    },
    "celeiro1": {
     "titulo": "O Juramento do Celeiro",
     "atos": [
      1,
      2
     ],
     "arte": "art/cena-colheita",
     "opcoes": [
      {
       "id": "juramento",
       "nome": "Jurar por todos, soldados e vilas",
       "marca": "juramento"
      },
      {
       "id": "op2",
       "nome": "Jurar só pela coluna"
      },
      {
       "id": "op3",
       "nome": "Descer do saco sem jurar"
      }
     ]
    },
    "celeiro2": {
     "titulo": "O Menino Veio Conferir",
     "atos": [
      1,
      2,
      3
     ],
     "arte": "art/decreto-celeiros",
     "opcoes": [
      {
       "id": "op1",
       "nome": "Comprar a diferença"
      },
      {
       "id": "op2",
       "nome": "Meia ração para todos"
      },
      {
       "id": "op3",
       "nome": "Pedir um prazo"
      }
     ]
    },
    "sopa": {
     "titulo": "Quem Fez a Sopa",
     "atos": [
      1
     ],
     "arte": "art/cena-colher",
     "opcoes": [
      {
       "id": "op1",
       "nome": "Contratá-lo"
      },
      {
       "id": "op2",
       "nome": "Fingir que ninguém viu"
      },
      {
       "id": "sopa-ruim",
       "nome": "Mandá-lo embora",
       "marca": "sopa-ruim"
      }
     ]
    },
    "duelo": {
     "titulo": "Assunto de Honra",
     "atos": [
      1,
      2
     ],
     "arte": "art/cena-portao",
     "opcoes": [
      {
       "id": "duelo-sangue",
       "nome": "Primeiro sangue, e acabou",
       "marca": "duelo-sangue"
      },
      {
       "id": "op2",
       "nome": "Proibir e rebaixar os dois"
      },
      {
       "id": "duelo-corda",
       "nome": "Amarrá-los um ao outro por uma dezena",
       "marca": "duelo-corda"
      }
     ]
    },
    "carvalho": {
     "titulo": "Uma Árvore na Estrada",
     "atos": [
      1
     ],
     "arte": "art/cena-carvalho",
     "opcoes": [
      {
       "id": "op1",
       "nome": "Contar a verdade"
      },
      {
       "id": "carvalho-sul",
       "nome": "Apontar para o sul",
       "marca": "carvalho-sul"
      },
      {
       "id": "lenhador",
       "nome": "Dar o machado a Garrick",
       "marca": "lenhador"
      }
     ]
    },
    "golem": {
     "titulo": "Sete Letras",
     "atos": [
      1,
      2
     ],
     "arte": "art/cena-golem",
     "opcoes": [
      {
       "id": "op1",
       "nome": "Gravar DEFENDE"
      },
      {
       "id": "golem-sentado",
       "nome": "Gravar CARREGA",
       "marca": "golem-sentado"
      },
      {
       "id": "golem-repousa",
       "nome": "Gravar REPOUSA",
       "marca": "golem-repousa"
      }
     ]
    },
    "condessa": {
     "titulo": "Quem Dá Mais",
     "atos": [
      1,
      2
     ],
     "arte": "art/cena-condessa",
     "opcoes": [
      {
       "id": "op1",
       "nome": "Cobrir todos os lances"
      },
      {
       "id": "op2",
       "nome": "Deixar para os Magos de Guerra"
      },
      {
       "id": "mula-pasto",
       "nome": "Soltá-la no pasto da cozinha",
       "marca": "mula-pasto"
      }
     ]
    },
    "credores": {
     "titulo": "Quem Herda a Dívida",
     "atos": [
      2
     ],
     "arte": "art/cena-fortaleza",
     "opcoes": [
      {
       "id": "op1",
       "nome": "Pagar o atrasado e renovar"
      },
      {
       "id": "op2",
       "nome": "Pagar só o atrasado"
      },
      {
       "id": "credores-rei",
       "nome": "Dizer que cobrem de Kront",
       "marca": "credores-rei"
      }
     ]
    },
    "reu": {
     "titulo": "O Réu Come Muito",
     "atos": [
      2
     ],
     "arte": "art/cena-ruina",
     "opcoes": [
      {
       "id": "op1",
       "nome": "Fogueira"
      },
      {
       "id": "op2",
       "nome": "Oitenta e três anos de serviço"
      },
      {
       "id": "tum-livre",
       "nome": "Absolver",
       "marca": "tum-livre"
      }
     ]
    },
    "cachorro": {
     "titulo": "Perdeu-se um Cachorro",
     "atos": [
      2
     ],
     "arte": "art/cena-portao",
     "opcoes": [
      {
       "id": "cachorro-casa",
       "nome": "Devolvê-lo ao menino",
       "marca": "cachorro-casa"
      },
      {
       "id": "op2",
       "nome": "Pedir o cachorro emprestado"
      },
      {
       "id": "cachorro-morto",
       "nome": "Matar o worg",
       "marca": "cachorro-morto"
      }
     ]
    },
    "perrin1": {
     "titulo": "Cartas de Perrin Vale",
     "atos": [
      1,
      2
     ],
     "arte": "art/cena-caderno",
     "opcoes": [
      {
       "id": "perrin-verdade",
       "nome": "Mandar contar a verdade",
       "marca": "perrin-verdade"
      },
      {
       "id": "perrin-cartas",
       "nome": "Deixar que continue",
       "marca": "perrin-cartas"
      },
      {
       "id": "perrin-general",
       "nome": "Escrever você mesmo",
       "marca": "perrin-general"
      }
     ]
    },
    "espada1": {
     "titulo": "Devolva em um Ano",
     "atos": [
      2
     ],
     "arte": "art/cena-ruina",
     "opcoes": [
      {
       "id": "espada-levou",
       "nome": "Levar a espada",
       "marca": "espada-levou"
      },
      {
       "id": "espada-vela",
       "nome": "Deixá-la e acender uma vela",
       "marca": "espada-vela"
      },
      {
       "id": "espada-coroa",
       "nome": "Mandá-la para a Rainha",
       "marca": "espada-coroa"
      }
     ]
    },
    "tabuleiro1": {
     "titulo": "O Gambito da Rainha",
     "atos": [
      2
     ],
     "arte": "art/cena-cobrador",
     "opcoes": [
      {
       "id": "op1",
       "nome": "Avançar os peões",
       "marca": "jogo"
      },
      {
       "id": "op2",
       "nome": "Sair com o cavalo",
       "marca": "jogo"
      },
      {
       "id": "jogo-nao",
       "nome": "Devolver sem jogar",
       "marca": "jogo-nao"
      }
     ]
    },
    "martelos": {
     "titulo": "Martelos e Pregos",
     "atos": [
      2,
      3
     ],
     "arte": "art/cena-opiniao",
     "opcoes": [
      {
       "id": "op1",
       "nome": "O guindaste"
      },
      {
       "id": "bota-seca",
       "nome": "A bota que não molha",
       "marca": "bota-seca"
      },
      {
       "id": "op3",
       "nome": "A catapulta"
      }
     ]
    },
    "casamentos": {
     "titulo": "Catorze Pares",
     "atos": [
      2,
      3
     ],
     "arte": "art/cena-colheita",
     "opcoes": [
      {
       "id": "catorze",
       "nome": "Casar todos e dar terra",
       "marca": "catorze"
      },
      {
       "id": "casados",
       "nome": "Casar todos e marchar de manhã",
       "marca": "casados"
      },
      {
       "id": "noivos",
       "nome": "Deixar para o fim da guerra",
       "marca": "noivos"
      }
     ]
    },
    "armaduras": {
     "titulo": "Jantar às Seis",
     "atos": [
      2,
      3
     ],
     "arte": "art/cena-armaduras",
     "opcoes": [
      {
       "id": "op1",
       "nome": "Aceitar as seis"
      },
      {
       "id": "ottilie",
       "nome": "Levar a maga para Hawkhar",
       "marca": "ottilie"
      },
      {
       "id": "op3",
       "nome": "Pedir que ela os dispense"
      }
     ]
    },
    "espada2": {
     "titulo": "O Fim da Coluna",
     "atos": [
      2,
      3
     ],
     "arte": "art/cena-noite",
     "opcoes": [
      {
       "id": "op1",
       "nome": "“É aqui. Entre em forma.”"
      },
      {
       "id": "op2",
       "nome": "“Acabou, sargento. Descanse.”"
      },
      {
       "id": "op3",
       "nome": "Perguntar o que viu na estrada"
      }
     ]
    },
    "tabuleiro2": {
     "titulo": "O Peão na Caixa",
     "atos": [
      2,
      3
     ],
     "arte": "art/cena-caderno",
     "opcoes": [
      {
       "id": "op1",
       "nome": "Oferecer o bispo"
      },
      {
       "id": "op2",
       "nome": "Fechar a defesa em volta do rei"
      },
      {
       "id": "op3",
       "nome": "Virar o tabuleiro"
      }
     ]
    },
    "tabuleiro3": {
     "titulo": "A Dama",
     "atos": [
      3
     ],
     "arte": "olivier/conselho-largo",
     "opcoes": [
      {
       "id": "jogo-ganho",
       "nome": "Entregar a dama e ganhar",
       "marca": "jogo-ganho"
      },
      {
       "id": "jogo-empate",
       "nome": "Aceitar o empate",
       "marca": "jogo-empate"
      },
      {
       "id": "jogo-aberto",
       "nome": "Deixar sem resposta",
       "marca": "jogo-aberto"
      }
     ]
    },
    "ninguem": {
     "titulo": "Sor Ninguém",
     "atos": [
      2,
      3
     ],
     "arte": "art/cavaleiro-moinho",
     "opcoes": [
      {
       "id": "op1",
       "nome": "Entregar o prêmio e o posto"
      },
      {
       "id": "op2",
       "nome": "Levantar o elmo na frente de todos"
      },
      {
       "id": "op3",
       "nome": "Pagar em prata e mostrar a estrada"
      }
     ]
    },
    "atraso": {
     "titulo": "O Dragão Não Leu o Plano",
     "atos": [
      2
     ],
     "arte": "olivier/mapa",
     "opcoes": [
      {
       "id": "op1",
       "nome": "De caçadores da Shieldmark"
      },
      {
       "id": "op2",
       "nome": "De um mês de cama e sopa"
      },
      {
       "id": "op3",
       "nome": "De mais anões"
      }
     ]
    },
    "fragmento1": {
     "titulo": "O Fragmento",
     "atos": [
      3
     ],
     "arte": "art/fragmento",
     "opcoes": [
      {
       "id": "pedra-carroca",
       "nome": "Levá-la na carroça, com corrente e tudo",
       "marca": "pedra-carroca"
      },
      {
       "id": "pedra-tilver",
       "nome": "Entregá-la a Lady Margareth",
       "marca": "pedra-tilver"
      },
      {
       "id": "pedra-solta",
       "nome": "Cortar a corrente",
       "marca": "pedra-solta"
      }
     ]
    },
    "fragmento2": {
     "titulo": "A Pedra Quer Subir",
     "atos": [
      3
     ],
     "arte": "art/fragmento-ceu",
     "opcoes": [
      {
       "id": "pedra-caiu",
       "nome": "Largá-la sobre Neidlig",
       "marca": "pedra-caiu"
      },
      {
       "id": "pedra-monte",
       "nome": "Cobri-la de pedras, em Startop Peak",
       "marca": "pedra-monte"
      },
      {
       "id": "pedra-arco",
       "nome": "Levá-la ao Arco Netherese",
       "marca": "pedra-arco"
      }
     ]
    },
    "oleg": {
     "titulo": "O Tio de Yurislav",
     "atos": [
      3
     ],
     "arte": "art/cena-oleg",
     "opcoes": [
      {
       "id": "op1",
       "nome": "Oferecer soldo ao tio"
      },
      {
       "id": "op2",
       "nome": "Apostar no tio"
      },
      {
       "id": "op3",
       "nome": "Dar-lhe calças e não contar a ninguém"
      }
     ]
    },
    "lampiao1": {
     "titulo": "Dez Passos por Dia",
     "atos": [
      3
     ],
     "arte": "portraits/u-lampiao",
     "opcoes": [
      {
       "id": "op1",
       "nome": "Quebrá-la enquanto é estátua"
      },
      {
       "id": "lampiao-aceso",
       "nome": "Mandar encher o lampião",
       "marca": "lampiao-aceso"
      },
      {
       "id": "op3",
       "nome": "Tirar o lampião dela"
      }
     ]
    },
    "lampiao2": {
     "titulo": "Dentro do Acampamento",
     "atos": [
      3
     ],
     "arte": "portraits/u-lampiao",
     "opcoes": [
      {
       "id": "lampiao-feridos",
       "nome": "Deixá-la com os feridos",
       "marca": "lampiao-feridos"
      },
      {
       "id": "op2",
       "nome": "Levá-la para a frente"
      },
      {
       "id": "op3",
       "nome": "Mandá-la de volta ao Arco"
      }
     ]
    },
    "perrin2": {
     "titulo": "A Mãe de Perrin",
     "atos": [
      3
     ],
     "arte": "art/cena-corda",
     "opcoes": [
      {
       "id": "casaco",
       "nome": "Mandar o casaco a Neidlig",
       "marca": "casaco"
      },
      {
       "id": "agna",
       "nome": "Dar a Agna a mesa da cabo Holt",
       "marca": "agna"
      },
      {
       "id": "op3",
       "nome": "Pagar a viagem de volta"
      }
     ]
    }
   }
  },
  "guerra-dos-goblins": {
   "id": "guerra-dos-goblins",
   "nome": "A Guerra dos Goblins",
   "epoca": "Helmlands, 1370 a 1371",
   "generais": {
    "aldren": "Aldren Emmarask",
    "helena": "Helena Marliir",
    "ulisses": "Ulisses, o Desbravador",
    "corvin": "Sor Corvin Dracohorn",
    "myrmeen": "Myrmeen Lhal",
    "elminster": "Elminster Aumar"
   },
   "dificuldades": {
    "recruta": "Recruta",
    "veterano": "Veterano",
    "implacavel": "Implacável"
   },
   "limites": {
    "vitoria": {
     "meses": 3,
     "vitorias": 2,
     "lugares": 0,
     "abatidos": 40
    },
    "teto": {
     "versao": 999,
     "meses": 60,
     "ano": 1400,
     "batalhas": 600,
     "vitorias": 600,
     "derrotas": 300,
     "batalhasAMao": 600,
     "baixas": 60000,
     "recuperados": 60000,
     "abatidos": 120000,
     "incursoes": 600,
     "decretos": 60,
     "valas": 0,
     "lugares": 24,
     "lugaresTotal": 24
    }
   },
   "pontos": {
    "base": 1200,
    "tempo": {
     "rapido": 8,
     "lento": 24,
     "vale": 500
    },
    "nomes": {
     "teto": 1500,
     "vale": 500
    },
    "derrota": {
     "cada": 40,
     "teto": 200
    },
    "dificuldade": {
     "recruta": 1,
     "veterano": 1.5,
     "implacavel": 2.2
    }
   },
   "unicas": {
    "ogros": "Brugg, Nanna e Toco",
    "pat": "Patrulheiros de Maeve",
    "lad": "Os Dedos Leves",
    "drg": "Ssarkhun, o dragão azul",
    "leg": "Os Vinte e Dois",
    "mat": "A Matilha de Blip",
    "gpo": "A Guarda do Segundo Portão",
    "gan": "Os Quatro Ganchos"
   },
   "marcas": {
    "semente-viuva": "O Porão da Viúva: Deixar os quatro sacos",
    "audiencia-celeiro-povo": "As Duas Medidas: Auditar as medidas",
    "conclusao-celeiro-povo": "A Última Chave: Abrir com testemunhas",
    "audiencia-intendencia": "O Último Saco: Priorizar a guarnição",
    "conclusao-intendencia": "O Recibo Rasgado: Indenizar a aldeia",
    "audiencia-guildas": "O Martelo Parado: Quitar atrasados",
    "conclusao-guildas": "O Mestre e o Aprendiz: Testar a peça",
    "audiencia-servico": "O Sino da Décima Hora: Encurtar a jornada",
    "conclusao-servico": "O Pátio Vazio: Anistiar os ausentes",
    "audiencia-carta-norte": "A Carta de Suzail: Submeter os artigos ao rei",
    "conclusao-carta-norte": "A Cadeira Vazia: Reabrir a votação",
    "audiencia-regencia": "Dois Selos: Acatar a precedência real",
    "conclusao-regencia": "O Último Decreto: Encerrar o mandato na paz",
    "audiencia-casa-comum": "Os Novos Vizinhos: Mediar a disputa",
    "conclusao-casa-comum": "O Quarto do Templo: Ampliar o quarto",
    "audiencia-registro": "Os Nomes Riscados: Revisar os livros",
    "conclusao-registro": "A Fila dos Ausentes: Conferir as listas",
    "audiencia-exercito-povo": "O Sargento Eleito: Ouvir o sargento e manter a ordem",
    "conclusao-exercito-povo": "As Lanças da Colheita: Pagar ceifeiros",
    "audiencia-legiao-norte": "Um Só Estandarte: Permitir brasões sob a bandeira real",
    "conclusao-legiao-norte": "A Lista de Dispensas: Preparar as dispensas",
    "nila-acampamento": "A Última Carroça: Ela fica conosco, no acampamento",
    "nila-templo": "A Última Carroça: Entregá-la ao templo",
    "nila-padeiro": "A Última Carroça: Procurar uma família na cidade",
    "redspring-evacuada": "A Cidade Inacabada: Tirar as famílias daqui",
    "lista-crag": "Os Homens de Crag: Examinar o corpo do mago",
    "promessa-crag": "Os Homens de Crag: Destacar até vinte soldados para a guarda e prometer voltar",
    "cumpriu-crag": "A Promessa de Crag: Fazer uma ronda com eles",
    "campo-estudado": "O Campo Sem Pássaros: Proteger o estudo do campo",
    "campo-colhido": "O Campo Sem Pássaros: Colher já o que ainda presta",
    "palavra-axehand": "A Madeira de Wingaxe: Dar a palavra",
    "requisitou-axehand": "A Madeira de Wingaxe: Requisitar a madeira em nome do rei",
    "carrocas-ambruar": "Os Credores de Torrinville: Pagar à vista",
    "divida-ambruar": "Os Credores de Torrinville: Assinar para pagar depois da guerra",
    "sino-border": "O Posto Sem Nome: Dar um sino a eles",
    "slingdyke-aberto": "A Torre que Ninguém Olha: Reabrir o forte",
    "cavou-estalagem": "A Torre que Ninguém Olha: Cavar debaixo da placa",
    "caderno-flores": "Coroas Demais: Pedir o caderno emprestado",
    "calou-flores": "Coroas Demais: Pedir que ela não comente com ninguém",
    "segredo-collinwood": "O Segundo Café: Guardar o segredo e ajudar",
    "registrou-collinwood": "O Segundo Café: Ajudar, mas registrar a aldeia",
    "tessaril-cedo": "A Ponte de Tessaril: Pedir licença para construir aqui",
    "taverna-arabel": "A Tábua de Carvalho abriu as portas",
    "balcao-enfermaria": "Um Balcão: Usar o balcão numa enfermaria em Arabel",
    "taverna-negada": "Um Balcão: Agora não é hora",
    "mula-contas": "A Mula da Carroça: Que carregue os livros de contas",
    "mula-panela": "A Mula da Carroça: A tropa está com fome",
    "mula-solta": "A Mula da Carroça: Soltar a mula",
    "enterrou-mortos": "Os Mortos dos Outros: Enterrar todos",
    "queimou-mortos": "Os Mortos dos Outros: Queimar e seguir viagem",
    "estacas": "Os Mortos dos Outros: As estacas",
    "hask-vivo": "O Goblin que Pede Recibo: Dar o recibo e conversar",
    "hask-morto": "O Goblin que Pede Recibo: Enforcá-lo",
    "respondeu-cartas": "Quarenta e Dois Pedidos: Aceitar tudo e responder a cada um",
    "emergencia": "O Selo do Rei: Fortificar Arabel",
    "longbrooke-sairam": "O Juramento de Lastrest: Convencer a família a sair",
    "ponte-caiu": "A Ponte de Yeoman: Passar todos e derrubar",
    "pedagio-refugiados": "A Ponte de Yeoman: Mandar cobrar o pedágio de sempre",
    "corvin-sem-irmaos": "A Corneta de Dhedluk: Levar Corvin agora, sem os irmãos",
    "olhou-portal": "Os Cães de Wyvernwatch: Descer ao porão e olhar",
    "portal-calcado": "Os Cães de Wyvernwatch: Pagar os magos para calçar a porta",
    "pagou-desbravadores": "Os Cães de Wyvernwatch: Pagar o que a Coroa deve a eles",
    "ulisses-livre": "O Cachorro na Porta: Que continue livre, como batedor",
    "helena-contas": "O Livro de Helena: Deixá-la nas contas",
    "pacto-tyrluk": "A Retaguarda: Assinar o pacto de defesa",
    "collinwood-mudou": "As Portas Redondas: Oferecer escolta até Blisterfoot",
    "potros-comprados": "Potros sem Marca: Comprar os melhores",
    "potros-levados": "Potros sem Marca: Levar todos, em nome do rei",
    "potros-soltos": "Potros sem Marca: Soltar todos para o sul",
    "fez-lancas": "Lanças ou Panelas?: Lanças",
    "fez-panelas": "Lanças ou Panelas?: Panelas",
    "fez-arados": "Lanças ou Panelas?: Arados, para quando isto acabar",
    "farinha-do-vale": "O Vale Mói de Noite: Levar a farinha e não perguntar",
    "deixou-flores": "O Nome na Pedra: Copiar as letras e deixar as flores",
    "levou-pedra": "O Nome na Pedra: Levar a pedra",
    "procura-carimbador": "A Menina Reconhece: Procurar esse carimbador",
    "nila-esquece": "A Menina Reconhece: Dizer a ela que pode esquecer",
    "nomes-talhados": "O Quadro da Tábua de Carvalho: Mandar talhar esses nomes na madeira",
    "sargento-balcao": "O Quadro da Tábua de Carvalho: Pôr um sargento no balcão",
    "nomes-giz": "O Quadro da Tábua de Carvalho: Deixar o giz como está",
    "riscou-nome": "Um nome foi riscado da lista de Crag",
    "interrogou-desertor": "Trinta e Um Nomes: Interrogá-lo sobre o acampamento",
    "filhos-casa": "Os Filhos do Lenhador: Mandá-los para casa com escolta",
    "filhos-tambor": "Os Filhos do Lenhador: Aceitá-los como tambores",
    "octus-comedia": "O Alaúde: Pagar a comédia",
    "octus-espiao": "O Alaúde: Pagar para que ouçam por aí",
    "octus-expulso": "O Alaúde: Mandar embora",
    "phelles-relatorio": "O Jovem Bardo: Trocar o que sabem",
    "phelles-ajuda": "O Jovem Bardo: Pedir um favor pequeno",
    "enforcou-desertores": "Três na Chuva: Executar os três por deserção",
    "desertores-carroca": "Três na Chuva: Mandá-los conduzir carroças de feridos",
    "licenca": "Três na Chuva: Dar três dias de licença a cada um",
    "mesmo-celeiro": "Os Portões Fechados: Todos comem do mesmo celeiro",
    "primeiro-ordem": "Os Portões Fechados: Primeiro a ordem, depois o pão",
    "disse-verdade": "Os Portões Fechados: Dizer na praça quantos dias de comida há",
    "abriu-parede": "O Pão dos Nobres: Abrir a parede e pôr tudo na conta comum",
    "acordo-parede": "O Pão dos Nobres: Conversar a portas fechadas",
    "calou-parede": "O Pão dos Nobres: Fingir que a parede é velha",
    "triagem-justa": "O Último Milagre: Os mais graves primeiro, sem olhar a farda",
    "triagem-militar": "O Último Milagre: Dar prioridade a quem puder voltar logo à muralha",
    "contrabando": "O Último Milagre: Comprar de contrabandistas",
    "nao-prometeu": "O que Você Prometeu: “Não prometo o que não depende de mim”",
    "sentou-praca": "A Praça Quieta: Descer e sentar com eles",
    "conselho-civil": "A Praça Quieta: Dar a eles um conselho com voto",
    "esvaziou-praca": "A Praça Quieta: Mandar a guarda esvaziar a praça",
    "oitenta-panelas": "Oitenta Panelas: Mandar as cozinheiras acompanhar o ritmo",
    "sabe-nomes": "As Sete Sombras: Procurar os nomes nos arquivos",
    "ferro-frio": "As Sete Sombras: Esquecer a magia e distribuir ferro frio",
    "magos-sul": "As Sete Sombras: Mandar os magos para o sul, em segurança",
    "elminster-comanda": "O Velho do Marco de Estrada: Oferecer a ele uma coluna",
    "elminster-aconselha": "O Velho do Marco de Estrada: Pedir conselho",
    "elminster-recusado": "O Velho do Marco de Estrada: Recusar, com respeito",
    "perguntou-nome": "A Dragoa sobre Arabel: Perguntar o nome dela",
    "atirou-dragoa": "A Dragoa sobre Arabel: Ordenar uma salva aos arqueiros",
    "abrigou-cidade": "A Dragoa sobre Arabel: Proteger os habitantes",
    "nila-livro": "O que Nila Conta: Dar a ela um livro de verdade",
    "bateu-portas": "O que Nila Conta: Mandar bater nessas portas",
    "nila-brincar": "O que Nila Conta: Mandá-la brincar",
    "pagou-ambruar": "O Pedágio dos Ambruar: Quitar a dívida sem juros",
    "vendeu-estrada": "O Pedágio dos Ambruar: Ceder aos Ambruar o pedágio por dez anos",
    "cobrador-muralha": "O Pedágio dos Ambruar: Adiar o pagamento e convocá-lo para a defesa",
    "lista-saida": "A Chave no Bolso: Fazer a lista de quem saiu",
    "adegas": "A Chave no Bolso: Deixar voluntários nas adegas",
    "myrmeen-comanda": "Os Homens que Restaram: Que Myrmeen os comande",
    "milicia-casas": "Os Homens que Restaram: Que cada casa leve os seus",
    "milicia-rei": "Os Homens que Restaram: Pedir oficiais ao rei",
    "conferiu-listas": "A Legião que Não Marchou: Conferir as listas e trocar os prisioneiros",
    "garantiu-retirada": "A Legião que Não Marchou: Oferecer retirada segura e comida",
    "falou-consul": "A Porta entre Mundos: Entrar pela porta da frente e pedir audiência",
    "estrada-oeste": "A Estrada Reaberta: A do oeste, por Eveningstar",
    "estrada-norte": "A Estrada Reaberta: A do norte, por Castelo Crag",
    "estrada-ponte": "A Estrada Reaberta: A ponte de Yeoman",
    "conselho-publico": "O Conselho dos Estandartes: Abrir as portas e decidir diante do povo",
    "comprou-casas": "O Conselho dos Estandartes: Pagar um pouco a cada um",
    "adiou-casas": "O Conselho dos Estandartes: “Depois da guerra”",
    "telhado-redspring": "O Telhado de Redspring: Dar a madeira e o dia",
    "dia-redspring": "O Telhado de Redspring: Só o dia, sem madeira",
    "peca-inteira": "A Peça Nova: Autorizar, com a cena",
    "peca-cortada": "A Peça Nova: Autorizar, sem a cena",
    "tambores-casa": "Os Dois Tambores: Levá-los pessoalmente ao pai",
    "tambores-ficam": "Os Dois Tambores: Eles pedem para ficar. Que fiquem",
    "guardou-pagina": "A Página Arrancada: Guardar a página",
    "leu-pagina": "A Página Arrancada: Mandar ler em todas as praças",
    "queimou-pagina": "A Página Arrancada: Queimar. Não é hora",
    "quer-cacada": "O Último Estandarte: “Falta ela.” Caçar a dragoa",
    "quer-legioes": "O Último Estandarte: “Falta ouvi-los.” Negociar com as legiões de Grodd",
    "quer-cidade": "O Último Estandarte: “Falta Arabel.” Decidir tudo na cidade",
    "quer-retirada": "O Último Estandarte: “É hora de recuar.” Organizar a retirada das Helmlands",
    "op-nome": "A Caçada: Largar a espada e ler a página em voz alta",
    "op-prisao": "A Caçada: Fechar a segunda prisão",
    "op-paz": "Papel e Pão: Pedir a Azoun um arrendamento sob proteção real",
    "op-cilada": "Papel e Pão: Romper a trégua e emboscar os emissários",
    "vigia-marcha": "Os Estandartes do Norte: Pôr batedores colados à coluna",
    "op-muralhas": "A Cidade que Não Precisou Lutar: É isso. Podem dormir",
    "retirou": "A Última Coluna: Não olhar para trás",
    "virou-na-curva": "A Última Coluna: Parar a coluna. Não vamos embora",
    "depois-dormir": "A Véspera: “Dormir uma semana”",
    "depois-taverna": "Todos foram apagar o próprio nome do quadro",
    "depois-naosei": "A Véspera: “Não sei. Nunca pensei que houvesse depois”",
    "doutrina-elfica": "O Arco e a Besta: Seguir Ulisses: o arco longo",
    "doutrina-besta": "O Arco e a Besta: Seguir Helena: a besta",
    "doutrina-pique": "Onde Fincar o Pé: Seguir Aldren: os piques de Crag",
    "doutrina-alabarda": "Onde Fincar o Pé: Seguir Corvin: a alabarda",
    "doutrina-torm": "A Vela de Torm: Acender a vela: a Ordem de Torm",
    "doutrina-ligeira": "A Vela de Torm: Seguir Corvin: menos ferro",
    "doutrina-trama": "Meio Feitiço: Ouvir o velho: guardar a Trama",
    "doutrina-tormenta": "Meio Feitiço: Ouvir a maga: soltar a tormenta",
    "ogros-aliados": "Três Tigelas: Trazer um caldeirão dos Darstan",
    "ogros-porteiros": "Três Tigelas: Pagar para que guardem as Quedas",
    "quarta-tigela": "A Quarta Tigela: Há lugar",
    "goblin-devolvido": "A Quarta Tigela: Devolvê-lo à próxima patrulha de Grodd",
    "caldeirao-limpo": "O Caldeirão Vazio: Devolver limpo, como foi pedido",
    "caldeirao-tropa": "O Caldeirão Vazio: Que a tropa coma nele",
    "oficina-tapada": "O que o Decreto Esconde: Obedecer ao decreto",
    "leu-vorik": "A Sala das Chaves: Ler o caderno até o fim",
    "arrombou-vorik": "A Sala das Chaves: Arrombar",
    "zelador-paz": "O zelador de Vorik soube que o mestre jantou",
    "vorik-ligada": "A Roda que Não Para: Deixar a roda girando",
    "vorik-entregue": "A Roda que Não Para: Entregar aos Magos de Guerra",
    "vorik-quebrada": "A Roda que Não Para: Quebrar a roda",
    "vorik-nomes": "Eles Têm Nomes: A guerra ainda não acabou",
    "vorik-parou": "Eles Têm Nomes: Desligar a roda hoje",
    "maeve-aliada": "O Cervo Branco: Proibir a caçada em nome da Coroa",
    "maeve-paga": "O Cervo Branco: Pagar os patrulheiros, sem tocar nos Eldroon",
    "cervo-morto": "O Cervo Branco: Dar o cervo aos Eldroon",
    "perdoou-dedos": "Os Dedos Leves: Assinar o perdão",
    "dedos-servico": "Os Dedos Leves: Um serviço só: os celeiros do inimigo",
    "enforcou-dedos": "Os Dedos Leves: Cumprir a sentença",
    "queimou-contrato": "Um Presente de Família: Deixar cair na lareira",
    "devolveu-contrato": "Um Presente de Família: Devolver aos Ambruar",
    "contrato-dragao": "Um Contrato com Unhas: Assinar com o dragão",
    "ouviu-dragao": "Um Contrato com Unhas: Comprar só o que ele sabe",
    "recusou-dragao": "Um Contrato com Unhas: Não fazemos negócio com dragões",
    "dragao-pago": "A Cláusula Nona: Pagar a prorrogação",
    "dragao-liberado": "A Cláusula Nona: Encerrar o contrato",
    "legiao-aliada": "Os Vinte e Dois: Dar a eles um lugar na linha",
    "legiao-planta": "Os Vinte e Dois: Dar a eles o campo sem pássaros",
    "legiao-recusada": "Os Vinte e Dois: Fechar o portão",
    "segundo-portao": "O Homem que Mediu: Dar a eles o segundo portão, para o resto da vida",
    "catorze-cordas": "O Homem que Mediu: Catorze cordas",
    "helena-leu": "Quem Comprou o Grão: No mercado, ao meio-dia",
    "helena-calou": "Quem Comprou o Grão: Só para ele",
    "busca-blip": "Onde Está Blip?: Pegar outra lanterna",
    "marcha-sem-blip": "Onde Está Blip?: A coluna não pode esperar",
    "ganchos-juntos": "O Velho Dracohorn: “Pergunte a ele, senhor”",
    "ganchos-casa": "O Velho Dracohorn: Mandar os cavaleiros para casa, e Corvin fica",
    "padeiros-chaves": "A Audiência do Pão: “Quem acorda mais cedo”",
    "duas-chaves": "A Audiência do Pão: Uma chave para cada lado",
    "espelho-irta": "A Resposta: Trazer as crianças",
    "espelho-falso": "A Resposta: Usar o espelho para dar uma ordem falsa",
    "patrulhas-reais": "A ordem sem selo: Dar a Alusair o comando das patrulhas",
    "mago-publico": "O que Vangerdahast Viu: Ler o relatório em praça pública",
    "mago-restrito": "O que Vangerdahast Viu: Manter o relatório entre os magos e a Coroa",
    "rede-armada": "O sinal da cisterna: Enviar ferramentas e armas",
    "rede-abrigo": "O sinal da cisterna: Abrir uma rota de fuga",
    "templo-livre": "As ruas recuperadas: Desobstruir o caminho dos templos",
    "mercado-livre": "As ruas recuperadas: Recuperar o mercado",
    "reconstruiu": "O regresso: Financiar os reparos e receber os refugiados",
    "reparos-pendentes": "O regresso: Manter as famílias em segurança fora da cidade",
    "sete-pedras": "O que Restou das Sombras: Marcar cada lugar com uma pedra e um nome",
    "sete-relvas": "O que Restou das Sombras: Deixar que a relva cubra",
    "flores-grodd": "Flores no forro: Pedir ao capelão que procure as famílias",
    "trilha-resina": "Flores no forro: Examinar a costura com os batedores",
    "ave-madeira": "A canção do outro lado: Deixar o arqueiro responder",
    "versos": "A canção do outro lado: Manter silêncio até a troca da guarda",
    "mapa-bosque": "A clareira proibida: Enviar o mapa aos arquivos de Suzail",
    "passagem-mata": "A clareira proibida: Marcar uma passagem segura para os feridos",
    "carta-riacho": "A dobra do papel: Pagar os copistas",
    "assinaturas": "A dobra do papel: Pedir apenas a assinatura",
    "desenho-casa": "A casa junto ao riacho: Devolver o original à família élfica",
    "carta-cofre": "A casa junto ao riacho: Guardar a carta com o registro de casamento",
    "selo-caca": "A última caçada: Confrontar as listas de serviço",
    "parentes-elfos": "A última caçada: Ouvir os parentes de Thatoryl",
    "peticao": "A audiência adiada: Pedir que Tanalasta reabra o processo",
    "livro-selado": "A audiência adiada: Preservar o livro sem romper o lacre",
    "onze-nomes": "O juramento: Anotar também os nomes das vítimas",
    "aviso-rio": "O juramento: Mandar avisar as aldeias",
    "tres-raizes": "O exílio: Perguntar onde ela se refugiou",
    "chave-elfa": "O exílio: Perguntar quem recebeu a chave",
    "resina": "Sangue entre as raízes: Examinar a resina que cobria as marcas",
    "curandeiros": "Sangue entre as raízes: Procurar os nomes dos curandeiros",
    "circulo-elfo": "A magia proibida: Copiar o desenho do círculo",
    "voz-elfa": "A magia proibida: Isolar a voz de Lorelei",
    "viu-ritual": "O último dia de Lorelei: Conservar a memória no Diário",
    "cinza-torre": "O que a escama guardou: Devolvê-la aos sobreviventes",
    "artesaos": "O pássaro sem asas: Mandar uma cópia à Terceira Legião",
    "ave-guardada": "O pássaro sem asas: Guardar o pássaro para o encontro",
    "rol-sombras": "Os pecados da Coroa: Identificar os antigos traidores",
    "vigias-avisados": "Os pecados da Coroa: Copiar os sinais de alerta",
    "limite-plano": "Mil anos de silêncio: Estudar os limites da prisão",
    "rua-grodd": "Mil anos de silêncio: Procurar a primeira passagem para Grodd",
    "caderno-grodd": "A Senhora de Grodd: Fazer circular o relato entre os oficiais",
    "autor-protegido": "A Senhora de Grodd: Proteger a autoria do caderno",
    "nomes-praca": "A cidade que morreu: Copiar os nomes da praça",
    "palavra-irta": "Os filhos da vingança: Pedir licença para ler o relato no conselho",
    "silencio-irta": "Os filhos da vingança: Manter a conversa em segredo",
    "portais-menores": "O erro do mago real: Mandar conferir os portais menores",
    "arautos": "O preço da verdade: Enviar arautos às aldeias",
    "volume-mortos": "O preço da verdade: Reunir as listas no quartel",
    "rei-divida": "A consciência de um rei: Pedir que reconheça a dívida da Coroa",
    "rei-vivos": "A consciência de um rei: Lembrar o dever com os vivos",
    "lembranca-riacho": "Aquilo que restou: Contar a história da casa junto ao riacho",
    "lembrou-aldeias": "Aquilo que restou: Perguntar pelos que perderam suas casas",
    "selo-pronto": "A última volta do selo: Preparar o selo para a Caçada (35 de arcano no confronto)",
    "recusou-selo": "A última volta do selo: Dispensar os magos e renunciar à prisão",
    "final-prisao": "Final: A Segunda Prisão",
    "final-nome": "Final: O Nome Devolvido",
    "final-paz": "Final: A Paz dos Inimigos",
    "final-dragoa": "Final: Matador de Dragões",
    "final-renascida": "Final: Cidade Renascida",
    "final-escudo": "Final: Escudo de Cormyr",
    "final-cinzas": "Final: Coroa de Cinzas",
    "final-cilada": "Final: A Toalha de Mesa",
    "final-fronteira": "Final: O Que Ficou de Pé",
    "final-retirada": "Final: A Última Retirada",
    "final-tempo": "Final: A Guerra que Ficou",
    "final-perdida": "Final: Os Últimos de Arabel",
    "legado-seis": "Seis colunas permaneceram em campo",
    "legado-povo": "Sete tavernas receberam seu nome",
    "legado-bandeiras": "Quatro casas penduraram o seu estandarte",
    "cativos-livres": "Os presos de Grodd voltaram para casa",
    "mula-promovida": "A mula virou cabo",
    "achou-blip": "Onde Está Blip?: Pegar outra lanterna",
    "deixou-blip": "Onde Está Blip?: A coluna não pode esperar"
   },
   "exclusivas": [],
   "decisoes": {
    "lei-fila": {
     "titulo": "O Lorde na Fila",
     "atos": [],
     "arte": "helmlands/promessa",
     "opcoes": [
      {
       "id": "fila",
       "nome": "A fila é a fila"
      },
      {
       "id": "tigela",
       "nome": "Dar a ele a sua tigela"
      },
      {
       "id": "porta",
       "nome": "Abrir uma porta lateral para as casas nobres"
      }
     ]
    },
    "lei-cheiro": {
     "titulo": "O Cheiro do Quartel",
     "atos": [],
     "arte": "helmlands/praca",
     "opcoes": [
      {
       "id": "grade",
       "nome": "Mandar abrir a grade"
      },
      {
       "id": "longe",
       "nome": "Mudar a cozinha do quartel de lugar"
      },
      {
       "id": "ordem",
       "nome": "Mandar os soldados terminarem"
      }
     ]
    },
    "lei-porao": {
     "titulo": "O Porão da Viúva",
     "atos": [],
     "arte": "helmlands/trigo",
     "opcoes": [
      {
       "id": "quatro",
       "nome": "Deixar os quatro sacos",
       "marca": "semente-viuva"
      },
      {
       "id": "tudo",
       "nome": "Levar os sessenta"
      },
      {
       "id": "pagar",
       "nome": "Pagar pelos sacos"
      }
     ]
    },
    "lei-andaime": {
     "titulo": "O Andaime",
     "atos": [],
     "arte": "helmlands/retomada",
     "opcoes": [
      {
       "id": "dormir",
       "nome": "Parar tudo por uma noite"
      },
      {
       "id": "palha",
       "nome": "Comprar mais palha"
      },
      {
       "id": "seguir",
       "nome": "A muralha não dorme"
      }
     ]
    },
    "lei-feira": {
     "titulo": "O Preço da Vela",
     "atos": [],
     "arte": "helmlands/conselho",
     "opcoes": [
      {
       "id": "vergonha",
       "nome": "Ler os preços na praça, com os nomes"
      },
      {
       "id": "imposto",
       "nome": "Cobrar um imposto sobre as velas"
      },
      {
       "id": "deixar",
       "nome": "Preço é preço"
      }
     ]
    },
    "lei-voto": {
     "titulo": "O Voto do Coveiro",
     "atos": [],
     "arte": "helmlands/conselho",
     "opcoes": [
      {
       "id": "muralha",
       "nome": "Pedra para a muralha"
      },
      {
       "id": "camas",
       "nome": "Camas para o hospital"
      },
      {
       "id": "calar",
       "nome": "O voto é dele"
      }
     ]
    },
    "lei-rua": {
     "titulo": "A Rua Quieta",
     "atos": [],
     "arte": "helmlands/queda",
     "opcoes": [
      {
       "id": "afrouxar",
       "nome": "Mandar a guarda baixar as lanças"
      },
      {
       "id": "fechar",
       "nome": "Fechar os portões da cidade"
      },
      {
       "id": "procurar",
       "nome": "Ir buscar as famílias, uma por uma"
      }
     ]
    },
    "lei-filho": {
     "titulo": "Um Homem por Casa",
     "atos": [],
     "arte": "helmlands/desertor",
     "opcoes": [
      {
       "id": "pai",
       "nome": "Isentar a família e corrigir a lista"
      },
      {
       "id": "filho",
       "nome": "A lei diz um homem por casa"
      },
      {
       "id": "ela",
       "nome": "Oferecer o lugar a ela"
      }
     ]
    },
    "lei-volta": {
     "titulo": "Os que Voltaram",
     "atos": [],
     "arte": "helmlands/lista2",
     "opcoes": [
      {
       "id": "sentar",
       "nome": "Fazer que sim com a cabeça"
      },
      {
       "id": "frente",
       "nome": "Exigir uma investigação antes da reintegração"
      },
      {
       "id": "mesa",
       "nome": "Cada um senta onde quiser"
      }
     ]
    },
    "lei-missa": {
     "titulo": "A Missa dos Refugiados",
     "atos": [],
     "arte": "helmlands/milagre",
     "opcoes": [
      {
       "id": "juntos",
       "nome": "Rezar entre as camas"
      },
      {
       "id": "armazem",
       "nome": "Abrir mais um armazém"
      },
      {
       "id": "turno",
       "nome": "O templo é dos fiéis até o meio-dia"
      }
     ]
    },
    "lei-celeiro-povo-1": {
     "titulo": "As Duas Medidas",
     "atos": [],
     "arte": "helmlands/trigo",
     "opcoes": [
      {
       "id": "voto-0",
       "nome": "Auditar as medidas",
       "marca": "audiencia-celeiro-povo"
      },
      {
       "id": "voto-1",
       "nome": "Manter o padeiro",
       "marca": "audiencia-celeiro-povo"
      },
      {
       "id": "voto-2",
       "nome": "Eleger guardiões",
       "marca": "audiencia-celeiro-povo"
      }
     ]
    },
    "lei-celeiro-povo-2": {
     "titulo": "A Última Chave",
     "atos": [],
     "arte": "helmlands/panelas",
     "opcoes": [
      {
       "id": "voto-0",
       "nome": "Abrir com testemunhas",
       "marca": "conclusao-celeiro-povo"
      },
      {
       "id": "voto-1",
       "nome": "Aguardar a chave",
       "marca": "conclusao-celeiro-povo"
      },
      {
       "id": "voto-2",
       "nome": "Entregar ao quartel",
       "marca": "conclusao-celeiro-povo"
      }
     ]
    },
    "lei-intendencia-1": {
     "titulo": "O Último Saco",
     "atos": [],
     "arte": "helmlands/cerco",
     "opcoes": [
      {
       "id": "voto-0",
       "nome": "Priorizar a guarnição",
       "marca": "audiencia-intendencia"
      },
      {
       "id": "voto-1",
       "nome": "Dividir a farinha",
       "marca": "audiencia-intendencia"
      },
      {
       "id": "voto-2",
       "nome": "Pagar batedores para procurar passagem",
       "marca": "audiencia-intendencia"
      }
     ]
    },
    "lei-intendencia-2": {
     "titulo": "O Recibo Rasgado",
     "atos": [],
     "arte": "helmlands/contrato",
     "opcoes": [
      {
       "id": "voto-0",
       "nome": "Indenizar a aldeia",
       "marca": "conclusao-intendencia"
      },
      {
       "id": "voto-1",
       "nome": "Abrir inquérito",
       "marca": "conclusao-intendencia"
      },
      {
       "id": "voto-2",
       "nome": "Confirmar o confisco",
       "marca": "conclusao-intendencia"
      }
     ]
    },
    "lei-guildas-1": {
     "titulo": "O Martelo Parado",
     "atos": [],
     "arte": "helmlands/forja",
     "opcoes": [
      {
       "id": "voto-0",
       "nome": "Quitar atrasados",
       "marca": "audiencia-guildas"
      },
      {
       "id": "voto-1",
       "nome": "Renegociar o contrato",
       "marca": "audiencia-guildas"
      },
      {
       "id": "voto-2",
       "nome": "Requisitar a oficina",
       "marca": "audiencia-guildas"
      }
     ]
    },
    "lei-guildas-2": {
     "titulo": "O Mestre e o Aprendiz",
     "atos": [],
     "arte": "helmlands/forja",
     "opcoes": [
      {
       "id": "voto-0",
       "nome": "Testar a peça",
       "marca": "conclusao-guildas"
      },
      {
       "id": "voto-1",
       "nome": "Premiar o mestre",
       "marca": "conclusao-guildas"
      },
      {
       "id": "voto-2",
       "nome": "Gravar o nome do aprendiz",
       "marca": "conclusao-guildas"
      }
     ]
    },
    "lei-servico-1": {
     "titulo": "O Sino da Décima Hora",
     "atos": [],
     "arte": "helmlands/retomada",
     "opcoes": [
      {
       "id": "voto-0",
       "nome": "Encurtar a jornada",
       "marca": "audiencia-servico"
      },
      {
       "id": "voto-1",
       "nome": "Manter o turno",
       "marca": "audiencia-servico"
      },
      {
       "id": "voto-2",
       "nome": "Pagar reforços",
       "marca": "audiencia-servico"
      }
     ]
    },
    "lei-servico-2": {
     "titulo": "O Pátio Vazio",
     "atos": [],
     "arte": "helmlands/praca",
     "opcoes": [
      {
       "id": "voto-0",
       "nome": "Anistiar os ausentes",
       "marca": "conclusao-servico"
      },
      {
       "id": "voto-1",
       "nome": "Pagar voluntários",
       "marca": "conclusao-servico"
      },
      {
       "id": "voto-2",
       "nome": "Insistir na convocação",
       "marca": "conclusao-servico"
      }
     ]
    },
    "lei-carta-norte-1": {
     "titulo": "A Carta de Suzail",
     "atos": [],
     "arte": "helmlands/contrato",
     "opcoes": [
      {
       "id": "voto-0",
       "nome": "Submeter os artigos ao rei",
       "marca": "audiencia-carta-norte"
      },
      {
       "id": "voto-1",
       "nome": "Rever os tributos",
       "marca": "audiencia-carta-norte"
      },
      {
       "id": "voto-2",
       "nome": "Manter o acordo provisório",
       "marca": "audiencia-carta-norte"
      }
     ]
    },
    "lei-carta-norte-2": {
     "titulo": "A Cadeira Vazia",
     "atos": [],
     "arte": "helmlands/conselho",
     "opcoes": [
      {
       "id": "voto-0",
       "nome": "Reabrir a votação",
       "marca": "conclusao-carta-norte"
      },
      {
       "id": "voto-1",
       "nome": "Compensar a casa",
       "marca": "conclusao-carta-norte"
      },
      {
       "id": "voto-2",
       "nome": "Manter o voto",
       "marca": "conclusao-carta-norte"
      }
     ]
    },
    "lei-regencia-1": {
     "titulo": "Dois Selos",
     "atos": [],
     "arte": "helmlands/conselho",
     "opcoes": [
      {
       "id": "voto-0",
       "nome": "Acatar a precedência real",
       "marca": "audiencia-regencia"
      },
      {
       "id": "voto-1",
       "nome": "Pedir revisão",
       "marca": "audiencia-regencia"
      },
      {
       "id": "voto-2",
       "nome": "Sustentar a ordem local",
       "marca": "audiencia-regencia"
      }
     ]
    },
    "lei-regencia-2": {
     "titulo": "O Último Decreto",
     "atos": [],
     "arte": "helmlands/contrato",
     "opcoes": [
      {
       "id": "voto-0",
       "nome": "Encerrar o mandato na paz",
       "marca": "conclusao-regencia"
      },
      {
       "id": "voto-1",
       "nome": "Pedir prorrogação ao rei",
       "marca": "conclusao-regencia"
      },
      {
       "id": "voto-2",
       "nome": "Contestar o prazo",
       "marca": "conclusao-regencia"
      }
     ]
    },
    "lei-casa-comum-1": {
     "titulo": "Os Novos Vizinhos",
     "atos": [],
     "arte": "helmlands/praca",
     "opcoes": [
      {
       "id": "voto-0",
       "nome": "Mediar a disputa",
       "marca": "audiencia-casa-comum"
      },
      {
       "id": "voto-1",
       "nome": "Preparar alojamentos",
       "marca": "audiencia-casa-comum"
      },
      {
       "id": "voto-2",
       "nome": "Autorizar apenas o uso temporário",
       "marca": "audiencia-casa-comum"
      }
     ]
    },
    "lei-casa-comum-2": {
     "titulo": "O Quarto do Templo",
     "atos": [],
     "arte": "helmlands/templo",
     "opcoes": [
      {
       "id": "voto-0",
       "nome": "Ampliar o quarto",
       "marca": "conclusao-casa-comum"
      },
      {
       "id": "voto-1",
       "nome": "Alugar uma enfermaria",
       "marca": "conclusao-casa-comum"
      },
      {
       "id": "voto-2",
       "nome": "Racionar o atendimento",
       "marca": "conclusao-casa-comum"
      }
     ]
    },
    "lei-registro-1": {
     "titulo": "Os Nomes Riscados",
     "atos": [],
     "arte": "helmlands/lista2",
     "opcoes": [
      {
       "id": "voto-0",
       "nome": "Revisar os livros",
       "marca": "audiencia-registro"
      },
      {
       "id": "voto-1",
       "nome": "Prestar socorro provisório",
       "marca": "audiencia-registro"
      },
      {
       "id": "voto-2",
       "nome": "Aceitar a rasura",
       "marca": "audiencia-registro"
      }
     ]
    },
    "lei-registro-2": {
     "titulo": "A Fila dos Ausentes",
     "atos": [],
     "arte": "helmlands/lista2",
     "opcoes": [
      {
       "id": "voto-0",
       "nome": "Conferir as listas",
       "marca": "conclusao-registro"
      },
      {
       "id": "voto-1",
       "nome": "Reabrir o cadastro",
       "marca": "conclusao-registro"
      },
      {
       "id": "voto-2",
       "nome": "Manter a cobrança",
       "marca": "conclusao-registro"
      }
     ]
    },
    "lei-exercito-povo-1": {
     "titulo": "O Sargento Eleito",
     "atos": [],
     "arte": "helmlands/doutrina-quartel",
     "opcoes": [
      {
       "id": "voto-0",
       "nome": "Ouvir o sargento e manter a ordem",
       "marca": "audiencia-exercito-povo"
      },
      {
       "id": "voto-1",
       "nome": "Redesenhar a operação",
       "marca": "audiencia-exercito-povo"
      },
      {
       "id": "voto-2",
       "nome": "Destituir o sargento",
       "marca": "audiencia-exercito-povo"
      }
     ]
    },
    "lei-exercito-povo-2": {
     "titulo": "As Lanças da Colheita",
     "atos": [],
     "arte": "helmlands/trigo",
     "opcoes": [
      {
       "id": "voto-0",
       "nome": "Pagar ceifeiros",
       "marca": "conclusao-exercito-povo"
      },
      {
       "id": "voto-1",
       "nome": "Escalonar turnos",
       "marca": "conclusao-exercito-povo"
      },
      {
       "id": "voto-2",
       "nome": "Manter a força reunida",
       "marca": "conclusao-exercito-povo"
      }
     ]
    },
    "lei-legiao-norte-1": {
     "titulo": "Um Só Estandarte",
     "atos": [],
     "arte": "helmlands/doutrina-quartel",
     "opcoes": [
      {
       "id": "voto-0",
       "nome": "Permitir brasões sob a bandeira real",
       "marca": "audiencia-legiao-norte"
      },
      {
       "id": "voto-1",
       "nome": "Exigir o estandarte único",
       "marca": "audiencia-legiao-norte"
      },
      {
       "id": "voto-2",
       "nome": "Negociar insígnias",
       "marca": "audiencia-legiao-norte"
      }
     ]
    },
    "lei-legiao-norte-2": {
     "titulo": "A Lista de Dispensas",
     "atos": [],
     "arte": "helmlands/lista2",
     "opcoes": [
      {
       "id": "voto-0",
       "nome": "Preparar as dispensas",
       "marca": "conclusao-legiao-norte"
      },
      {
       "id": "voto-1",
       "nome": "Pedir incorporação à Coroa",
       "marca": "conclusao-legiao-norte"
      },
      {
       "id": "voto-2",
       "nome": "Prorrogar contratos locais",
       "marca": "conclusao-legiao-norte"
      }
     ]
    },
    "carroca": {
     "titulo": "A Última Carroça",
     "atos": [],
     "arte": "helmlands/nila",
     "opcoes": [
      {
       "id": "acampamento",
       "nome": "Ela fica conosco, no acampamento",
       "marca": "nila-acampamento"
      },
      {
       "id": "templo",
       "nome": "Entregá-la ao templo",
       "marca": "nila-templo"
      },
      {
       "id": "padeiro",
       "nome": "Procurar uma família na cidade",
       "marca": "nila-padeiro"
      }
     ]
    },
    "redspring": {
     "titulo": "A Cidade Inacabada",
     "atos": [
      1
     ],
     "arte": "helmlands/redspring",
     "opcoes": [
      {
       "id": "defender",
       "nome": "Esperar os goblins na muralha"
      },
      {
       "id": "evacuar",
       "nome": "Tirar as famílias daqui",
       "marca": "redspring-evacuada"
      },
      {
       "id": "seguir",
       "nome": "Seguir os goblins quando forem embora"
      }
     ]
    },
    "crag": {
     "titulo": "Os Homens de Crag",
     "atos": [
      1
     ],
     "arte": "helmlands/crag",
     "opcoes": [
      {
       "id": "buscar",
       "nome": "Subir e buscar os que faltam"
      },
      {
       "id": "examinar",
       "nome": "Examinar o corpo do mago",
       "marca": "lista-crag"
      },
      {
       "id": "reforcar",
       "nome": "Destacar até vinte soldados para a guarda e prometer voltar",
       "marca": "promessa-crag"
      }
     ]
    },
    "crag-volta": {
     "titulo": "A Promessa de Crag",
     "atos": [],
     "arte": "helmlands/crag",
     "opcoes": [
      {
       "id": "voltar",
       "nome": "Fazer uma ronda com eles",
       "marca": "cumpriu-crag"
      },
      {
       "id": "levar",
       "nome": "Levar os vinte de volta à coluna",
       "marca": "cumpriu-crag"
      }
     ]
    },
    "bospir": {
     "titulo": "O Campo Sem Pássaros",
     "atos": [
      1
     ],
     "arte": "helmlands/trigo",
     "opcoes": [
      {
       "id": "estudar",
       "nome": "Proteger o estudo do campo",
       "marca": "campo-estudado"
      },
      {
       "id": "colher",
       "nome": "Colher já o que ainda presta",
       "marca": "campo-colhido"
      },
      {
       "id": "evacuar",
       "nome": "Escoltar as famílias até um abrigo"
      }
     ]
    },
    "wingaxe": {
     "titulo": "A Madeira de Wingaxe",
     "atos": [
      1
     ],
     "arte": "helmlands/lenha",
     "opcoes": [
      {
       "id": "pacto",
       "nome": "Dar a palavra",
       "marca": "palavra-axehand"
      },
      {
       "id": "milicia",
       "nome": "Pagar e armar uma milícia"
      },
      {
       "id": "requisitar",
       "nome": "Requisitar a madeira em nome do rei",
       "marca": "requisitou-axehand"
      }
     ]
    },
    "torrinville": {
     "titulo": "Os Credores de Torrinville",
     "atos": [
      1
     ],
     "arte": "helmlands/contrato",
     "opcoes": [
      {
       "id": "pagar",
       "nome": "Pagar à vista",
       "marca": "carrocas-ambruar"
      },
      {
       "id": "fiado",
       "nome": "Assinar para pagar depois da guerra",
       "marca": "divida-ambruar"
      },
      {
       "id": "vinho",
       "nome": "Recusar as carroças e aceitar o vinho"
      }
     ]
    },
    "border": {
     "titulo": "O Posto Sem Nome",
     "atos": [
      1
     ],
     "arte": "helmlands/border",
     "opcoes": [
      {
       "id": "sino",
       "nome": "Dar um sino a eles",
       "marca": "sino-border"
      },
      {
       "id": "vigia",
       "nome": "Terminar a torre e pôr um vigia"
      },
      {
       "id": "cacar",
       "nome": "Emboscar quem ronda o posto"
      }
     ]
    },
    "slingdyke": {
     "titulo": "A Torre que Ninguém Olha",
     "atos": [
      1
     ],
     "arte": "helmlands/slingdyke",
     "opcoes": [
      {
       "id": "reabrir",
       "nome": "Reabrir o forte",
       "marca": "slingdyke-aberto"
      },
      {
       "id": "cavar",
       "nome": "Cavar debaixo da placa",
       "marca": "cavou-estalagem"
      },
      {
       "id": "respeitar",
       "nome": "Respeitar a placa e deixar um vigia"
      }
     ]
    },
    "flores": {
     "titulo": "Coroas Demais",
     "atos": [
      1
     ],
     "arte": "helmlands/flores",
     "opcoes": [
      {
       "id": "caderno",
       "nome": "Pedir o caderno emprestado",
       "marca": "caderno-flores"
      },
      {
       "id": "comprar",
       "nome": "Encomendar mais uma, em branco"
      },
      {
       "id": "sigilo",
       "nome": "Pedir que ela não comente com ninguém",
       "marca": "calou-flores"
      }
     ]
    },
    "blisterfoot": {
     "titulo": "O Segundo Café",
     "atos": [
      1
     ],
     "arte": "helmlands/blisterfoot",
     "opcoes": [
      {
       "id": "segredo",
       "nome": "Guardar o segredo e ajudar",
       "marca": "segredo-collinwood"
      },
      {
       "id": "registrar",
       "nome": "Ajudar, mas registrar a aldeia",
       "marca": "registrou-collinwood"
      },
      {
       "id": "pao",
       "nome": "Agradecer o café e pedir pão"
      }
     ]
    },
    "eveningstar1": {
     "titulo": "A Ponte de Tessaril",
     "atos": [
      1
     ],
     "arte": "helmlands/tessaril",
     "opcoes": [
      {
       "id": "autorizar",
       "nome": "Pedir licença para construir aqui",
       "marca": "tessaril-cedo"
      },
      {
       "id": "trabalhar",
       "nome": "Pôr a tropa para descarregar",
       "marca": "tessaril-cedo"
      }
     ]
    },
    "comandante": {
     "titulo": "Quem Segue pela Outra Estrada?",
     "atos": [
      1
     ],
     "arte": "helmlands/comandante",
     "opcoes": [
      {
       "id": "aldren",
       "nome": "Aldren Emmarask"
      },
      {
       "id": "helena",
       "nome": "Helena Marliir"
      },
      {
       "id": "ulisses",
       "nome": "Ulisses, o Desbravador"
      }
     ]
    },
    "taverna": {
     "titulo": "Um Balcão",
     "atos": [
      1
     ],
     "arte": "helmlands/brisa",
     "opcoes": [
      {
       "id": "erguer",
       "nome": "Reerguer a taverna em Redspring",
       "marca": "taverna-arabel"
      },
      {
       "id": "erguer-arabel",
       "nome": "Erguer a taverna em Arabel",
       "marca": "taverna-arabel"
      },
      {
       "id": "enfermaria",
       "nome": "Usar o balcão numa enfermaria em Arabel",
       "marca": "balcao-enfermaria"
      },
      {
       "id": "nao",
       "nome": "Agora não é hora",
       "marca": "taverna-negada"
      }
     ]
    },
    "mula": {
     "titulo": "A Mula da Carroça",
     "atos": [
      1
     ],
     "arte": "helmlands/mula",
     "opcoes": [
      {
       "id": "contas",
       "nome": "Que carregue os livros de contas",
       "marca": "mula-contas"
      },
      {
       "id": "panela",
       "nome": "A tropa está com fome",
       "marca": "mula-panela"
      },
      {
       "id": "solta",
       "nome": "Soltar a mula",
       "marca": "mula-solta"
      }
     ]
    },
    "mortos": {
     "titulo": "Os Mortos dos Outros",
     "atos": [
      1,
      2
     ],
     "arte": "helmlands/mortos",
     "opcoes": [
      {
       "id": "enterrar",
       "nome": "Enterrar todos",
       "marca": "enterrou-mortos"
      },
      {
       "id": "queimar",
       "nome": "Queimar e seguir viagem",
       "marca": "queimou-mortos"
      },
      {
       "id": "estacas",
       "nome": "As estacas",
       "marca": "estacas"
      }
     ]
    },
    "hask": {
     "titulo": "O Goblin que Pede Recibo",
     "atos": [
      1,
      2
     ],
     "arte": "helmlands/hask",
     "opcoes": [
      {
       "id": "conversar",
       "nome": "Dar o recibo e conversar",
       "marca": "hask-vivo"
      },
      {
       "id": "trocar",
       "nome": "Trocá-lo por gente nossa",
       "marca": "hask-vivo"
      },
      {
       "id": "corda",
       "nome": "Enforcá-lo",
       "marca": "hask-morto"
      }
     ]
    },
    "padre": {
     "titulo": "Quarenta e Dois Pedidos",
     "atos": [
      1
     ],
     "arte": "helmlands/padre",
     "opcoes": [
      {
       "id": "aceitar",
       "nome": "Aceitar tudo e responder a cada um",
       "marca": "respondeu-cartas"
      },
      {
       "id": "dinheiro",
       "nome": "Pedir que mandem em ouro"
      }
     ]
    },
    "selo-rei": {
     "titulo": "O Selo do Rei",
     "atos": [],
     "arte": "helmlands/azoun",
     "opcoes": [
      {
       "id": "fortificar",
       "nome": "Fortificar Arabel",
       "marca": "emergencia"
      },
      {
       "id": "evacuar",
       "nome": "Escoltar os moradores pela estrada",
       "marca": "emergencia"
      },
      {
       "id": "portal",
       "nome": "Abrir os portais reais para Suzail",
       "marca": "emergencia"
      },
      {
       "id": "origem",
       "nome": "Perseguir a origem disso tudo",
       "marca": "emergencia"
      },
      {
       "id": "coalizao",
       "nome": "Repartir as forças entre as casas",
       "marca": "emergencia"
      }
     ]
    },
    "lastrest": {
     "titulo": "O Juramento de Lastrest",
     "atos": [
      2
     ],
     "arte": "helmlands/lastrest",
     "opcoes": [
      {
       "id": "defender",
       "nome": "Dormir de botas com eles"
      },
      {
       "id": "ajuda",
       "nome": "Mandar gente e material"
      },
      {
       "id": "evacuar",
       "nome": "Convencer a família a sair",
       "marca": "longbrooke-sairam"
      }
     ]
    },
    "yeoman": {
     "titulo": "A Ponte de Yeoman",
     "atos": [
      2
     ],
     "arte": "helmlands/ponte",
     "opcoes": [
      {
       "id": "segurar",
       "nome": "Segurar a ponte aberta"
      },
      {
       "id": "derrubar",
       "nome": "Passar todos e derrubar",
       "marca": "ponte-caiu"
      },
      {
       "id": "pedagio",
       "nome": "Mandar cobrar o pedágio de sempre",
       "marca": "pedagio-refugiados"
      }
     ]
    },
    "dhedluk": {
     "titulo": "A Corneta de Dhedluk",
     "atos": [
      2
     ],
     "arte": "helmlands/dhedluk",
     "opcoes": [
      {
       "id": "buscar",
       "nome": "Entrar na mata com Corvin"
      },
      {
       "id": "esperar",
       "nome": "Ficar e guardar a vila"
      },
      {
       "id": "chamar",
       "nome": "Levar Corvin agora, sem os irmãos",
       "marca": "corvin-sem-irmaos"
      }
     ]
    },
    "corvin-tarde": {
     "titulo": "O Quarto Filho",
     "atos": [],
     "arte": "helmlands/corvin",
     "opcoes": [
      {
       "id": "sim",
       "nome": "Dar a ele uma coluna"
      },
      {
       "id": "nao",
       "nome": "Mandá-lo de volta para o pai"
      }
     ]
    },
    "wyvernwatch": {
     "titulo": "Os Cães de Wyvernwatch",
     "atos": [
      2
     ],
     "arte": "helmlands/wyvernwatch",
     "opcoes": [
      {
       "id": "entrar",
       "nome": "Descer ao porão e olhar",
       "marca": "olhou-portal"
      },
      {
       "id": "selar",
       "nome": "Pagar os magos para calçar a porta",
       "marca": "portal-calcado"
      },
      {
       "id": "pagar",
       "nome": "Pagar o que a Coroa deve a eles",
       "marca": "pagou-desbravadores"
      }
     ]
    },
    "ulisses-vem": {
     "titulo": "O Cachorro na Porta",
     "atos": [
      2
     ],
     "arte": "helmlands/ulisses",
     "opcoes": [
      {
       "id": "sim",
       "nome": "Precisamos"
      },
      {
       "id": "nao",
       "nome": "Que continue livre, como batedor",
       "marca": "ulisses-livre"
      }
     ]
    },
    "aldren-vem": {
     "titulo": "Licença para Descer",
     "atos": [
      2
     ],
     "arte": "helmlands/aldren",
     "opcoes": [
      {
       "id": "sim",
       "nome": "Dar a ele uma coluna"
      },
      {
       "id": "nao",
       "nome": "Que volte e segure Crag"
      }
     ]
    },
    "helena-vem": {
     "titulo": "O Livro de Helena",
     "atos": [
      2
     ],
     "arte": "helmlands/helena",
     "opcoes": [
      {
       "id": "sim",
       "nome": "Dar a ela uma coluna e as carroças"
      },
      {
       "id": "nao",
       "nome": "Deixá-la nas contas",
       "marca": "helena-contas"
      }
     ]
    },
    "tyrluk": {
     "titulo": "A Retaguarda",
     "atos": [
      2
     ],
     "arte": "helmlands/tyrluk",
     "opcoes": [
      {
       "id": "pacto",
       "nome": "Assinar o pacto de defesa",
       "marca": "pacto-tyrluk"
      },
      {
       "id": "pagar",
       "nome": "Pagar pelas camas e pela cidade"
      },
      {
       "id": "amigos",
       "nome": "Ficar só com as camas"
      }
     ]
    },
    "collinwood": {
     "titulo": "As Portas Redondas",
     "atos": [
      2
     ],
     "arte": "helmlands/collinwood",
     "opcoes": [
      {
       "id": "plano",
       "nome": "Seguir o plano do mel"
      },
      {
       "id": "mudar",
       "nome": "Oferecer escolta até Blisterfoot",
       "marca": "collinwood-mudou"
      }
     ]
    },
    "potros": {
     "titulo": "Potros sem Marca",
     "atos": [
      2
     ],
     "arte": "helmlands/potros",
     "opcoes": [
      {
       "id": "comprar",
       "nome": "Comprar os melhores",
       "marca": "potros-comprados"
      },
      {
       "id": "levar",
       "nome": "Levar todos, em nome do rei",
       "marca": "potros-levados"
      },
      {
       "id": "soltar",
       "nome": "Soltar todos para o sul",
       "marca": "potros-soltos"
      }
     ]
    },
    "forjas": {
     "titulo": "Lanças ou Panelas?",
     "atos": [
      2
     ],
     "arte": "helmlands/forja",
     "opcoes": [
      {
       "id": "lancas",
       "nome": "Lanças",
       "marca": "fez-lancas"
      },
      {
       "id": "panelas",
       "nome": "Panelas",
       "marca": "fez-panelas"
      },
      {
       "id": "arado",
       "nome": "Arados, para quando isto acabar",
       "marca": "fez-arados"
      }
     ]
    },
    "moinhos": {
     "titulo": "O Vale Mói de Noite",
     "atos": [
      2
     ],
     "arte": "helmlands/moinhos",
     "opcoes": [
      {
       "id": "esperar",
       "nome": "Passar a noite no telhado"
      },
      {
       "id": "farinha",
       "nome": "Levar a farinha e não perguntar",
       "marca": "farinha-do-vale"
      },
      {
       "id": "queimar",
       "nome": "Queimar a farinha"
      }
     ]
    },
    "sequoias": {
     "titulo": "O Nome na Pedra",
     "atos": [
      2
     ],
     "arte": "helmlands/sequoias",
     "opcoes": [
      {
       "id": "copiar",
       "nome": "Copiar as letras e deixar as flores",
       "marca": "deixou-flores"
      },
      {
       "id": "pedra",
       "nome": "Levar a pedra",
       "marca": "levou-pedra"
      }
     ]
    },
    "clareira": {
     "titulo": "A Clareira Sem Nome",
     "atos": [
      2
     ],
     "arte": "helmlands/circulo",
     "opcoes": [
      {
       "id": "apagar",
       "nome": "Apagar o desenho"
      },
      {
       "id": "copiar",
       "nome": "Copiar e ir embora sem barulho"
      }
     ]
    },
    "nila2": {
     "titulo": "A Menina Reconhece",
     "atos": [
      2
     ],
     "arte": "helmlands/nila-reconhece",
     "opcoes": [
      {
       "id": "procurar",
       "nome": "Procurar esse carimbador",
       "marca": "procura-carimbador"
      },
      {
       "id": "esquecer",
       "nome": "Dizer a ela que pode esquecer",
       "marca": "nila-esquece"
      }
     ]
    },
    "taverna2": {
     "titulo": "O Quadro da Tábua de Carvalho",
     "atos": [
      2
     ],
     "arte": "helmlands/brisa",
     "opcoes": [
      {
       "id": "talhar",
       "nome": "Mandar talhar esses nomes na madeira",
       "marca": "nomes-talhados"
      },
      {
       "id": "recrutar",
       "nome": "Pôr um sargento no balcão",
       "marca": "sargento-balcao"
      },
      {
       "id": "deixar",
       "nome": "Deixar o giz como está",
       "marca": "nomes-giz"
      }
     ]
    },
    "lista2": {
     "titulo": "Trinta e Um Nomes",
     "atos": [
      2
     ],
     "arte": "helmlands/lista2",
     "opcoes": [
      {
       "id": "riscar",
       "nome": "Dar a ele a pena para que risque o próprio nome",
       "marca": "riscou-nome"
      },
      {
       "id": "interrogar",
       "nome": "Interrogá-lo sobre o acampamento",
       "marca": "interrogou-desertor"
      }
     ]
    },
    "filhos": {
     "titulo": "Os Filhos do Lenhador",
     "atos": [
      2
     ],
     "arte": "helmlands/filhos",
     "opcoes": [
      {
       "id": "devolver",
       "nome": "Mandá-los para casa com escolta",
       "marca": "filhos-casa"
      },
      {
       "id": "tambor",
       "nome": "Aceitá-los como tambores",
       "marca": "filhos-tambor"
      }
     ]
    },
    "octus": {
     "titulo": "O Alaúde",
     "atos": [
      2
     ],
     "arte": "helmlands/octus",
     "opcoes": [
      {
       "id": "comedia",
       "nome": "Pagar a comédia",
       "marca": "octus-comedia"
      },
      {
       "id": "ouvidos",
       "nome": "Pagar para que ouçam por aí",
       "marca": "octus-espiao"
      },
      {
       "id": "expulsar",
       "nome": "Mandar embora",
       "marca": "octus-expulso"
      }
     ]
    },
    "phelles": {
     "titulo": "O Jovem Bardo",
     "atos": [
      2,
      3
     ],
     "arte": "helmlands/phelles",
     "opcoes": [
      {
       "id": "relatorio",
       "nome": "Trocar o que sabem",
       "marca": "phelles-relatorio"
      },
      {
       "id": "ajuda",
       "nome": "Pedir um favor pequeno",
       "marca": "phelles-ajuda"
      },
      {
       "id": "dispensar",
       "nome": "Desejar boa viagem"
      }
     ]
    },
    "desertor": {
     "titulo": "Três na Chuva",
     "atos": [
      2
     ],
     "arte": "helmlands/desertor",
     "opcoes": [
      {
       "id": "corda",
       "nome": "Executar os três por deserção",
       "marca": "enforcou-desertores"
      },
      {
       "id": "carroca",
       "nome": "Mandá-los conduzir carroças de feridos",
       "marca": "desertores-carroca"
      },
      {
       "id": "licenca",
       "nome": "Dar três dias de licença a cada um",
       "marca": "licenca"
      }
     ]
    },
    "portoes": {
     "titulo": "Os Portões Fechados",
     "atos": [],
     "arte": "helmlands/arabel",
     "opcoes": [
      {
       "id": "juntos",
       "nome": "Todos comem do mesmo celeiro",
       "marca": "mesmo-celeiro"
      },
      {
       "id": "ordem",
       "nome": "Primeiro a ordem, depois o pão",
       "marca": "primeiro-ordem"
      },
      {
       "id": "verdade",
       "nome": "Dizer na praça quantos dias de comida há",
       "marca": "disse-verdade"
      },
      {
       "id": "racao",
       "nome": "Repartir as provisões da retaguarda"
      },
      {
       "id": "ronda",
       "nome": "Organizar rondas entre as tendas"
      },
      {
       "id": "balanco",
       "nome": "Publicar o saldo da retaguarda"
      }
     ]
    },
    "nobres": {
     "titulo": "O Pão dos Nobres",
     "atos": [
      3
     ],
     "arte": "helmlands/conselho",
     "opcoes": [
      {
       "id": "igualar",
       "nome": "Abrir a parede e pôr tudo na conta comum",
       "marca": "abriu-parede"
      },
      {
       "id": "negociar",
       "nome": "Conversar a portas fechadas",
       "marca": "acordo-parede"
      },
      {
       "id": "calar",
       "nome": "Fingir que a parede é velha",
       "marca": "calou-parede"
      }
     ]
    },
    "milagre": {
     "titulo": "O Último Milagre",
     "atos": [
      3
     ],
     "arte": "helmlands/milagre",
     "opcoes": [
      {
       "id": "gravidade",
       "nome": "Os mais graves primeiro, sem olhar a farda",
       "marca": "triagem-justa"
      },
      {
       "id": "soldados",
       "nome": "Dar prioridade a quem puder voltar logo à muralha",
       "marca": "triagem-militar"
      },
      {
       "id": "comprar",
       "nome": "Comprar de contrabandistas",
       "marca": "contrabando"
      }
     ]
    },
    "promessa": {
     "titulo": "O que Você Prometeu",
     "atos": [
      3
     ],
     "arte": "helmlands/promessa",
     "opcoes": [
      {
       "id": "abrigo",
       "nome": "“Haverá teto para todos em doze dias”"
      },
      {
       "id": "pao",
       "nome": "“Não vai faltar pão nestes doze dias”"
      },
      {
       "id": "nada",
       "nome": "“Não prometo o que não depende de mim”",
       "marca": "nao-prometeu"
      }
     ]
    },
    "praca": {
     "titulo": "A Praça Quieta",
     "atos": [
      3
     ],
     "arte": "helmlands/praca",
     "opcoes": [
      {
       "id": "descer",
       "nome": "Descer e sentar com eles",
       "marca": "sentou-praca"
      },
      {
       "id": "conselho",
       "nome": "Dar a eles um conselho com voto",
       "marca": "conselho-civil"
      },
      {
       "id": "tropa",
       "nome": "Mandar a guarda esvaziar a praça",
       "marca": "esvaziou-praca"
      }
     ]
    },
    "panelas": {
     "titulo": "Oitenta Panelas",
     "atos": [
      3
     ],
     "arte": "helmlands/panelas",
     "opcoes": [
      {
       "id": "tocar",
       "nome": "Mandar as cozinheiras acompanhar o ritmo",
       "marca": "oitenta-panelas"
      },
      {
       "id": "silencio",
       "nome": "Mandar todos descerem"
      }
     ]
    },
    "sombras": {
     "titulo": "As Sete Sombras",
     "atos": [
      3
     ],
     "arte": "helmlands/sombras",
     "opcoes": [
      {
       "id": "nomes",
       "nome": "Procurar os nomes nos arquivos",
       "marca": "sabe-nomes"
      },
      {
       "id": "ferro",
       "nome": "Esquecer a magia e distribuir ferro frio",
       "marca": "ferro-frio"
      },
      {
       "id": "esconder",
       "nome": "Mandar os magos para o sul, em segurança",
       "marca": "magos-sul"
      }
     ]
    },
    "velho": {
     "titulo": "O Velho do Marco de Estrada",
     "atos": [
      3,
      4
     ],
     "arte": "helmlands/elminster",
     "opcoes": [
      {
       "id": "coluna",
       "nome": "Oferecer a ele uma coluna",
       "marca": "elminster-comanda"
      },
      {
       "id": "conselho",
       "nome": "Pedir conselho",
       "marca": "elminster-aconselha"
      },
      {
       "id": "recusar",
       "nome": "Recusar, com respeito",
       "marca": "elminster-recusado"
      }
     ]
    },
    "dragao": {
     "titulo": "A Dragoa sobre Arabel",
     "atos": [
      3
     ],
     "arte": "helmlands/dragao",
     "opcoes": [
      {
       "id": "responder",
       "nome": "Perguntar o nome dela",
       "marca": "perguntou-nome"
      },
      {
       "id": "atirar",
       "nome": "Ordenar uma salva aos arqueiros",
       "marca": "atirou-dragoa"
      },
      {
       "id": "abrigar",
       "nome": "Proteger os habitantes",
       "marca": "abrigou-cidade"
      },
      {
       "id": "perguntas",
       "nome": "Enviar perguntas pelo mensageiro"
      },
      {
       "id": "rastro",
       "nome": "Investigar a passagem"
      },
      {
       "id": "socorro",
       "nome": "Preparar acolhimento"
      },
      {
       "id": "relato",
       "nome": "Guardar o testemunho para Tanalasta"
      }
     ]
    },
    "nila3": {
     "titulo": "O que Nila Conta",
     "atos": [
      3
     ],
     "arte": "helmlands/nila-conta",
     "opcoes": [
      {
       "id": "livro",
       "nome": "Dar a ela um livro de verdade",
       "marca": "nila-livro"
      },
      {
       "id": "bater",
       "nome": "Mandar bater nessas portas",
       "marca": "bateu-portas"
      },
      {
       "id": "brincar",
       "nome": "Mandá-la brincar",
       "marca": "nila-brincar"
      }
     ]
    },
    "credor2": {
     "titulo": "O Pedágio dos Ambruar",
     "atos": [],
     "arte": "helmlands/contrato",
     "opcoes": [
      {
       "id": "principal",
       "nome": "Quitar a dívida sem juros",
       "marca": "pagou-ambruar"
      },
      {
       "id": "pagar",
       "nome": "Pagar agora",
       "marca": "pagou-ambruar"
      },
      {
       "id": "estrada",
       "nome": "Ceder aos Ambruar o pedágio por dez anos",
       "marca": "vendeu-estrada"
      },
      {
       "id": "esperar",
       "nome": "Adiar o pagamento e convocá-lo para a defesa",
       "marca": "cobrador-muralha"
      }
     ]
    },
    "queda": {
     "titulo": "A Chave no Bolso",
     "atos": [
      3,
      4,
      5
     ],
     "arte": "helmlands/queda",
     "opcoes": [
      {
       "id": "nomes",
       "nome": "Fazer a lista de quem saiu",
       "marca": "lista-saida"
      },
      {
       "id": "voluntarios",
       "nome": "Deixar voluntários nas adegas",
       "marca": "adegas"
      }
     ]
    },
    "missao-aldren": {
     "titulo": "O Segundo Portão",
     "atos": [
      2,
      3,
      4,
      5
     ],
     "arte": "helmlands/aldren",
     "opcoes": [
      {
       "id": "autorizar",
       "nome": "Autorizar a missão"
      },
      {
       "id": "recusar",
       "nome": "Manter a madeira nas oficinas"
      }
     ]
    },
    "missao-helena": {
     "titulo": "O Peso do Selo",
     "atos": [
      2,
      3,
      4,
      5
     ],
     "arte": "helmlands/helena",
     "opcoes": [
      {
       "id": "autorizar",
       "nome": "Autorizar a missão"
      },
      {
       "id": "recusar",
       "nome": "Aceitar a perda e preservar o crédito"
      }
     ]
    },
    "missao-ulisses": {
     "titulo": "A Trilha de Blip",
     "atos": [
      2,
      3,
      4,
      5
     ],
     "arte": "helmlands/ulisses",
     "opcoes": [
      {
       "id": "autorizar",
       "nome": "Autorizar a missão"
      },
      {
       "id": "recusar",
       "nome": "Recolher os batedores"
      }
     ]
    },
    "missao-corvin": {
     "titulo": "A corneta de Dhedluk",
     "atos": [
      2,
      3,
      4,
      5
     ],
     "arte": "helmlands/corvin",
     "opcoes": [
      {
       "id": "autorizar",
       "nome": "Autorizar a missão"
      },
      {
       "id": "recusar",
       "nome": "Conservar os cavalos para os mensageiros"
      }
     ]
    },
    "missao-myrmeen": {
     "titulo": "As Chaves dos Celeiros",
     "atos": [
      2,
      3,
      4,
      5
     ],
     "arte": "helmlands/myrmeen",
     "opcoes": [
      {
       "id": "autorizar",
       "nome": "Autorizar a missão"
      },
      {
       "id": "recusar",
       "nome": "Deixar as chaves com os proprietários"
      }
     ]
    },
    "missao-elminster": {
     "titulo": "A Voz no Vidro",
     "atos": [
      2,
      3,
      4,
      5
     ],
     "arte": "helmlands/elminster",
     "opcoes": [
      {
       "id": "autorizar",
       "nome": "Autorizar a missão"
      },
      {
       "id": "recusar",
       "nome": "Selar o espelho sem escutar"
      }
     ]
    },
    "milicia": {
     "titulo": "Os Homens que Restaram",
     "atos": [],
     "arte": "helmlands/myrmeen",
     "opcoes": [
      {
       "id": "comando",
       "nome": "Que Myrmeen os comande",
       "marca": "myrmeen-comanda"
      },
      {
       "id": "casas",
       "nome": "Que cada casa leve os seus",
       "marca": "milicia-casas"
      },
      {
       "id": "rei",
       "nome": "Pedir oficiais ao rei",
       "marca": "milicia-rei"
      }
     ]
    },
    "carpinteiros": {
     "titulo": "A Chave de Myrmeen",
     "atos": [
      4
     ],
     "arte": "helmlands/myrmeen",
     "opcoes": [
      {
       "id": "sim",
       "nome": "Dar a ela a milícia",
       "marca": "myrmeen-comanda"
      },
      {
       "id": "nao",
       "nome": "Precisamos dela governando"
      }
     ]
    },
    "hask2": {
     "titulo": "A Legião que Não Marchou",
     "atos": [
      4
     ],
     "arte": "helmlands/hask2",
     "opcoes": [
      {
       "id": "trocar",
       "nome": "Conferir as listas e trocar os prisioneiros",
       "marca": "conferiu-listas"
      },
      {
       "id": "garantia",
       "nome": "Oferecer retirada segura e comida",
       "marca": "garantiu-retirada"
      },
      {
       "id": "render",
       "nome": "Exigir a rendição"
      }
     ]
    },
    "porta": {
     "titulo": "A Porta entre Mundos",
     "atos": [
      4,
      5
     ],
     "arte": "helmlands/grodd",
     "opcoes": [
      {
       "id": "cativos",
       "nome": "Entrar pelos presos"
      },
      {
       "id": "foco",
       "nome": "Entrar para quebrar o foco"
      },
      {
       "id": "consul",
       "nome": "Entrar pela porta da frente e pedir audiência",
       "marca": "falou-consul"
      }
     ]
    },
    "corredor": {
     "titulo": "A Estrada Reaberta",
     "atos": [
      4
     ],
     "arte": "helmlands/corredor",
     "opcoes": [
      {
       "id": "oeste",
       "nome": "A do oeste, por Eveningstar",
       "marca": "estrada-oeste"
      },
      {
       "id": "norte",
       "nome": "A do norte, por Castelo Crag",
       "marca": "estrada-norte"
      },
      {
       "id": "ponte",
       "nome": "A ponte de Yeoman",
       "marca": "estrada-ponte"
      }
     ]
    },
    "estandartes": {
     "titulo": "O Conselho dos Estandartes",
     "atos": [
      4
     ],
     "arte": "helmlands/estandartes",
     "opcoes": [
      {
       "id": "publico",
       "nome": "Abrir as portas e decidir diante do povo",
       "marca": "conselho-publico"
      },
      {
       "id": "comprar",
       "nome": "Pagar um pouco a cada um",
       "marca": "comprou-casas"
      },
      {
       "id": "depois",
       "nome": "“Depois da guerra”",
       "marca": "adiou-casas"
      }
     ]
    },
    "wyrvar": {
     "titulo": "O Telhado de Redspring",
     "atos": [
      4
     ],
     "arte": "helmlands/wyrvar",
     "opcoes": [
      {
       "id": "telhado",
       "nome": "Dar a madeira e o dia",
       "marca": "telhado-redspring"
      },
      {
       "id": "muralha",
       "nome": "Antes do telhado, a muralha"
      },
      {
       "id": "bencao",
       "nome": "Só o dia, sem madeira",
       "marca": "dia-redspring"
      }
     ]
    },
    "comedia": {
     "titulo": "A Peça Nova",
     "atos": [
      4
     ],
     "arte": "helmlands/octus",
     "opcoes": [
      {
       "id": "licenca",
       "nome": "Autorizar, com a cena",
       "marca": "peca-inteira"
      },
      {
       "id": "cortar",
       "nome": "Autorizar, sem a cena",
       "marca": "peca-cortada"
      }
     ]
    },
    "tambores": {
     "titulo": "Os Dois Tambores",
     "atos": [
      4
     ],
     "arte": "helmlands/tambores",
     "opcoes": [
      {
       "id": "casa",
       "nome": "Levá-los pessoalmente ao pai",
       "marca": "tambores-casa"
      },
      {
       "id": "ficar",
       "nome": "Eles pedem para ficar. Que fiquem",
       "marca": "tambores-ficam"
      }
     ]
    },
    "arquivo": {
     "titulo": "A Página Arrancada",
     "atos": [
      4,
      5
     ],
     "arte": "helmlands/tanalasta",
     "opcoes": [
      {
       "id": "guardar",
       "nome": "Guardar a página",
       "marca": "guardou-pagina"
      },
      {
       "id": "publicar",
       "nome": "Mandar ler em todas as praças",
       "marca": "leu-pagina"
      },
      {
       "id": "queimar",
       "nome": "Queimar. Não é hora",
       "marca": "queimou-pagina"
      },
      {
       "id": "resumo",
       "nome": "Guardar as anotações no diário"
      }
     ]
    },
    "conselho-final": {
     "titulo": "O Último Estandarte",
     "atos": [],
     "arte": "helmlands/azoun",
     "opcoes": [
      {
       "id": "cacada",
       "nome": "“Falta ela.” Caçar a dragoa",
       "marca": "quer-cacada"
      },
      {
       "id": "legioes",
       "nome": "“Falta ouvi-los.” Negociar com as legiões de Grodd",
       "marca": "quer-legioes"
      },
      {
       "id": "cidade",
       "nome": "“Falta Arabel.” Decidir tudo na cidade",
       "marca": "quer-cidade"
      },
      {
       "id": "retirada",
       "nome": "“É hora de recuar.” Organizar a retirada das Helmlands",
       "marca": "quer-retirada"
      }
     ]
    },
    "cacada": {
     "titulo": "A Caçada",
     "atos": [
      5
     ],
     "arte": "helmlands/cacada-volta",
     "opcoes": [
      {
       "id": "nome",
       "nome": "Largar a espada e ler a página em voz alta",
       "marca": "op-nome"
      },
      {
       "id": "lutar",
       "nome": "Cumprir o que viemos fazer"
      },
      {
       "id": "recuar",
       "nome": "Hoje não"
      },
      {
       "id": "reparar",
       "nome": "Restituir o memorial de Thatoryl"
      },
      {
       "id": "ouvir",
       "nome": "Baixar as armas e perguntar seu nome"
      },
      {
       "id": "conter",
       "nome": "Fechar a segunda prisão",
       "marca": "op-prisao"
      },
      {
       "id": "preparar",
       "nome": "Aguardar os magos e preparar o selo"
      },
      {
       "id": "reservar",
       "nome": "Voltar com a reserva de arcano"
      }
     ]
    },
    "tratado": {
     "titulo": "Papel e Pão",
     "atos": [
      5
     ],
     "arte": "helmlands/tratado",
     "opcoes": [
      {
       "id": "terra",
       "nome": "Pedir a Azoun um arrendamento sob proteção real",
       "marca": "op-paz"
      },
      {
       "id": "volta",
       "nome": "Comida e passagem segura até a Porta",
       "marca": "op-paz"
      },
      {
       "id": "cilada",
       "nome": "Romper a trégua e emboscar os emissários",
       "marca": "op-cilada"
      }
     ]
    },
    "marcha-norte": {
     "titulo": "Os Estandartes do Norte",
     "atos": [],
     "arte": "helmlands/slingdyke",
     "opcoes": [
      {
       "id": "escorar",
       "nome": "Escorar as muralhas do caminho"
      },
      {
       "id": "vigiar",
       "nome": "Pôr batedores colados à coluna",
       "marca": "vigia-marcha"
      },
      {
       "id": "cidade",
       "nome": "Guardar pão e gente em Arabel"
      }
     ]
    },
    "muralhas": {
     "titulo": "A Última Noite na Muralha",
     "atos": [],
     "arte": "helmlands/arabel",
     "opcoes": [
      {
       "id": "lutar",
       "nome": "Esperar por eles aqui"
      },
      {
       "id": "depois",
       "nome": "Ainda não estamos prontos"
      }
     ]
    },
    "muralhas2": {
     "titulo": "Eles Chegaram",
     "atos": [],
     "arte": "helmlands/arabel",
     "opcoes": [
      {
       "id": "lutar",
       "nome": "À muralha"
      },
      {
       "id": "pedra",
       "nome": "Deixar que gastem a força na pedra"
      }
     ]
    },
    "vitoria-estradas": {
     "titulo": "A Vitória nas Estradas do Norte",
     "atos": [],
     "arte": "helmlands/azoun",
     "opcoes": [
      {
       "id": "nomes",
       "nome": "Ler na praça os nomes de quem lutou na estrada"
      },
      {
       "id": "sopa",
       "nome": "Mandar a sopa para a coluna que volta"
      }
     ]
    },
    "sem-marcha": {
     "titulo": "A Cidade que Não Precisou Lutar",
     "atos": [],
     "arte": "helmlands/arabel",
     "opcoes": [
      {
       "id": "isso",
       "nome": "É isso. Podem dormir",
       "marca": "op-muralhas"
      },
      {
       "id": "guarda",
       "nome": "Manter a guarda mais alguns dias",
       "marca": "op-muralhas"
      }
     ]
    },
    "ultima-coluna": {
     "titulo": "A Última Coluna",
     "atos": [],
     "arte": "helmlands/ponte",
     "opcoes": [
      {
       "id": "seguir",
       "nome": "Não olhar para trás",
       "marca": "retirou"
      },
      {
       "id": "ficar",
       "nome": "Parar a coluna. Não vamos embora",
       "marca": "virou-na-curva"
      }
     ]
    },
    "vespera": {
     "titulo": "A Véspera",
     "atos": [
      5
     ],
     "arte": "helmlands/vespera",
     "opcoes": [
      {
       "id": "casa",
       "nome": "“Dormir uma semana”",
       "marca": "depois-dormir"
      },
      {
       "id": "taverna",
       "nome": "“Apagar o meu nome do quadro da Brisa”",
       "marca": "depois-taverna"
      },
      {
       "id": "naosei",
       "nome": "“Não sei. Nunca pensei que houvesse depois”",
       "marca": "depois-naosei"
      }
     ]
    },
    "doutrina-campo": {
     "titulo": "O Arco e a Besta",
     "atos": [
      1,
      2,
      3,
      4,
      5
     ],
     "arte": "helmlands/doutrina-campo",
     "opcoes": [
      {
       "id": "elfica",
       "nome": "Seguir Ulisses: o arco longo",
       "marca": "doutrina-elfica"
      },
      {
       "id": "besta",
       "nome": "Seguir Helena: a besta",
       "marca": "doutrina-besta"
      },
      {
       "id": "tradicao",
       "nome": "Manter o treino de sempre"
      }
     ]
    },
    "doutrina-quartel": {
     "titulo": "Onde Fincar o Pé",
     "atos": [
      1,
      2,
      3,
      4,
      5
     ],
     "arte": "helmlands/doutrina-quartel",
     "opcoes": [
      {
       "id": "pique",
       "nome": "Seguir Aldren: os piques de Crag",
       "marca": "doutrina-pique"
      },
      {
       "id": "alabarda",
       "nome": "Seguir Corvin: a alabarda",
       "marca": "doutrina-alabarda"
      },
      {
       "id": "tradicao",
       "nome": "Manter o treino de sempre"
      }
     ]
    },
    "doutrina-estabulo": {
     "titulo": "A Vela de Torm",
     "atos": [
      1,
      2,
      3,
      4,
      5
     ],
     "arte": "helmlands/doutrina-estabulo",
     "opcoes": [
      {
       "id": "torm",
       "nome": "Acender a vela: a Ordem de Torm",
       "marca": "doutrina-torm"
      },
      {
       "id": "ligeira",
       "nome": "Seguir Corvin: menos ferro",
       "marca": "doutrina-ligeira"
      },
      {
       "id": "tradicao",
       "nome": "Manter o treino de sempre"
      }
     ]
    },
    "doutrina-academia": {
     "titulo": "Meio Feitiço",
     "atos": [
      1,
      2,
      3,
      4,
      5
     ],
     "arte": "helmlands/doutrina-academia",
     "opcoes": [
      {
       "id": "trama",
       "nome": "Ouvir o velho: guardar a Trama",
       "marca": "doutrina-trama"
      },
      {
       "id": "tormenta",
       "nome": "Ouvir a maga: soltar a tormenta",
       "marca": "doutrina-tormenta"
      },
      {
       "id": "tradicao",
       "nome": "Manter o treino de sempre"
      }
     ]
    },
    "ogros-pedido": {
     "titulo": "Três Tigelas",
     "atos": [
      2
     ],
     "arte": "helmlands/ogros",
     "opcoes": [
      {
       "id": "caldeirao",
       "nome": "Trazer um caldeirão dos Darstan",
       "marca": "ogros-aliados"
      },
      {
       "id": "porteiros",
       "nome": "Pagar para que guardem as Quedas",
       "marca": "ogros-porteiros"
      },
      {
       "id": "expulsar",
       "nome": "Tirá-los da fortaleza"
      }
     ]
    },
    "ogros-quarta": {
     "titulo": "A Quarta Tigela",
     "atos": [
      3,
      4,
      5
     ],
     "arte": "helmlands/ogros-quarta",
     "opcoes": [
      {
       "id": "fica",
       "nome": "Há lugar",
       "marca": "quarta-tigela"
      },
      {
       "id": "troca",
       "nome": "Devolvê-lo à próxima patrulha de Grodd",
       "marca": "goblin-devolvido"
      }
     ]
    },
    "ogros-luto": {
     "titulo": "O Caldeirão Vazio",
     "atos": [],
     "arte": "helmlands/ogros-luto",
     "opcoes": [
      {
       "id": "devolver",
       "nome": "Devolver limpo, como foi pedido",
       "marca": "caldeirao-limpo"
      },
      {
       "id": "usar",
       "nome": "Que a tropa coma nele",
       "marca": "caldeirao-tropa"
      }
     ]
    },
    "oficina-1": {
     "titulo": "O que o Decreto Esconde",
     "atos": [
      2,
      3
     ],
     "arte": "helmlands/oficina-1",
     "opcoes": [
      {
       "id": "descer",
       "nome": "Descer"
      },
      {
       "id": "tapar",
       "nome": "Obedecer ao decreto",
       "marca": "oficina-tapada"
      }
     ]
    },
    "oficina-2": {
     "titulo": "A Sala das Chaves",
     "atos": [],
     "arte": "helmlands/oficina-2",
     "opcoes": [
      {
       "id": "ler",
       "nome": "Ler o caderno até o fim",
       "marca": "leu-vorik"
      },
      {
       "id": "magia",
       "nome": "Pedir à fechadura que se abra"
      },
      {
       "id": "arrombar",
       "nome": "Arrombar",
       "marca": "arrombou-vorik"
      }
     ]
    },
    "oficina-3": {
     "titulo": "O Zelador",
     "atos": [],
     "arte": "helmlands/oficina-3",
     "opcoes": [
      {
       "id": "lutar",
       "nome": "Passar por ele"
      },
      {
       "id": "contar",
       "nome": "Contar a ele que o mestre morreu",
       "marca": "zelador-paz"
      }
     ]
    },
    "oficina-4": {
     "titulo": "A Roda que Não Para",
     "atos": [],
     "arte": "helmlands/oficina-4",
     "opcoes": [
      {
       "id": "manter",
       "nome": "Deixar a roda girando",
       "marca": "vorik-ligada"
      },
      {
       "id": "entregar",
       "nome": "Entregar aos Magos de Guerra",
       "marca": "vorik-entregue"
      },
      {
       "id": "quebrar",
       "nome": "Quebrar a roda",
       "marca": "vorik-quebrada"
      }
     ]
    },
    "oficina-nomes": {
     "titulo": "Eles Têm Nomes",
     "atos": [
      3,
      4,
      5
     ],
     "arte": "helmlands/oficina-nomes",
     "opcoes": [
      {
       "id": "continuar",
       "nome": "A guerra ainda não acabou",
       "marca": "vorik-nomes"
      },
      {
       "id": "parar",
       "nome": "Desligar a roda hoje",
       "marca": "vorik-parou"
      }
     ]
    },
    "maeve": {
     "titulo": "O Cervo Branco",
     "atos": [
      2
     ],
     "arte": "helmlands/pat",
     "opcoes": [
      {
       "id": "proibir",
       "nome": "Proibir a caçada em nome da Coroa",
       "marca": "maeve-aliada"
      },
      {
       "id": "pagar",
       "nome": "Pagar os patrulheiros, sem tocar nos Eldroon",
       "marca": "maeve-paga"
      },
      {
       "id": "cacar",
       "nome": "Dar o cervo aos Eldroon",
       "marca": "cervo-morto"
      }
     ]
    },
    "dedos": {
     "titulo": "Os Dedos Leves",
     "atos": [
      3
     ],
     "arte": "helmlands/lad",
     "opcoes": [
      {
       "id": "perdao",
       "nome": "Assinar o perdão",
       "marca": "perdoou-dedos"
      },
      {
       "id": "servico",
       "nome": "Um serviço só: os celeiros do inimigo",
       "marca": "dedos-servico"
      },
      {
       "id": "forca",
       "nome": "Cumprir a sentença",
       "marca": "enforcou-dedos"
      }
     ]
    },
    "dedos-contrato": {
     "titulo": "Um Presente de Família",
     "atos": [
      3,
      4,
      5
     ],
     "arte": "helmlands/dedos-contrato",
     "opcoes": [
      {
       "id": "queimar",
       "nome": "Deixar cair na lareira",
       "marca": "queimou-contrato"
      },
      {
       "id": "devolver",
       "nome": "Devolver aos Ambruar",
       "marca": "devolveu-contrato"
      }
     ]
    },
    "ssarkhun": {
     "titulo": "Um Contrato com Unhas",
     "atos": [
      4
     ],
     "arte": "helmlands/ssarkhun-moinho",
     "opcoes": [
      {
       "id": "assinar",
       "nome": "Assinar com o dragão",
       "marca": "contrato-dragao"
      },
      {
       "id": "informar",
       "nome": "Comprar só o que ele sabe",
       "marca": "ouviu-dragao"
      },
      {
       "id": "recusar",
       "nome": "Não fazemos negócio com dragões",
       "marca": "recusou-dragao"
      }
     ]
    },
    "ssarkhun-conta": {
     "titulo": "A Cláusula Nona",
     "atos": [
      5
     ],
     "arte": "helmlands/drg",
     "opcoes": [
      {
       "id": "pagar",
       "nome": "Pagar a prorrogação",
       "marca": "dragao-pago"
      },
      {
       "id": "liberar",
       "nome": "Encerrar o contrato",
       "marca": "dragao-liberado"
      },
      {
       "id": "tesouro",
       "nome": "Lembrá-lo do tesouro de Nalavara",
       "marca": "dragao-pago"
      }
     ]
    },
    "vinte-e-dois": {
     "titulo": "Os Vinte e Dois",
     "atos": [],
     "arte": "helmlands/vinte-e-dois",
     "opcoes": [
      {
       "id": "fileiras",
       "nome": "Dar a eles um lugar na linha",
       "marca": "legiao-aliada"
      },
      {
       "id": "terra",
       "nome": "Dar a eles o campo sem pássaros",
       "marca": "legiao-planta"
      },
      {
       "id": "fechar",
       "nome": "Fechar o portão",
       "marca": "legiao-recusada"
      }
     ]
    },
    "missao-aldren-2": {
     "titulo": "O Homem que Mediu",
     "atos": [],
     "arte": "helmlands/gpo",
     "opcoes": [
      {
       "id": "portao",
       "nome": "Dar a eles o segundo portão, para o resto da vida",
       "marca": "segundo-portao"
      },
      {
       "id": "lei",
       "nome": "Catorze cordas",
       "marca": "catorze-cordas"
      }
     ]
    },
    "missao-helena-2": {
     "titulo": "Quem Comprou o Grão",
     "atos": [],
     "arte": "helmlands/helena",
     "opcoes": [
      {
       "id": "mercado",
       "nome": "No mercado, ao meio-dia",
       "marca": "helena-leu"
      },
      {
       "id": "silencio",
       "nome": "Só para ele",
       "marca": "helena-calou"
      }
     ]
    },
    "missao-ulisses-2": {
     "titulo": "Onde Está Blip?",
     "atos": [],
     "arte": "helmlands/mat",
     "opcoes": [
      {
       "id": "procurar",
       "nome": "Pegar outra lanterna",
       "marca": "busca-blip"
      },
      {
       "id": "marchar",
       "nome": "A coluna não pode esperar",
       "marca": "marcha-sem-blip"
      }
     ]
    },
    "missao-corvin-2": {
     "titulo": "O Velho Dracohorn",
     "atos": [],
     "arte": "helmlands/gan",
     "opcoes": [
      {
       "id": "ficar",
       "nome": "“Pergunte a ele, senhor”",
       "marca": "ganchos-juntos"
      },
      {
       "id": "casa",
       "nome": "Mandar os cavaleiros para casa, e Corvin fica",
       "marca": "ganchos-casa"
      }
     ]
    },
    "missao-myrmeen-2": {
     "titulo": "A Audiência do Pão",
     "atos": [],
     "arte": "helmlands/azoun",
     "opcoes": [
      {
       "id": "padeiros",
       "nome": "“Quem acorda mais cedo”",
       "marca": "padeiros-chaves"
      },
      {
       "id": "meio",
       "nome": "Uma chave para cada lado",
       "marca": "duas-chaves"
      }
     ]
    },
    "missao-elminster-2": {
     "titulo": "A Resposta",
     "atos": [],
     "arte": "helmlands/elminster",
     "opcoes": [
      {
       "id": "confiar",
       "nome": "Trazer as crianças",
       "marca": "espelho-irta"
      },
      {
       "id": "mentir",
       "nome": "Usar o espelho para dar uma ordem falsa",
       "marca": "espelho-falso"
      }
     ]
    },
    "expedicao": {
     "titulo": "A ordem sem selo",
     "atos": [
      2
     ],
     "arte": "helmlands/alusair",
     "opcoes": [
      {
       "id": "unir",
       "nome": "Dar a Alusair o comando das patrulhas",
       "marca": "patrulhas-reais"
      },
      {
       "id": "casas",
       "nome": "Negociar com os senhores"
      }
     ]
    },
    "mago-relato": {
     "titulo": "O que Vangerdahast Viu",
     "atos": [],
     "arte": "helmlands/vangerdahast",
     "opcoes": [
      {
       "id": "publicar",
       "nome": "Ler o relatório em praça pública",
       "marca": "mago-publico"
      },
      {
       "id": "guardar",
       "nome": "Manter o relatório entre os magos e a Coroa",
       "marca": "mago-restrito"
      }
     ]
    },
    "resistencia": {
     "titulo": "O sinal da cisterna",
     "atos": [],
     "arte": "helmlands/resistencia",
     "opcoes": [
      {
       "id": "armar",
       "nome": "Enviar ferramentas e armas",
       "marca": "rede-armada"
      },
      {
       "id": "acolher",
       "nome": "Abrir uma rota de fuga",
       "marca": "rede-abrigo"
      }
     ]
    },
    "bairros": {
     "titulo": "As ruas recuperadas",
     "atos": [],
     "arte": "helmlands/retomada",
     "opcoes": [
      {
       "id": "templo",
       "nome": "Desobstruir o caminho dos templos",
       "marca": "templo-livre"
      },
      {
       "id": "mercado",
       "nome": "Recuperar o mercado",
       "marca": "mercado-livre"
      }
     ]
    },
    "restauro": {
     "titulo": "O regresso",
     "atos": [],
     "arte": "helmlands/retomada",
     "opcoes": [
      {
       "id": "obras",
       "nome": "Financiar os reparos e receber os refugiados",
       "marca": "reconstruiu"
      },
      {
       "id": "abrigos",
       "nome": "Manter as famílias em segurança fora da cidade",
       "marca": "reparos-pendentes"
      }
     ]
    },
    "dissolucao": {
     "titulo": "O que Restou das Sombras",
     "atos": [],
     "arte": "helmlands/dissolucao",
     "opcoes": [
      {
       "id": "pedras",
       "nome": "Marcar cada lugar com uma pedra e um nome",
       "marca": "sete-pedras"
      },
      {
       "id": "relva",
       "nome": "Deixar que a relva cubra",
       "marca": "sete-relvas"
      }
     ]
    },
    "bosque1": {
     "titulo": "Flores no forro",
     "atos": [
      1
     ],
     "arte": "helmlands/lorelei-6",
     "opcoes": [
      {
       "id": "buscar",
       "nome": "Pedir ao capelão que procure as famílias",
       "marca": "flores-grodd"
      },
      {
       "id": "seguir",
       "nome": "Examinar a costura com os batedores",
       "marca": "trilha-resina"
      }
     ]
    },
    "bosque2": {
     "titulo": "A canção do outro lado",
     "atos": [
      1
     ],
     "arte": "helmlands/lorelei-2",
     "opcoes": [
      {
       "id": "buscar",
       "nome": "Deixar o arqueiro responder",
       "marca": "ave-madeira"
      },
      {
       "id": "seguir",
       "nome": "Manter silêncio até a troca da guarda",
       "marca": "versos"
      }
     ]
    },
    "bosque3": {
     "titulo": "A clareira proibida",
     "atos": [
      1
     ],
     "arte": "helmlands/lorelei-4",
     "opcoes": [
      {
       "id": "buscar",
       "nome": "Enviar o mapa aos arquivos de Suzail",
       "marca": "mapa-bosque"
      },
      {
       "id": "seguir",
       "nome": "Marcar uma passagem segura para os feridos",
       "marca": "passagem-mata"
      }
     ]
    },
    "bosque4": {
     "titulo": "A dobra do papel",
     "atos": [
      2
     ],
     "arte": "helmlands/lorelei-1",
     "opcoes": [
      {
       "id": "buscar",
       "nome": "Pagar os copistas",
       "marca": "carta-riacho"
      },
      {
       "id": "seguir",
       "nome": "Pedir apenas a assinatura",
       "marca": "assinaturas"
      }
     ]
    },
    "bosque5": {
     "titulo": "A casa junto ao riacho",
     "atos": [
      2
     ],
     "arte": "helmlands/lorelei-3",
     "opcoes": [
      {
       "id": "buscar",
       "nome": "Devolver o original à família élfica",
       "marca": "desenho-casa"
      },
      {
       "id": "seguir",
       "nome": "Guardar a carta com o registro de casamento",
       "marca": "carta-cofre"
      }
     ]
    },
    "bosque6": {
     "titulo": "A última caçada",
     "atos": [
      2
     ],
     "arte": "helmlands/lorelei-4",
     "opcoes": [
      {
       "id": "buscar",
       "nome": "Confrontar as listas de serviço",
       "marca": "selo-caca"
      },
      {
       "id": "seguir",
       "nome": "Ouvir os parentes de Thatoryl",
       "marca": "parentes-elfos"
      }
     ]
    },
    "bosque7": {
     "titulo": "A audiência adiada",
     "atos": [
      2
     ],
     "arte": "helmlands/lorelei-5",
     "opcoes": [
      {
       "id": "buscar",
       "nome": "Pedir que Tanalasta reabra o processo",
       "marca": "peticao"
      },
      {
       "id": "seguir",
       "nome": "Preservar o livro sem romper o lacre",
       "marca": "livro-selado"
      }
     ]
    },
    "bosque8": {
     "titulo": "O juramento",
     "atos": [
      2
     ],
     "arte": "helmlands/lorelei-7",
     "opcoes": [
      {
       "id": "buscar",
       "nome": "Anotar também os nomes das vítimas",
       "marca": "onze-nomes"
      },
      {
       "id": "seguir",
       "nome": "Mandar avisar as aldeias",
       "marca": "aviso-rio"
      }
     ]
    },
    "bosque9": {
     "titulo": "O exílio",
     "atos": [
      2
     ],
     "arte": "helmlands/lorelei-1",
     "opcoes": [
      {
       "id": "buscar",
       "nome": "Perguntar onde ela se refugiou",
       "marca": "tres-raizes"
      },
      {
       "id": "seguir",
       "nome": "Perguntar quem recebeu a chave",
       "marca": "chave-elfa"
      }
     ]
    },
    "bosque10": {
     "titulo": "Sangue entre as raízes",
     "atos": [
      3
     ],
     "arte": "helmlands/lorelei-8",
     "opcoes": [
      {
       "id": "buscar",
       "nome": "Examinar a resina que cobria as marcas",
       "marca": "resina"
      },
      {
       "id": "seguir",
       "nome": "Procurar os nomes dos curandeiros",
       "marca": "curandeiros"
      }
     ]
    },
    "bosque11": {
     "titulo": "A magia proibida",
     "atos": [
      3
     ],
     "arte": "helmlands/lorelei-9",
     "opcoes": [
      {
       "id": "buscar",
       "nome": "Copiar o desenho do círculo",
       "marca": "circulo-elfo"
      },
      {
       "id": "seguir",
       "nome": "Isolar a voz de Lorelei",
       "marca": "voz-elfa"
      }
     ]
    },
    "bosque12": {
     "titulo": "O último dia de Lorelei",
     "atos": [
      3
     ],
     "arte": "helmlands/lorelei-10",
     "opcoes": [
      {
       "id": "buscar",
       "nome": "Conservar a memória no Diário",
       "marca": "viu-ritual"
      },
      {
       "id": "seguir",
       "nome": "Levar a descoberta aos oficiais",
       "marca": "viu-ritual"
      }
     ]
    },
    "bosque13": {
     "titulo": "O que a escama guardou",
     "atos": [
      3
     ],
     "arte": "helmlands/lorelei-12",
     "opcoes": [
      {
       "id": "buscar",
       "nome": "Enviar a escama aos magos",
       "marca": "circulo-elfo"
      },
      {
       "id": "seguir",
       "nome": "Devolvê-la aos sobreviventes",
       "marca": "cinza-torre"
      }
     ]
    },
    "bosque14": {
     "titulo": "O pássaro sem asas",
     "atos": [
      3
     ],
     "arte": "helmlands/lorelei-2",
     "opcoes": [
      {
       "id": "buscar",
       "nome": "Mandar uma cópia à Terceira Legião",
       "marca": "artesaos"
      },
      {
       "id": "seguir",
       "nome": "Guardar o pássaro para o encontro",
       "marca": "ave-guardada"
      }
     ]
    },
    "bosque15": {
     "titulo": "Os pecados da Coroa",
     "atos": [
      3
     ],
     "arte": "helmlands/lorelei-13",
     "opcoes": [
      {
       "id": "buscar",
       "nome": "Identificar os antigos traidores",
       "marca": "rol-sombras"
      },
      {
       "id": "seguir",
       "nome": "Copiar os sinais de alerta",
       "marca": "vigias-avisados"
      }
     ]
    },
    "bosque16": {
     "titulo": "Mil anos de silêncio",
     "atos": [
      4
     ],
     "arte": "helmlands/lorelei-13",
     "opcoes": [
      {
       "id": "buscar",
       "nome": "Estudar os limites da prisão",
       "marca": "limite-plano"
      },
      {
       "id": "seguir",
       "nome": "Procurar a primeira passagem para Grodd",
       "marca": "rua-grodd"
      }
     ]
    },
    "bosque17": {
     "titulo": "A Senhora de Grodd",
     "atos": [
      4
     ],
     "arte": "helmlands/lorelei-14",
     "opcoes": [
      {
       "id": "buscar",
       "nome": "Fazer circular o relato entre os oficiais",
       "marca": "caderno-grodd"
      },
      {
       "id": "seguir",
       "nome": "Proteger a autoria do caderno",
       "marca": "autor-protegido"
      }
     ]
    },
    "bosque18": {
     "titulo": "A cidade que morreu",
     "atos": [
      4
     ],
     "arte": "helmlands/lorelei-15",
     "opcoes": [
      {
       "id": "buscar",
       "nome": "Enviar remédios aos descendentes dos sobreviventes",
       "marca": "circulo-elfo"
      },
      {
       "id": "seguir",
       "nome": "Copiar os nomes da praça",
       "marca": "nomes-praca"
      }
     ]
    },
    "bosque19": {
     "titulo": "Os filhos da vingança",
     "atos": [
      4
     ],
     "arte": "helmlands/lorelei-15",
     "opcoes": [
      {
       "id": "buscar",
       "nome": "Pedir licença para ler o relato no conselho",
       "marca": "palavra-irta"
      },
      {
       "id": "seguir",
       "nome": "Manter a conversa em segredo",
       "marca": "silencio-irta"
      }
     ]
    },
    "bosque20": {
     "titulo": "O erro do mago real",
     "atos": [
      4
     ],
     "arte": "helmlands/lorelei-13",
     "opcoes": [
      {
       "id": "buscar",
       "nome": "Pedir o contrafeitiço",
       "marca": "circulo-elfo"
      },
      {
       "id": "seguir",
       "nome": "Mandar conferir os portais menores",
       "marca": "portais-menores"
      }
     ]
    },
    "bosque21": {
     "titulo": "O preço da verdade",
     "atos": [
      5
     ],
     "arte": "helmlands/lorelei-16",
     "opcoes": [
      {
       "id": "buscar",
       "nome": "Enviar arautos às aldeias",
       "marca": "arautos"
      },
      {
       "id": "seguir",
       "nome": "Reunir as listas no quartel",
       "marca": "volume-mortos"
      }
     ]
    },
    "bosque22": {
     "titulo": "A consciência de um rei",
     "atos": [
      5
     ],
     "arte": "helmlands/lorelei-16",
     "opcoes": [
      {
       "id": "buscar",
       "nome": "Pedir que reconheça a dívida da Coroa",
       "marca": "rei-divida"
      },
      {
       "id": "seguir",
       "nome": "Lembrar o dever com os vivos",
       "marca": "rei-vivos"
      }
     ]
    },
    "bosque23": {
     "titulo": "Aquilo que restou",
     "atos": [
      5
     ],
     "arte": "helmlands/lorelei-12",
     "opcoes": [
      {
       "id": "buscar",
       "nome": "Contar a história da casa junto ao riacho",
       "marca": "lembranca-riacho"
      },
      {
       "id": "seguir",
       "nome": "Perguntar pelos que perderam suas casas",
       "marca": "lembrou-aldeias"
      }
     ]
    },
    "bosque24": {
     "titulo": "A última volta do selo",
     "atos": [
      4,
      5
     ],
     "arte": "helmlands/lorelei-9",
     "opcoes": [
      {
       "id": "buscar",
       "nome": "Preparar o selo para a Caçada (35 de arcano no confronto)",
       "marca": "selo-pronto"
      },
      {
       "id": "seguir",
       "nome": "Dispensar os magos e renunciar à prisão",
       "marca": "recusou-selo"
      }
     ]
    },
    "arquivo2": {
     "titulo": "A segunda pesquisa de Tanalasta",
     "atos": [
      5
     ],
     "arte": "helmlands/tanalasta",
     "opcoes": [
      {
       "id": "guardar",
       "nome": "Guardar a página",
       "marca": "guardou-pagina"
      },
      {
       "id": "publicar",
       "nome": "Mandar ler em todas as praças",
       "marca": "leu-pagina"
      },
      {
       "id": "queimar",
       "nome": "Queimar. Não é hora",
       "marca": "queimou-pagina"
      }
     ]
    },
    "cacada2": {
     "titulo": "A Caçada · 1º retorno",
     "atos": [
      5
     ],
     "arte": "helmlands/cacada-volta",
     "opcoes": [
      {
       "id": "nome",
       "nome": "Largar a espada e ler a página em voz alta",
       "marca": "op-nome"
      },
      {
       "id": "lutar",
       "nome": "Terminar isto"
      },
      {
       "id": "recuar",
       "nome": "Voltar outro dia"
      },
      {
       "id": "reparar",
       "nome": "Restituir o memorial de Thatoryl"
      },
      {
       "id": "ouvir",
       "nome": "Baixar as armas e perguntar seu nome"
      },
      {
       "id": "conter",
       "nome": "Fechar a segunda prisão",
       "marca": "op-prisao"
      },
      {
       "id": "preparar",
       "nome": "Aguardar os magos e preparar o selo"
      },
      {
       "id": "reservar",
       "nome": "Voltar com a reserva de arcano"
      },
      {
       "id": "aguardar",
       "nome": "Aguardar notícias dos arquivos"
      }
     ]
    },
    "cacada3": {
     "titulo": "A Caçada · 2º retorno",
     "atos": [
      5
     ],
     "arte": "helmlands/cacada-volta",
     "opcoes": [
      {
       "id": "nome",
       "nome": "Largar a espada e ler a página em voz alta",
       "marca": "op-nome"
      },
      {
       "id": "lutar",
       "nome": "Terminar isto"
      },
      {
       "id": "recuar",
       "nome": "Voltar outro dia"
      },
      {
       "id": "reparar",
       "nome": "Restituir o memorial de Thatoryl"
      },
      {
       "id": "ouvir",
       "nome": "Baixar as armas e perguntar seu nome"
      },
      {
       "id": "conter",
       "nome": "Fechar a segunda prisão",
       "marca": "op-prisao"
      },
      {
       "id": "preparar",
       "nome": "Aguardar os magos e preparar o selo"
      },
      {
       "id": "reservar",
       "nome": "Voltar com a reserva de arcano"
      },
      {
       "id": "aguardar",
       "nome": "Aguardar notícias dos arquivos"
      }
     ]
    },
    "cacada4": {
     "titulo": "A Caçada · 3º retorno",
     "atos": [
      5
     ],
     "arte": "helmlands/cacada-volta",
     "opcoes": [
      {
       "id": "nome",
       "nome": "Largar a espada e ler a página em voz alta",
       "marca": "op-nome"
      },
      {
       "id": "lutar",
       "nome": "Terminar isto"
      },
      {
       "id": "recuar",
       "nome": "Voltar outro dia"
      },
      {
       "id": "reparar",
       "nome": "Restituir o memorial de Thatoryl"
      },
      {
       "id": "ouvir",
       "nome": "Baixar as armas e perguntar seu nome"
      },
      {
       "id": "conter",
       "nome": "Fechar a segunda prisão",
       "marca": "op-prisao"
      },
      {
       "id": "preparar",
       "nome": "Aguardar os magos e preparar o selo"
      },
      {
       "id": "reservar",
       "nome": "Voltar com a reserva de arcano"
      },
      {
       "id": "aguardar",
       "nome": "Aguardar notícias dos arquivos"
      }
     ]
    },
    "cacadaSeguinte": {
     "titulo": "A Caçada · último retorno após o terceiro",
     "atos": [
      5
     ],
     "arte": "helmlands/cacada-volta",
     "opcoes": [
      {
       "id": "nome",
       "nome": "Largar a espada e ler a página em voz alta",
       "marca": "op-nome"
      },
      {
       "id": "lutar",
       "nome": "Terminar isto"
      },
      {
       "id": "recuar",
       "nome": "Voltar outro dia"
      },
      {
       "id": "reparar",
       "nome": "Restituir o memorial de Thatoryl"
      },
      {
       "id": "ouvir",
       "nome": "Baixar as armas e perguntar seu nome"
      },
      {
       "id": "conter",
       "nome": "Fechar a segunda prisão",
       "marca": "op-prisao"
      },
      {
       "id": "preparar",
       "nome": "Aguardar os magos e preparar o selo"
      },
      {
       "id": "reservar",
       "nome": "Voltar com a reserva de arcano"
      },
      {
       "id": "aguardar",
       "nome": "Aguardar notícias dos arquivos"
      }
     ]
    }
   }
  },
  "cerco-de-hillmarch": {
   "id": "cerco-de-hillmarch",
   "nome": "O Cerco de Hillmarch",
   "epoca": "Helmlands, 1520 CV",
   "generais": {
    "percival": "Percival Evenhand"
   },
   "dificuldades": {
    "veterano": "Veterano"
   },
   "limites": {
    "vitoria": {
     "meses": 1
    },
    "teto": {
     "versao": 999,
     "meses": 1,
     "ano": 1520,
     "batalhas": 600,
     "vitorias": 600,
     "derrotas": 300,
     "batalhasAMao": 600,
     "baixas": 3000,
     "recuperados": 3000,
     "abatidos": 120000,
     "incursoes": 400,
     "decretos": 30,
     "valas": 99,
     "lugares": 9,
     "lugaresTotal": 9
    }
   },
   "pontos": {
    "base": 1000,
    "tempo": {
     "rapido": 1,
     "lento": 2,
     "vale": 0
    },
    "nomes": {
     "teto": 3000,
     "vale": 1000
    },
    "derrota": {
     "teto": 0,
     "cada": 0
    },
    "dificuldade": {
     "veterano": 1
    }
   },
   "unicas": {},
   "marcas": {
    "F03": "A cidade sobreviveu ao senhor",
    "F06": "Justiça sem senhor",
    "F08": "O reino por baixo da terra",
    "F10": "Um pacto de cobre",
    "F12": "O leão rompe as correntes",
    "F14": "O preço das profundezas",
    "F01": "O leão permanece de pé",
    "F02": "A dança dos estandartes",
    "F04": "O preço de um portão aberto",
    "F05": "A coroa chega tarde",
    "F07": "A cidade vazia",
    "F09": "O pão das profundezas",
    "F11": "A paz antes do amanhecer",
    "F13": "A cidade sem muralhas",
    "palavra": "Cumpriu a promessa da praça",
    "socorro": "Resistiu até Ches 11"
   },
   "exclusivas": [
    [
     "F03",
     "F06",
     "F08",
     "F10",
     "F12",
     "F14",
     "F01",
     "F02",
     "F04",
     "F05",
     "F07",
     "F09",
     "F11",
     "F13"
    ]
   ],
   "decisoes": {
    "P01": {
     "titulo": "O corvo de Arabel",
     "atos": [],
     "arte": null,
     "opcoes": [
      {
       "id": "op1",
       "nome": "Proclamar lealdade ao rei"
      },
      {
       "id": "op2",
       "nome": "Ouvir os comandantes"
      },
      {
       "id": "op3",
       "nome": "Buscar quem está fora das muralhas"
      }
     ]
    },
    "P02": {
     "titulo": "Um dia de reinado",
     "atos": [],
     "arte": null,
     "opcoes": [
      {
       "id": "op1",
       "nome": "Proteger primeiro os moradores"
      },
      {
       "id": "op2",
       "nome": "Preparar a defesa"
      },
      {
       "id": "op3",
       "nome": "Dividir responsabilidades"
      }
     ]
    },
    "P03": {
     "titulo": "Os últimos comboios",
     "atos": [],
     "arte": null,
     "opcoes": [
      {
       "id": "op1",
       "nome": "Acolher quem chegar"
      },
      {
       "id": "op2",
       "nome": "Priorizar carregamentos"
      },
      {
       "id": "op3",
       "nome": "Organizar passagem limitada"
      }
     ]
    },
    "P04": {
     "titulo": "Os portões se fecham",
     "atos": [],
     "arte": null,
     "opcoes": [
      {
       "id": "op1",
       "nome": "Inspecionar os depósitos"
      },
      {
       "id": "op2",
       "nome": "Inspecionar as defesas"
      },
      {
       "id": "op3",
       "nome": "Inspecionar os bairros"
      }
     ]
    },
    "P05": {
     "titulo": "Seis meses de inverno",
     "atos": [],
     "arte": null,
     "opcoes": [
      {
       "id": "op1",
       "nome": "Abrir a carta"
      },
      {
       "id": "op2",
       "nome": "Rever a cidade"
      }
     ]
    },
    "H01": {
     "titulo": "O rei conseguiu contato",
     "atos": [],
     "arte": null,
     "opcoes": [
      {
       "id": "op1",
       "nome": "Anunciar a data ao povo"
      },
      {
       "id": "op2",
       "nome": "Anunciar apenas que o auxílio está a caminho"
      },
      {
       "id": "op3",
       "nome": "Restringir a notícia ao conselho"
      }
     ]
    },
    "H02": {
     "titulo": "O celeiro de Southgate",
     "atos": [],
     "arte": null,
     "opcoes": [
      {
       "id": "op1",
       "nome": "Abrir auditoria"
      },
      {
       "id": "op2",
       "nome": "Negociar restituição"
      },
      {
       "id": "op3",
       "nome": "Adiar e proteger o restante"
      }
     ]
    },
    "H03": {
     "titulo": "O pão dos soldados",
     "atos": [],
     "arte": null,
     "opcoes": [
      {
       "id": "op1",
       "nome": "Manter distribuição igual"
      },
      {
       "id": "op2",
       "nome": "Priorizar defensores"
      },
      {
       "id": "op3",
       "nome": "Priorizar vulneráveis"
      }
     ]
    },
    "H04": {
     "titulo": "O inverno mata",
     "atos": [],
     "arte": null,
     "opcoes": [
      {
       "id": "op1",
       "nome": "Aquecer os bairros mais frios"
      },
      {
       "id": "op2",
       "nome": "Priorizar cozinhas e postos"
      },
      {
       "id": "op3",
       "nome": "Dividir pelo consumo"
      }
     ]
    },
    "H05": {
     "titulo": "A cidade queima sua própria história",
     "atos": [],
     "arte": null,
     "opcoes": [
      {
       "id": "op1",
       "nome": "Desmontar lotes vazios"
      },
      {
       "id": "op2",
       "nome": "Concentrar moradores em abrigos"
      },
      {
       "id": "op3",
       "nome": "Preservar as casas"
      }
     ]
    },
    "H06": {
     "titulo": "O preço do silêncio",
     "atos": [],
     "arte": null,
     "opcoes": [
      {
       "id": "op1",
       "nome": "Manter comunicação oficial"
      },
      {
       "id": "op2",
       "nome": "Reservar componentes para defesa"
      },
      {
       "id": "op3",
       "nome": "Pausar comunicação"
      }
     ]
    },
    "H07": {
     "titulo": "Desertores",
     "atos": [],
     "arte": null,
     "opcoes": [
      {
       "id": "op1",
       "nome": "Investigar individualmente"
      },
      {
       "id": "op2",
       "nome": "Aplicar sanção coletiva"
      },
      {
       "id": "op3",
       "nome": "Oferecer retorno condicionado"
      }
     ]
    },
    "H08": {
     "titulo": "Pão no campo inimigo",
     "atos": [],
     "arte": null,
     "opcoes": [
      {
       "id": "op1",
       "nome": "Distribuir uma ração extraordinária"
      },
      {
       "id": "op2",
       "nome": "Explicar o plano de abastecimento"
      },
      {
       "id": "op3",
       "nome": "Restringir a notícia"
      }
     ]
    },
    "H09": {
     "titulo": "A oferta",
     "atos": [],
     "arte": null,
     "opcoes": [
      {
       "id": "op1",
       "nome": "Recusar a oferta"
      },
      {
       "id": "op2",
       "nome": "Exigir garantias de passagem"
      },
      {
       "id": "op3",
       "nome": "Preparar evacuação condicionada"
      }
     ]
    },
    "H10": {
     "titulo": "Grande Revelação",
     "atos": [],
     "arte": null,
     "opcoes": [
      {
       "id": "op1",
       "nome": "Permitir vigília"
      },
      {
       "id": "op2",
       "nome": "Manter as restrições vigentes"
      },
      {
       "id": "op3",
       "nome": "Organizar refeição coletiva"
      }
     ]
    },
    "H11": {
     "titulo": "Poços sob suspeita",
     "atos": [],
     "arte": null,
     "opcoes": [
      {
       "id": "op1",
       "nome": "Inspecionar e separar água suspeita"
      },
      {
       "id": "op2",
       "nome": "Fechar temporariamente"
      },
      {
       "id": "op3",
       "nome": "Manter sob vigilância"
      }
     ]
    },
    "H12": {
     "titulo": "O turno que não termina",
     "atos": [],
     "arte": null,
     "opcoes": [
      {
       "id": "op1",
       "nome": "Turno normal ou descanso"
      },
      {
       "id": "op2",
       "nome": "Autorizar turno estendido"
      },
      {
       "id": "op3",
       "nome": "Convocar voluntários"
      }
     ]
    },
    "H13": {
     "titulo": "O filho do ferreiro",
     "atos": [],
     "arte": null,
     "opcoes": [
      {
       "id": "op1",
       "nome": "Manter sob custódia e adiar"
      },
      {
       "id": "op2",
       "nome": "Julgar com defesa"
      },
      {
       "id": "op3",
       "nome": "Determinar julgamento de emergência"
      }
     ]
    },
    "H14": {
     "titulo": "A doença",
     "atos": [],
     "arte": null,
     "opcoes": [
      {
       "id": "op1",
       "nome": "Priorizar doentes civis elegíveis"
      },
      {
       "id": "op2",
       "nome": "Priorizar feridos elegíveis"
      },
      {
       "id": "op3",
       "nome": "Repartir a capacidade"
      }
     ]
    },
    "H15": {
     "titulo": "A enfermaria não tem leitos",
     "atos": [],
     "arte": null,
     "opcoes": [
      {
       "id": "op1",
       "nome": "Adaptar enfermaria"
      },
      {
       "id": "op2",
       "nome": "Organizar quarentena assistida"
      },
      {
       "id": "op3",
       "nome": "Manter a prioridade atual"
      }
     ]
    },
    "H16": {
     "titulo": "A moeda que não alimenta",
     "atos": [],
     "arte": null,
     "opcoes": [
      {
       "id": "op1",
       "nome": "Reservar cobre para trocas"
      },
      {
       "id": "op2",
       "nome": "Autorizar conversão industrial"
      },
      {
       "id": "op3",
       "nome": "Preservar tesouro e registrar crédito"
      }
     ]
    },
    "H17": {
     "titulo": "As oficinas às escuras",
     "atos": [],
     "arte": null,
     "opcoes": [
      {
       "id": "op1",
       "nome": "Reabrir oficina interna"
      },
      {
       "id": "op2",
       "nome": "Autorizar produção limitada"
      },
      {
       "id": "op3",
       "nome": "Manter fechamento"
      }
     ]
    },
    "H18": {
     "titulo": "Um funeral sem túmulo",
     "atos": [],
     "arte": null,
     "opcoes": [
      {
       "id": "op1",
       "nome": "Permitir despedida supervisionada"
      },
      {
       "id": "op2",
       "nome": "Manter destinação sanitária sem reunião"
      },
      {
       "id": "op3",
       "nome": "Organizar sepultamento se viável"
      }
     ]
    },
    "H19": {
     "titulo": "A promessa da praça",
     "atos": [],
     "arte": null,
     "opcoes": [
      {
       "id": "op1",
       "nome": "Aceitar meta proposta"
      },
      {
       "id": "op2",
       "nome": "Negociar meta menor"
      },
      {
       "id": "op3",
       "nome": "Recusar com transparência"
      }
     ]
    },
    "H20": {
     "titulo": "Missiva do fronte norte",
     "atos": [],
     "arte": null,
     "opcoes": [
      {
       "id": "op1",
       "nome": "Divulgar o resumo verificado"
      },
      {
       "id": "op2",
       "nome": "Buscar confirmação adicional"
      },
      {
       "id": "op3",
       "nome": "Guardar para o conselho"
      }
     ]
    },
    "H21": {
     "titulo": "Os nomes de Southgate",
     "atos": [],
     "arte": null,
     "opcoes": [
      {
       "id": "op1",
       "nome": "Julgar por responsabilidade individual"
      },
      {
       "id": "op2",
       "nome": "Requisitar bens identificados"
      },
      {
       "id": "op3",
       "nome": "Negociar restituição"
      }
     ]
    },
    "H22": {
     "titulo": "Terrenos sem casas",
     "atos": [],
     "arte": null,
     "opcoes": [
      {
       "id": "op1",
       "nome": "Distribuir tecidos recuperados"
      },
      {
       "id": "op2",
       "nome": "Reservar materiais para defesa"
      },
      {
       "id": "op3",
       "nome": "Rever alojamentos"
      }
     ]
    },
    "H23": {
     "titulo": "O sexto nome",
     "atos": [],
     "arte": null,
     "opcoes": [
      {
       "id": "op1",
       "nome": "Absolver da deserção"
      },
      {
       "id": "op2",
       "nome": "Aplicar sanção proporcional"
      },
      {
       "id": "op3",
       "nome": "Adiar o julgamento"
      }
     ]
    },
    "H24": {
     "titulo": "A mão do santo",
     "atos": [],
     "arte": null,
     "opcoes": [
      {
       "id": "op1",
       "nome": "Manter turnos supervisionados"
      },
      {
       "id": "op2",
       "nome": "Priorizar gravidade"
      },
      {
       "id": "op3",
       "nome": "Limitar temporariamente acesso"
      }
     ]
    },
    "H25": {
     "titulo": "A mina em silêncio",
     "atos": [],
     "arte": null,
     "opcoes": [
      {
       "id": "op1",
       "nome": "Inspecionar e reforçar"
      },
      {
       "id": "op2",
       "nome": "Suspender extração"
      },
      {
       "id": "op3",
       "nome": "Operar apenas áreas seguras"
      }
     ]
    },
    "H26": {
     "titulo": "O mensageiro que não voltou",
     "atos": [],
     "arte": null,
     "opcoes": [
      {
       "id": "op1",
       "nome": "Solicitar confirmação"
      },
      {
       "id": "op2",
       "nome": "Esperar a resposta"
      },
      {
       "id": "op3",
       "nome": "Informar a incerteza"
      }
     ]
    },
    "H27": {
     "titulo": "A fome volta",
     "atos": [],
     "arte": null,
     "opcoes": [
      {
       "id": "op1",
       "nome": "Rever ração"
      },
      {
       "id": "op2",
       "nome": "Buscar entrega negociada"
      },
      {
       "id": "op3",
       "nome": "Recuperar fonte conhecida"
      }
     ]
    },
    "H28": {
     "titulo": "Entre a lei e a fé",
     "atos": [],
     "arte": null,
     "opcoes": [
      {
       "id": "op1",
       "nome": "Garantir fiscalização e recurso"
      },
      {
       "id": "op2",
       "nome": "Concentrar autoridade"
      },
      {
       "id": "op3",
       "nome": "Separar atribuições"
      }
     ]
    },
    "H29": {
     "titulo": "Relatório de moral",
     "atos": [],
     "arte": null,
     "opcoes": [
      {
       "id": "op1",
       "nome": "Publicar o balanço"
      },
      {
       "id": "op2",
       "nome": "Ouvir os setores críticos"
      },
      {
       "id": "op3",
       "nome": "Manter relatório interno"
      }
     ]
    },
    "H30": {
     "titulo": "A última noite de descanso",
     "atos": [],
     "arte": null,
     "opcoes": [
      {
       "id": "op1",
       "nome": "Rodar guarnições"
      },
      {
       "id": "op2",
       "nome": "Aumentar vigilância"
      },
      {
       "id": "op3",
       "nome": "Priorizar obras"
      }
     ]
    },
    "H31": {
     "titulo": "O cerco se fecha",
     "atos": [],
     "arte": null,
     "opcoes": [
      {
       "id": "op1",
       "nome": "Priorizar segmentos críticos"
      },
      {
       "id": "op2",
       "nome": "Preparar abrigos e brigadas"
      },
      {
       "id": "op3",
       "nome": "Buscar cessação de hostilidades"
      }
     ]
    },
    "H32": {
     "titulo": "O bairro em chamas",
     "atos": [],
     "arte": null,
     "opcoes": [
      {
       "id": "op1",
       "nome": "Priorizar resgate"
      },
      {
       "id": "op2",
       "nome": "Priorizar contenção"
      },
      {
       "id": "op3",
       "nome": "Preservar defesa e retirar moradores"
      }
     ]
    },
    "H33": {
     "titulo": "Pedra sobre pedra",
     "atos": [],
     "arte": null,
     "opcoes": [
      {
       "id": "op1",
       "nome": "Executar reparo diário"
      },
      {
       "id": "op2",
       "nome": "Programar reconstrução"
      },
      {
       "id": "op3",
       "nome": "Abandonar o setor e reorganizar"
      }
     ]
    },
    "H34": {
     "titulo": "Os magos cansados",
     "atos": [],
     "arte": null,
     "opcoes": [
      {
       "id": "op1",
       "nome": "Priorizar proteção"
      },
      {
       "id": "op2",
       "nome": "Priorizar triagem e cuidado"
      },
      {
       "id": "op3",
       "nome": "Priorizar comunicação ou repouso"
      }
     ]
    },
    "H35": {
     "titulo": "O portão da cidade baixa",
     "atos": [],
     "arte": null,
     "opcoes": [
      {
       "id": "op1",
       "nome": "Transferir civis para área segura"
      },
      {
       "id": "op2",
       "nome": "Reorganizar defesa interna"
      },
      {
       "id": "op3",
       "nome": "Solicitar trégua para retirada"
      }
     ]
    },
    "H36": {
     "titulo": "A bandeira branca",
     "atos": [],
     "arte": null,
     "opcoes": [
      {
       "id": "op1",
       "nome": "Convocar Quendolin"
      },
      {
       "id": "op2",
       "nome": "Pedir mediação"
      },
      {
       "id": "op3",
       "nome": "Continuar resistência"
      }
     ]
    },
    "H37": {
     "titulo": "A dança do cerco",
     "atos": [],
     "arte": null,
     "opcoes": [
      {
       "id": "op1",
       "nome": "Oferecer aliança sob aprovação real"
      },
      {
       "id": "op2",
       "nome": "Exigir capitulação sem concessões"
      },
      {
       "id": "op3",
       "nome": "Negociar trégua humanitária"
      }
     ]
    },
    "H38": {
     "titulo": "As condições do acordo",
     "atos": [],
     "arte": null,
     "opcoes": [
      {
       "id": "op1",
       "nome": "Aceitar termos verificáveis"
      },
      {
       "id": "op2",
       "nome": "Apresentar contraproposta"
      },
      {
       "id": "op3",
       "nome": "Encerrar negociação"
      }
     ]
    },
    "H39": {
     "titulo": "A última dezdia",
     "atos": [],
     "arte": null,
     "opcoes": [
      {
       "id": "op1",
       "nome": "Rever abastecimento"
      },
      {
       "id": "op2",
       "nome": "Rever muralhas e guarnições"
      },
      {
       "id": "op3",
       "nome": "Rever negociações em aberto"
      }
     ]
    },
    "H40": {
     "titulo": "O pão que prometemos",
     "atos": [],
     "arte": null,
     "opcoes": [
      {
       "id": "op1",
       "nome": "Reconhecer resultado e reparar"
      },
      {
       "id": "op2",
       "nome": "Renegociar novo compromisso"
      },
      {
       "id": "op3",
       "nome": "Recusar nova promessa"
      }
     ]
    },
    "H41": {
     "titulo": "O conselho partido",
     "atos": [],
     "arte": null,
     "opcoes": [
      {
       "id": "op1",
       "nome": "Conceder audiência e meta verificável"
      },
      {
       "id": "op2",
       "nome": "Reformar governo"
      },
      {
       "id": "op3",
       "nome": "Manter autoridade"
      }
     ]
    },
    "H42": {
     "titulo": "As últimas reservas",
     "atos": [],
     "arte": null,
     "opcoes": [
      {
       "id": "op1",
       "nome": "Proteger subsistência"
      },
      {
       "id": "op2",
       "nome": "Proteger defesa"
      },
      {
       "id": "op3",
       "nome": "Dividir recursos e reduzir escopo"
      }
     ]
    },
    "H43": {
     "titulo": "A notícia nas montanhas",
     "atos": [],
     "arte": null,
     "opcoes": [
      {
       "id": "op1",
       "nome": "Preparar recepção segura"
      },
      {
       "id": "op2",
       "nome": "Manter defesa até amanhecer"
      },
      {
       "id": "op3",
       "nome": "Preparar assistência aos sobreviventes"
      }
     ]
    },
    "H44": {
     "titulo": "O último portão",
     "atos": [],
     "arte": null,
     "opcoes": [
      {
       "id": "op1",
       "nome": "Retirar civis para Lioncourt"
      },
      {
       "id": "op2",
       "nome": "Negociar capitulação com garantias"
      },
      {
       "id": "op3",
       "nome": "Manter resistência"
      }
     ]
    },
    "H45": {
     "titulo": "O julgamento que ficou",
     "atos": [],
     "arte": null,
     "opcoes": [
      {
       "id": "op1",
       "nome": "Concluir audiência"
      },
      {
       "id": "op2",
       "nome": "Negociar anistia ou restituição"
      },
      {
       "id": "op3",
       "nome": "Transferir competência ou manter pendente"
      }
     ]
    },
    "H46": {
     "titulo": "O sino de Lioncourt",
     "atos": [],
     "arte": null,
     "opcoes": [
      {
       "id": "op1",
       "nome": "Ler o desfecho"
      },
      {
       "id": "op2",
       "nome": "Abrir Livro do Cerco"
      },
      {
       "id": "op3",
       "nome": "Ver comparação"
      }
     ]
    },
    "S01": {
     "titulo": "As galerias esquecidas",
     "atos": [],
     "arte": null,
     "opcoes": [
      {
       "id": "op1",
       "nome": "Iniciar reconhecimento"
      },
      {
       "id": "op2",
       "nome": "Estudar registros primeiro"
      },
      {
       "id": "op3",
       "nome": "Lacrar o acesso"
      }
     ]
    },
    "S02": {
     "titulo": "O ar das profundezas",
     "atos": [],
     "arte": null,
     "opcoes": [
      {
       "id": "op1",
       "nome": "Reforçar acesso"
      },
      {
       "id": "op2",
       "nome": "Estudar amostras"
      },
      {
       "id": "op3",
       "nome": "Pausar exploração"
      }
     ]
    },
    "S03": {
     "titulo": "A colheita sem sol",
     "atos": [],
     "arte": null,
     "opcoes": [
      {
       "id": "op1",
       "nome": "Avaliar alimento"
      },
      {
       "id": "op2",
       "nome": "Organizar coleta após validação"
      },
      {
       "id": "op3",
       "nome": "Descartar a fonte suspeita"
      }
     ]
    },
    "S04": {
     "titulo": "O jardim abaixo da cidade",
     "atos": [],
     "arte": null,
     "opcoes": [
      {
       "id": "op1",
       "nome": "Desenvolver cadeia sustentável"
      },
      {
       "id": "op2",
       "nome": "Manter coleta limitada"
      },
      {
       "id": "op3",
       "nome": "Encerrar projeto"
      }
     ]
    },
    "S05": {
     "titulo": "Ecos que não são nossos",
     "atos": [],
     "arte": null,
     "opcoes": [
      {
       "id": "op1",
       "nome": "Buscar contato"
      },
      {
       "id": "op2",
       "nome": "Observar sem compromisso"
      },
      {
       "id": "op3",
       "nome": "Recuar"
      }
     ]
    },
    "S06": {
     "titulo": "Um preço em cobre",
     "atos": [],
     "arte": null,
     "opcoes": [
      {
       "id": "op1",
       "nome": "Aceitar contrato viável"
      },
      {
       "id": "op2",
       "nome": "Oferecer termos diferentes"
      },
      {
       "id": "op3",
       "nome": "Recusar"
      }
     ]
    },
    "S07": {
     "titulo": "A galeria partida",
     "atos": [],
     "arte": null,
     "opcoes": [
      {
       "id": "op1",
       "nome": "Priorizar resgate"
      },
      {
       "id": "op2",
       "nome": "Reabrir com segurança"
      },
      {
       "id": "op3",
       "nome": "Abandonar trecho"
      }
     ]
    },
    "S08": {
     "titulo": "A estrada sem céu",
     "atos": [],
     "arte": null,
     "opcoes": [
      {
       "id": "op1",
       "nome": "Confirmar caminho e destino"
      },
      {
       "id": "op2",
       "nome": "Planejar abastecimento"
      },
      {
       "id": "op3",
       "nome": "Planejar evacuação"
      }
     ]
    },
    "S09": {
     "titulo": "As vozes de Castelo Crag",
     "atos": [],
     "arte": null,
     "opcoes": [
      {
       "id": "op1",
       "nome": "Pedir trégua local"
      },
      {
       "id": "op2",
       "nome": "Pedir troca de mantimentos"
      },
      {
       "id": "op3",
       "nome": "Propor reunião política"
      }
     ]
    },
    "S10": {
     "titulo": "Um pão por uma promessa",
     "atos": [],
     "arte": null,
     "opcoes": [
      {
       "id": "op1",
       "nome": "Aceitar entregas contratadas"
      },
      {
       "id": "op2",
       "nome": "Negociar menos entregas"
      },
      {
       "id": "op3",
       "nome": "Recusar"
      }
     ]
    },
    "S11": {
     "titulo": "A mãe e a herdeira",
     "atos": [],
     "arte": null,
     "opcoes": [
      {
       "id": "op1",
       "nome": "Oferecer mediação perante a Coroa"
      },
      {
       "id": "op2",
       "nome": "Negociar retirada sem sucessão"
      },
      {
       "id": "op3",
       "nome": "Recusar concessões políticas"
      }
     ]
    },
    "S12": {
     "titulo": "Uma paz sem vencedores",
     "atos": [],
     "arte": null,
     "opcoes": [
      {
       "id": "op1",
       "nome": "Ratificar armistício"
      },
      {
       "id": "op2",
       "nome": "Pedir garantias adicionais"
      },
      {
       "id": "op3",
       "nome": "Rejeitar acordo"
      }
     ]
    },
    "S13": {
     "titulo": "As portas do inimigo",
     "atos": [],
     "arte": null,
     "opcoes": [
      {
       "id": "op1",
       "nome": "Oferecer acolhimento condicionado"
      },
      {
       "id": "op2",
       "nome": "Negociar retirada"
      },
      {
       "id": "op3",
       "nome": "Manter distância"
      }
     ]
    },
    "S14": {
     "titulo": "As cozinhas de Hillmarch",
     "atos": [],
     "arte": null,
     "opcoes": [
      {
       "id": "op1",
       "nome": "Centralizar preparo"
      },
      {
       "id": "op2",
       "nome": "Adaptar cultivo protegido"
      },
      {
       "id": "op3",
       "nome": "Manter distribuição atual"
      }
     ]
    },
    "S15": {
     "titulo": "A fé tem limites",
     "atos": [],
     "arte": null,
     "opcoes": [
      {
       "id": "op1",
       "nome": "Proteger abastecimento"
      },
      {
       "id": "op2",
       "nome": "Conservar comida"
      },
      {
       "id": "op3",
       "nome": "Ampliar triagem arcana"
      }
     ]
    },
    "S16": {
     "titulo": "As portas para os inocentes",
     "atos": [],
     "arte": null,
     "opcoes": [
      {
       "id": "op1",
       "nome": "Retirar vulneráveis primeiro"
      },
      {
       "id": "op2",
       "nome": "Abrir saída voluntária por capacidade"
      },
      {
       "id": "op3",
       "nome": "Adiar saída"
      }
     ]
    },
    "S17": {
     "titulo": "A cidade em duas alturas",
     "atos": [],
     "arte": null,
     "opcoes": [
      {
       "id": "op1",
       "nome": "Concentrar população em Lioncourt"
      },
      {
       "id": "op2",
       "nome": "Preservar bairros acessíveis"
      },
      {
       "id": "op3",
       "nome": "Evacuar por corredor confirmado"
      }
     ]
    },
    "S18": {
     "titulo": "A última madrugada",
     "atos": [],
     "arte": null,
     "opcoes": [
      {
       "id": "op1",
       "nome": "Garantir a última distribuição"
      },
      {
       "id": "op2",
       "nome": "Priorizar cuidado e refúgio"
      },
      {
       "id": "op3",
       "nome": "Concluir a última escala de defesa"
      }
     ]
    },
    "L01": {
     "titulo": "A balança do pão",
     "atos": [],
     "arte": null,
     "opcoes": [
      {
       "id": "op1",
       "nome": "Redistribuir dentro da meta"
      },
      {
       "id": "op2",
       "nome": "Manter prioridade e explicar"
      },
      {
       "id": "op3",
       "nome": "Buscar fonte complementar"
      }
     ]
    },
    "L02": {
     "titulo": "A terceira noite de fome",
     "atos": [],
     "arte": null,
     "opcoes": [
      {
       "id": "op1",
       "nome": "Voltar à última ração válida"
      },
      {
       "id": "op2",
       "nome": "Renovar explicitamente"
      },
      {
       "id": "op3",
       "nome": "Abrir plano de abastecimento"
      }
     ]
    },
    "L03": {
     "titulo": "Um turno a mais",
     "atos": [],
     "arte": null,
     "opcoes": [
      {
       "id": "op1",
       "nome": "Ordenar descanso"
      },
      {
       "id": "op2",
       "nome": "Realocar aptos"
      },
      {
       "id": "op3",
       "nome": "Manter turno permitido"
      }
     ]
    },
    "L04": {
     "titulo": "O pão dos voluntários",
     "atos": [],
     "arte": null,
     "opcoes": [
      {
       "id": "op1",
       "nome": "Entregar a ração acordada"
      },
      {
       "id": "op2",
       "nome": "Propor nova meta"
      },
      {
       "id": "op3",
       "nome": "Reconhecer impossibilidade"
      }
     ]
    },
    "L05": {
     "titulo": "A última cama",
     "atos": [],
     "arte": null,
     "opcoes": [
      {
       "id": "op1",
       "nome": "Reformar triagem"
      },
      {
       "id": "op2",
       "nome": "Ampliar atendimento"
      },
      {
       "id": "op3",
       "nome": "Manter prioridade"
      }
     ]
    },
    "L06": {
     "titulo": "A porta da quarentena",
     "atos": [],
     "arte": null,
     "opcoes": [
      {
       "id": "op1",
       "nome": "Suprir instalação"
      },
      {
       "id": "op2",
       "nome": "Rever capacidade e transferir"
      },
      {
       "id": "op3",
       "nome": "Manter restrição e registrar carência"
      }
     ]
    },
    "L07": {
     "titulo": "A mão e o juramento",
     "atos": [],
     "arte": null,
     "opcoes": [
      {
       "id": "op1",
       "nome": "Garantir acesso imparcial"
      },
      {
       "id": "op2",
       "nome": "Manter triagem clínica"
      },
      {
       "id": "op3",
       "nome": "Limitar acesso por segurança real"
      }
     ]
    },
    "L08": {
     "titulo": "As portas sem nome",
     "atos": [],
     "arte": null,
     "opcoes": [
      {
       "id": "op1",
       "nome": "Preservar memória do lote"
      },
      {
       "id": "op2",
       "nome": "Compensar/realocar conforme termos"
      },
      {
       "id": "op3",
       "nome": "Adiar reparação"
      }
     ]
    },
    "L09": {
     "titulo": "A fogueira do ferreiro",
     "atos": [],
     "arte": null,
     "opcoes": [
      {
       "id": "op1",
       "nome": "Redistribuir pela exposição"
      },
      {
       "id": "op2",
       "nome": "Priorizar instalações críticas"
      },
      {
       "id": "op3",
       "nome": "Criar aquecimento coletivo"
      }
     ]
    },
    "L10": {
     "titulo": "O nome na lista",
     "atos": [],
     "arte": null,
     "opcoes": [
      {
       "id": "op1",
       "nome": "Reabrir revisão individual"
      },
      {
       "id": "op2",
       "nome": "Manter decisão após avaliação"
      },
      {
       "id": "op3",
       "nome": "Suspender sanção pendente"
      }
     ]
    },
    "L11": {
     "titulo": "O preço da restituição",
     "atos": [],
     "arte": null,
     "opcoes": [
      {
       "id": "op1",
       "nome": "Pagar obrigação"
      },
      {
       "id": "op2",
       "nome": "Renegociar"
      },
      {
       "id": "op3",
       "nome": "Recusar pagamento"
      }
     ]
    },
    "L12": {
     "titulo": "A praça em silêncio",
     "atos": [],
     "arte": null,
     "opcoes": [
      {
       "id": "op1",
       "nome": "Abrir audiência"
      },
      {
       "id": "op2",
       "nome": "Divulgar informações verificadas"
      },
      {
       "id": "op3",
       "nome": "Manter centralização"
      }
     ]
    },
    "L13": {
     "titulo": "O conselho dividido",
     "atos": [],
     "arte": null,
     "opcoes": [
      {
       "id": "op1",
       "nome": "Negociar compromisso parcial"
      },
      {
       "id": "op2",
       "nome": "Priorizar demanda crítica"
      },
      {
       "id": "op3",
       "nome": "Recusar novos compromissos"
      }
     ]
    },
    "L14": {
     "titulo": "O último componente",
     "atos": [],
     "arte": null,
     "opcoes": [
      {
       "id": "op1",
       "nome": "Priorizar defesa"
      },
      {
       "id": "op2",
       "nome": "Priorizar cuidado"
      },
      {
       "id": "op3",
       "nome": "Conservar reserva"
      }
     ]
    },
    "L15": {
     "titulo": "O preço de um pacto",
     "atos": [],
     "arte": null,
     "opcoes": [
      {
       "id": "op1",
       "nome": "Cumprir termos"
      },
      {
       "id": "op2",
       "nome": "Renegociar"
      },
      {
       "id": "op3",
       "nome": "Cancelar conforme cláusula"
      }
     ]
    },
    "L16": {
     "titulo": "A cidade ou o povo",
     "atos": [],
     "arte": null,
     "opcoes": [
      {
       "id": "op1",
       "nome": "Defender setor viável"
      },
      {
       "id": "op2",
       "nome": "Realocar para refúgio"
      },
      {
       "id": "op3",
       "nome": "Evacuar por passagem confirmada"
      }
     ]
    }
   }
  }
 }
};
