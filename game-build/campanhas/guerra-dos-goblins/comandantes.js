/* A carreira dos comandantes, do nível 1 ao 20. Pedido do autor em "Progressão dos Comandantes" (31/12/2026).
   Só vale nesta campanha: o tutorial continua com os seis níveis de js/comum.js.

   NIVEIS.xp[n - 1]  experiência total para estar no nível n          NIVEIS.vagas  esquadrões por nível
   CARREIRA.comando  de quantos em quantos níveis o comando dá +1 de Ataque e +1 de Defesa
   CARREIRA.GENERAIS cada um com a classe, o caminho (nível: passo) e as duas especializações do nível 10
   CARREIRA.TALENTOS famílias escolhidas nos níveis 4, 8, 12, 16 e 19. "graus": 3 quer dizer graduação I, II e III

   leva: a ordem em que os poderes vão para a mão enquanto o jogador não mexe na lista.
   Um passo: { nome, icone, texto, mods } e, se ensina um poder de batalha, poder: 'id'; se libera uma ordem no mapa, ordem: 'id'.
   Nenhum número de regra mora só no texto: quem lê "mods" é js/batalha.js (somaMods, comando) e js/frente.js (mods).
     mods.mp = { 'muralha.sofre': -10 }  soma ao campo de um poder já conhecido
   Um poder com "regra" segue o motor geral de poderes (js/batalha.js, "Poderes por dados"). */
