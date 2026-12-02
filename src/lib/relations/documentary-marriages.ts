/** Relações matrimoniais documentais de 1522 CV. Somente leitura; sem efeitos no jogo. */
export type MarriageStatus='current'|'historical'|'disputed';
export type DocumentaryMarriage={a:string;b:string;personA:string;personB:string;status:MarriageStatus;note:string};
export const documentaryMarriages:readonly DocumentaryMarriage[] = [
  {
    "a": "ashkar",
    "b": "qazir",
    "personA": "Kael Ashkar",
    "personB": "Samira Qazir",
    "status": "current",
    "note": "Ashkar e Qazir confirmam a união; Qasir é variante do nome."
  },
  {
    "a": "phelles",
    "b": "grandragon",
    "personA": "Musgrave Phelles",
    "personB": "Mordred Grandragon",
    "status": "current",
    "note": "Grandragon identifica Mordred, filha de Arthur, como Rainha Consorte de Musgrave."
  },
  {
    "a": "hawklin",
    "b": "thawnfaer",
    "personA": "Merisse Hawklin",
    "personB": "Clarissa Thawnfaer",
    "status": "current",
    "note": "Hawklin: casamento desde 1519 CV."
  },
  {
    "a": "lorelei",
    "b": "dawningdown",
    "personA": "Moriel Lorelei",
    "personB": "Sertan Dawningdown",
    "status": "current",
    "note": "Lorelei: Sertan, segundo filho de Dawningdown, casou-se com Moriel."
  },
  {
    "a": "hardcastle",
    "b": "thundersword",
    "personA": "Emma Hardcastle",
    "personB": "Godefroy Thundersword",
    "status": "current",
    "note": "Hardcastle: esposo Sir Godefroy Thundersword."
  },
  {
    "a": "huntinghorn",
    "b": "dauntinghorn",
    "personA": "Sylvia Huntinghorn",
    "personB": "Edgar Dauntinghorn",
    "status": "current",
    "note": "Huntinghorn: estado civil casada com Ser Edgar Dauntinghorn."
  },
  {
    "a": "rowanmantle",
    "b": "illance",
    "personA": "Eleno Rowanmantle",
    "personB": "Roselyn Illance",
    "status": "current",
    "note": "Rowanmantle: esposa nascida Illance; casamento em 1498 CV."
  },
  {
    "a": "ambruar",
    "b": "stonetower",
    "personA": "Cedric Ambruar",
    "personB": "Evelyne Stonetower",
    "status": "current",
    "note": "Ambruar: Lady Evelyne Stonetower, esposa de Lorde Cedric."
  },
  {
    "a": "thistle",
    "b": "harcourt",
    "personA": "Elira Thistle",
    "personB": "Reinhardt Harcourt",
    "status": "current",
    "note": "Thistle: estado civil casada com Ser Reinhardt Harcourt."
  },
  {
    "a": "wavegallant",
    "b": "goldfin",
    "personA": "Vorathis Wavegallant",
    "personB": "Akra Goldfin",
    "status": "current",
    "note": "Wavegallant: Akra nascida Goldfin, consorte de Vorathis."
  },
  {
    "a": "thundersword",
    "b": "rowanmantle",
    "personA": "Efran Thundersword",
    "personB": "Hafsa Rowanmantle",
    "status": "current",
    "note": "Thundersword: genealogia explicita casamento com Lady Hafsa Rowanmantle."
  },
  {
    "a": "ebonhawk",
    "b": "paertrover",
    "personA": "Leif Ebonhawk",
    "personB": "Marisa Paertrover",
    "status": "current",
    "note": "Ebonhawk e Paertrover registram a união."
  },
  {
    "a": "paertrover",
    "b": "buckfast",
    "personA": "Querido Paertrover",
    "personB": "Lena (Helena) Buckfast",
    "status": "current",
    "note": "Paertrover e Buckfast: Lena, irmã distinta de Helena, consorte de Querido."
  },
  {
    "a": "torith",
    "b": "alsevir",
    "personA": "Willam Torith",
    "personB": "Helena Alsevir",
    "status": "current",
    "note": "Alsevir identifica a sobrinha Helena como esposa de Willam; planilha confirma."
  },
  {
    "a": "drauthglas",
    "b": "haldoneir",
    "personA": "Aelar Drauthglas",
    "personB": "Seraphine Haldoneir",
    "status": "current",
    "note": "Drauthglas descreve a união com Seraphine; planilha registra Casado."
  },
  {
    "a": "aris",
    "b": "ebonhawk",
    "personA": "Cedric Aris",
    "personB": "Rowena Ebonhawk",
    "status": "current",
    "note": "Aris: Rowena é filha da Casa Ebonhawk e casou-se com Cedric."
  },
  {
    "a": "erdusking",
    "b": "darendaal",
    "personA": "Boremund Erdusking",
    "personB": "Elara Darendall",
    "status": "current",
    "note": "Erdusking: esposa Lady Elara Darendall; grafia canônica Darendaal."
  },
  {
    "a": "alsevir",
    "b": "buckfast",
    "personA": "Clarice Alsevir",
    "personB": "Tristan Buckfast",
    "status": "current",
    "note": "Alsevir e Buckfast: herdeira Clarice e Tristan em união matrilinear; ramo da família."
  },
  {
    "a": "crownsilver",
    "b": "alsevir",
    "personA": "Selene Crownsilver",
    "personB": "Caelen Alsevir",
    "status": "historical",
    "note": "Crownsilver e Alsevir: Caelen faleceu em 1519 CV; Selene permanece viúva."
  },
  {
    "a": "alsevir",
    "b": "paertrover",
    "personA": "Matilda Alsevir",
    "personB": "Roland Paertrover",
    "status": "historical",
    "note": "Alsevir: Matilda viúva desde 1511 CV."
  },
  {
    "a": "stonecastle",
    "b": "crownsilver",
    "personA": "Planchar Stonecastle",
    "personB": "Patricia Crownsilver",
    "status": "historical",
    "note": "Stonecastle: Planchar viúvo de Patricia."
  },
  {
    "a": "stonecastle",
    "b": "torchwinter",
    "personA": "Linda Stonecastle",
    "personB": "Clenci Torchwinter",
    "status": "historical",
    "note": "Stonecastle: ambos morreram em 1502 CV; ramo da família."
  },
  {
    "a": "buckfast",
    "b": "ebonhawk",
    "personA": "Helena Buckfast",
    "personB": "Henrik Ebonhawk",
    "status": "disputed",
    "note": "Buckfast e Ebonhawk e planilha indicam Henrik; Monthor afirma que Helena é casada com Olivier Monthor. Não ativar até conciliação."
  },
  {
    "a": "buckfast",
    "b": "monthor",
    "personA": "Helena Buckfast",
    "personB": "Olivier Monthor",
    "status": "disputed",
    "note": "Monthor descreve Olivier como cônjuge, mas Buckfast e planilha descrevem Olivier como mãe falecida. Não ativar."
  },
  {
    "a": "bleyshar",
    "b": "cordallar",
    "personA": "Carmatezo Bleyshar",
    "personB": "Palmirka Cordallar",
    "status": "current",
    "note": "Bleyshar, 71–74: esposa nascida Cordallar."
  },
  {
    "a": "calantar",
    "b": "bleyshar",
    "personA": "Merith Calantar",
    "personB": "Elliot Bleyshar",
    "status": "current",
    "note": "Calantar, 180–185; Bleyshar, 75: matrimônio explícito."
  },
  {
    "a": "cordallar",
    "b": "scatterstars",
    "personA": "Furtado Cordallar",
    "personB": "Isadora Scatterstars",
    "status": "current",
    "note": "Cordallar, 74–75: consorte nascida Scatterstars."
  },
  {
    "a": "bleyshar",
    "b": "illance",
    "personA": "Clarissa Bleyshar",
    "personB": "Valerius Illance",
    "status": "current",
    "note": "Bleyshar, 79–80; Illance, 75: casamento recente em 1521."
  },
  {
    "a": "farrowbrace",
    "b": "ravenhill",
    "personA": "Halric Farrowbrace",
    "personB": "Nyra Ravenhill",
    "status": "disputed",
    "note": "Farrowbrace, 47 e 56, e Lords: Nyra é esposa; o mesmo texto, linha 57, indica Selene Calantar."
  },
  {
    "a": "farrowbrace",
    "b": "calantar",
    "personA": "Halric Farrowbrace",
    "personB": "Selene Calantar",
    "status": "disputed",
    "note": "Farrowbrace, 57: outra esposa atribuída a Halric; conflito com linha 47 e Lords."
  },
  {
    "a": "lornsar",
    "b": "torith",
    "personA": "Claude Lornsar",
    "personB": "Evelyne Torith",
    "status": "current",
    "note": "Lornsar, 31: casado com Evelyne."
  },
  {
    "a": "thorntower",
    "b": "torith",
    "personA": "Rodrigo Thorntower",
    "personB": "Cassandra Torith",
    "status": "current",
    "note": "Thorntower, 59–76: Lady nascida Torith e pais dos herdeiros; Lords confirma."
  },
  {
    "a": "barelder",
    "b": "ravenhill",
    "personA": "Anastacia Barelder",
    "personB": "Tristan Ravenhill",
    "status": "historical",
    "note": "Barelder, 26 e 61: viúva de Tristan."
  },
  {
    "a": "ravenhill",
    "b": "monthor",
    "personA": "Abadaccus Ravenhill",
    "personB": "Tiara Monthor",
    "status": "historical",
    "note": "Ravenhill, 61 e 86: falecida Tiara; Lords identifica viuvez."
  },
  {
    "a": "scatterstars",
    "b": "monthor",
    "personA": "Avelino Scatterstars",
    "personB": "Estela Monthor",
    "status": "historical",
    "note": "Scatterstars, 70: viúvo há quinze anos."
  },
  {
    "a": "illance",
    "b": "torith",
    "personA": "Tiazinha Illance",
    "personB": "Roderick Torith",
    "status": "historical",
    "note": "Illance, 73: viúva; falecimento em 1512."
  },
  {
    "a": "von-der-harten",
    "b": "torith",
    "personA": "Villis Von der Harten",
    "personB": "Suli Torith",
    "status": "historical",
    "note": "Von der Harten, 46: cônjuge falecida em 1515."
  },
  {
    "a": "wyvernspur",
    "b": "von-der-harten",
    "personA": "Everend Paerevel Wyvernspur",
    "personB": "Cassandra Von der Harten",
    "status": "disputed",
    "note": "História Wyvernspur, 49–54, e Lords registram união, mas catálogo atual identifica Boris como governante. Vigência do vínculo não esclarecida."
  },
  {
    "a": "immerdusk",
    "b": "wyvernspur",
    "personA": "Bron Immerdusk",
    "personB": "Elena Wyvernspur",
    "status": "disputed",
    "note": "Lords registra união, mas história e catálogo apontam Thomas como governante e não confirmam o casal atual."
  },
  {
    "a": "ambershield",
    "b": "longflail",
    "personA": "Renée Ambershield",
    "personB": "Halvar Longflail",
    "status": "current",
    "note": "Ambershield, 59–62: esposo da Casa Longflail."
  },
  {
    "a": "creth",
    "b": "thundersword",
    "personA": "Bartolomeu Creth",
    "personB": "Thyra Thundersword",
    "status": "current",
    "note": "Creth, 112–115: esposa filha da Casa Thundersword."
  },
  {
    "a": "greenmantle",
    "b": "skatterhawk",
    "personA": "Elastar Greenmantle",
    "personB": "Éléonore Skatterhawk",
    "status": "current",
    "note": "Greenmantle, 91–92: esposa identificada."
  },
  {
    "a": "hargryphon",
    "b": "kessemer",
    "personA": "Salazar Hargryphon",
    "personB": "Victoria Kessemer",
    "status": "current",
    "note": "Hargryphon, 118–119: esposa identificada."
  },
  {
    "a": "kessemer",
    "b": "thistle",
    "personA": "Toren Kessemer",
    "personB": "Elise Thistle",
    "status": "historical",
    "note": "Kessemer, 84–85: esposa falecida."
  },
  {
    "a": "spurbright",
    "b": "marliir",
    "personA": "Nestor Spurbright",
    "personB": "Elizabeth Marliir",
    "status": "current",
    "note": "Spurbright, 114–115: esposa; Marliir é extinta, portanto sem aresta no mapa vigente."
  },
  {
    "a": "tammarast",
    "b": "spurbright",
    "personA": "Helgar Tammarast",
    "personB": "Baudouin Spurbright",
    "status": "current",
    "note": "Tammarast, 154–165: estado civil casada; consorte."
  },
  {
    "a": "burnig",
    "b": "thorntower",
    "personA": "Garron Burnig",
    "personB": "Isabella Thorntower",
    "status": "current",
    "note": "Burnig, 110: esposa originária de Thorntower."
  },
  {
    "a": "greenhorns",
    "b": "hardcastle",
    "personA": "Korban Greenhorns",
    "personB": "Felícia Hardcastle",
    "status": "current",
    "note": "Greenhorns, 88 e 96: pais dos filhos; Lords registra casamento."
  },
  {
    "a": "alamber",
    "b": "imbranneth",
    "personA": "Sira Alamber",
    "personB": "Kadar Imbranneth",
    "status": "current",
    "note": "Alamber, 102; Imbranneth, 48: união explícita."
  },
  {
    "a": "aunkspear",
    "b": "skatterhawk",
    "personA": "Avelardo Aunkspear",
    "personB": "Jussara Skatterhawk",
    "status": "current",
    "note": "Aunkspear, 82–105: mãe dos quatro filhos; Lords registra casamento."
  },
  {
    "a": "axehand",
    "b": "darendaal",
    "personA": "Roger Axehand",
    "personB": "Quenelle Darendal",
    "status": "current",
    "note": "Axehand, 95–101: casamento arranjado; grafia canônica Darendaal."
  },
  {
    "a": "brassfinger",
    "b": "rowanmantle",
    "personA": "Hugo Brassfinger",
    "personB": "Judi Rowanmantle",
    "status": "current",
    "note": "Brassfinger, 153–160: união explícita."
  },
  {
    "a": "darstan",
    "b": "torith",
    "personA": "Ophelia Darstan",
    "personB": "Pierre Torith",
    "status": "historical",
    "note": "Darstan, 96–99 e 165: viúva desde 1515."
  },
  {
    "a": "dracohorn",
    "b": "darendaal",
    "personA": "Alex Dracohorn",
    "personB": "Isabelle Darendall",
    "status": "current",
    "note": "Dracohorn, 111–113: esposa nascida Darendall."
  },
  {
    "a": "eldroon",
    "b": "dracohorn",
    "personA": "Léopold Eldroon",
    "personB": "Nicole Dracohorn",
    "status": "current",
    "note": "Eldroon, 98–100: esposa nascida Dracohorn."
  },
  {
    "a": "emmarask",
    "b": "lornsar",
    "personA": "Flora Emmarask",
    "personB": "Olomun Lornsar",
    "status": "current",
    "note": "Emmarask, 95 e 105: pais dos herdeiros; Lords identifica casamento."
  },
  {
    "a": "huntingdown",
    "b": "rowanmantle",
    "personA": "Roffelos Huntingdown",
    "personB": "Helena Rowanmantle",
    "status": "current",
    "note": "Huntingdown, 130–133: esposa nascida Rowanmantle."
  },
  {
    "a": "longbrooke",
    "b": "dracohorn",
    "personA": "Tomas Longbrooke",
    "personB": "Ysabeau Dracohorn",
    "status": "current",
    "note": "Longbrooke, 99–100: esposa."
  },
  {
    "a": "staghunt",
    "b": "longbrooke",
    "personA": "Tomenn Staghunt",
    "personB": "Deteck Longbrooke",
    "status": "current",
    "note": "Staghunt, 110: casamento explícito."
  },
  {
    "a": "wyrvar",
    "b": "silversword",
    "personA": "Homero Wyrvar",
    "personB": "Francine Silversword",
    "status": "current",
    "note": "Wyrvar, 84: pais da herdeira; Lords confirma casamento."
  },
  {
    "a": "mantlepard",
    "b": "haelbroke",
    "personA": "Selvara Mantlepard",
    "personB": "Edmund Haelbroke",
    "status": "current",
    "note": "Mantlepard, 97–99; Haelbroke, 99: consorte e casamento."
  },
  {
    "a": "everet",
    "b": "torith",
    "personA": "Afonso Everet",
    "personB": "Leonor Torith",
    "status": "current",
    "note": "Everet, 136–137: senhora consorte; Lords confirma."
  },
  {
    "a": "erdenor",
    "b": "yellander",
    "personA": "Aldaeric Erdenor",
    "personB": "Odette Yellander",
    "status": "current",
    "note": "Erdenor, 55 e 61–62: esposa nascida Yellander, sobrenome marital Erdenor."
  },
  {
    "a": "bracegauntlet",
    "b": "creth",
    "personA": "Tomme Bracegauntlet",
    "personB": "Venel Creth",
    "status": "current",
    "note": "Bracegauntlet, 60–65: casamento explícito, irmã de Bartolomeu."
  },
  {
    "a": "ironcastle",
    "b": "warblade",
    "personA": "Brom Ironcastle",
    "personB": "Joldra Warblade",
    "status": "current",
    "note": "Ironcastle, 120–121: esposa."
  },
  {
    "a": "braelbane",
    "b": "indesm",
    "personA": "Saahir al-Ghani Braelbane",
    "personB": "Laleh Indesm",
    "status": "current",
    "note": "Braelbane, 144–145: casamento em 1498."
  },
  {
    "a": "downshield",
    "b": "braelbane",
    "personA": "Farid Downshield",
    "personB": "Samira Braelbane",
    "status": "current",
    "note": "Downshield, 79 e 104–106: esposa."
  },
  {
    "a": "helstallion",
    "b": "rowanmantle",
    "personA": "Aric Helstallion",
    "personB": "Elyse Rowanmantle",
    "status": "current",
    "note": "Helstallion, 124 e 155: esposa."
  },
  {
    "a": "sorndrake",
    "b": "ambrival",
    "personA": "Korlys Sorndrake",
    "personB": "Eleanor Ambrival",
    "status": "current",
    "note": "Sorndrake, 55 e 91: esposa nascida Ambrival."
  },
  {
    "a": "ridinghound",
    "b": "wyvernspur",
    "personA": "Caelan Ridinghound",
    "personB": "Marisa Wyvernspur",
    "status": "historical",
    "note": "Ridinghound, 69, 74 e 77: esposa falecida."
  },
  {
    "a": "brightaxe",
    "b": "warblade",
    "personA": "Horis Brightaxe",
    "personB": "Thrain Warblade",
    "status": "historical",
    "note": "Brightaxe, 114: viúva de Thrain."
  },
  {
    "a": "warblade",
    "b": "brightaxe",
    "personA": "Regard Warblade",
    "personB": "Signe Brightaxe",
    "status": "current",
    "note": "Warblade, 76–77: consorte nascida Brightaxe."
  },
  {
    "a": "helmstone",
    "b": "tolon",
    "personA": "Dagna Helmstone",
    "personB": "Thrain Tolon",
    "status": "historical",
    "note": "Helmstone, 77: viúva desde 1490."
  },
  {
    "a": "summerstar",
    "b": "warblade",
    "personA": "Balin Summerstar",
    "personB": "Miriel Warblade",
    "status": "current",
    "note": "Summerstar, 75–76: consorte e casamento."
  },
  {
    "a": "tolon",
    "b": "braerwinter",
    "personA": "Durn Tolon",
    "personB": "Astrid Braerwinter",
    "status": "current",
    "note": "Tolon, 75–77; Talcontin, 74: esposa."
  },
  {
    "a": "blester",
    "b": "tolon",
    "personA": "Gunhilda Blester",
    "personB": "Torvald Tolon",
    "status": "historical",
    "note": "Blester, 70 e 94: viúva."
  },
  {
    "a": "talcontin",
    "b": "braerwinter",
    "personA": "Borin Talcontin",
    "personB": "Valdis Braerwinter",
    "status": "current",
    "note": "Talcontin, 73–75: consorte e casamento."
  },
  {
    "a": "braerwinter",
    "b": "warblade",
    "personA": "Hargrim Braerwinter",
    "personB": "Kára Warblade",
    "status": "historical",
    "note": "Braerwinter, 36 e 75–76: viúvo; Kára desaparecida/presumida falecida."
  },
  {
    "a": "thunderfall",
    "b": "harefollow",
    "personA": "Orgrund Thunderfall",
    "personB": "Brynhild Harefollow",
    "status": "current",
    "note": "Thunderfall, 80–81: consorte e casamento."
  },
  {
    "a": "dauntinghorn",
    "b": "rowanmantle",
    "personA": "Alaric Dauntinghorn",
    "personB": "Elyra Rowanmantle",
    "status": "current",
    "note": "Rowanmantle, 310–312 e 425–428: genealogia e tabela matrimonial registram união em 1495 CV; Lords confirma."
  },
  {
    "a": "battlestar",
    "b": "helmstone",
    "personA": "Vaelor Battlestar",
    "personB": "Astrid Helmstone",
    "status": "historical",
    "note": "Fonte exclusiva: Lords, índice 23. Vaelor viúvo de Astrid Helmstone, falecida. História individual Battlestar indisponível; histórico de planilha, não confirmado em narrativa."
  },
  {
    "a": "belorgan",
    "b": "gyrlond",
    "personA": "Hesta Belorgan",
    "personB": "Roderick Gyrlond",
    "status": "historical",
    "note": "Belorgan, 74: viúva há doze anos."
  },
  {
    "a": "blackgate",
    "b": "rallyhorn",
    "personA": "Demetrius Blackgate",
    "personB": "Helena Rallyhorn",
    "status": "historical",
    "note": "Blackgate, 49–51: esposa morreu em combate em 1508."
  },
  {
    "a": "briarbroke",
    "b": "blackgate",
    "personA": "Ellyn Briarbroke",
    "personB": "Walder Blackgate",
    "status": "current",
    "note": "Briarbroke, 26–31: marido da Lady."
  },
  {
    "a": "crownrood",
    "b": "mareforte",
    "personA": "Harvin Crownrood",
    "personB": "Leonora Mareforte",
    "status": "disputed",
    "note": "Lords registra casamento; história atual de Crownrood não cita Leonora; falta confirmação."
  },
  {
    "a": "dawningdown",
    "b": "hiloar",
    "personA": "Kaedric Dawningdown",
    "personB": "Helena Hiloar",
    "status": "current",
    "note": "Dawningdown, 73–81: consorte nascida Hiloar."
  },
  {
    "a": "gyrlond",
    "b": "hlombur",
    "personA": "Felicia Gyrlond",
    "personB": "Hendrik Hlombur",
    "status": "current",
    "note": "Gyrlond, 75–80: consorte e casamento."
  },
  {
    "a": "hardivyper",
    "b": "mareforte",
    "personA": "Cassian Hardivyper",
    "personB": "Vespera Mareforte",
    "status": "current",
    "note": "Hardivyper, 73–81: consorte nascida Mareforte."
  },
  {
    "a": "hlombur",
    "b": "belorgan",
    "personA": "Thargrim Hlombur",
    "personB": "Maera Belorgan",
    "status": "current",
    "note": "Hlombur, 82–84: consorte e casamento."
  },
  {
    "a": "huntcrown",
    "b": "torith",
    "personA": "Darin Huntcrown",
    "personB": "Clarissa Torith",
    "status": "historical",
    "note": "Huntcrown, 95 e 101: falecida em 1515; Lords confirma viuvez."
  },
  {
    "a": "summertree",
    "b": "ambrival",
    "personA": "Zahir Summertree",
    "personB": "Samira Ambrival",
    "status": "current",
    "note": "Summertree, 66–72: consorte nascida Ambrival."
  },
  {
    "a": "valwater",
    "b": "briarbroke",
    "personA": "Cyrisse Valwater",
    "personB": "Steffan Briarbroke",
    "status": "historical",
    "note": "Valwater, 25 e 49–50: casamento e morte de Steffan; data diverge, vínculo histórico."
  },
  {
    "a": "wintersun",
    "b": "crownrood",
    "personA": "Tarvolos Wintersun",
    "personB": "Astrid Crownrood",
    "status": "current",
    "note": "Wintersun, 66–70: consorte nascida Crownrood."
  },
  {
    "a": "aunkspear",
    "b": "torchmore",
    "personA": "Dimas Aunkspear",
    "personB": "Anne Tochmore",
    "status": "disputed",
    "note": "Aunkspear, 85–86: esposa Anne Tochmore; Torchmore não a identifica. Confirmar se Tochmore corresponde à Casa Torchmore."
  },
  {
    "a": "aunkspear",
    "b": "wyrvar",
    "personA": "Deccos Aunkspear",
    "personB": "Mariza Wyvar",
    "status": "disputed",
    "note": "Aunkspear, 92: esposa Mariza Wyvar; Wyrvar não a identifica. Confirmar se Wyvar corresponde à Casa Wyrvar."
  },
  {
    "a": "aunkspear",
    "b": "dracohorn",
    "personA": "Carmilu Aunkspear",
    "personB": "Vinia Dracohorn",
    "status": "current",
    "note": "Aunkspear, 99–100: esposa."
  },
  {
    "a": "aunkspear",
    "b": "evenhand",
    "personA": "Fergus Aunkspear",
    "personB": "Semile Evenhand",
    "status": "current",
    "note": "Aunkspear, 106–107: recém-casado."
  },
  {
    "a": "farrowbrace",
    "b": "paertrover",
    "personA": "Nyra Farrowbrace",
    "personB": "Darius Paertrover",
    "status": "current",
    "note": "Farrowbrace, 58: casados."
  },
  {
    "a": "lorelei",
    "b": "stonetower",
    "personA": "Alester Lorelei",
    "personB": "Corliss Stonetower",
    "status": "current",
    "note": "Lorelei: filho de Moriel casado com Lady Corliss."
  },
  {
    "a": "stonecastle",
    "b": "monthor",
    "personA": "Romeu Stonecastle",
    "personB": "Carla Monthor",
    "status": "current",
    "note": "Stonecastle: Romeu casado com Lady Carla Monthor."
  },
  {
    "a": "braerwinter",
    "b": "blester",
    "personA": "Sigrid Braerwinter",
    "personB": "Thrain Blester",
    "status": "current",
    "note": "Braerwinter, 78: filha casada com Thrain."
  },
  {
    "a": "thunderfall",
    "b": "talcontin",
    "personA": "Freya Thunderfall",
    "personB": "Kaelar Talcontin",
    "status": "current",
    "note": "Thunderfall, 32, 84–85: Freya casada com Kaelar Talcontin."
  },
  {
    "a": "wintersun",
    "b": "indulshields",
    "personA": "Marcus II Wintersun",
    "personB": "Brígida Indulshields",
    "status": "current",
    "note": "Wintersun: herdeiro casado com Dama Brígida Indulshields."
  },
  {
    "a": "harcourt",
    "b": "mantlepard",
    "personA": "Celia Harcourt",
    "personB": "Benedict Mantlepard",
    "status": "current",
    "note": "Harcourt, 111: Celia casada com Benedict."
  },
  {
    "a": "loround",
    "b": "evenhand",
    "personA": "Timas Loround",
    "personB": "Maria Evenhand",
    "status": "historical",
    "note": "Loround, 67: casamento por amor; Timas morreu em 1518."
  },
  {
    "a": "ravenhill",
    "b": "calantar",
    "personA": "Meryn Ravenhill",
    "personB": "Silas Calantar",
    "status": "current",
    "note": "Ravenhill, 85–86: Lady Meryn casada com Silas Calantar."
  },
  {
    "a": "ravenhill",
    "b": "calantar",
    "personA": "Lyanna Ravenhill",
    "personB": "Marcos Calantar",
    "status": "current",
    "note": "Ravenhill, 72–74: esposa e marido explicitamente identificados."
  },
  {
    "a": "ravenhill",
    "b": "calantar",
    "personA": "Bram Ravenhill",
    "personB": "Elena Calantar",
    "status": "current",
    "note": "Ravenhill, 78–80: casado com Elena."
  },
  {
    "a": "harefollow",
    "b": "warblade",
    "personA": "Astrid Harefollow",
    "personB": "Grimjaw Warblade",
    "status": "current",
    "note": "Harefollow, 76: filha casada com Grimjaw Warblade."
  },
  {
    "a": "torchwinter",
    "b": "silversword",
    "personA": "Mariane Torchwinter",
    "personB": "Eduardo Silversword",
    "status": "current",
    "note": "Torchwinter, 103: esposo de Mariane e pai de Lariane."
  },
  {
    "a": "evenhand",
    "b": "phelles",
    "personA": "Virgílio Evenhand",
    "personB": "Leonor Phelles",
    "status": "historical",
    "note": "Evenhand, 53, 160 e 216: casal registrado, Virgílio assassinado em 1519 e esposa falecida."
  },
  {
    "a": "haldoneir",
    "b": "aunkspear",
    "personA": "Maelis Haldoneir",
    "personB": "Cassien Aunkspear",
    "status": "current",
    "note": "Haldoneir, 102: marido consorte originário de Aunkspear."
  },
  {
    "a": "thalthallow",
    "b": "alsevir",
    "personA": "Roderic Thalthallow",
    "personB": "Ravella Alsevir",
    "status": "current",
    "note": "Thalthallow, 94: irmão do governante casado com Lady Ravella."
  },
  {
    "a": "battlebar",
    "b": "hlombur",
    "personA": "Darrik Battlebar",
    "personB": "Brígida Hlombur",
    "status": "current",
    "note": "Battlebar, 82: Darrik casado com filha de Thargrim Hlombur."
  },
  {
    "a": "ammaeth",
    "b": "crownsilver",
    "personA": "Aldric Ammaeth",
    "personB": "Ysolde Crownsilver",
    "status": "historical",
    "note": "Ammaeth, 114: Ysolde nascida Crownsilver, viúva de Aldric."
  },
  {
    "a": "torchmore",
    "b": "aunkspear",
    "personA": "Albert Torchmore",
    "personB": "Véronique Aukenspear",
    "status": "historical",
    "note": "Torchmore, 115–119, 157: Véronique viúva de Albert; Aukenspear é variante de Aunkspear."
  },
  {
    "a": "torchmore",
    "b": "dracohorn",
    "personA": "Antoinette Torchmore",
    "personB": "Alban Dracohorn",
    "status": "historical",
    "note": "Torchmore, 140: esposa de Alban, falecida em 1520."
  },
  {
    "a": "torchmore",
    "b": "brassfinger",
    "personA": "Marilze Torchmore",
    "personB": "Derivaldo Brassfinger",
    "status": "historical",
    "note": "Torchmore, 142: esposa de Derivaldo, falecida em 1518."
  },
  {
    "a": "marliir",
    "b": "calantar",
    "personA": "Tressa Marliir",
    "personB": "Amaury Calantar",
    "status": "historical",
    "note": "Marliir, 138–140: casamento registrado no acervo; Casa Marliir extinta em 1522, vínculo institucional histórico, situação individual não confirmada."
  }
];
export const marriagePair=(a:string,b:string)=>[a,b].sort().join(':');
export function marriagesForHouse(id:string){return documentaryMarriages.filter(r=>r.a===id||r.b===id);}
/**
 * Fonte única de casamento entre Casas: este catálogo. Pactos antigos da Teia
 * (political_marriage) que não constam aqui como união atual são divergências
 * para o Narrador decidir; nunca viram aresta nem são corrigidos sozinhos.
 */
