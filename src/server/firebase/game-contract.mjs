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
  }
 }
};