(function () {
  'use strict';
  const xp = []; for (let n = 1; n <= 20; n++) xp.push(30 * (n - 1) * n);
  const P = (nome, icone, texto, mods, o) => Object.assign({ nome, icone, texto, mods: mods || {} }, o), poder = (nome, icone, id, mods) => P(nome, icone, '', mods, { poder: id, tipo: 'poder' }), ordem = (nome, icone, id) => P(nome, icone, '', {}, { ordem: id, tipo: 'mapa' }), mapa = (nome, icone, texto, mods) => P(nome, icone, texto, mods, { tipo: 'mapa' }), T = (...l) => ({ tipo: 'talento', nome: 'Talento', icone: 'medalha', texto: '', mods: {}, oferta: l });
  const ESP = { tipo: 'espec', nome: 'Especialização', icone: 'estandarte', texto: '', mods: {} }, esp = (nome, icone, texto, n10, n13, n18) => ({ nome, icone, texto, passos: { 10: n10, 13: n13, 18: n18 } });

  const GENERAIS = {
    aldren: { classe: 'Guardião', leva: 'muralha avanco muralha-viva companheiro sustentar reserva brado'.split(' '), papel: 'Infantaria, defesa de posições e menos baixas.', entrada: 1, caminho: {
      2: P('Escudos de Crag', 'defesa', 'Milicianos, Lanceiros e Anões: +2 de Defesa.', { defTipo: { mil: 2, lan: 2, gua: 2 } }),
      3: poder('Guarda do Companheiro', 'escudo-magico', 'companheiro'),
      4: T('defensivo', 'infantaria', 'hospital'),
      5: P('Contra-ataque', 'contra-ataque', 'Infantaria: +20% de dano quando revida ou golpeia por oportunidade.', { revide: 20 }),
      6: mapa('Engenheiro de Campanha', 'oficina', 'Onde ele está, reparar uma obra custa 20% menos Material e a muralha se refaz mais depressa.', { reparo: 20 }),
      7: P('Formação Fechada', 'infantaria', 'Infantaria ao lado de infantaria sofre 10% menos dano físico.', { formacao: 10 }),
      8: T('fortificacoes', 'disciplina', 'vigor'),
      9: poder('Sustentar a Linha', 'muralha', 'sustentar'),
      10: ESP,
      11: P('Lança Contra Lança', 'combate', 'Infantaria: +20% de dano contra tropa montada.', { contraMontado: 20 }),
      12: T('coordenado', 'retirada', 'defensivo'),
      13: P('Escudos Entrelaçados', 'defender', 'Muro de Escudos passa a cortar 30% do dano.', { mp: { 'muralha.sofre': -10 } }),
      14: P('Defesa em Profundidade', 'castelo', 'Defendendo um lugar, a tropa sofre 15% menos dano na 1ª rodada.', { primeira: 15 }),
      15: mapa('Ordem de Retirada', 'retirada', 'Quem recua da batalha perde 15% menos gente.', { retirada: 15 }),
      16: T('hospital', 'fortificacoes', 'veterano'),
      17: P('Última Fileira', 'vida', 'Uma vez por batalha, um esquadrão de infantaria que cairia fica com um sobrevivente de pé.', { ultima: 1 }),
      18: P('Veteranos de Crag', 'medalha', 'Infantaria: +1 de Defesa e mais 10% de dano quando revida.', { defGrupo: { inf: 1 }, revide: 10 }),
      19: T('infantaria', 'comando', 'defensivo'),
      20: poder('A Muralha Viva', 'castelo', 'muralha-viva') },
      espec: {
        bastiao: esp('Bastião de Crag', 'castelo', 'Muralhas, portões e quem fica atrás deles.', mapa('Bastião de Crag', 'castelo', 'Com ele dentro, a muralha cercada sofre 10% menos dano por dia.', { muroDia: 10 }), P('Bastião: guarda dobrada', 'muralha', 'Muro de Escudos protege mais um aliado vizinho.', { mp: { 'muralha.max': 1 } }), P('Bastião: pedra sobre pedra', 'defesa', 'Defendendo um lugar, 5% menos dano físico.', { dentroRed: 5 })),
        marechal: esp('Marechal de Infantaria', 'infantaria', 'A linha que avança junta.', P('Marechal de Infantaria', 'infantaria', 'Infantaria ao lado de outro aliado: +10% de dano.', { ombro: 10 }), P('Marechal: muro que morde', 'contra-ataque', 'Infantaria: mais 10% de dano quando revida.', { revide: 10 }), P('Marechal: passo certo', 'ataque', 'Infantaria: +1 de Ataque.', { atqGrupo: { inf: 1 } })) } },

    helena: { classe: 'Estrategista', leva: 'avanco municao brado reserva chuva socorro'.split(' '), papel: 'Logística, equipamento e planejamento.', entrada: 1, caminho: {
      2: mapa('Intendência', 'suprimentos', 'O exército dela gasta 10% menos comida.', { consumo: 10 }),
      3: poder('Munição de Reserva', 'municao', 'municao'),
      4: T('intendente', 'ofensivo', 'hospital'),
      5: mapa('Boticário de Campanha', 'hospital', '+10% de feridos recuperados.', { enfermaria: 10 }),
      6: mapa('Contratos de Arabel', 'ouro', 'Onde ela está, cada recruta custa 10% menos Ouro.', { recrutaOuro: 10 }),
      7: mapa('Soldo em Dia', 'moral', 'A moral do exército dela cai 25% menos nas derrotas e na fome.', { moralCampo: 25 }),
      8: T('vigor', 'intendente', 'materiais'),
      9: mapa('Carroças Protegidas', 'logistica', 'Uma retirada cansa o exército dela 25% menos.', { recuoFolego: 25 }),
      10: ESP,
      11: mapa('Reserva Estratégica', 'suprimentos', '+4 dias de provisões. Não cria comida.', { provisoes: 4 }),
      12: T('arqueiros', 'intendente', 'flexivel'),
      13: P('Arsenais de Marliir', 'forja', 'Infantaria e atiradores: +1 de Ataque.', { atqGrupo: { inf: 1, tiro: 1 } }),
      14: mapa('Negociação de Guerra', 'diplomacia', 'Onde ela está, tropa de ofício (tudo que não é miliciano nem lanceiro) custa mais 10% a menos.', { oficioOuro: 10 }),
      15: P('Planejamento Antecipado', 'mapa', 'Antes da batalha, a tropa pode ser posta também na terceira coluna.', { colunas: 1 }),
      16: T('hospital', 'comando', 'materiais'),
      17: ordem('Rede de Abastecimento', 'suprimentos', 'comboio'),
      18: mapa('Economia de Guerra', 'ouro', '+15% de saque nas vitórias.', { saque: 15 }),
      19: T('intendente', 'ofensivo', 'flexivel'),
      20: ordem('Nenhum Homem Sem Pão', 'calice', 'pao') },
      espec: {
        suprimentos: esp('Mestra dos Suprimentos', 'suprimentos', 'Pão que chega, conta que fecha.', mapa('Mestra dos Suprimentos', 'comida', 'O exército dela gasta mais 5% a menos de comida.', { consumo: 5 }), mapa('Suprimentos: preço de amigo', 'ouro', 'Onde ela está, recrutas custam mais 5% a menos.', { recrutaOuro: 5 }), mapa('Suprimentos: roda nova', 'logistica', 'Os comboios dela ficam prontos 20% mais cedo.', { ordemRapida: 20 })),
        guerra: esp('Estrategista de Guerra', 'mapa', 'A batalha se ganha na véspera.', P('Estrategista de Guerra', 'iniciativa', '+1 de iniciativa na 1ª rodada.', { inic1: 1 }), P('Estratégia: aljava cheia', 'arqueiros', 'Atiradores: mais +1 de Ataque.', { atqGrupo: { tiro: 1 } }), P('Estratégia: plano B', 'municao', 'Munição de Reserva custa 1 de Vigor a menos e o tiro fere mais 10%.', { mp: { 'municao.vigor': -1, 'municao.causa': 10 } })) } },

    ulisses: { classe: 'Patrulheiro', leva: 'presa cacada chuva fosso incendiaria paralisante emboscada'.split(' '), papel: 'Exploração, arqueiros, emboscadas e monstros.', entrada: 1, caminho: {
      2: P('Olho de Caça', 'objetivo', 'Presa Marcada custa 1 de Vigor a menos.', { mp: { 'presa.vigor': -1 } }),
      3: P('Estacas Fundas', 'flanquear', 'Estacas Ocultas: +20% de dano.', { mp: { 'fosso.pct': 20 } }),
      4: T('arqueiros', 'batedor', 'armadilhas'),
      5: mapa('Olhos de Blip', 'espiar', 'Avista colunas mais um passo longe.', { batedor: 1 }),
      6: poder('Chuva de Flechas', 'municao', 'chuva'),
      7: poder('Flechas Incendiárias', 'bola-de-fogo', 'incendiaria'),
      8: T('arqueiros', 'voadores', 'vigor'),
      9: P('Caçador de Gigantes', 'chefe', '+15% de dano físico contra ogros, trolls e gigantes.', { contraGrande: 15 }),
      10: ESP,
      11: poder('Névoa da Manhã', 'espiar', 'emboscada'),
      12: T('armadilhas', 'gigantes', 'flexivel'),
      13: mapa('Passagem Secreta', 'bussola', 'Trilhas custam mais 10% a menos.', { trilha: 10 }),
      14: poder('Flecha Paralisante', 'gelo', 'paralisante'),
      15: P('Caçador de Dragões', 'demonio', 'Atiradores: +15% de dano contra dragões.', { tiroDragao: 15 }),
      16: T('coordenado', 'batedor', 'veterano'),
      17: mapa('Desbravadores', 'bota', 'Missões que param o exército dele levam 1 dia a menos.', { missao: 1 }),
      18: P('Tiro Perfeito', 'alcance', 'Contra a Presa Marcada, atiradores ignoram 2 de Defesa.', { mp: { 'presa.fura': 2 } }),
      19: T('arqueiros', 'armadilhas', 'voadores'),
      20: poder('A Grande Caçada', 'objetivo', 'cacada') },
      espec: {
        monstros: esp('Caçador de Monstros', 'chefe', 'Quanto maior, mais fácil de acertar.', P('Caçador de Monstros', 'chefe', '+10% de dano físico contra gigantes e voadores.', { contraGrande: 10, contraVoa: 10 }), P('Monstros: nem os reis', 'gelo', 'Flecha Paralisante segura também os chefes e tira mais 1 casa.', { mp: { 'paralisante.vel': -1 } }), P('Monstros: ponto fraco', 'alcance', 'Contra a Presa Marcada, atiradores ignoram mais 1 de Defesa.', { mp: { 'presa.fura': 1 } })),
        emboscadas: esp('Mestre das Emboscadas', 'flanquear', 'O campo de batalha é escolhido por ele.', P('Mestre das Emboscadas', 'flanquear', 'Estacas Ocultas: mais 10% de dano.', { mp: { 'fosso.pct': 10 } }), P('Emboscadas: névoa barata', 'espiar', 'Névoa da Manhã custa 2 de Vigor a menos.', { mp: { 'emboscada.vigor': -2 } }), P('Emboscadas: céu escuro', 'municao', 'Chuva de Flechas alcança mais 1 alvo.', { mp: { 'chuva.alvos': 1 } })) } },

    corvin: { classe: 'Cavaleiro', leva: 'avanco lanca-dracohorn chifre reunir reagrupar brado presa'.split(' '), papel: 'Cavalaria, velocidade, carga e perseguição.', entrada: 4, caminho: {
      2: P('Sela Curta', 'bota', 'Tropa montada: +1 de velocidade.', { velGrupo: { mont: 1 } }),
      3: P('Carga Coordenada', 'avancar', 'Ordem de Avanço: +15% de dano.', { avancoDano: 15 }),
      4: T('cavalaria', 'ofensivo', 'vigor'),
      5: P('Romper a Linha', 'escudo-quebrado', 'A carga que acerta tira 1 de Defesa do alvo até o fim da rodada.', { rompe: 1 }),
      6: mapa('Cavalaria de Reserva', 'estabulo', 'Depois de uma vitória, o exército dele recupera 8 de fadiga.', { folegoVitoria: 8 }),
      7: P('Lança de Família', 'carga', 'Lança Dracohorn: mais 15% de dano.', { mp: { 'lanca-dracohorn.causa': 15 } }),
      8: T('cavalaria', 'inspiracao', 'retirada'),
      9: P('Primeiro a Chegar', 'iniciativa', 'Tropa montada: +2 de iniciativa na 1ª rodada.', { inic1Grupo: { mont: 2 } }),
      10: ESP,
      11: P('Investida de Flanco', 'flanquear', 'Carga em alvo encostado em outro aliado: +20% de dano.', { flanco: 20 }),
      12: T('coordenado', 'defensivo', 'flexivel'),
      13: poder('Reagrupar', 'retirada', 'reagrupar'),
      14: P('Cavaleiros de Dhedluk', 'cavaleiro', 'Tropa montada: +1 de Defesa. +1 de moral de combate.', { defGrupo: { mont: 1 }, moral: 1 }),
      15: mapa('Perseguição', 'cavalaria', 'Depois de vencer uma coluna, a próxima daquela frente demora mais 4 dias.', { perseguicao: 4 }),
      16: T('cavalaria', 'veterano', 'vigor'),
      17: P('Carga Implacável', 'carga', 'A carga ignora 2 de Defesa. Lanças continuam a barrar.', { cargaFura: 2 }),
      18: poder('Toque de Reunir', 'som-ligado', 'reunir'),
      19: T('cavalaria', 'comando', 'ofensivo'),
      20: poder('O Chifre do Dragão', 'som-ligado', 'chifre') },
      espec: {
        lanceiro: esp('Lanceiro do Dragão', 'carga', 'Um golpe só, bem dado.', P('Lanceiro do Dragão', 'carga', '+10% de dano de carga.', { carga: 10 }), P('Lanceiro: sela solta', 'bota', 'Reagrupar dá mais 1 casa de movimento.', { mp: { 'reagrupar.vel': 1 } }), P('Lanceiro: ponta de aço', 'alcance', 'A carga ignora mais 1 de Defesa.', { cargaFura: 1 })),
        montado: esp('Marechal Montado', 'cavalaria', 'Chegar antes, sair inteiro.', mapa('Marechal Montado', 'bussola', 'Estradas custam mais 10% a menos.', { estrada: 10 }), P('Marechal: rédea curta', 'retirada', 'Reagrupar custa 2 de Vigor a menos.', { mp: { 'reagrupar.vigor': -2 } }), P('Marechal: sem medo', 'moral', 'Toque de Reunir dá mais 1 de moral.', { mp: { 'reunir.moral': 1 } })) } },

    myrmeen: { classe: 'Comandante Real', leva: 'brado reserva estandarte muralha chuva socorro'.split(' '), papel: 'Milícias, liderança, resistência e recuperação.', entrada: 7, caminho: {
      2: P('Brado de Coragem', 'moral', 'O brado dela custa 1 de Vigor a menos.', { mp: { 'brado.vigor': -1 } }),
      3: P('Porta a Porta', 'defesa', 'Milicianos: mais +1 de Defesa.', { defTipo: { mil: 1 } }),
      4: T('inspiracao', 'hospital', 'infantaria'),
      5: P('Reunir Sobreviventes', 'ressurreicao', 'De Pé, os que Podem recupera mais 15% das baixas.', { mp: { 'reserva.pct': 15 } }),
      6: mapa('Resistência Popular', 'recrutas', 'Onde ela está, chegam 15% mais Milicianos em cada leva.', { milicianos: 15 }),
      7: P('Estandarte da Coroa', 'estandarte', 'O medo pesa 1 ponto a menos na moral da tropa.', { medo: 1 }),
      8: T('disciplina', 'fortificacoes', 'vigor'),
      9: P('Rua por Rua', 'vila', 'Defendendo um lugar, infantaria: +1 de Defesa.', { dentroDef: { inf: 1 } }),
      10: ESP,
      11: P('Milícia Veterana', 'infantaria', 'Milicianos: +1 de Ataque e +1 de iniciativa.', { atqTipo: { mil: 1 }, inicTipo: { mil: 1 } }),
      12: T('hospital', 'inspiracao', 'coordenado'),
      13: mapa('Confiança do Povo', 'influencia', 'A moral do exército dela nunca fica abaixo de 35.', { pisoMoral: 35 }),
      14: mapa('Proteção aos Feridos', 'hospital', '+10% de feridos recuperados.', { enfermaria: 10 }),
      15: P('A Cidade Resiste', 'muralha', 'Defendendo um lugar, toda a tropa: +1 de Defesa.', { dentroDef: { todos: 1 } }),
      16: T('retirada', 'veterano', 'fortificacoes'),
      17: mapa('Nenhum Homem Abandonado', 'retirada', 'Quem recua da batalha perde 15% menos gente.', { retirada: 15 }),
      18: mapa('Legitimidade Real', 'coroa', 'As casas que atendem ao chamado mandam 5% mais tropa.', { casasTropa: 5 }),
      19: T('comando', 'hospital', 'inspiracao'),
      20: poder('O Estandarte de Arabel', 'estandarte', 'estandarte') },
      espec: {
        protetora: esp('Protetora de Arabel', 'portao', 'Primeiro as pessoas, depois as pedras.', P('Protetora de Arabel', 'portao', 'Defendendo um lugar, 10% menos dano físico.', { dentroRed: 10 }), P('Protetora: mais mãos', 'ressurreicao', 'De Pé, os que Podem recupera mais 10% das baixas.', { mp: { 'reserva.pct': 10 } }), mapa('Protetora: camas limpas', 'hospital', '+5% de feridos recuperados.', { enfermaria: 5 })),
        coroa: esp('General da Coroa', 'coroa', 'A voz do rei quando o rei está longe.', P('General da Coroa', 'moral', '+1 de moral de combate.', { moral: 1 }), P('Coroa: voz dobrada', 'som-ligado', 'O brado dela dá +2 de moral.', { mp: { 'brado.moral': 1 } }), mapa('Coroa: selo real', 'coroa', 'As casas que atendem ao chamado mandam mais 5% de tropa.', { casasTropa: 5 })) } },

    elminster: { classe: 'Arquimago', leva: 'lanca estrela veu escolhido tempestade-arcana relampago misseis elemental lentidao mystra dupla tempestade-gelo nevoa porta-dimensional dissipar socorro'.split(' '), papel: 'Magia, proteção e controle do campo.', entrada: 8, caminho: {
      2: poder('Mísseis Mágicos', 'magia', 'misseis'),
      3: poder('Fumaça e Espelhos', 'atordoado', 'nevoa'),
      4: T('magia', 'vigor', 'arcana'),
      5: poder('Bola de Fogo', 'bola-de-fogo', 'estrela'),
      6: poder('Dissipar Magia', 'cancelar', 'dissipar'),
      7: poder('Lentidão', 'esperar', 'lentidao'),
      8: T('magia', 'arcana', 'vigor'),
      9: poder('Invocar Elemental', 'erguer-mortos', 'elemental'),
      10: ESP,
      11: poder('Tempestade de Gelo', 'gelo', 'tempestade-gelo'),
      12: T('magia', 'flexivel', 'arcana'),
      13: poder('Porta Dimensional', 'portal', 'porta-dimensional'),
      14: poder('Relâmpago em Cadeia', 'energia', 'relampago'),
      15: poder('Barreira de Mystra', 'escudo-magico', 'mystra'),
      16: T('magia', 'vigor', 'veterano'),
      17: poder('Conjuração Dupla', 'grimorio', 'dupla'),
      18: poder('Tempestade Arcana', 'tempestade', 'tempestade-arcana'),
      19: T('magia', 'arcana', 'vigor'),
      20: poder('O Escolhido de Mystra', 'meteoro', 'escolhido') },
      espec: {
        trama: esp('Mestre da Trama', 'escudo-magico', 'Proteger dá mais trabalho e menos aplauso.', P('Mestre da Trama', 'escudo-magico', 'Barreira da Trama protege também um aliado vizinho.', { mp: { 'veu.max': 1 } }), P('Trama: passo curto', 'portal', 'Porta Dimensional custa 2 de Vigor a menos.', { mp: { 'porta-dimensional.vigor': -2 } }), P('Trama: véu demorado', 'luz-sagrada', 'Barreira de Mystra dura mais uma rodada.', { mp: { 'mystra.r': 1 } })),
        batalha: esp('Mago de Batalha', 'bola-de-fogo', 'Sem chapéu, sem cachimbo e sem paciência.', P('Mago de Batalha', 'magia', '+10% de dano das magias.', { magia: 10 }), P('Batalha: fogo largo', 'bola-de-fogo', 'Bola de Fogo: mais 10% de dano.', { mp: { 'estrela.pct': 10 } }), P('Batalha: mão rápida', 'tempestade', 'Tempestade Arcana custa 2 de Vigor a menos.', { mp: { 'tempestade-arcana.vigor': -2 } })) } }
  };

  /* { nome, icone, texto (de um grau), de: quem pode, graus, mods (de um grau) } */
  const t = (nome, icone, texto, de, graus, mods, o) => Object.assign({ nome, icone, texto, de, graus, mods }, o), TODOS = Object.keys(GENERAIS);
  const TALENTOS = {
    ofensivo: t('Treinamento Ofensivo', 'ataque', '+1 de Ataque para o exército.', TODOS, 3, { atq: 1 }),
    defensivo: t('Treinamento Defensivo', 'defesa', '+1 de Defesa para o exército.', TODOS, 3, { def: 1 }),
    comando: t('Comando Tático', 'iniciativa', '+1 de iniciativa na 1ª rodada.', ['aldren', 'corvin', 'myrmeen', 'helena'], 3, { inic1: 1 }),
    vigor: t('Reserva de Vigor', 'energia', '+5 de Vigor.', TODOS, 3, { vigorMax: 5 }),
    hospital: t('Hospital de Campanha', 'hospital', '+5% de feridos recuperados.', TODOS, 3, { enfermaria: 5 }),
    infantaria: t('Especialista em Infantaria', 'infantaria', 'Infantaria: +1 de Ataque.', ['aldren', 'myrmeen'], 3, { atqGrupo: { inf: 1 } }),
    cavalaria: t('Especialista em Cavalaria', 'cavalaria', '+5% de dano de carga.', ['corvin'], 3, { carga: 5 }),
    arqueiros: t('Especialista em Arqueiros', 'arqueiros', 'Tiros de flecha e virote: +5% de dano.', ['ulisses', 'helena'], 3, { tiro: 5 }),
    magia: t('Especialista em Magia', 'magos', '+5% de dano das magias e dos magos.', ['elminster'], 3, { magia: 5, mago: 5 }),
    cercos: t('Mestre de Cercos', 'cerco', '+5% de dano ao atacar um lugar do inimigo.', ['aldren', 'helena'], 3, { assalto: 5 }),
    fortificacoes: t('Mestre de Fortificações', 'castelo', 'Com ele dentro, a muralha cercada sofre 5% menos dano por dia.', ['aldren', 'myrmeen'], 3, { muroDia: 5 }),
    armadilhas: t('Mestre das Armadilhas', 'flanquear', 'Estacas Ocultas: +10% de dano.', ['ulisses'], 3, { mp: { 'fosso.pct': 10 } }),
    intendente: t('Intendente', 'suprimentos', 'O exército gasta 5% menos comida.', ['helena'], 3, { consumo: 5 }),
    batedor: t('Batedor Veterano', 'espiar', 'Avista colunas mais um passo longe.', ['ulisses'], 3, { batedor: 1 }),
    marcha: t('Marcha Forçada', 'bota', '', ['corvin', 'ulisses'], 1, {}, { ordem: 'marcha-forcada' }),
    materiais: t('Recuperação de Materiais', 'materiais', 'Cada vitória deixa um pouco de Material: 1 para cada 10 de Ouro do saque.', ['helena', 'aldren'], 1, { saqueMaterial: 1 }),
    inspiracao: t('Inspiração', 'moral', '+1 de moral de combate.', ['myrmeen', 'corvin'], 3, { moral: 1 }),
    intimidacao: t('Intimidação', 'mascara-demonio', 'O inimigo luta com 1 de moral a menos. Chefes não se importam.', ['aldren', 'corvin'], 1, { intimida: 1 }),
    voadores: t('Caçador de Voadores', 'voar', '+10% de dano físico contra voadores.', ['ulisses'], 1, { contraVoa: 10 }),
    gigantes: t('Caçador de Gigantes', 'chefe', '+10% de dano físico contra ogros, trolls e gigantes.', ['ulisses'], 1, { contraGrande: 10 }),
    ferro: t('Ferro Frio', 'ferro', '', ['aldren', 'ulisses', 'elminster'], 1, {}, { ordem: 'ferro-frio' }),
    disciplina: t('Disciplina de Combate', 'defender', 'Com moral baixa, a tropa hesita metade das vezes.', ['aldren', 'myrmeen'], 1, { disciplina: 50 }),
    veterano: t('Veterano de Guerra', 'medalha', 'O medo pesa 1 ponto a menos na moral da tropa.', TODOS, 1, { medo: 1 }),
    estudioso: t('Estudioso', 'biblioteca', '+10% de experiência.', TODOS, 1, { xp: 10 }),
    retirada: t('Mestre da Retirada', 'retirada', 'Quem recua da batalha perde 10% menos gente.', ['aldren', 'corvin', 'myrmeen'], 1, { retirada: 10 }),
    flexivel: t('Formação Flexível', 'velocidade', 'Na 1ª rodada, toda a tropa anda 1 casa a mais.', TODOS, 1, { vel1: 1 }),
    socorrista: t('Socorrista', 'cura', '', ['myrmeen', 'helena', 'elminster'], 1, {}, { poder: 'socorro' }),
    oficiais: t('Oficiais Experientes', 'general', 'A moral do exército cai 25% menos nas derrotas e na fome.', TODOS, 1, { moralCampo: 25 }),
    coordenado: t('Combate Coordenado', 'combate', '+10% de dano físico em alvo encostado em outro aliado.', ['aldren', 'corvin', 'ulisses', 'myrmeen'], 1, { coordenado: 10 }),
    arcana: t('Resistência Arcana', 'escudo-magico', 'A tropa sofre 5% menos dano de magia.', ['elminster'], 3, { magiaRed: 5 })
  };

  /* Ordens no mapa. "espera" em dias */
  const ORDENS = {
    comboio: { nome: 'Rede de Abastecimento', icone: 'suprimentos', texto: 'Um comboio alcança um exército nosso que não esteja cercado e enche as provisões dele.', custo: { comida: 60, ouro: 20 }, espera: 6, alvo: 'exercito' },
    pao: { nome: 'Nenhum Homem Sem Pão', icone: 'calice', texto: 'Enche as provisões de todos os exércitos livres e põe 5 unidades de reserva nos cercos com acesso por estrada aliada.', custo: { comida: 150, ouro: 40 }, espera: 15 },
    'marcha-forcada': { nome: 'Marcha Forçada', icone: 'bota', texto: 'Por 3 dias, o exército anda 1 ponto a mais por dia e ganha 10 de fadiga por dia.', custo: {}, espera: 10 },
    'ferro-frio': { nome: 'Ferro Frio', icone: 'ferro', texto: 'Na próxima batalha, a tropa dele leva ferro frio contra as criaturas de sombra. Só em lugar nosso.', custo: { material: 25 }, espera: 0 }
  };

  /* Poderes por dados. alvo: aliado, inimigo, casa ou nenhum. so: filtra o alvo (inf, mont, tiro)
     tipo dano: base + nivel x nível, com magia (Flagelos sofrem metade) ou não. forma: um, area (3 por 3), chuva (até "alvos" próximos), cadeia (100%, 70%, 50%)
     tipo efeito: em alvo, juntos (o alvo e até "max" vizinhos), area ou todos; sofre e causa em %, vel, inic, def, moral, r (rodadas), gasta (some no golpe) */
  const PODERES = {
    muralha: { vigor: 5, alvo: 'aliado', nome: 'Muro de Escudos', texto: 'Um aliado e até {max} vizinhos sofrem {sofre}% menos dano físico por {r} rodadas.', regra: { tipo: 'efeito', em: 'juntos', max: 2, sofre: -20, tipoDano: 'fisico', r: 2 } },
    brado: { vigor: 5, alvo: 'nenhum', nome: 'Pelo Trono do Dragão', texto: 'Todos os aliados ganham +{moral} de moral de combate por {r} rodadas.', regra: { tipo: 'brado', moral: 1, r: 2 } },
    reserva: { vigor: 7, alvo: 'aliado', usos: 1, nome: 'De Pé, os que Podem', texto: 'Recupera {pct}% do que um esquadrão ainda de pé perdeu. {usos}', regra: { tipo: 'cura', pct: 40 } },
    presa: { vigor: 5, alvo: 'inimigo', nome: 'Presa Marcada', texto: 'O alvo sofre +{sofre}% de dano de atiradores e +10% dos outros por {r} rodadas.', regra: { tipo: 'efeito', em: 'alvo', sofre: 25, outros: 10, tipoDano: 'tiro', fura: 0, r: 2 } },
    fosso: { vigor: 5, alvo: 'casa', nome: 'Estacas Ocultas', texto: 'Arma até 3 estacas em linha, de pé ou deitada. Onde não couber, a estaca vai para a casa vizinha. As antigas continuam no campo. O inimigo que pisar sofre {dano} de dano e para ali. Quem voa passa por cima.', regra: { tipo: 'armadilha', base: 40, nivel: 11, pct: 0 } },
    chuva: { vigor: 6, alvo: 'inimigo', nome: 'Chuva de Flechas', texto: 'Causa {dano} de dano a até {alvos} inimigos próximos.', regra: { tipo: 'dano', forma: 'chuva', alvos: 3, base: 25, nivel: 8, pct: 0 } },
    emboscada: { vigor: 6 },
    lanca: { visual: 'arcano', vigor: 5, alvo: 'inimigo', nome: 'Lança do Dragão', texto: 'Causa {dano} de dano arcano a um alvo.', regra: { tipo: 'dano', forma: 'um', magia: true, base: 45, nivel: 14, pct: 0 } },
    nevoa: { vigor: 4, alvo: 'inimigo', nome: 'Fumaça e Espelhos', texto: 'Os tiros do alvo ferem {causa}% menos por {r} rodadas, e ele perde 1 casa de movimento.', regra: { tipo: 'efeito', em: 'alvo', causa: -35, tipoGolpe: 'tiro', vel: -1, r: 2 } },
    veu: { vigor: 5, alvo: 'aliado', nome: 'Barreira da Trama', texto: 'Um aliado{vizinho} sofre {sofre}% menos dano por {r} rodadas. Contra magia, o dobro.', regra: { tipo: 'efeito', em: 'juntos', max: 0, sofre: -25, magiaDobra: true, r: 2 } },
    estrela: { icone: 'bola-de-fogo', visual: 'fogo', vigor: 7, alvo: 'casa', usos: 0, nome: 'Bola de Fogo', texto: 'Causa {dano} de dano arcano na casa escolhida e nas oito em volta{amigo}.', regra: { tipo: 'dano', forma: 'area', magia: true, amigo: 1, base: 35, nivel: 10, pct: 0 } },

    companheiro: { icone: 'escudo-magico', vigor: 4, alvo: 'aliado', nome: 'Guarda do Companheiro', texto: 'Um aliado encostado em infantaria sofre {sofre}% menos dano até o fim da próxima rodada.', regra: { tipo: 'efeito', em: 'alvo', perto: 'inf', sofre: -25, r: 2 } },
    sustentar: { icone: 'muralha', vigor: 5, alvo: 'aliado', nome: 'Sustentar a Linha', texto: 'Um aliado ganha +{def} de Defesa e não sente medo por {r} rodadas.', regra: { tipo: 'efeito', em: 'alvo', def: 3, firme: true, limpa: 'medo', r: 2 } },
    'muralha-viva': { icone: 'castelo', vigor: 18, alvo: 'nenhum', usos: 1, nome: 'A Muralha Viva', texto: 'Toda a infantaria sofre {sofre}% menos dano físico e não sente medo por {r} rodadas. 1 vez por batalha.', regra: { tipo: 'efeito', em: 'todos', so: 'inf', sofre: -30, tipoDano: 'fisico', firme: true, limpa: 'medo', r: 2 } },
    municao: { icone: 'municao', vigor: 4, alvo: 'aliado', nome: 'Munição de Reserva', texto: 'O próximo tiro de um aliado fere +{causa}%.', regra: { tipo: 'efeito', em: 'alvo', so: 'tiro', causa: 25, tipoGolpe: 'tiro', gasta: true, r: 3 } },
    incendiaria: { icone: 'bola-de-fogo', vigor: 5, alvo: 'aliado', nome: 'Flechas Incendiárias', texto: 'O próximo tiro de um aliado fere +{causa}% e o alvo queima: {queima} de dano na rodada seguinte.', regra: { tipo: 'efeito', em: 'alvo', so: 'tiro', causa: 15, tipoGolpe: 'tiro', gasta: true, queima: { base: 20, nivel: 5 }, r: 3 } },
    paralisante: { icone: 'gelo', vigor: 5, alvo: 'inimigo', nome: 'Flecha Paralisante', texto: 'O alvo perde {vel} casas de movimento por {r} rodada. Sempre sobra 1.', regra: { tipo: 'efeito', em: 'alvo', vel: -3, r: 2 } },
    cacada: { icone: 'objetivo', vigor: 18, alvo: 'inimigo', usos: 1, nome: 'A Grande Caçada', texto: 'O alvo e até 2 inimigos próximos: atiradores ferem +{sofre}% neles por {r} rodadas. 1 vez por batalha.', regra: { tipo: 'efeito', em: 'proximos', max: 2, sofre: 35, tipoDano: 'tiro', r: 3 } },
    'lanca-dracohorn': { icone: 'carga', vigor: 5, alvo: 'aliado', nome: 'Lança Dracohorn', texto: 'O próximo golpe de um esquadrão montado fere +{causa}%.', regra: { tipo: 'efeito', em: 'alvo', so: 'mont', causa: 25, gasta: true, r: 2 } },
    reagrupar: { icone: 'retirada', vigor: 6, alvo: 'aliado', nome: 'Reagrupar', texto: 'Um esquadrão montado ganha {vel} de movimento e sofre metade do dano de oportunidade por {r} rodadas.', regra: { tipo: 'efeito', em: 'alvo', so: 'mont', vel: 1, op: 50, r: 2 } },
    reunir: { icone: 'som-ligado', vigor: 5, alvo: 'nenhum', usos: 1, nome: 'Toque de Reunir', texto: 'Tropa montada: +{moral} de moral por {r} rodadas, e o medo passa. 1 vez por batalha.', regra: { tipo: 'efeito', em: 'todos', so: 'mont', moral: 1, limpa: 'medo', r: 2 } },
    chifre: { icone: 'som-ligado', vigor: 18, alvo: 'nenhum', usos: 1, nome: 'O Chifre do Dragão', texto: 'Tropa montada: +{vel} casa de movimento e +{causa}% de dano nesta rodada e na próxima. 1 vez por batalha.', regra: { tipo: 'efeito', em: 'todos', so: 'mont', vel: 1, causa: 25, r: 2 } },
    socorro: { icone: 'cura', vigor: 5, alvo: 'aliado', usos: 1, nome: 'Socorrista', texto: 'Recupera {pct}% do que um esquadrão ainda de pé perdeu. {usos}', regra: { tipo: 'cura', pct: 20 } },
    estandarte: { icone: 'estandarte', vigor: 18, alvo: 'nenhum', usos: 1, nome: 'O Estandarte de Arabel', texto: 'Todos os aliados: o medo passa, +{moral} de moral por {r} rodadas e {pct}% das perdas de cada esquadrão voltam. 1 vez por batalha.', regra: { tipo: 'brado', moral: 2, r: 2, limpa: 'medo', pct: 15 } },
    misseis: { icone: 'magia', vigor: 3, alvo: 'inimigo', nome: 'Mísseis Mágicos', texto: 'Causa {dano} de dano arcano a um alvo.', regra: { tipo: 'dano', forma: 'um', magia: true, base: 25, nivel: 9, pct: 0 } },
    dissipar: { icone: 'cancelar', vigor: 5, alvo: 'aliado', nome: 'Dissipar Magia', texto: 'Tira de um aliado o medo, o ácido e qualquer efeito do inimigo.', regra: { tipo: 'limpa' } },
    lentidao: { icone: 'esperar', vigor: 5, alvo: 'inimigo', nome: 'Lentidão', texto: 'O alvo perde {vel} casas de movimento e 2 de iniciativa por {r} rodadas. Sempre sobra 1 casa.', regra: { tipo: 'efeito', em: 'alvo', vel: -2, inic: -2, r: 2 } },
    elemental: { icone: 'erguer-mortos', vigor: 9, alvo: 'casa', usos: 1, nome: 'Invocar Elemental', texto: 'Um elemental de pedra com {pv} PV luta ao seu lado por {r} rodadas. Escolha uma casa livre nas suas três colunas. 1 vez por batalha.', regra: { tipo: 'invoca', unidade: 'elm', base: 60, nivel: 16, r: 3 } },
    'tempestade-gelo': { icone: 'gelo', vigor: 8, alvo: 'casa', nome: 'Tempestade de Gelo', texto: 'Causa {dano} de dano arcano em 3 por 3 casas, e quem for atingido perde 2 casas de movimento por 2 rodadas{amigo}.', regra: { tipo: 'dano', forma: 'area', magia: true, amigo: 1, base: 30, nivel: 9, pct: 0, deixa: { vel: -2, r: 2 } } },
    'porta-dimensional': { icone: 'portal', vigor: 7, alvo: 'casa', nome: 'Porta Dimensional', texto: 'O esquadrão da vez aparece em uma casa livre a até {casas} de distância, sem ataque de oportunidade. Ele ainda age.', regra: { tipo: 'porta', casas: 4 } },
    relampago: { icone: 'energia', vigor: 8, alvo: 'inimigo', nome: 'Relâmpago em Cadeia', texto: 'Causa {dano} de dano arcano ao alvo, 70% ao segundo inimigo próximo e 50% ao terceiro.', regra: { tipo: 'dano', forma: 'cadeia', magia: true, alvos: 3, base: 45, nivel: 11, pct: 0 } },
    mystra: { icone: 'escudo-magico', vigor: 9, alvo: 'aliado', nome: 'Barreira de Mystra', texto: 'Um aliado e todos os vizinhos sofrem {sofre}% menos dano por {r} rodadas. Contra magia, o dobro.', regra: { tipo: 'efeito', em: 'juntos', max: 8, sofre: -20, magiaDobra: true, r: 2 } },
    dupla: { icone: 'grimorio', vigor: 6, alvo: 'nenhum', usos: 1, nome: 'Conjuração Dupla', texto: 'Nesta rodada, você pode usar dois poderes, cada um pelo seu custo. 1 vez por batalha.', regra: { tipo: 'dupla' } },
    'tempestade-arcana': { icone: 'tempestade', vigor: 12, alvo: 'casa', nome: 'Tempestade Arcana', texto: 'Causa {dano} de dano arcano em 3 por 3 casas. Só fere inimigos.', regra: { tipo: 'dano', forma: 'area', magia: true, amigo: 0, base: 45, nivel: 11, pct: 0 } },
    escolhido: { icone: 'meteoro', vigor: 20, alvo: 'nenhum', usos: 1, nome: 'O Escolhido de Mystra', texto: 'Por {r} rodadas, as magias ferem +{magia}% e custam {desconto}% menos Vigor. 1 vez por batalha.', regra: { tipo: 'trama', magia: 30, desconto: 25, r: 2 } }
  };

  /* Melhorias da progressão antiga (seis níveis). Quem já escolheu fica com elas. "passo": some quando a carreira nova dá a mesma coisa */
  const LEGADO = { a1a: 2, h2a: 5, v1a: 2, v2a: 3, v3b: 7, y1a: 3, a4b: 0 };
  /* O que as melhorias antigas somavam aos poderes, na língua nova */
  const LEGADO_MODS = { muralha: { 'muralha.sofre': -7 }, usosReserva: { 'reserva.usos': 1 }, alvosChuva: { 'chuva.alvos': 1 }, chuva: { 'chuva.pct': 15 }, fosso: { 'fosso.pct': 25 }, presa: { 'presa.sofre': 8 }, lanca: { 'lanca.pct': 15, 'lanca-dracohorn.causa': 10 }, veu: { 'veu.sofre': -8 }, rodadasNevoa: { 'nevoa.r': 1 }, estrelaDocil: { 'estrela.amigo': -1, 'tempestade-gelo.amigo': -1 } };

  CAMPANHAS.parte('guerra-dos-goblins', {
    NIVEIS: { max: 20, xp, vagas: [4, 4, 4, 5, 5, 5, 5, 6, 6, 6, 6, 7, 7, 7, 7, 8, 8, 8, 9, 9] }, REGRAS: { vigorNivel: 3 }, PODERES,
    UNIDADES: { elm: { nome: 'Elemental de Pedra', um: 'Elemental de Pedra', familia: 'Invocação', lema: 'Levanta-se do chão e volta para ele.', lado: 0, unica: true, invocado: true, atq: 13, def: 13, min: 9, max: 13, pv: 40, vel: 4, inic: 6, ouro: 60, icone: 'erguer-mortos', escala: 1.25, tracos: ['vontade'], arte: { sprite: ['armadura-animada'], retrato: ['u-armaduras'] }, som: ['maca', 'pedra'] } },
    CARREIRA: {
      comando: 4, slots: [[16, 6], [8, 5], [1, 4]], escolhas: [4, 8, 12, 16, 19], tetoEntrada: 12, atraso: 2,
      pisoAto: [1, 3, 6, 9, 12], // nível mínimo de quem comanda em cada ato, para quem entra agora e para partidas de antes da carreira
      xp: { fator: 12, principal: 30, derrota: 25, atraso: 25, missao: 100, legado: .42 },
      tetos: { causa: 60, sofre: 50, estrada: 45, trilha: 45, consumo: 30, recrutaOuro: 30, oficioOuro: 30, retirada: 60, muroDia: 30, moralCampo: 50, recuoFolego: 50, chefe: 25 },
      AVISO: { arte: 'helmlands/comandante', texto: 'Os comandantes agora vão do nível 1 ao 20. Cada um tem a própria carreira, com habilidades, talentos e uma especialização. Ninguém voltou ao começo: a experiência das batalhas que você já venceu foi contada, e os poderes e melhorias de antes continuam com eles.', escolhas: 'Há talentos esperando por você. Escolha agora ou deixe para depois, na ficha de cada um: toque no retrato.' },
      GENERAIS, TALENTOS, ORDENS, LEGADO, LEGADO_MODS
    },
    GENERAIS: {
      aldren: { passiva: { nome: 'A Pedra', texto: '+1 de Defesa. Parado ou atrás de muralha, mais +2.' }, poderes: ['muralha', 'avanco'] },
      helena: { poderes: ['avanco', 'brado'] }, ulisses: { poderes: ['presa', 'fosso'] },
      corvin: { poderes: ['avanco', 'lanca-dracohorn'] }, myrmeen: { poderes: ['brado', 'reserva'] }, elminster: { poderes: ['lanca', 'veu'] }
    }
  });
})();
