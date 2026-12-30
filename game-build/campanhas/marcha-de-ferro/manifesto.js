/* A Marcha de Ferro: apresentação da campanha. O título, o mapa do reino e a escolha leem só este arquivo. */
CAMPANHAS.manifesto({
  id: 'marcha-de-ferro', // nome da pasta e do salvamento; nunca muda
  versao: 1, // sobe quando um salvamento antigo deixa de servir
  nome: 'A Marcha de Ferro',
  regiao: 'stonelands', // região do mapa do reino (js/comum-textos.js, MUNDO)
  era: 'Cormyr, 1455 DR',
  anos: '1455 a 1460 DR',
  resumo: 'Terra de ninguém, dizem em Suzail. Os ninguéns discordam. 14 lugares, 3 generais, cinco anos.',
  texto: 'Um forte cercado, uma ponte no fundo do rio e uma rainha com pressa. Olivier Phelles leva cem mil soldados para a terra que Cormyr nunca conseguiu segurar. Os primeiros sessenta e três são seus.',
  fatos: ['Cinco anos de marcha', '14 lugares, 3 generais', 'Um rei goblin que manda recibo'],
  etiqueta: 'Tutorial', // caixinha vermelha embaixo da campanha, no mapa e no painel
  dificuldade: 'recruta', // a que vem marcada: é o tutorial
  capa: 'olivier/muralha-largo',
  arquivos: ['mapa.js', 'textos.js', 'eventos.js', 'dados.js', 'arte.js'], // a ordem é a da precedência: o último manda
  conta: 'conquistas.js', // conquistas e o que a conta do jogador mostra desta campanha
  legado: true // abre os salvamentos feitos antes de existirem campanhas
});