export function legacyMarriageTiesOutsideCatalog<T extends ExistingTie>(ties:readonly T[]):T[]{
 const current=new Set(documentaryMarriages.filter(r=>r.status==='current').map(r=>marriagePair(r.a,r.b)));
 return ties.filter(t=>t.tieType==='political_marriage'&&['proposed','active','suspended'].includes(t.status)&&
  !(t.source.kind==='house'&&t.target.kind==='house'&&current.has(marriagePair(t.source.id,t.target.id))));
}
type ExistingTie={source:{kind:string;id:string};target:{kind:string;id:string};tieType:string;status:string};
/** Read-only map projection. No write IDs are used. Existing formal marriages take precedence. */
export function documentaryMarriageTies(id:string,existing:readonly ExistingTie[],activeIds:ReadonlySet<string>){
 const used=new Set(existing.filter(t=>t.tieType==='political_marriage'&&t.status==='active'&&t.source.kind==='house'&&t.target.kind==='house').map(t=>marriagePair(t.source.id,t.target.id)));
 const groups=new Map<string,DocumentaryMarriage[]>();
 for(const r of marriagesForHouse(id)){
  if(r.status!=='current'||r.a===r.b||!activeIds.has(r.a)||!activeIds.has(r.b))continue;
  const key=marriagePair(r.a,r.b);if(used.has(key))continue;
  const group=groups.get(key)??[];group.push(r);groups.set(key,group);
 }
 return [...groups].map(([key,group])=>{const r=group[0]!;return {id:'documentary-marriage:'+key,source:{kind:'house' as const,id:r.a},target:{kind:'house' as const,id:r.b},tieType:'political_marriage',title:group.map(m=>m.personA+' × '+m.personB).join('; '),terms:group.map(m=>m.note).join('\\n')+'\\nRegistro documental; não representa tratado ratificado ou disposição política.',status:'active',version:0,reason:'Catálogo documental de nobreza, 1522 CV'};});
}
