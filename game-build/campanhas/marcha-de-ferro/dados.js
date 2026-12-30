/* A Marcha de Ferro: números, arte e regras desta história. É a camada de cima: vale sobre os textos do pacote e sobre o que é comum.
   Os TEXTOS moram em textos.js, gerado de docs/roteiro/textos.js por tools/gerar-marcha.js. O desenho do mapa mora em mapa.js.
   Lugares, atos, portas e conselhos são listas ou números na mesma ordem do roteiro (partes 7 a 11). */
(function () {
  'use strict';
  /* ---------- Criaturas que só existem aqui. As outras vêm do bestiário comum ---------- */
  const UNIDADES = {
    ara: { lado: 1, atq: 18, def: 16, min: 60, max: 80, pv: 1500, vel: 5, inic: 10, ouro: 1500, icone: 'demonio', escala: 3.4, chefe: true, tracos: ['voo', 'varredura', 'eclipse', 'vontade', 'revide'], voa: true, gigante: true, som: ['dragao-cauda', 'dragao'], arte: { sprite: ['dragao-azul', 'dragao-vermelho'], retrato: ['u-dragao-azul', 'u-dragao-vermelho'] } },
    sru: { lado: 1, chefe: true, atq: 14, def: 12, min: 30, max: 40, pv: 380, vel: 4, inic: 8, ouro: 600, tracos: ['tambores', 'revide'], icone: 'coroa', escala: 2.08, arte: { sprite: ['orc-senhor'], retrato: ['u-orc-senhor'] }, som: ['machado', 'orc'] }
  };

  const GENERAIS = {
    odila: { foco: '52% 0', rosto: 'portraits/rosto-marechal', recomendado: 'Recomendado', cor: '#5E7F4E', icone: 'defesa', passiva: { mods: { def: 2 } }, poderes: ['avanco', 'muralha', 'brado', 'reserva'], melhorias: [[{ id: 'o1a', icone: 'defesa', mods: { defTipo: { mil: 2, lan: 2, gua: 2 } } }, { id: 'o1b', icone: 'bota', mods: { velTipo: { mil: 1, lan: 1, gua: 1 }, inicTipo: { mil: 1, lan: 1, gua: 1 } } }], [{ id: 'o2a', icone: 'energia', mods: { vigorMax: 10 } }, { id: 'o2b', icone: 'hospital', mods: { enfermaria: 8 } }], [{ id: 'o3a', icone: 'defender', mods: { muralha: 15 } }, { id: 'o3b', icone: 'avancar', mods: { avancoDano: 25 } }], [{ id: 'o4a', icone: 'ataque', mods: { atq: 1 } }, { id: 'o4b', icone: 'moral', mods: { moral: 1 } }], [{ id: 'o5a', icone: 'ressurreicao', mods: { usosReserva: 1 } }, { id: 'o5b', icone: 'muralha', mods: { def: 1 } }]] },
    caio: { foco: '19% 0', rosto: 'portraits/rosto-espadachim-deserto', cor: '#B23A35', icone: 'arqueiros', passiva: { mods: { marcha: 1, batedor: 1 } }, poderes: ['presa', 'fosso', 'chuva', 'emboscada'], melhorias: [[{ id: 'c1a', icone: 'arqueiros', mods: { atqTipo: { arq: 2 } } }, { id: 'c1b', icone: 'iniciativa', mods: { inic: 1, velTipo: { cav: 1 } } }], [{ id: 'c2a', icone: 'ouro', mods: { saque: 30 } }, { id: 'c2b', icone: 'energia', mods: { vigorMax: 10 } }], [{ id: 'c3a', icone: 'objetivo', mods: { presa: 15 } }, { id: 'c3b', icone: 'flanquear', mods: { fosso: 50 } }], [{ id: 'c4a', icone: 'ataque', mods: { atq: 1 } }, { id: 'c4b', icone: 'municao', mods: { alvosChuva: 1, chuva: 15 } }], [{ id: 'c5a', icone: 'espiar', mods: { emboscadaDano: 15 } }, { id: 'c5b', icone: 'muralha', mods: { def: 1 } }]] },
    ysolda: { foco: '24% 40%', rosto: 'portraits/rosto-arquimago', cor: '#3F64A8', icone: 'magia', passiva: { mods: { vigorMax: 5 } }, poderes: ['lanca', 'nevoa', 'veu', 'estrela'], melhorias: [[{ id: 'y1a', icone: 'defesa', mods: { defTipo: { arq: 2, cur: 2, pir: 2 } } }, { id: 'y1b', icone: 'energia', mods: { vigorMax: 10 } }], [{ id: 'y2a', icone: 'escudo-magico', mods: { veu: 40 } }, { id: 'y2b', icone: 'hospital', mods: { enfermaria: 8 } }], [{ id: 'y3a', icone: 'bola-de-fogo', mods: { lanca: 15 } }, { id: 'y3b', icone: 'gelo', mods: { rodadasNevoa: 1 } }], [{ id: 'y4a', icone: 'ataque', mods: { atq: 1 } }, { id: 'y4b', icone: 'moral', mods: { moral: 1 } }], [{ id: 'y5a', icone: 'meteoro', mods: { estrelaDocil: 1 } }, { id: 'y5b', icone: 'muralha', mods: { def: 1 } }]] }
  };

  /* ---------- Lugares, na ordem do roteiro ----------
     marco: figura do lugar enquanto ele não tem casa; artigo: "tomar os Picos", "tomar o Covil"; aoTomar: título e texto da vitória;
     pedaco, brilho e semFumaca: o covil tem desenho e luz próprios no mapa */
  const NOS = [
    {},
    { marco: 'mina', artigo: 'os' },
    { marco: 'marco-black-crater' },
    { marco: 'cidade-2' },
    { marco: 'cidade-ruina', aoTomar: ['chefe1Titulo', 'chefe1Texto'] },
    { marco: 'fortim-ruina' },
    { marco: 'ruinas' },
    { marco: 'marco-gnoll-pass' },
    { marco: 'castelo-ruina' },
    { marco: 'covil-de-ossos', artigo: 'o', aoTomar: ['wyrmFoge', 'wyrmFogeTexto'], resultado: { pintura: 'art/cena-dragao', foco: '52% 13%', fundo: 'terrain/batalha-covil', tropa: 'ara' }, pedaco: { arte: 'map/covil-vidro', x: 585, y: 145, largura: 245, altura: 195 }, brilho: '96,180,255', semFumaca: true },
    { marco: 'marco-wyvernwatch' },
    { marco: 'marco-portal-netherese', artigo: 'o' },
    { marco: 'marco-startop-peak' },
    { marco: 'fortaleza-demoniaca', artigo: 'a', aoTomar: ['chefe3Titulo', 'chefe3Texto'] }
  ];
  const REGIOES = [
    { fundo: ['batalha-campo'], furia: 0 },
    { cor: '#8C6A9E', rotulo: { x: 41, y: 95, tam: 25 }, fundo: ['batalha-ravinas'], furia: 0, nevoa: '214,178,120' },
    { cor: '#B5653A', rotulo: { x: 80, y: 75, tam: 24 }, fundo: ['batalha-ravinas'], furia: 2, nevoa: '168,84,46' },
    { cor: '#D9A441', rotulo: { x: 48, y: 11, tam: 22 }, fundo: ['batalha-deserto'], furia: 4, nevoa: '150,38,24' }
  ];
  const MAPA = { imagem: ['map/stonelands'], antes: ['map/stonelands-1455', 'map/stonelands'], sombra: ['map/stonelands-sombra'], alt: 'As Stonelands, em 1455' };

  /* ---------- Conselhos: o que cada escolha muda, para sempre. Mesmos nomes dos decretos ---------- */
  const CONSELHOS = { 1: { opcoes: [{ mods: { recrutas: 15 } }, { mods: { obra: 0.8 } }] }, 2: { opcoes: [{ mods: { def: 1 } }, { mods: { enfermaria: 10 } }] } };

  /* ---------- Atos e portas ---------- */
  const ATOS = { 1: { aoVencer: { segundo: true, limpaIncursoes: true } }, 2: { prazo: { mes: 12, ano: 1457 } } }; // vencido Halfhap, outro general entra na marcha; o ato II termina em Nightal de 1457
  const PORTAS = {
    2: { pinturaSalto: 'art/cena-noite' },
    4: { espera: 1, cenaEspera: 1, pinturaSalto: 'art/cena-noite' }, // a lista e a festa ficam para o mês seguinte ao dragão, e o rei cobra no mês seguinte à festa
    5: { soltaAgenda: true, pinturaSalto: 'art/cena-sapador' }, // nenhuma cena marcada pode chegar depois da que a cita
    6: { soltaAgenda: true, pinturaSalto: 'art/cena-sapador' }
  };
  const ORDEM_CARTAS = { moralZero: 'chama' };

  /* ---------- Mecânicas ligadas nesta campanha (js/mecanicas.js). Os números vêm da parte 11 do roteiro, no mesmo bloco ---------- */
  const MECANICA = {
    portas: {},
    ponte: { pedaco: [830, 775, 92, 74] }, // onde a ponte de Hawkhar aparece no mapa
    cidadeLivre: {},
    contagem: { exercito: 0, pessoa: 'holt', nomeAMais: 1 }, // no fim, o nome a mais é o da cabo
    captura: { primeiro: ['lan', 'mil'], ficam: 5 },
    ceu: { protecoes: [{ marca: 'bobinas', perda: 'perdaComBobinas', texto: 'comboioSalvo' }, { marca: 'cobre', perda: 'perdaComCobre', texto: 'comboioCobre' }], golpeMenor: { marca: 'bobinas', usos: 'eclipseUsosComBobinas' } },
    cerco: { maisPerda: 'sapadores', semAgua: 'escrito', porta: 6 }
  };
  const CERCO = { titulo: 'O cerco de Neidlig', pinturas: ['art/cena-sapador', 'art/cena-vespera', 'art/cena-vespera', 'art/cena-tunel', 'casas/braelbane-castelo', 'art/cena-sapador'], falas: { 1: ['hassan', 'cerco'], 2: ['mahin', 'cerco', { sem: 'escrito' }], 4: ['erina', 'tunel'] } };

  /* ---------- Quem fala e quando. Dentro do mesmo momento, a ordem da lista é a ordem da fala ---------- */
  const NARRADOR = 'korlys';
  const PESSOAS = {
    olivier: { nome: 'Rainha Olivier Phelles', rosto: 'olivier/rosto' }, garrick: { nome: 'Sargento Garrick', rosto: 'portraits/rosto-garrick' }, holt: { nome: 'Cabo Wenna Holt', rosto: 'portraits/rosto-holt' },
    margareth: { nome: 'Lady Margareth Rowanmantle', rosto: 'portraits/rosto-margareth' }, harun: { nome: 'Sheikh Harun Indesm', rosto: 'portraits/rosto-harun' }, zaynab: { nome: 'Lady Zaynab al-Qadir', rosto: 'portraits/rosto-zaynab' },
    regard: { nome: 'Lorde Regard Warblade', rosto: 'portraits/rosto-regard' }, hassan: { nome: 'Emir Hassan Braelbane', rosto: 'portraits/rosto-capitao-deserto' }, erina: { nome: 'Lady Erina Huntingdown', rosto: 'portraits/rosto-erina' },
    tobin: { nome: 'Tobin Marl', rosto: 'portraits/rosto-tobin' }, vayle: { nome: 'Sor Orlan Vayle', rosto: 'portraits/rosto-vayle' }, hild: { nome: 'Hild Marrow', rosto: 'portraits/rosto-hild' }, olvir: { nome: 'Olvir Helstallion', rosto: 'casas/helstallion-emblema' }, unais: { nome: 'Unais Helstallion', rosto: 'casas/helstallion-emblema' },
    yurislav: { nome: 'Yurislav, de Rashemen', rosto: 'portraits/rosto-yurislav' }, debor: { nome: 'Debor Misrim', rosto: 'portraits/rosto-debor' }, mahin: { nome: 'Mahin Misrim', rosto: 'casas/misrim-emblema' }, korlys: { nome: 'Korlys Sorndrake', rosto: 'casas/sorndrake-rosto' }, srubaash: { nome: 'Rei Srubaash', rosto: 'portraits/rosto-rei-goblin' }
  };
  /* Fala que aparece dentro da carta */
  const FALA_NA_CARTA = { desertor: ['tobin', 'fuga'], mesa: ['vayle', 'brinde'], fortalezas: ['hild', 'pergunta'], pastores: ['olvir', 'dedos'], asas: ['unais', 'corrente'], brinde: ['yurislav', 'arco', { soInverno: true }], linha: ['debor', 'nome'] };
  const GATILHOS = [
    { quando: 'vitoria', total: 1, fala: ['olivier', 'primeiraVitoria'] }, { quando: 'muitasBaixas', fala: ['olivier', 'muitasBaixas'] }, { quando: 'semBaixas', fala: ['olivier', 'semBaixas'] }, { quando: 'derrota', fala: ['olivier', 'derrota'] },
    { quando: 'lugarPerdido', fala: ['olivier', 'lugarPerdido'] }, { quando: 'marchaParada', fala: ['olivier', 'marchaParada'] },
    { quando: 'obra', obra: 'enfermaria', fala: ['zaynab', 'banhos'] }, { quando: 'obra', total: 3, fala: ['olivier', 'obra'] },
    { quando: 'leva', depoisDe: 4, fala: ['garrick', 'recruta'] }, { quando: 'cena', cena: 'ATOS.3.entrada', fala: ['hassan', 'rastro'] },
    { quando: 'tomado', no: 1, fala: ['regard', 'chegada'] }, { quando: 'tomado', no: 3, fala: ['margareth', 'cidadeLivre'] }, { quando: 'tomado', no: 10, fala: ['erina', 'portao'] },
    { quando: 'mes', depoisDe: 1, meses: 1, fala: ['regard', 'gigantes'] }, { quando: 'mes', depoisDe: 3, meses: 6, fala: ['margareth', 'cartas'] }, { quando: 'mes', desde: { mes: 7, ano: 1457 }, antesDe: 9, semBatalha: true, fala: ['garrick', 'vala'] },
    { quando: 'mes', incursaoEm: 3, fala: ['harun', 'base'] }, { quando: 'mes', mes: 12, fala: ['olivier', 'inverno'] }
  ];

  /* ---------- Fim ---------- */
  const EPILOGOS = { fim: { mes: 11, ano: 1460 }, nomesPorNoite: 120, noLivro: ['unais', 'regard', 'kront', 'rashemen', 'voz', 'debor'] };

  /* ---------- Frases que o roteiro não lista ---------- */
  const TEXTOS = { margemAssina: 'Nota de Lady Margareth Rowanmantle na margem do livro, 1522', capitalFica: 'Hawkhar não pode ser abandonada.', cercoNosso: 'A cidadela já é nossa.', cercoPronto: 'As seis valas estão prontas.', capturaAviso: 'Doze dos nossos foram levados na estrada.', diarioTitulo: 'Diário da Marcha', livroTitulo: 'O livro da Marcha', livroLugares: 'Os lugares, em 1522' };

  /* ---------- Arte ---------- */
  const AMBIENTE = { pinturaVitoria: 'olivier/conselho-largo', pinturaDerrota: 'art/cena-campo', cenaRetrato: 'casas/braelbane-castelo' }; // as versões largas mostram o rosto ao lado do cartão
  const FOCOS = { 'art/cena-sapador': '8% 34%', 'art/cena-poco': '50% 62%', 'art/cena-cisterna': '50% 72%', 'art/cena-vayle': '84% 34%', 'art/cena-comboio': '26% 80%', 'art/cena-ruina': '92% 55%', 'art/cena-lanterna': '32% 14%', 'art/cena-pasto': '70% 45%', 'art/cena-grifo': '24% 19%', 'art/cena-tunel': '34% 56%', 'art/cena-fortaleza': '38% 45%', 'art/cena-piada': '46% 62%', 'art/cena-cobrador': '42% 42%', 'art/cena-linha': '100% 92%', 'art/cena-ovos': '46% 78%', 'art/cena-persuasao': '36% 35%', 'art/cena-portao': '45% 35%', 'art/cena-colheita': '9% 70%', 'art/cena-noite': '74% 78%', 'art/cena-picos': '40% 50%', 'art/cena-mastros': '13% 45%', 'art/cena-dragao': '52% 26%', 'art/cena-caderno': '92% 96%', 'art/cena-vespera': '56% 40%', 'art/cena-interior': '50% 60%', 'art/cena-campo': '80% 50%', 'art/cena-rei': '52% 38%', 'art/cena-corda': '50% 40%', 'art/cena-poco-holt': '46% 56%', 'art/cena-copo': '100% 92%', 'art/cena-copo-chuva': '100% 92%', 'art/cena-copo-raspada': '100% 92%', 'art/cena-golem': '78% 48%', 'art/cena-condessa': '56% 46%', 'art/cena-armaduras': '50% 48%', 'art/cena-carvalho': '50% 85%', 'art/cena-oleg': '42% 70%', 'art/cena-opiniao': '62% 58%', 'art/fragmento-ceu': '48% 18%' };

  /* Ajuste das únicas: o ícone pedido no roteiro (vento-negro) não existe */
  const UNICAS = { oleg: { icone: 'vida' }, golem: { pv: 440 } }; // o golem chega cedo e luta em todas: com 360 de vida, metade não via o fim

  CAMPANHAS.parte('marcha-de-ferro', {
    UNIDADES, UNICAS, GENERAIS, NOS, REGIOES, MAPA, CONSELHOS, ATOS, PORTAS, ORDEM_CARTAS, MECANICA, CERCO, NARRADOR, PESSOAS, FALA_NA_CARTA, GATILHOS, EPILOGOS, TEXTOS, AMBIENTE, FOCOS,
    /* Números que o roteiro manda (parte 11): a vida e o golpe do dragão e do rei */
    ajustar(D) {
      const { ceu, cerco } = D.MECANICA, U = D.UNIDADES; Object.assign(U.ara, { pv: ceu.pvGhondalaath, min: ceu.danoGhondalaath[0], max: ceu.danoGhondalaath[1], ouro: ceu.ouroGhondalaath }); Object.assign(U.sru, { pv: cerco.pvSrubaash, ouro: cerco.ouroSrubaash });
      D.REGRAS.eclipseDano = ceu.eclipseDano; D.REGRAS.eclipseUsos = ceu.eclipseUsos;
    }
  });
})();
