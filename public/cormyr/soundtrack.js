'use strict';
/** The music catalogue uses YouTube exclusively; no external file-hosting fallback. */
(function(){
 const data=window.CORMYR_DATA,yt=window.CORMYR_YOUTUBE;
 if(!data||!yt)return;
 function normalize(songs){
  if(!Array.isArray(songs))return;
  for(const song of songs){
   const parsed=yt.parse(song?.url);
   if(parsed){song.url=parsed.watchUrl;song.videoId=parsed.id;}
   else if(song){song.url='';song.linkStatus='youtube-invalid';}
  }
 }
 normalize(data.kingdomMusic);
 for(const region of data.regions||[]){
  normalize(region.music);
  for(const house of region.houses||[])normalize(house.music);
 }
 // Links received from the Narrator on 06/11/2026. Preserve pending songs where no video ID was supplied.
 const pending=[
  ['O Nó de Sangue — A Balada da Escota Vermelha','Mareforte','casa'],
  ['A Força Vem do Povo','Yellander','casa'],
  ['A Milonga das Vozes que Ficam','Mistwind / Yellander','casa'],
  ['Essa Coroa','Crownlands','populares'],
  ['Vou-me Embora pra Sossal','Stonelands','populares'],
  ['Música dos Dragões Azuis','Crownlands','populares']
 ];
 const lyrics=[
  ['A Balada Libertina do Guardião de Helm','Helmlands','Na noite fria e escura o cavaleiro seguia\\nHorrores e agruras ele nada conhecia'],
  ['Badalos Elementais','Veilstone','Badalando nas colinas no vale eu vou\\nMeu rumo eu vou seguir'],
  ['Cante uma Canção a Elturel','Horselands','Cante uma canção a Elturel\\nDe água, bosques e colinas']
 ];
 // Músicas Populares reúne canções de bardos independentemente dos temas regionais. Cada vídeo é mapeado
 // to its exact YouTube video ID rather than to a playlist position.
 const directVideos={
  'A Balada Libertina do Guardião de Helm':'https://www.youtube.com/watch?v=4RuKLjM1QcU',
  'Essa Coroa':'https://www.youtube.com/watch?v=HM4a9vYrdDU',
  'Vou-me Embora pra Sossal':'https://www.youtube.com/watch?v=b34LSA3yDak',
  'Cante uma Canção a Elturel':'https://www.youtube.com/watch?v=xoOtYuebA9k',
  'Terra dos Cavalos':'https://www.youtube.com/watch?v=f4L0mCHpOv8',
  'Vai, Meu Grifo, Vai!':'https://www.youtube.com/watch?v=wioZhfoQMAs',
  'O Brinde das Cinco Cores':'https://www.youtube.com/watch?v=WrXc5zCbMHA',
  'Worist da Companhia Consorte':'https://www.youtube.com/watch?v=qw9FgNYr7hE',
  'O Truta':'https://www.youtube.com/watch?v=a5DitnxYUZM',
  'Papai Foi Rei':'https://www.youtube.com/watch?v=uPYfE1gKDcg',
  'Porta Afora, Mundo Adentro':'https://www.youtube.com/watch?v=WxiyAyTS-IM',
  'Rema, Rita!':'https://www.youtube.com/watch?v=fJu0rv2vKuw',
  'O Silêncio do Irmão Brum':'https://www.youtube.com/watch?v=W9Ak8AQa4_Q',
  'Bento da Padeira':'https://www.youtube.com/watch?v=_REw1E9vUZU',
  'Essa Não Contou':'https://www.youtube.com/watch?v=0vj6E8bTg0Q',
  'Foi o Baio':'https://www.youtube.com/watch?v=DwyxDc-Kfnw',
  'Não Puxa, Rosa!':'https://www.youtube.com/watch?v=3Zpz3fLKCxw',
  'Pisa Miúdo, Miudinho':'https://www.youtube.com/watch?v=RJV8Mb5TSak',
  'Choveu':'https://www.youtube.com/watch?v=5LKwb1Fyx0Q',
  'Voa Baixo, Passarinha':'https://www.youtube.com/watch?v=NbsjP8PHAzQ'
 };
 function attachVideo(song){
  const parsed=yt.parse(directVideos[song.title]||'');
  if(parsed){song.url=parsed.watchUrl;song.videoId=parsed.id;delete song.linkStatus;}
  return song;
 }
 data.soundtrack=[
  ...pending.map(([title,region,category],i)=>attachVideo({
   id:'pending-'+i,title,region,category,url:'',linkStatus:'youtube-pending'
  })),
  ...lyrics.map(([title,region,lyrics],i)=>attachVideo({
   id:'lyrics-'+i,title,category:'populares',region,
   lyrics:lyrics.replace(/\\n/g,'\n'),url:''
  })),
  attachVideo({id:'cancioneiro-terra-dos-cavalos',title:'Terra dos Cavalos',
   category:'populares',region:'Horselands',url:''}),
  // Títulos informados pelo Narrador; cada vídeo mantém seu ID e vínculo original.
  attachVideo({id:'youtube-wioZhfoQMAs',title:'Vai, Meu Grifo, Vai!',
   category:'populares',region:'Cormyr',url:''}),
  // Título confirmado pelo Narrador; o vínculo com o YouTube é preservado.
  attachVideo({id:'youtube-WrXc5zCbMHA',title:'O Brinde das Cinco Cores',
   category:'populares',region:'Cormyr',url:''}),
  // Título confirmado pelo Narrador; não mostrar IDs técnicos como nomes.
  attachVideo({id:'youtube-qw9FgNYr7hE',title:'Worist da Companhia Consorte',
   category:'populares',region:'Cormyr',url:''}),
  // Título confirmado pelo Narrador; registrar como música popular, sem associação à fé de Adlar.
  attachVideo({id:'o-truta',title:'O Truta',
   category:'populares',region:'Cormyr',url:''}),
  // Nome indicado pelo Narrador para o vídeo enviado anteriormente.
  attachVideo({id:'youtube-uPYfE1gKDcg',title:'Papai Foi Rei',
   category:'populares',region:'Cormyr',url:''}),
  attachVideo({id:'youtube-WxiyAyTS-IM',title:'Porta Afora, Mundo Adentro',
   category:'populares',region:'Veilstone',url:''}),
  attachVideo({id:'youtube-fJu0rv2vKuw',title:'Rema, Rita!',
   category:'populares',region:'Dragon Coast',url:''}),
  attachVideo({id:'youtube-W9Ak8AQa4_Q',title:'O Silêncio do Irmão Brum',
   category:'populares',region:'Volkumburgh',url:''}),
  attachVideo({id:'youtube-_REw1E9vUZU',title:'Bento da Padeira',
   category:'populares',region:'Shieldmark',url:''}),
  attachVideo({id:'youtube-0vj6E8bTg0Q',title:'Essa Não Contou',
   category:'populares',region:'Elfhold',url:''}),
  attachVideo({id:'youtube-DwyxDc-Kfnw',title:'Foi o Baio',
   category:'populares',region:'Horselands',url:''}),
  attachVideo({id:'youtube-3Zpz3fLKCxw',title:'Não Puxa, Rosa!',
   category:'populares',region:'Crownlands',url:''}),
  attachVideo({id:'youtube-RJV8Mb5TSak',title:'Pisa Miúdo, Miudinho',
   category:'populares',region:'Ferlin',url:''}),
  attachVideo({id:'youtube-5LKwb1Fyx0Q',title:'Choveu',
   category:'populares',region:'Stonelands',url:''}),
  attachVideo({id:'youtube-NbsjP8PHAzQ',title:'Voa Baixo, Passarinha',
   category:'populares',region:'Swordmark',url:''})
 ];
})();
