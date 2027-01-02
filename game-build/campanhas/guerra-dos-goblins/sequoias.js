// A Memória das Sequoias. As marcas e vistas do motor bastam para retomar partidas antigas.
(() => {
  'use strict';
  const cartas = {}, arte = i => 'helmlands/lorelei-' + i;
  const escolha = (id, rotulo, texto, ef = {}) => ({id, rotulo, texto, ef});
  function cena(n, ato, diaAto, imagem, titulo, quem, texto, opcoes, cond = {}) {
    cartas['bosque'+n] = {titulo, quem, texto, opcoes, arte:arte(imagem), memoria:true,
      rara:Object.keys(cond).length>0, quando:{ato,diaAto,...cond}};
  }
  const a = (r,t,e) => escolha('buscar',r,t,e), b = (r,t,e) => escolha('seguir',r,t,e);
  cena(1,1,4,6,'Flores no forro','Posto de triagem',
    'O alfaiate descosturou o forro de uma túnica de Grodd. De dentro caíram três flores brancas, cada uma embrulhada num pedaço de linho. O capelão reconheceu o costume dos elfos. “Uma por morto. Onde esse soldado aprendeu a contar os seus?”',[
    a('Pedir ao capelão que procure as famílias','Uma costureira reconheceu o ponto de sua aldeia. Guardou as flores para os parentes do soldado.',{marca:'flores-grodd',casa:{grodd:2}}),
    b('Examinar a costura com os batedores','A linha ainda cheirava à resina das Sequoias. Os batedores marcaram o caminho.',{marca:'trilha-resina'})]);
  cena(2,1,9,2,'A canção do outro lado','Sentinela da ponte',
    'Uma voz canta em élfico no acampamento de Grodd. Na nossa margem, um arqueiro completa o verso sem perceber. “Minha avó cantou isso no casamento de minha irmã. Agora vem a parte em que o noivo promete voltar.” Do outro lado, ninguém termina a canção.',[
    a('Deixar o arqueiro responder','Por um instante os dois lados cantaram juntos. Ao amanhecer, havia um pássaro de madeira na ponte.',{marca:'ave-madeira'}),
    b('Manter silêncio até a troca da guarda','O arqueiro escreveu os versos para que você os guardasse.',{marca:'versos'})],{marca:'flores-grodd'});
  cena(3,1,14,4,'A clareira proibida','Ordens interceptadas',
    '“Derrubem as pontes. Queimem os celeiros da Coroa. Quem tocar nas árvores da clareira responderá diante da Senhora.” A última ordem foi copiada três vezes, em três idiomas.',[
    a('Enviar o mapa aos arquivos de Suzail','Sob o desenho das estradas apareceu o curso de um riacho antigo.',{marca:'mapa-bosque'}),
    b('Marcar uma passagem segura para os feridos','As macas passaram sem que uma flecha viesse da mata.',{marca:'passagem-mata'})]);
  cena(4,2,3,1,'A dobra do papel','Tanalasta',
    '“Encontrei uma carta de Lorelei Alavara, maga élfica. Quem a guardou dobrou o papel em volta de um anel. Ainda se vê a marca redonda no meio da folha.” A princesa pede dois copistas para recuperar o verso. Se o papel resistir, poderão ler também as notas de trabalho de Thatoryl.',[
    a('Pagar os copistas','No verso, Thatoryl fez as contas de sua oficina. Cobrava metade do preço dos aprendizes, fossem elfos ou humanos. “Quando dividem a bancada, em uma semana já estão brigando em duas línguas”, escreveu.',{ouro:-15,marca:'carta-riacho'}),
    b('Pedir apenas a assinatura','Junto à de Lorelei havia outra assinatura, Thatoryl Elian.',{marca:'assinaturas'})]);
  cena(5,2,7,3,'A casa junto ao riacho','Uma carta de Lorelei',
    '“Thatoryl insiste em construir nossa casa junto ao riacho. Expliquei que na primavera a água chegará à porta. Ele diz que assim poderemos pescar da cama. Como vou dizer a meu pai que vou me casar com esse idiota?”\n\nNa margem, o noivo desenhou dois anzóis. Abaixo deles há uma encomenda de brinquedos para as crianças dos barqueiros. Thatoryl entalhava cada pássaro de um jeito, para que os irmãos não os confundissem.',[
    a('Devolver o original à família élfica','Recebemos de volta um desenho da casa. A porta ficava no alto de seis degraus.',{marca:'desenho-casa'}),
    b('Guardar a carta com o registro de casamento','O escrivão deixou livre a coluna da data. O casamento nunca aconteceu.',{marca:'carta-cofre'})]);
  cena(6,2,11,4,'A última caçada','Depoimentos da floresta',
    'Três caçadores voltaram com dois arcos. O terceiro ficou junto ao corpo de Thatoryl Elian, noivo de Lorelei. Uma tradição atribui a morte ao primeiro rei. O registro da caçada omite quem disparou. Ambos situam os homens a serviço da Coroa.',[
    a('Confrontar as listas de serviço','O mesmo selo autorizava a caçada e dispensava os homens de depor.',{marca:'selo-caca'}),
    b('Ouvir os parentes de Thatoryl','“Ele entalhava pássaros. Ainda temos um que ficou sem asas.”',{marca:'parentes-elfos'})]);
  cena(7,2,15,5,'A audiência adiada','Livro de audiências',
    'Na primeira petição, Lorelei pediu os nomes dos três. Na segunda, uma data para depor. Na última, escreveu uma única pergunta. “Preciso continuar vindo a cada inverno?” As linhas seguintes registram a compra de cavalos.',[
    a('Pedir que Tanalasta reabra o processo','A petição recebeu uma data nova e o selo da princesa.',{marca:'peticao',casa:{coroa:-2}}),
    b('Preservar o livro sem romper o lacre','O bibliotecário anotou a prateleira e entregou a chave.',{marca:'livro-selado'})],{marca:'selo-caca'});
  cena(8,2,19,7,'O juramento','Vigília élfica',
    'Lorelei jurou caçar os homens que haviam matado Thatoryl. Anos depois, ainda emboscava viajantes. Um barqueiro encontrou entre os mortos o filho do homem que a conduzira até a corte.',[
    a('Anotar também os nomes das vítimas','O barqueiro ditou onze nomes antes de pedir água.',{marca:'onze-nomes'}),
    b('Mandar avisar as aldeias','As travessias passaram a ter sentinelas em ambas as margens.',{marca:'aviso-rio'})]);
  cena(9,2,23,1,'O exílio','Conselho dos elfos',
    '“Meu irmão queria dar armas a Lorelei. Nossa irmã, entregá-la aos humanos. Fui eu quem votou pelo exílio dela”, admite o ancião. “Naquela noite escondi pão na estrada. De manhã, ela tinha levado o pão e deixado a chave de casa.”',[
    a('Perguntar onde ela se refugiou','Ele traçou no barro as raízes de três sequoias.',{marca:'tres-raizes'}),
    b('Perguntar quem recebeu a chave','O ancião depositou a chave na sua mão. “Guardei-a todos esses anos. Abra você.”',{marca:'chave-elfa'})],{marca:['onze-nomes','parentes-elfos']});
  cena(10,3,4,8,'Sangue entre as raízes','Relatório dos Magos de Guerra',
    'Em 55 CV, ferida pelos homens de Cormyr, Lorelei foi levada da estrada. O relatório encerra a busca com a palavra “morta”. O responsável pelo enterro devolveu o pagamento. Não havia corpo.',[
    a('Examinar a resina que cobria as marcas','Sob a luz de uma vela a resina guardava a imagem de uma mão fechada.',{marca:'resina',arcano:-4}),
    b('Procurar os nomes dos curandeiros','Três magos haviam jurado nunca mais usar o feitiço que lançaram ali.',{marca:'curandeiros'})]);
  cena(11,3,9,9,'A magia proibida','Círculo dos intérpretes',
    'A resina aquece sem fogo. Um mago aproxima o ouvido. “Dizem que podem salvar a vida dela. Um deles pede que lhe expliquem primeiro o que vai perder.” O círculo consegue preservar uma das duas faces do encantamento.',[
    a('Copiar o desenho do círculo','O traço de fora serve para conter uma criatura. Falta descobrir como fechar o selo.',{marca:'circulo-elfo'}),
    b('Isolar a voz de Lorelei','“Deixem a aliança comigo.” É a única frase que os magos conseguem salvar.',{marca:'voz-elfa'})],{marca:['resina','tres-raizes']});
  cena(12,3,17,10,'O último dia de Lorelei','A memória das Sequoias',
    'A floresta guardou a lembrança da maga élfica Lorelei Alavara. Depois que os caçadores da Coroa mataram Thatoryl Elian, seu noivo, ela jurou vingança. Anos mais tarde, à beira da morte, aceitou um ritual proibido de Alta Magia.\n\nA elfa sobreviveu. Quando tentou apanhar a aliança, tinha garras. Era Nalavara, a dragoa vermelha. Agora ela cobra de todo o reino a morte de um homem.',[
    a('Conservar a memória no Diário','Tanalasta escreveu os dois nomes na mesma linha. Pela primeira vez os arquivos concordavam.',{marca:['viu-ritual','registro-elfo']}),
    b('Levar a descoberta aos oficiais','Um capitão fechou o mapa. “Então é por isso que ninguém corta aquelas árvores.”',{marca:'viu-ritual'})]);
  cena(13,3,20,12,'O que a escama guardou','Torre do mercado',
    'Um soldado esfregou o fragmento de escama recolhido depois da salva. No reflexo viu a torre em chamas e ouviu uma mulher chamar por Thatoryl.',[
    a('Enviar a escama aos magos','As marcas repetem o traçado de um círculo de contenção.',{marca:'circulo-elfo'}),
    b('Devolvê-la aos sobreviventes','Uma mãe embrulhou o fragmento no pano que cobria a cama do filho.',{marca:'cinza-torre'})],{todas:['atirou-dragoa','viu-ritual']});
  cena(14,3,22,2,'O pássaro sem asas','Oficina do quartel',
    'A família de Thatoryl reconheceu no pássaro da ponte a maneira como ele entalhava cada pena. Os artesãos de Grodd ainda ensinam o mesmo corte aos aprendizes.',[
    a('Mandar uma cópia à Terceira Legião','Veio uma resposta de duas palavras. “Ela ensinou.”',{marca:'artesaos',casa:{grodd:2}}),
    b('Guardar o pássaro para o encontro','O entalhe coube no bolso da túnica.',{marca:'ave-guardada'})],{todas:['ave-madeira','viu-ritual']});
  cena(15,3,24,13,'Os pecados da Coroa','Tanalasta',
    '“Os sete Ghazneths já tiveram rosto e família. Nalavara escolheu traidores da nossa história para nos atacar. Veja as datas. Ela conhecia nossos livros melhor do que eu.”',[
    a('Identificar os antigos traidores','Ao lado de cada nome, a princesa anotou o mal que voltara a causar.',{marca:'rol-sombras'}),
    b('Copiar os sinais de alerta','Os vigias receberam instruções para reconhecer as sombras.',{marca:'vigias-avisados'})],{marca:'profecia'});
  cena(16,4,2,13,'Mil anos de silêncio','Atlas dos planos',
    'Magos humanos aprisionaram Nalavara fora deste mundo. Durante mais de mil anos, os mapas de Cormyr ganharam estradas e cidades. No mapa da prisão há apenas uma anotação, repetida à margem de cada cópia. “Ainda se ouve a prisioneira.”',[
    a('Estudar os limites da prisão','Um selo só poderia ser refeito nas Sequoias. Seria preciso recuperar o desenho élfico e reservar 35 de arcano.',{marca:'limite-plano'}),
    b('Procurar a primeira passagem para Grodd','A estrada atravessava uma cidade inteira. Havia casas nos dois lados do portão.',{marca:'rua-grodd'})]);
  cena(17,4,6,14,'A Senhora de Grodd','Tradução de um caderno escolar',
    'Na primeira folha, a letra de uma criança. “A Senhora ensinou minha avó a contar os sacos de trigo.” Na última, a mesma mão adulta. “Hoje contei os filhos que devo entregar à Primeira Legião.”',[
    a('Fazer circular o relato entre os oficiais','Dois intérpretes pediram para acompanhar as negociações.',{marca:'caderno-grodd',casa:{grodd:3}}),
    b('Proteger a autoria do caderno','O nome da família ficou sob a guarda dos intérpretes.',{marca:'autor-protegido'})]);
  cena(18,4,11,15,'A cidade que morreu','Inventário dos poços',
    'A peste levou primeiro os carregadores de água. Depois os coveiros. Na última semana, a lista de mortos passou a ser escrita por uma garra no chão da praça. A chuva nunca chegava àquele lugar.',[
    a('Enviar remédios aos descendentes dos sobreviventes','Uma delegação trouxe em troca o desenho do selo que fechava o portão.',{remedio:-3,marca:'circulo-elfo',casa:{grodd:3}}),
    b('Copiar os nomes da praça','Os copistas passaram a noite tentando distinguir os traços menores.',{marca:'nomes-praca'})],{marca:['caderno-grodd','rua-grodd','espelho-irta']});
  cena(19,4,15,15,'Os filhos da vingança','O espelho de Irta',
    '“Minha mãe dizia que os homens mataram o amado da Senhora. A mãe dela também dizia.” Irta segura a mão do filho. “Eu acredito. Só queria saber por que o meu menino tinha de morrer por isso.”',[
    a('Pedir licença para ler o relato no conselho','O conselho recebeu uma cópia sem os nomes das crianças.',{marca:'palavra-irta'}),
    b('Manter a conversa em segredo','O escrivão fechou o caderno. Nenhum nome saiu daquela sala.',{marca:'silencio-irta'})]);
  cena(20,4,19,13,'O erro do mago real','Notas de Vangerdahast',
    '“Reconheço minha assinatura no feitiço. Quando tentei sair da prisão, dei força à magia que ligava os mundos. Nalavara encontrou uma passagem onde eu procurava uma saída.”',[
    a('Pedir o contrafeitiço','Os magos copiaram o círculo. Com o limite da prisão e 35 de arcano, será possível refazer o selo na Caçada.',{marca:'circulo-elfo'}),
    b('Mandar conferir os portais menores','As patrulhas encontraram duas inscrições invertidas.',{marca:'portais-menores',arcano:3})],{marca:'mago-salvo'});
  cena(21,5,2,16,'O preço da verdade','Um bilhete do rei',
    '“Disseram-me que o nome de Lorelei passou a ser lido nas praças. Peço-lhe que mande ler também os nomes dos mortos desta guerra. Comece pelas aldeias que não têm mais quem os leia.”',[
    a('Enviar arautos às aldeias','Em cada praça, alguém acrescentou um nome à lista.',{marca:'arautos',ouro:-20,legit:2}),
    b('Reunir as listas no quartel','As listas foram costuradas num só volume.',{marca:'volume-mortos'})],{marca:'leu-pagina'});
  cena(22,5,1,16,'A consciência de um rei','Azoun IV',
    'Azoun afasta o prato. “Quantas mães em Grodd pronunciam hoje o meu nome como Lorelei pronunciava o de meu antepassado? Se ela voltar a atacar, darei a ordem de matá-la. Até lá quero ouvir seu conselho.”',[
    a('Pedir que reconheça a dívida da Coroa','O rei tirou o sinete. “Nesse caso, terei de falar com ela de rosto descoberto.”',{marca:'rei-divida'}),
    b('Lembrar o dever com os vivos','“Então deixe uma passagem para os que quiserem depor as armas.”',{marca:'rei-vivos'})]);
  cena(23,5,6,12,'Aquilo que restou','Clareira das Sequoias',
    'Uma voz atravessa o sonho dos sentinelas. “Lembro o rosto dele. Já não consigo lembrar sua risada.” Sobre o mapa, a marca redonda de uma aliança aquece a cera.',[
    a('Contar a história da casa junto ao riacho','“Ele acabou fazendo seis degraus”, responde a voz. Pela manhã, a cera está fria.',{marca:'lembranca-riacho'}),
    b('Perguntar pelos que perderam suas casas','A voz se cala. Do lado de fora começa a chover.',{marca:'lembrou-aldeias'})],{marca:['desenho-casa','carta-cofre']});
  cena(24,[4,5],1,9,'A última volta do selo','Círculo dos intérpretes',
    'O desenho da prisão cabe sobre o mapa das Sequoias. “Se completarmos a volta, ela ficará sozinha outra vez. Quem responderá quando alguém tornar a abrir a porta?”',[
    a('Preparar a contenção para a Caçada','Os magos separaram os instrumentos. A decisão final ainda cabe a você.',{marca:'selo-pronto'}),
    b('Deixar o círculo incompleto','O mestre recolheu o giz. Restam a palavra e as armas.',{marca:'recusou-selo'})],{todas:['limite-plano','circulo-elfo']});

  CAMPANHAS.parte('guerra-dos-goblins',{FRENTE:{CARTAS:cartas},ajustar(D){
    const F=D.FRENTE, C=F.CARTAS;
    F.SEQUOIAS = Object.keys(cartas);
    F.ATOS[3].resumo='A dragoa nasceu elfa. Lorelei Alavara jurou vingança quando homens da Coroa mataram seu noivo, Thatoryl Elian. A Alta Magia salvou sua vida e deu a ela a forma de Nalavara. Agora a guerra alcança os filhos de quem nem sequer havia nascido.';
    C.sequoias.opcoes[0].texto='Lorelei Alavara e Thatoryl Elian prometeram casar-se aqui. Entre as letras, o entalhe de dois anzóis. Nos arquivos de Suzail, a página seguinte ao registro foi arrancada.';
    C.sequoias.opcoes[1].texto+=' Sob a pedra havia dois anzóis de bronze, unidos pela mesma linha.';
    C.arquivo.texto='Tanalasta prendeu uma folha entre duas tábuas. A borda rasgada encaixa no livro de audiências. “Passei meses procurando o nome do homem que disparou. Encontrei o de quem mandou esconder o crime.”\n\nA lista menciona três caçadores a serviço da Coroa. Na margem, sob o selo real, a ordem de apagar dos registros o nome de Lorelei Alavara, noiva de Thatoryl Elian. A tinta ainda cobre parte da assinatura.\n\n“Meu pai viu o selo. Perguntou quantos exemplares desta ordem ainda existem.”';
    C.dragao.ja=true;
    F.CAPITULOS=[
      ['A floresta',1,2,3],['Os prometidos',5,4],['A caçada',6,7],['O juramento',8,9],
      ['A transformação',12,10,11,13],['O cárcere',16,20,24],['Grodd',17,14,18,19],['A Coroa',22,15,21,23]
    ];
    // O segundo campo é a descoberta central. Os demais são testemunhos opcionais.
    F.RETORNOS={
      bosque3:[['trilha-resina','O cheiro da resina tirou a dúvida dos guias. A clareira da ordem é a mesma por onde passou a patrulha.']],
      bosque4:[['mapa-bosque','O riacho do mapa levou os copistas até a caixa de correspondência dos antigos moradores.']],
      bosque5:[['assinaturas','As assinaturas que você pediu permitiram reunir as duas metades da carta.']],
      bosque6:[['carta-riacho','O escrivão reconheceu a letra de Thatoryl nas contas da oficina. Na manhã da caçada ele saiu para entregar uma encomenda.']],
      bosque8:[['livro-selado','O lacre intacto convenceu o conselho élfico a abrir seus próprios registros.'],['peticao','Na nova audiência, os elfos pediram para ouvir também as famílias dos barqueiros.']],
      bosque10:[['chave-elfa','A chave abriu a casa da infância de Lorelei. Sobre a mesa, um pássaro com uma asa só. Dentro dele, uma lasca de resina.']],
      bosque11:[['curandeiros','Um dos três deixou instruções para que o círculo pudesse ser desfeito.']],
      bosque12:[['voz-elfa','Você reconhece a voz preservada no âmbar. Antes de a luz se apagar, ela pede aos magos que lhe devolvam o anel.']],
      bosque16:[['rol-sombras','Os nomes dos traidores permitiram datar sete tentativas de romper a prisão.'],['vigias-avisados','Os vigias reconheceram as sombras junto à passagem e avisaram os magos a tempo de copiar os sinais.']],
      bosque17:[['artesaos','Os artesãos que responderam à sua mensagem enviaram um caderno da escola.']],
      bosque19:[['autor-protegido','Ao saber que você protegeu o nome do copista, outras famílias aceitaram falar.']],
      bosque22:[['volume-mortos','Azoun pousa a mão no volume dos mortos. “Tentei ler todos antes da ceia. Ainda estou na primeira aldeia.”'],['cinza-torre','Uma mãe de Arabel deixou uma escama junto ao prato do rei. Ele a vira entre os dedos.'],['nomes-praca','Azoun reconhece os nomes da praça de Grodd na lista dos mortos. “Mandem fazer uma cópia para os filhos deles.”']]
    };
    F.REACOES_RITUAL={
      aldren:'Aldren Emmarask tira o anel de sinete. “Sempre ensinei a meus filhos que o selo de uma casa vale a palavra de todos os seus mortos. Pois agora teremos de responder pela deles.”',
      helena:'Helena Marliir pede outra folha. “Vou escrever às famílias da torre. Se a princesa vai guardar o nome de Thatoryl, quero que guarde os deles também.”',
      ulisses:'Ulisses abre a mão sobre a mesa. “Ela achou que ainda podia pegar o anel. Foi ali que eu entendi.”',
      elminster:'Elminster cobre o desenho com a palma da mão. “Conheço esse círculo. Nunca me ocorreu perguntar como alguém, depois de atravessá-lo, voltaria a segurar uma pena.”',
      corvin:'Corvin risca uma ordem. “Se ela entende nossa língua, quero um intérprete na vanguarda. Os arqueiros ficam onde estão.”',
      myrmeen:'Myrmeen dobra o relatório. “Quero uma cópia em Arabel. Quem vive debaixo daquelas asas tem o direito de saber.”'
    };
    C.bosque17.texto+='\n\nEntre as folhas há três bilhetes. A Primeira Legião pede reforços para a Senhora. As outras duas querem saber quanta terra basta para alimentar uma família. O Alto Cônsul devolveu os pedidos com uma pergunta. “Quem mandou nossos filhos à guerra sem ouvir o conselho?”';
    C.cacada.texto[0].se.semMarca='deixou-flores';
    C.cacada2.texto='Nalavara reconhece os passos na trilha. Ergue a cabeça devagar.\n\n“Desta vez, o que vieram me dizer?”';
    C.bosque19.quem='Vozes de Grodd';
    C.bosque19.texto='Uma família de Grodd deixou um recado com os intérpretes. “A Senhora perdeu o homem que amava. Minha mãe me contou essa história e eu contei a meus filhos. Quem vai contar a história deles se nenhum voltar?”';
    F.RELATOS={
      irta:'Irta segura a mão do filho diante do espelho. “Minha mãe dizia que os homens mataram o amado da Senhora. A mãe dela também dizia. Eu acredito. Só queria saber por que o meu menino tinha de morrer por isso.”',
      hask:'Hask abre um caderno de soldos. “Este aqui perdeu o pai na primeira marcha. A Senhora diz que ninguém deve esquecer Thatoryl. O menino perguntou se alguém vai lembrar do pai dele.”'
    };
    C.bosque20.texto+='\n\nNa folha seguinte, o mago riscou a palavra “acidente”. Embaixo escreveu “responsabilidade minha”.';
    C.bosque22.texto+='\n\n“Meu pai me ensinou a reconhecer este selo antes que eu soubesse ler. Disse que qualquer pessoa, ao vê-lo, saberia que podia confiar em nós.”';
    C.bosque24.opcoes[0].rotulo='Preparar o selo para a Caçada (35 de arcano no confronto)';
    C.bosque24.opcoes[1].texto='O mestre recolheu o giz. Azoun assinou a ordem de dispensar os magos. Restam a palavra e as armas.';
    C.bosque24.opcoes[1].rotulo='Dispensar os magos e renunciar à prisão';
    C.bosque11.quando.marca.push('curandeiros');
    C.bosque18.quando.marca.push('autor-protegido');
    C.bosque23.quando.marca.push('chave-elfa');
    C.bosque23.opcoes[0].texto='“Ele acabou fazendo seis degraus”, responde a voz. Ao acordar, um sentinela desenha a casa de memória.';
    C.bosque21.quando.ato=5;
    F.PISTAS['rei-antigo'].texto='Thatoryl Elian morreu durante uma caçada da Coroa. Sua noiva, a maga élfica Lorelei Alavara, jurou vingança. Anos depois, um ritual de Alta Magia salvou sua vida e a transformou em Nalavara.';
    for(const id of ['cacada','cacada2']) C[id].opcoes.push({
      id:'conter',se:{marca:'selo-pronto'},rotulo:'Fechar a segunda prisão',nota:'Nalavara será banida viva. As legiões ainda podem lutar.',
      ef:{arcano:-35,marca:['op-prisao','op'],frente:{sequoias:false,porta:false},agenda:{carta:'desfecho',em:0}},
      texto:'Os magos fecham o círculo. Por um instante, a sombra que fica na relva tem a forma de uma mulher. “Quanto tempo, desta vez?” O último traço de giz apaga a voz.'});
    // O catálogo resumido do Hall foi montado antes das variantes dinâmicas.
    for(const id of [...F.SEQUOIAS,'sequoias','cacada']){
      for(const o of C[id].opcoes){
        const q=D.CARTAS[id].opcoes.find(x=>x.id===o.id);
        if(q){q.nome=o.rotulo;q.eco=o.texto;}
        else D.CARTAS[id].opcoes.push({id:o.id,nome:o.rotulo,eco:o.texto,marca:'op-prisao'});
      }
    }
    D.CARTAS.cacada.opcoes.push({id:'preparar',nome:'Aguardar os magos e preparar o selo',eco:'A última linha aguarda sua ordem.'},
      {id:'reservar',nome:'Voltar com a reserva de arcano',eco:'O círculo fica sob guarda.'});
    // O Hall compara uma resposta por etapa. As cartas jogáveis conservam os IDs antigos.
    D.CARTAS.arquivo2={...D.CARTAS.arquivo,titulo:'A segunda pesquisa de Tanalasta',quando:{ato:[5]},
      opcoes:D.CARTAS.arquivo.opcoes.filter(o=>o.id!=='resumo')};
    const opcoes=D.CARTAS.cacada.opcoes.map(o=>{
      const original=C.cacada2.opcoes.find(v=>v.id===o.id);
      return original?{...o,nome:original.rotulo,eco:original.texto}:o;
    }).concat({id:'aguardar',nome:'Aguardar notícias dos arquivos',eco:'O mensageiro voltou a Suzail.'});
    F.RETORNOS_CACADA=['cacada2','cacada3','cacada4','cacadaSeguinte'];
    F.RETORNOS_CACADA.forEach((id,i)=>{
      D.CARTAS[id]={titulo:i===3?'A Caçada · último retorno após o terceiro':'A Caçada · '+(i+1)+'º retorno',
        arte:C.cacada2.arte,quando:{ato:[5]},opcoes};
    });
    F.FINAIS.principais.splice(1,0,{id:'prisao',nome:'A Segunda Prisão',arte:arte(13),venceu:true,quando:{marca:'op-prisao',rota:['vitoria','tempo']},
      texto:'No primeiro inverno, Azoun enviou guardas para vigiar o círculo. No segundo, mandou construir uma casa para eles. No terceiro, chegou a primeira pergunta de um menino nascido ali.\n\n“Pai, quem está cantando debaixo das árvores?”'});
    F.FINAIS.ecos.push({id:'memoria-sequoias',titulo:'A memória das Sequoias',quando:{marca:['viu-ritual','guardou-pagina','queimou-pagina']},texto:[
      {se:{marca:'queimou-pagina'},texto:'No lugar da folha destruída, os copistas encontraram apenas o desenho de um anel marcado na página seguinte.'},
      {se:{marca:'op-prisao'},texto:'O livro de guarda registra o nome da prisioneira, Lorelei Alavara. A coluna reservada ao dia de soltura ficou vazia.'},
      {se:{marca:'op-nome'},texto:'A primeira muda junto ao memorial recebeu uma placa com o nome de Thatoryl Elian.'},
      {se:{marca:'op-dragoa'},texto:'Ao lado do registro da batalha, Tanalasta acrescentou os dois nomes da morta. Lorelei Alavara. Nalavara.'},
      {se:{marca:'op-paz'},texto:'Os filhos de Grodd ainda aprendem a história de Lorelei. Podem escolher se querem servir nas legiões.'},
      'Os sobreviventes levaram consigo a história da elfa que perdera o noivo e fizera um reino inteiro pagar por ele.']});
  }});
})();
