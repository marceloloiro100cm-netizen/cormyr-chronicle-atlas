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
   ]
  }
 }
};
