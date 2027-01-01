(function () {
  "use strict";
  const cards = {
    P01: [
      "O corvo de Arabel",
      "O sino da mina toca fora de hora. Na sala de Lioncourt, Maria recebe o corvo e lê duas vezes a mesma linha. — Meu pai não voltará de Arabel. — Lá embaixo, as forjas continuam acesas. Ninguém ainda sabe que o senhor de Hillmarch morreu.",
      [
        [
          "Proclamar lealdade ao rei",
          "O arauto lê o juramento; a cidade sabe de que lado está.",
          "Registra compromisso público com Phelles.",
        ],
        [
          "Ouvir os comandantes",
          "Os oficiais são chamados antes de qualquer proclamação.",
          "Registra prioridade de conselho.",
        ],
        [
          "Buscar quem está fora das muralhas",
          "Mensageiros recebem a ordem de avisar os caminhos.",
          "Registra prioridade de acolhimento; sem alterar censo-base.",
        ],
      ],
      "Gatilho: Prólogo; notícia do assassinato de Virgílio. Documental adaptado.",
    ],
    P02: [
      "Um dia de reinado",
      "Maria põe o selo da casa sobre a mesa. — Eu poderia ocupar esta cadeira, meu filho. Mas não posso estar onde o dever exigirá que esteja. — Pela janela, Percival vê os telhados que agora lhe pertencem. Não parecem menores.",
      [
        [
          "Proteger primeiro os moradores",
          "Maria pede que o primeiro conselho escute os bairros.",
          "Prioridade narrativa civil.",
        ],
        [
          "Preparar a defesa",
          "Gautier recebe a palavra no conselho.",
          "Prioridade narrativa militar.",
        ],
        [
          "Dividir responsabilidades",
          "As listas de civis e soldados são abertas lado a lado.",
          "Prioridade equilibrada.",
        ],
      ],
      "Gatilho: Prólogo; P01 concluído. Documental adaptado.",
    ],
    P03: [
      "Os últimos comboios",
      "A Dragon Trail enche-se de carroças. Um mercador quer partir, uma família pede entrada, um oficial conta os animais. — Se os portões se fecharem hoje — diz o oficial —, ninguém saberá quando os abriremos de novo.",
      [
        [
          "Acolher quem chegar",
          "O Pouso do Cobre prepara o último abrigo da estrada.",
          "Registra valor de acolhimento; sem bônus de censo no cenário fixo.",
        ],
        [
          "Priorizar carregamentos",
          "Os depósitos recebem ordens de conferir as últimas cargas.",
          "Registra valor de reserva.",
        ],
        [
          "Organizar passagem limitada",
          "A portaria prepara uma lista de prioridades.",
          "Registra equilíbrio.",
        ],
      ],
      "Gatilho: Prólogo; P02 concluído. Proposta.",
    ],
    P04: [
      "Os portões se fecham",
      "O portão desce. O estrondo chega às oficinas e ao mercado. Gautier abre o livro de turnos. — A partir de agora, tudo o que atravessar esta porta terá importância. — O conselho espera suas primeiras instruções.",
      [
        [
          "Inspecionar os depósitos",
          "O escrivão indica de onde vem cada recurso.",
          "Abre tutorial de estoque.",
        ],
        [
          "Inspecionar as defesas",
          "O mapa mostra a distribuição da guarnição.",
          "Abre tutorial de muralhas.",
        ],
        [
          "Inspecionar os bairros",
          "As necessidades da cidade surgem no mapa.",
          "Abre tutorial de calor, saúde e alojamento.",
        ],
      ],
      "Gatilho: Prólogo; P03. Documental adaptado.",
    ],
    P05: [
      "Seis meses de inverno",
      "A primeira neve cobriu o cobre dos telhados. Depois vieram as rações menores, os quartos vazios e os nomes riscados das escalas. A cidade aprendeu a dormir com o estrondo das pedras. Seis meses se passaram. Agora, uma carta chega a Lioncourt.",
      [
        [
          "Abrir a carta",
          "Alturiak 11. Restam trinta dias até o auxílio.",
          "Inicia dia 1, carrega estado-base uma única vez.",
        ],
        [
          "Rever a cidade",
          "Os bairros e os estoques aguardam o primeiro conselho.",
          "Abre mapa em modo de leitura, sem avançar.",
        ],
      ],
      "Gatilho: Prólogo; P04. Montagem documental.",
    ],
    H01: [
      "O rei conseguiu contato",
      "Sevros fecha a porta antes de entregar o pergaminho. — É a palavra do rei. Ches 11, ao amanhecer. — Trinta dias. Percival dobra a carta e olha para os celeiros. Nenhuma palavra no papel alimenta um único habitante.",
      [
        [
          "Anunciar a data ao povo",
          "Os sinos chamam a cidade. Agora todos contam os dias.",
          "Promessa pública de informação, não de entrega antecipada; esperança +3 proposto uma vez.",
        ],
        [
          "Anunciar apenas que o auxílio está a caminho",
          "Os arautos falam do rei, sem revelar a data ao público.",
          "Informação parcial; esperança +1 proposto.",
        ],
        [
          "Restringir a notícia ao conselho",
          "A carta fica restrita ao comando. O povo continua esperando notícias.",
          "Registra sigilo; sem alterar contador.",
        ],
      ],
      "Gatilho: Dia 1 obrigatório; Percival recebe carta de Musgrave. Documental adaptado.",
    ],
    H02: [
      "O celeiro de Southgate",
      "O escrivão passa o dedo pela coluna de grãos. O número no livro deveria encher três depósitos. — Meu lorde, eu posso contar os sacos outra vez. Não posso fazer aparecer os que faltam. — Damien pede autorização para investigar.",
      [
        [
          "Abrir auditoria",
          "Os livros são lacrados; o resultado virá depois da investigação.",
          "50 trabalhadores e 5 agentes por 4 dias; requer acesso D03.",
        ],
        [
          "Negociar restituição",
          "O mensageiro leva os termos aos responsáveis identificados.",
          "Requer JU04 ou assinatura disponível; abre proposta, não entrega.",
        ],
        [
          "Adiar e proteger o restante",
          "O celeiro fecha as portas. O desvio ainda não foi esclarecido.",
          "Reserva de vigilância existente; investigação fica aberta.",
        ],
      ],
      "Gatilho: Dias 1–5; discrepância de estoque ainda não investigada. Documental.",
    ],
    H03: [
      "O pão dos soldados",
      "Um Dragão Púrpura divide o pão com o filho de um carregador. O sargento o chama de volta à fila. — Meu lorde, quem sobe à muralha precisa ter pernas para descer. — Do outro lado, uma mulher segura uma tigela vazia.",
      [
        [
          "Manter distribuição igual",
          "A fila segue a mesma medida para todos.",
          "AL01/02/03 vigente e sem prioridade conflitante; prévia da demanda.",
        ],
        [
          "Priorizar defensores",
          "Os postos recebem primeiro. Os bairros veem a diferença.",
          "AL05 ou assinatura; redistribui meta real.",
        ],
        [
          "Priorizar vulneráveis",
          "As cozinhas anotam os mais necessitados. A guarda aguarda.",
          "AL04 ou assinatura; redistribui meta real.",
        ],
      ],
      "Gatilho: Dias 1–7; cobertura alimentar projetada insuficiente. Proposta.",
    ],
    H04: [
      "O inverno mata",
      "Aliénor chega com as mãos vermelhas de frio. — Há casas onde a água congela durante a noite. {se houve mortes: O registro traz {óbitos_frio} nomes.} Não temos lenha para todos os pedidos. Diga-me onde acenderemos as próximas fogueiras.",
      [
        [
          "Aquecer os bairros mais frios",
          "As equipes recebem os endereços de maior exposição.",
          "HA02 se necessária; distribui combustível existente.",
        ],
        [
          "Priorizar cozinhas e postos",
          "As instalações essenciais recebem as cargas primeiro.",
          "HA07 se necessária; usa a mesma oferta.",
        ],
        [
          "Dividir pelo consumo",
          "As carroças repartem o combustível possível, sem prometer calor integral.",
          "Ajusta plano de distribuição; respeita estoques.",
        ],
      ],
      "Gatilho: Dias 2–8; frio ou óbitos por exposição registrados. Documental condicionado.",
    ],
    H05: [
      "A cidade queima sua própria história",
      "Aliénor desenrola uma planta com casas marcadas. — Estão vazias. As vigas ainda prestam. Se esperarmos que o frio as derrube, perderemos até a madeira. — Uma das casas pertenceu a uma família que deixou Hillmarch antes do cerco.",
      [
        [
          "Desmontar lotes vazios",
          "A primeira casa recebe a marca de desmonte.",
          "HA04 ou assinatura; 100 trabalhadores/lote, rendimento 350 combustível+10 madeira após conclusão.",
        ],
        [
          "Concentrar moradores em abrigos",
          "Os responsáveis conferem camas e famílias.",
          "HA01 e vagas/rota; abre plano de realocação sem lenha grátis.",
        ],
        [
          "Preservar as casas",
          "As marcas são retiradas da planta. A cidade terá de buscar outro calor.",
          "Adia desmonte; sem rendimento.",
        ],
      ],
      "Gatilho: Dias 2–10; B12 disponível. Documental adaptado.",
    ],
    H06: [
      "O preço do silêncio",
      "Sevros deposita um estojo quase vazio na mesa. — Posso manter contato com a Coroa ou guardar parte disto para a defesa. Não posso prometer os dois sem saber o que ainda temos.",
      [
        [
          "Manter comunicação oficial",
          "A próxima comunicação entra na escala arcana.",
          "FE06/lei aplicável; 3 componentes e 2 magos por operação.",
        ],
        [
          "Reservar componentes para defesa",
          "O estoque fica reservado às operações defensivas.",
          "FE05 ou distribuição compatível; sem consumo imediato.",
        ],
        [
          "Pausar comunicação",
          "Sevros fecha o estojo. As notícias seguintes poderão ser incompletas.",
          "Cancela operações futuras não confirmadas; não altera data do auxílio.",
        ],
      ],
      "Gatilho: Dias 2–12; Sevros disponível e componentes escassos. Proposta.",
    ],
    H07: [
      "Desertores",
      "Gautier traz o relatório da troca de guarda. — Faltam {desertores} homens. Não estão na enfermaria nem nos alojamentos. — Damien acrescenta os nomes das famílias. — O parentesco não é prova, meu lorde.",
      [
        [
          "Investigar individualmente",
          "Os familiares são ouvidos separadamente, sem sanção automática.",
          "JU01/JU03; agentes disponíveis; nenhum retorno automático.",
        ],
        [
          "Aplicar sanção coletiva",
          "O decreto causa temor entre famílias que ainda aguardam notícias.",
          "JU05 vigente; somente bens identificados; efeito abstrato de medo/legitimidade.",
        ],
        [
          "Oferecer retorno condicionado",
          "A oferta é registrada. Não há confirmação de retorno.",
          "JU04; abre oferta; só reintegra quem retornar verificado.",
        ],
      ],
      "Gatilho: Dias 3–12; deserção efetivamente registrada. Documental condicionado.",
    ],
    H08: [
      "Pão no campo inimigo",
      "Do alto da muralha, os homens veem pão erguido diante dos estandartes inimigos. {se desertores identificados: Entre as figuras, reconhecem alguns dos ausentes.} Um miliciano pergunta: — Eles têm o que nós não temos. Por quê?",
      [
        [
          "Distribuir uma ração extraordinária",
          "As tigelas recebem exatamente o que foi separado.",
          "Estoque e cozinha suficientes; registra entrega real e consumo.",
        ],
        [
          "Explicar o plano de abastecimento",
          "O oficial lê o relatório, inclusive o que ainda falta.",
          "Mostra fontes e previsões verificadas; sem bônus fictício.",
        ],
        [
          "Restringir a notícia",
          "A ordem circula. Os homens ainda lembram o que viram.",
          "AU05 ou assinatura; efeitos de medo/rumor, UI mantém fatos.",
        ],
      ],
      "Gatilho: Dias 4–15; após H07 ou propaganda inimiga confirmada. Documental condicionado.",
    ],
    H09: [
      "A oferta",
      "O arauto de Quendolin apresenta uma carta: mulheres, crianças e idosos poderão deixar a cidade sob condições. Maria lê até o fim. — Uma promessa no papel não é uma estrada segura. Mas fechar a porta também é uma decisão.",
      [
        [
          "Recusar a oferta",
          "A resposta volta ao campo. A cidade continua cercada.",
          "Registra recusa; mantém população e consumo.",
        ],
        [
          "Exigir garantias de passagem",
          "O mensageiro parte com os termos; nenhuma família foi movida.",
          "EX04; negociação pendente, sem saída automática.",
        ],
        [
          "Preparar evacuação condicionada",
          "As listas são preparadas, mas ninguém parte sem confirmação.",
          "EX06 apenas com rota/destino confirmados; abre S16.",
        ],
      ],
      "Gatilho: Dias 4–15; canal de trégua e oferta confirmada. Documental adaptado.",
    ],
    H10: [
      "Grande Revelação",
      "Em outras cidades, as pessoas se reúnem para celebrar a Grande Revelação. Em Hillmarch, as portas permanecem fechadas contra o vento. Uma sacerdotisa pergunta se poderá acender velas para quem já não tem casa.",
      [
        [
          "Permitir vigília",
          "O santuário recebe os que conseguem chegar.",
          "FE01 ou autorização compatível; capacidade/tempo local.",
        ],
        [
          "Manter as restrições vigentes",
          "A praça permanece vazia. As orações ficam nas casas.",
          "Sem custo novo; registra recusa.",
        ],
        [
          "Organizar refeição coletiva",
          "A cozinha prepara as porções autorizadas.",
          "AL06 e estoque/cozinha; entrega e consumo reais.",
        ],
      ],
      "Gatilho: Janela Alturiak 14; notícia chega e campanha ativa. Documental adaptado.",
    ],
    H11: [
      "Poços sob suspeita",
      "Uma carregadora traz um balde com cheiro estranho. O responsável pelo poço insiste que a água sempre teve aquele gosto. — Não chamarei isso de sabotagem sem prova — diz Sevros. — Mas também não a distribuirei sem saber.",
      [
        [
          "Inspecionar e separar água suspeita",
          "O poço entra em inspeção.",
          "Equipe/diagnóstico; água suspeita indisponível até validação.",
        ],
        [
          "Fechar temporariamente",
          "As filas são enviadas aos demais poços acessíveis.",
          "Desativa produção do poço; recalcula rotas e autonomia.",
        ],
        [
          "Manter sob vigilância",
          "O posto registra cada carga enquanto a análise continua.",
          "Somente água confirmada potável distribuída; equipe de vigilância.",
        ],
      ],
      "Gatilho: Dias 5–16; alerta de água/rumor verificado. Proposta.",
    ],
    H12: [
      "O turno que não termina",
      "Um mineiro adormece sentado à porta da oficina. Aliénor segura duas escalas. — Se eu mandar os mesmos homens à muralha, terminamos mais cedo. Amanhã talvez não tenhamos os mesmos homens em condições de trabalhar.",
      [
        [
          "Turno normal ou descanso",
          "A obra continua mais devagar; a equipe recebe sua escala.",
          "TR01/TR04; recalcula prazo e fadiga.",
        ],
        [
          "Autorizar turno estendido",
          "O novo turno é anunciado; a previsão mostra o custo futuro.",
          "TR02 e assinatura se necessária; +15% capacidade, +8 fadiga.",
        ],
        [
          "Convocar voluntários",
          "Os nomes são recolhidos. A equipe final depende da adesão.",
          "TR05; somente aptos disponíveis, eventual promessa de ração.",
        ],
      ],
      "Gatilho: Dias 5–20; equipe sobrecarregada ou obra atrasada. Proposta.",
    ],
    H13: [
      "O filho do ferreiro",
      "Gautier escolta um rapaz de quinze anos. — Um soldado morreu durante o roubo de pão. — O ferreiro não fala. O filho olha para o chão. A cidade quer saber se a fome muda o significado da palavra justiça.",
      [
        [
          "Manter sob custódia e adiar",
          "O nome entra no livro de casos, sem sentença.",
          "Caso pendente; requer prisão acessível; retorna H45.",
        ],
        [
          "Julgar com defesa",
          "O rapaz será ouvido. A sentença ainda não existe.",
          "JU01; aloca audiência e prova.",
        ],
        [
          "Determinar julgamento de emergência",
          "O caso segue ao tribunal de emergência. As famílias pedem resposta.",
          "JU02 vigente; decisão abstrata, contestação e custo social.",
        ],
      ],
      "Gatilho: Dias 7–17; incidente documentado recriado somente se roubo/violência material ocorrer e personagem disponível. Documental condicionado.",
    ],
    H14: [
      "A doença",
      "Maria traz uma lista de doentes. — A Mão de Santo Lou não nos pertence para que escolhamos quem merece viver. Posso organizar grupos de vinte por dia, se houver gente para acompanhá-los. — A enfermaria já tem sua própria fila.",
      [
        [
          "Priorizar doentes civis elegíveis",
          "A triagem registra os primeiros elegíveis.",
          "SA05; até 20/dia; pacientes únicos e acesso.",
        ],
        [
          "Priorizar feridos elegíveis",
          "A lista é reorganizada para os feridos.",
          "SA05; mesma capacidade, sem duplicar atendimento.",
        ],
        [
          "Repartir a capacidade",
          "Maria recebe duas listas, uma capacidade.",
          "SA05; divide 20 vagas e preserva triagem clínica.",
        ],
      ],
      "Gatilho: Dias 8–20; casos reais de febre em D06 ou bairro acessível. Documental adaptado.",
    ],
    H15: [
      "A enfermaria não tem leitos",
      "O curandeiro move um banco para abrir espaço. — Não é mais uma questão de ervas. Não tenho onde pôr os que chegam. — Um paciente aguarda no corredor, coberto com o próprio casaco.",
      [
        [
          "Adaptar enfermaria",
          "A obra é marcada. Os leitos ainda não estão disponíveis.",
          "B21; 15 madeira/15 pedra/5 metal, 3 dias/45 equipe; operação depois.",
        ],
        [
          "Organizar quarentena assistida",
          "Os pacientes elegíveis são transferidos apenas quando houver lugar.",
          "SA04/B22; vagas e água/calor reais.",
        ],
        [
          "Manter a prioridade atual",
          "O curandeiro conserva a escala. A fila não desaparece.",
          "Preserva triagem vigente; filas e consequências reais.",
        ],
      ],
      "Gatilho: Dias 8–24; demanda clínica acima da capacidade. Proposta.",
    ],
    H16: [
      "A moeda que não alimenta",
      "Kalmenor abre um cofre. Lingotes repousam em fileiras perfeitas. — Isto sustentou o reino durante gerações. — O escrivão olha a janela. — E nesta manhã não sustentou uma criança.",
      [
        [
          "Reservar cobre para trocas",
          "Os lingotes ficam separados para uma oferta real.",
          "Bloqueia quantidade escolhida para contratos, não gera comida.",
        ],
        [
          "Autorizar conversão industrial",
          "O mestre de forja recebe a ordem e seus custos.",
          "Receita válida e oficina; caso não implementada, desabilitar.",
        ],
        [
          "Preservar tesouro e registrar crédito",
          "O livro de dívidas recebe novas linhas, não novos sacos.",
          "Crédito só com contraparte; sem estoque fictício.",
        ],
      ],
      "Gatilho: Dias 8–24; tesouro/cobre disponível e comida baixa. Proposta.",
    ],
    H17: [
      "As oficinas às escuras",
      "O mestre da fundição aponta para o braseiro apagado. — Sem fogo não faço ferramentas. Com fogo, gasto a lenha que pediram os abrigos. — Lá fora, as chaminés quase não fumegam.",
      [
        [
          "Reabrir oficina interna",
          "A ordem entra no plano de produção.",
          "B08/B26 operacional; alocar combustível/insumos previstos.",
        ],
        [
          "Autorizar produção limitada",
          "A oficina recebe apenas a cota aprovada.",
          "Define capacidade proporcional aos recursos; sem bônus extra.",
        ],
        [
          "Manter fechamento",
          "A fuligem esfria. As ferramentas esperam.",
          "Desativa receitas; conserva insumos.",
        ],
      ],
      "Gatilho: Dias 8–24; forja inativa ou disputa combustível/segurança. Proposta.",
    ],
    H18: [
      "Um funeral sem túmulo",
      "Um homem deixa um pedaço de pano sobre a mesa de Maria. — Não peço uma lápide. Só peço saber onde me despedir. — O curandeiro lembra que a cidade não pode ignorar o saneamento.",
      [
        [
          "Permitir despedida supervisionada",
          "A família recebe um horário para o rito.",
          "SA07; equipe e recursos reais; sem negar saneamento.",
        ],
        [
          "Manter destinação sanitária sem reunião",
          "O registro identifica os mortos; a despedida fica limitada.",
          "SA07/regime vigente; reação de famílias.",
        ],
        [
          "Organizar sepultamento se viável",
          "O responsável confirma o local antes de autorizar.",
          "Espaço, acesso e avaliação sanitária; caso contrário desabilitar.",
        ],
      ],
      "Gatilho: Dias 8–26; óbitos reais e pedido de famílias. Proposta.",
    ],
    H19: [
      "A promessa da praça",
      "Uma representante dos bairros deixa a petição no conselho. — Não prometemos trabalhar mais por palavras. Diga-nos quanto pão haverá e quando. Se não puder, diga agora.",
      [
        [
          "Aceitar meta proposta",
          "A praça recebe a meta escrita, com data.",
          "Cria promessa com grupo, métrica, prazo e custo previsto.",
        ],
        [
          "Negociar meta menor",
          "Os representantes levam a contraproposta aos bairros.",
          "Cria promessa mensurável revisada; aceitação registrada.",
        ],
        [
          "Recusar com transparência",
          "A resposta é registrada. O pedido continua sem solução.",
          "Sem promessa; reação conforme necessidade.",
        ],
      ],
      "Gatilho: Dias 5–25; petição material e nenhuma promessa igual ativa. Proposta.",
    ],
    H20: [
      "Missiva do fronte norte",
      "A missiva descreve Tyrluk em mãos aliadas, pressão sobre Torrinville, preparativos em Eveningstar e a rendição de Tilverton. Horselands jurou apoio; colunas de Shieldmark e Elfhold movimentam-se. — O reino não está parado — diz Sevros. — Mas estas notícias têm datas diferentes.",
      [
        [
          "Divulgar o resumo verificado",
          "Os arautos leem apenas o que consta na missiva.",
          "Atualiza mapa regional e informação pública; sem deslocar auxílio.",
        ],
        [
          "Buscar confirmação adicional",
          "Uma consulta entra na escala arcana.",
          "FE06; 3 componentes/2 magos, operação real.",
        ],
        [
          "Guardar para o conselho",
          "O mapa do conselho é atualizado; a praça não recebe anúncio.",
          "Informação disponível ao jogador, restrita narrativamente.",
        ],
      ],
      "Gatilho: Dia 11 (Alturiak 21) se ativa; notícias documentadas, não posição exata. Documental.",
    ],
    H21: [
      "Os nomes de Southgate",
      "Damien coloca o relatório diante de Percival. {se investigação confirmou trajetória histórica: Edric e Helena Merrow, Garrick e Eliza Vanholt, Oswin e Marian Tallowmere aparecem como responsáveis principais; os herdeiros sabiam dos lucros, não de toda a fraude.} — Temos {porções_localizadas} porções localizadas. — O pão pode voltar aos depósitos; a justiça ainda precisa de decisão.",
      [
        [
          "Julgar por responsabilidade individual",
          "O relatório separa culpados comprovados, suspeitos e inocentes.",
          "JU01/JU03; aplica apenas prova, recupera estoque localizado uma vez.",
        ],
        [
          "Requisitar bens identificados",
          "Os bens autorizados são transferidos mediante registro.",
          "AL07/JU06; ledger e compensação aplicável; sem duplicar grãos.",
        ],
        [
          "Negociar restituição",
          "Os termos são oferecidos aos responsáveis comprovados.",
          "JU04; contrato, não crédito instantâneo; porções já entregues não repetem.",
        ],
      ],
      "Gatilho: Após auditoria/restituição concluída (pode ser dia 4); culpados só com prova, sem esperar dia 11. Documental condicionado.",
    ],
    H22: [
      "Terrenos sem casas",
      "Aliénor retorna com a lista de lotes. — {lotes_demolidos} casas já não estão de pé. Recuperamos {combustível_confirmado} cargas e {madeira_confirmada} unidades de madeira. — O mapa agora tem espaços que ontem eram ruas.",
      [
        [
          "Distribuir tecidos recuperados",
          "Os tecidos encontrados são destinados aos necessitados.",
          "Somente se estoque têxtil/evento material confirmado; logística.",
        ],
        [
          "Reservar materiais para defesa",
          "O pátio de reparos recebe os materiais separados.",
          "Redistribui somente estoque existente.",
        ],
        [
          "Rever alojamentos",
          "Os responsáveis conferem a ocupação dos bairros.",
          "HA01/vagas; replaneja calor e circulação.",
        ],
      ],
      "Gatilho: Após primeiro desmonte concluído; não se não houve demolição. Documental condicionado.",
    ],
    H23: [
      "O sexto nome",
      "Julio Hale aperta as mãos. — Eu ouvi os outros falarem de fuga. Pensei que fosse conversa de fogueira. Não fui com eles. — Damien confirma a diferença entre omissão e deserção. A decisão não é simples.",
      [
        [
          "Absolver da deserção",
          "Hale deixa a custódia quando a ordem é executada.",
          "Registra absolvição conforme prova; eventual omissão separada.",
        ],
        [
          "Aplicar sanção proporcional",
          "O caso recebe decisão individual.",
          "JU01; julgamento da omissão, abstrato; registra resultado.",
        ],
        [
          "Adiar o julgamento",
          "Hale volta à espera. Nenhuma sentença foi proferida.",
          "Mantém caso pendente; custo de custódia, H45.",
        ],
      ],
      "Gatilho: Após H07 e investigação confirmar Hale vivo/detido e omissão. Documental.",
    ],
    H24: [
      "A mão do santo",
      "Uma mulher retorna ao bairro acompanhada de um parente. — Ontem não conseguia levantar da cama. Hoje voltei para casa. — Maria recebe uma fila maior. — Não prometam a todos o que podemos fazer por vinte.",
      [
        [
          "Manter turnos supervisionados",
          "A lista de amanhã é organizada por capacidade.",
          "SA05; 20/dia teto; sem cura duplicada.",
        ],
        [
          "Priorizar gravidade",
          "Maria e os curandeiros revêem os casos elegíveis.",
          "SA05 e triagem; mesma capacidade.",
        ],
        [
          "Limitar temporariamente acesso",
          "O sacrário anuncia a restrição e seu motivo.",
          "Se risco/rota, suspende operação; informa fila e necessidade.",
        ],
      ],
      "Gatilho: Após primeira cura/atendimento confirmado de B15. Documental adaptado.",
    ],
    H25: [
      "A mina em silêncio",
      "Kalmenor bate a ponta da bengala contra a pedra. — Conheço este som. Não me agrada. — Os homens esperam junto ao acesso. A mina pode dar recursos; também pode exigir mais do que oferece.",
      [
        [
          "Inspecionar e reforçar",
          "O acesso permanece fechado até a avaliação.",
          "Equipe e insumos de projeto; produção suspensa no trecho.",
        ],
        [
          "Suspender extração",
          "Os homens retornam à superfície.",
          "Pausa receita e libera equipe após saída confirmada.",
        ],
        [
          "Operar apenas áreas seguras",
          "O mestre da mina marca as áreas liberadas.",
          "Limita capacidade ao setor confirmado.",
        ],
      ],
      "Gatilho: Dias 11–25; risco de galeria ou equipe insuficiente. Proposta.",
    ],
    H26: [
      "O mensageiro que não voltou",
      "A mesa de Sevros conserva um espaço para a resposta que não chegou. — Não sabemos se houve atraso na mensagem. Sabemos a data do socorro. Uma coisa não muda a outra.",
      [
        [
          "Solicitar confirmação",
          "A consulta foi autorizada, sem mudar o relógio.",
          "FE06 e recursos; inteligência adicional.",
        ],
        [
          "Esperar a resposta",
          "O relatório permanece incompleto.",
          "Sem consumo extra; incerteza explícita.",
        ],
        [
          "Informar a incerteza",
          "O arauto distingue o que sabemos do que ignoramos.",
          "Notícia pública factual; esperança depende de reação.",
        ],
      ],
      "Gatilho: Dias 11–26; resposta de comunicação pendente. Proposta.",
    ],
    H27: [
      "A fome volta",
      "O escrivão volta ao conselho com um número curto demais. — Com as entregas confirmadas, restam {autonomia_comida} dias. — Não há tempo para contar com sacos que ainda não existem.",
      [
        [
          "Rever ração",
          "As cozinhas recebem a meta revisada.",
          "AL02/03 se elegível, assinatura/cooldown; previsão atualizada.",
        ],
        [
          "Buscar entrega negociada",
          "O pedido segue ao interlocutor.",
          "EX04/05 e canal; inicia contrato, não entrega.",
        ],
        [
          "Recuperar fonte conhecida",
          "O depósito recebe uma ordem de trabalho.",
          "Projeto de depósito/busca disponível; equipe e prazo.",
        ],
      ],
      "Gatilho: Qualquer dia após dia 5; autonomia confiável <2 dias, novo contexto. Proposta.",
    ],
    H28: [
      "Entre a lei e a fé",
      "Maria deixa uma lista de famílias sobre a mesa. Damien deposita ao lado os relatórios de segurança. — Temos de proteger estas pessoas — diz ela. — Também temos de saber quem ameaça a cidade — responde ele. Ambos olham para Percival.",
      [
        [
          "Garantir fiscalização e recurso",
          "O conselho registra limites para as decisões.",
          "JU01/AU02 se aplicável; revisão e equipe.",
        ],
        [
          "Concentrar autoridade",
          "A ordem concentra as decisões; não cria novos agentes.",
          "AU03/07 se gatilho e assinatura; efeitos sociais da lei.",
        ],
        [
          "Separar atribuições",
          "Cada responsável recebe sua lista.",
          "Ajusta escala de assistência e investigação, sem dupla alocação.",
        ],
      ],
      "Gatilho: Dias 12–27; divergência legal ou social real; Maria e Damien disponíveis. Proposta.",
    ],
    H29: [
      "Relatório de moral",
      "O relatório reúne quatro coisas que não cabem na mesma coluna: {curas_confirmadas} atendimentos, {comida_recuperada} porções recuperadas, {promessas_cumpridas} promessas cumpridas e {promessas_rompidas} rompidas. A moral civil é {moral_civil}/100. — Não posso chamar isto de esperança sem ouvir a cidade — diz Maria.",
      [
        [
          "Publicar o balanço",
          "Os bairros recebem o relatório.",
          "Informação factual; sem ajuste fixo de moral.",
        ],
        [
          "Ouvir os setores críticos",
          "Os representantes trazem suas necessidades.",
          "Abre petições elegíveis; nenhuma promessa automática.",
        ],
        [
          "Manter relatório interno",
          "O documento fica no conselho.",
          "Sem alteração artificial de indicadores.",
        ],
      ],
      "Gatilho: Dia 18 (Alturiak 28), campanha ativa; usa métricas reais. Documental adaptado.",
    ],
    H30: [
      "A última noite de descanso",
      "Gautier estende as escalas de guarda. — Os sitiantes sabem que o tempo corre contra eles. Os nossos homens sabem também. Se passarem a noite inteira acordados, amanhã terão de defender a cidade mesmo assim.",
      [
        [
          "Rodar guarnições",
          "A escala é refeita com os homens disponíveis.",
          "Redistribui efetivo e descanso real.",
        ],
        [
          "Aumentar vigilância",
          "Os postos recebem reforço apenas de onde foi retirado.",
          "Usa efetivo real; fadiga segundo escala.",
        ],
        [
          "Priorizar obras",
          "Os mestres de obra recebem prioridade.",
          "Equipes e materiais; previsão de defesa atualizada.",
        ],
      ],
      "Gatilho: Dias 19–20; cerco ativo e pressão crescente. Proposta.",
    ],
    H31: [
      "O cerco se fecha",
      "O chão vibra. Um ajudante do conselho recolhe o pó que cai da abóbada. Os ataques se intensificam, e os mensageiros de cada setor chegam com notícias diferentes. — Agora vão tentar terminar isto antes do rei — diz Gautier.",
      [
        [
          "Priorizar segmentos críticos",
          "As ordens são enviadas aos setores escolhidos.",
          "Aloca reparo 150 equipe/5 madeira/15 pedra/2 metal por lote; ganho real.",
        ],
        [
          "Preparar abrigos e brigadas",
          "Os responsáveis atualizam destinos e escalas.",
          "HA01/TR07 se aplicável; vagas/equipes reais.",
        ],
        [
          "Buscar cessação de hostilidades",
          "O conselho prepara proposta enquanto o cerco continua.",
          "EX04 e canal; abre H36/S09, sem trégua automática.",
        ],
      ],
      "Gatilho: Dia 20; cerco ativo; escalada econômica dia 21. Documental adaptado.",
    ],
    H32: [
      "O bairro em chamas",
      "A fumaça encobre parte de {bairro}. Aliénor chega antes do sino. — Temos gente para acudir os moradores ou preservar mais estruturas. Não para fazer tudo ao mesmo tempo. — O mapa já mostra os edifícios atingidos.",
      [
        [
          "Priorizar resgate",
          "As equipes recebem a lista de moradores.",
          "Reserva brigadas e vagas; só confirma pessoas resgatadas após resolução.",
        ],
        [
          "Priorizar contenção",
          "A brigada assume os focos acessíveis.",
          "Água/equipe disponíveis; dano calculado por setor.",
        ],
        [
          "Preservar defesa e retirar moradores",
          "O plano registra os locais abandonados e os riscos.",
          "Rota/vagas; reduz equipe de resgate se escolhida.",
        ],
      ],
      "Gatilho: Dias 20–30 ou incêndio confirmado antes. Proposta.",
    ],
    H33: [
      "Pedra sobre pedra",
      "O mestre de obras indica {segmento}. — Está em {integridade}/100. Posso reparar o que ainda se sustenta, mas não reconstruir o que já caiu com a mesma quantidade de pedra.",
      [
        [
          "Executar reparo diário",
          "A obra inicia; o ganho só aparece na resolução.",
          "Segmento reparável, 150 equipe e 5/15/2 materiais; +1,5 global equivalente.",
        ],
        [
          "Programar reconstrução",
          "O mestre apresenta o orçamento e o prazo.",
          "Projeto distinto validado e insumos; caso indisponível, bloquear.",
        ],
        [
          "Abandonar o setor e reorganizar",
          "O mapa marca o setor como não priorizado, não como reparado.",
          "Realoca efetivo e civis por rotas/vagas reais.",
        ],
      ],
      "Gatilho: Dias 20–30 ou segmento crítico confirmado. Proposta.",
    ],
    H34: [
      "Os magos cansados",
      "Sevros chega sem a túnica cerimonial. — Tenho {componentes} componentes e {magos_ativos} magos aptos. A cidade pede proteção, cura e notícias. A magia não é uma terceira reserva de homens.",
      [
        [
          "Priorizar proteção",
          "A proteção entra na escala, se houver insumos.",
          "FE05; 12 componentes/6 magos por operação de referência.",
        ],
        [
          "Priorizar triagem e cuidado",
          "Os pacientes são selecionados pela triagem.",
          "FE04; operação de 5 componentes/3 magos; atendimento real.",
        ],
        [
          "Priorizar comunicação ou repouso",
          "A escala informa qual operação foi autorizada.",
          "FE06 e custo 3/2 se comunicar; repouso sem produção.",
        ],
      ],
      "Gatilho: Dias 20–30; capacidade arcana ou componentes baixos. Proposta.",
    ],
    H35: [
      "O portão da cidade baixa",
      "A última carroça deixa a rua de {segmento}. Gautier traz um mapa com uma passagem marcada como inoperante. — Ainda temos Lioncourt. Não significa que ainda tenhamos lugar para todos lá.",
      [
        [
          "Transferir civis para área segura",
          "Os primeiros grupos são registrados no destino.",
          "Rota e vagas; movimento confirmado no ledger.",
        ],
        [
          "Reorganizar defesa interna",
          "A escala interna substitui a do setor perdido.",
          "Realoca guarnição existente, sem recuperar muro.",
        ],
        [
          "Solicitar trégua para retirada",
          "O pedido é enviado; a ameaça permanece até resposta.",
          "EX04/canal; acordo e rota devem ser confirmados.",
        ],
      ],
      "Gatilho: Segmento 0 ou acesso perdido, cerco ativo. Proposta.",
    ],
    H36: [
      "A bandeira branca",
      "Percival observa os estandartes no campo. A cidade já conhece os nomes das casas que mudaram de lado. — Uma guerra pode estar perdida antes que um general aceite isso. — O arauto espera a ordem junto à porta.",
      [
        [
          "Convocar Quendolin",
          "A bandeira sobe. A resposta ainda não chegou.",
          "EX04 ou assinatura; trégua proposta, só abre H37 se aceita.",
        ],
        [
          "Pedir mediação",
          "O pedido segue por via confirmada.",
          "Canal e mediador disponível; proposta pendente.",
        ],
        [
          "Continuar resistência",
          "O arauto retorna à guarda.",
          "Sem negociação nova; prossegue gestão.",
        ],
      ],
      "Gatilho: Dias 12–30; canal e Quendolin disponível, oportunidade política; original Alturiak 30. Documental adaptado.",
    ],
    H37: [
      "A dança do cerco",
      "A chuva escorre pelo machado do estandarte. — Lembro dos salões de Arabel — diz Quendolin. — Hoje me pede para abandonar minha casa. Se eu retirar meus homens, quem garante que Castelo Crag não desaparecerá? — Percival olha para a cidade. — Não posso dar a palavra do rei. Posso levar a ele o seu juramento. — E minha mãe? — Ela responderá por seus próprios atos.",
      [
        [
          "Oferecer aliança sob aprovação real",
          "Quendolin recebe os termos e pede resposta formal.",
          "Proposta de retirada e juramento; abre H38; não promete título unilateralmente.",
        ],
        [
          "Exigir capitulação sem concessões",
          "A comandante leva a exigência ao seu conselho.",
          "Proposta mais rígida; resposta depende do contexto.",
        ],
        [
          "Negociar trégua humanitária",
          "A discussão passa aos civis e prisioneiros.",
          "Proposta de suprimento/evacuação; sem fim automático.",
        ],
      ],
      "Gatilho: H36/S09 com encontro confirmado e ambos disponíveis. Documental adaptado, texto novo.",
    ],
    H38: [
      "As condições do acordo",
      "O pergaminho retorna com cláusulas marcadas. Quendolin exige garantias escritas; os oficiais de Percival lembram a autoridade da Coroa. — O que assinarmos hoje — diz o escrivão — deve poder ser cumprido amanhã.",
      [
        [
          "Aceitar termos verificáveis",
          "O acordo é registrado. O campo inimigo ainda será verificado.",
          "Confirma contrato com contrapartida, prazo e retirada efetiva; F02/F11 só após cumprimento.",
        ],
        [
          "Apresentar contraproposta",
          "O mensageiro leva a revisão.",
          "Mantém negociação, sem entrega fictícia.",
        ],
        [
          "Encerrar negociação",
          "A bandeira branca é recolhida quando a trégua terminar.",
          "Cancela proposta não confirmada, libera reservas conforme termos.",
        ],
      ],
      "Gatilho: Após proposta aceita para deliberação; contrato ainda não terminal. Proposta.",
    ],
    H39: [
      "A última dezdia",
      "O calendário recebe um novo mês. Restam dez resoluções noturnas. O pão está contado; o combustível, também. — O rei chega no amanhecer de Ches 11 — lembra Gautier. — Não prometo que as próximas noites serão leves.",
      [
        [
          "Rever abastecimento",
          "As previsões são atualizadas.",
          "Abre estoques/planejamento; nenhuma produção instantânea.",
        ],
        [
          "Rever muralhas e guarnições",
          "Os oficiais apresentam os setores críticos.",
          "Abre mapa defensivo e escala.",
        ],
        [
          "Rever negociações em aberto",
          "O conselho lista o que ainda pode ser concluído.",
          "Abre contratos e prazos; sem mudar data do socorro.",
        ],
      ],
      "Gatilho: Dia 21, Ches 1, cerco ativo. Proposta.",
    ],
    H40: [
      "O pão que prometemos",
      "A representante retorna com a cópia do compromisso. — Este foi o prazo que assinou. — O escrivão confere o registro: {status_promessa}. Na praça, não basta dizer que a intenção era boa.",
      [
        [
          "Reconhecer resultado e reparar",
          "O diário conserva o resultado e a nova medida.",
          "Aplica efeito de promessa uma vez; cria nova ação, não apaga ruptura.",
        ],
        [
          "Renegociar novo compromisso",
          "Os representantes recebem termos revisados.",
          "Somente se aceita; prazo e métrica novos, sem apagar passado.",
        ],
        [
          "Recusar nova promessa",
          "A ata registra a recusa.",
          "Preserva histórico e reação real.",
        ],
      ],
      "Gatilho: Dias 21–30 ou promessa vencida; compromisso real. Proposta.",
    ],
    H41: [
      "O conselho partido",
      "Os representantes não se levantam quando Percival entra. Um deles coloca duas listas sobre a mesa: necessidades não atendidas e promessas rompidas. — Não pedimos outra frase, meu lorde. Pedimos uma mudança que possamos ver.",
      [
        [
          "Conceder audiência e meta verificável",
          "O conselho aguarda a entrega acordada.",
          "Cria compromisso dentro do prazo, só resolve por resultado.",
        ],
        [
          "Reformar governo",
          "A reforma é registrada, não garante apoio imediato.",
          "AU02/alternativa elegível; cooldown e assinatura; avalia legitimidade.",
        ],
        [
          "Manter autoridade",
          "O conselho se dispersa sem acordo.",
          "Ultimato continua até reavaliação; possível F06 se ruptura confirmada.",
        ],
      ],
      "Gatilho: Ultimato válido: ≥90 insatisfação 2 noites, legitimidade ≤25, grupos ≥35%; 2 dias. Proposta.",
    ],
    H42: [
      "As últimas reservas",
      "Três pedidos chegam à mesma mesa: comida, medicina e material de reparo. O escrivão deixa as quantidades disponíveis visíveis. — Não há como autorizar todas as ordens como se os depósitos estivessem cheios.",
      [
        [
          "Proteger subsistência",
          "O plano mostra as obras adiadas.",
          "Aloca trabalho/estoques à comida e calor; retira de outra tarefa.",
        ],
        [
          "Proteger defesa",
          "Os setores recebem prioridade.",
          "Aloca materiais e efetivo; mostra carência civil projetada.",
        ],
        [
          "Dividir recursos e reduzir escopo",
          "Cada responsável recebe uma cota e um prazo.",
          "Plano proporcional, sem criar estoques.",
        ],
      ],
      "Gatilho: Dias 21–30; insuficiência de um ou mais recursos críticos. Proposta.",
    ],
    H43: [
      "A notícia nas montanhas",
      "{se inteligência confirmou sinais: Os vigias relatam estandartes nas estradas distantes.} {senão: A última comunicação ainda não foi confirmada.} Ches 11 permanece no calendário. — O rei virá — diz Gautier. — Precisamos estar aqui para recebê-lo.",
      [
        [
          "Preparar recepção segura",
          "O acesso é inspecionado dentro do possível.",
          "Realoca equipe/rota acessível; nenhuma entrega antes da data.",
        ],
        [
          "Manter defesa até amanhecer",
          "A guarnição recebe a última ordem de vigília.",
          "EX07 se escolhido; escala real.",
        ],
        [
          "Preparar assistência aos sobreviventes",
          "As enfermarias e cozinhas recebem sua escala.",
          "Aloca vagas, medicina e comida existentes.",
        ],
      ],
      "Gatilho: Dias 28–30; cerco ativo; sinais só se inteligência confirmar. Proposta.",
    ],
    H44: [
      "O último portão",
      "Gautier fecha o mapa sobre Lioncourt. — Se perdermos este acesso, o que restará da cidade dependerá das pessoas que conseguimos abrigar. — Maria não pergunta por quantas pedras ainda resistem. Pergunta por quantos moradores ainda esperam do lado de fora.",
      [
        [
          "Retirar civis para Lioncourt",
          "O registro acompanha cada grupo que chega.",
          "Vagas e rota confirmadas; transferência individualizada.",
        ],
        [
          "Negociar capitulação com garantias",
          "Os termos são enviados. Ainda não houve capitulação.",
          "EX04/canal; F04 só com acordo cumprido.",
        ],
        [
          "Manter resistência",
          "O comando mantém a posição; a cidade não recebe promessa de vitória.",
          "Escala e insumos reais; risco de F05 se queda confirmada.",
        ],
      ],
      "Gatilho: Dias 21–30; ameaça a Lioncourt ou acesso final crítico. Proposta.",
    ],
    H45: [
      "O julgamento que ficou",
      "O escrivão traz os processos ainda sem decisão. {casos_pendentes}. — A guerra pode acabar antes que estes nomes recebam resposta. O que ficará registrado em nome dos Evenhand?",
      [
        [
          "Concluir audiência",
          "O caso concluído recebe decisão individual.",
          "Personagem/prova/autoridade disponíveis; registra resultado real.",
        ],
        [
          "Negociar anistia ou restituição",
          "Os termos aceitos entram no registro.",
          "JU04 e elegibilidade; acordo confirmado.",
        ],
        [
          "Transferir competência ou manter pendente",
          "O livro conserva a questão para depois do cerco.",
          "Registra autoridade futura e estado; sem sentença inventada.",
        ],
      ],
      "Gatilho: Dias 21–30 ou antes de terminal se caso pendente e tempo; não forçar após final. Proposta.",
    ],
    H46: [
      "O sino de Lioncourt",
      "O sino de Lioncourt {se tocável: ecoa sobre as ruas}{senão: permanece mudo}. O registro conserva {sobreviventes_confirmados} sobreviventes, {evacuados_confirmados} evacuados em segurança e {mortos_confirmados} mortos. A cidade que começou esta história não é a mesma que chega ao fim.",
      [
        [
          "Ler o desfecho",
          "Exibe epílogo F correspondente.",
          "Seleciona final primário por causa terminal e variantes verificadas.",
        ],
        [
          "Abrir Livro do Cerco",
          "O registro mostra as decisões que transformaram a cidade.",
          "Somente leitura de histórico e mapa final.",
        ],
        [
          "Ver comparação",
          "As escolhas confirmadas são comparadas pela versão e dificuldade.",
          "Hall somente após persistência; se indisponível, mostrar motivo.",
        ],
      ],
      "Gatilho: Terminal confirmado ou amanhecer Ches 11; automático; não gasta turno. Proposta.",
    ],
    S01: [
      "As galerias esquecidas",
      "Kalmenor traz um mapa de quando as minas ainda eram novas. Há uma linha que termina onde nenhuma galeria atual termina. — Meu pai dizia que o cobre descia mais fundo do que os nossos homens ousavam ir. Talvez não encontremos nada. Talvez encontremos uma saída.",
      [
        [
          "Iniciar reconhecimento",
          "As equipes entram na escala de reconhecimento. Ainda não há alimento descoberto.",
          "EX01; projeto B30 com 180 trabalhadores, 30 madeira, 60 pedra e 20 metal por 7 dias; cobrar uma vez.",
        ],
        [
          "Estudar registros primeiro",
          "Kalmenor reúne os mapas que sobreviveram.",
          "Aloca equipe de investigação disponível; não inicia B30 nem revela saída.",
        ],
        [
          "Lacrar o acesso",
          "A passagem permanece fechada.",
          "Encerra proposta; pode reabrir por nova ação com requisitos.",
        ],
      ],
      "Gatilho: Dia 1–23; D04/U1 acessível, Kalmenor disponível e EX01 elegível; primeira descoberta.",
    ],
    S02: [
      "O ar das profundezas",
      "A equipe retorna carregando uma pedra úmida. — O ar vem de outro lugar. Não sabemos de onde. — Kalmenor aponta a linha que ainda falta desenhar no mapa. Atrás da antiga mina existe espaço que ninguém do conselho conhece.",
      [
        [
          "Reforçar acesso",
          "A passagem só será liberada após inspeção.",
          "Continua B30 se em execução; se obra concluída, exige orçamento adicional configurado, sem repetir cobrança.",
        ],
        [
          "Estudar amostras",
          "Os especialistas recebem as amostras identificadas.",
          "Encaminha material confirmado a especialistas; sem alimento disponível.",
        ],
        [
          "Pausar exploração",
          "O acesso recebe marca de risco e permanece sob avaliação.",
          "Suspende trabalho, preserva progresso e custos consumidos.",
        ],
      ],
      "Gatilho: S01, reconhecimento registra cavidade e passagem; não se rota desconhecida.",
    ],
    S03: [
      "A colheita sem sol",
      "Ao pé das pedras crescem formas pálidas que não viram o sol. Um mineiro pergunta se aquilo pode alimentar seus filhos. O curandeiro não toca a cesta. — Encontrar não significa poder comer.",
      [
        [
          "Avaliar alimento",
          "O recurso fica separado dos estoques potáveis e alimentares.",
          "SA06; reserva especialista e amostra; somente fonte validada desbloqueia coleta.",
        ],
        [
          "Organizar coleta após validação",
          "Os responsáveis delimitam a fonte acessível.",
          "Requer resultado seguro e rota; continua cadeia B30, sem estoque imediato.",
        ],
        [
          "Descartar a fonte suspeita",
          "A cesta não será distribuída.",
          "Marca fonte indisponível, não duplica descoberta.",
        ],
      ],
      "Gatilho: S02 com descoberta de recurso potencial; amostra disponível.",
    ],
    S04: [
      "O jardim abaixo da cidade",
      "— Se arrancarmos tudo de uma vez, voltaremos vazios — diz Kalmenor. Os trabalhadores observam a cavidade como quem olha um campo de plantio. Pela primeira vez, a fome pode ter uma resposta que não passa pelo portão.",
      [
        [
          "Desenvolver cadeia sustentável",
          "A produção começa somente após entrega confirmada.",
          "EX02, B30 concluído/operacional; até 1.450 porções/dia, 100 água e 30 combustível, pool compartilhado 33.350.",
        ],
        [
          "Manter coleta limitada",
          "A escala de transporte é reduzida.",
          "Define cota inferior real, preservando fonte e trabalho.",
        ],
        [
          "Encerrar projeto",
          "A galeria deixa de fornecer recursos.",
          "Suspende receita, libera equipe após retorno; materiais consumidos não voltam.",
        ],
      ],
      "Gatilho: S03 validado e EX02 elegível; B30 operacional ou projeto em curso.",
    ],
    S05: [
      "Ecos que não são nossos",
      "Um explorador volta com uma peça de cobre que não foi cunhada em Lioncourt. — Encontramos sinais de gente. Não sabemos se querem nos receber. — Kalmenor olha o objeto. Abaixo da cidade pode haver outra história, tão antiga quanto a nossa.",
      [
        [
          "Buscar contato",
          "O emissário aguarda uma resposta identificável.",
          "EX01 ativo; equipe e acesso; abre negociação apenas após resposta.",
        ],
        [
          "Observar sem compromisso",
          "A equipe registra o que consegue verificar.",
          "Reserva reconhecimento, sem presumir hostilidade nem comércio.",
        ],
        [
          "Recuar",
          "A expedição retorna sem acordo.",
          "Pausa contato, mantém conhecimento e rota segura.",
        ],
      ],
      "Gatilho: U2/U3 descoberta e sinais de habitantes confirmados. Comunidade ficcional a validar no lore.",
    ],
    S06: [
      "Um preço em cobre",
      "A proposta não pede moedas do reino. Pede cobre, ferramentas e uma promessa de passagem. — Eles sabem que estamos cercados — diz o negociador. — Também sabem o valor do que têm.",
      [
        [
          "Aceitar contrato viável",
          "O contrato é registrado. O alimento ainda precisa chegar.",
          "EX03; bens, capacidade, rota, obrigações e preço configurados; entrega debita pagamento.",
        ],
        [
          "Oferecer termos diferentes",
          "O emissário leva a contraproposta.",
          "Proposta pendente, sem recursos fictícios.",
        ],
        [
          "Recusar",
          "A negociação termina sem entrega.",
          "Sem transferência; libera reservas não comprometidas.",
        ],
      ],
      "Gatilho: S05, contraparte e oferta verificadas, EX03 elegível.",
    ],
    S07: [
      "A galeria partida",
      "O sinal de retorno chega tarde. A passagem de {galeria} está danificada. {se pessoas isoladas: Há {isolados} trabalhadores cujo retorno ainda não foi confirmado.} O mapa interrompe a linha onde antes havia uma rota.",
      [
        [
          "Priorizar resgate",
          "O registro mantém os isolados até confirmação.",
          "Equipe e acesso avaliados; resultado dependente de confirmação, sem declarar desaparecidos mortos.",
        ],
        [
          "Reabrir com segurança",
          "O mestre da mina estima o novo prazo.",
          "Projeto de reparo configurado; custo real, produção suspensa até conclusão.",
        ],
        [
          "Abandonar trecho",
          "A rota fica bloqueada, e o relatório conserva os nomes.",
          "Pausa cadeia; pessoas isoladas continuam no registro.",
        ],
      ],
      "Gatilho: Acidente/colapso registrado durante exploração; não aleatorizar sem evento do motor.",
    ],
    S08: [
      "A estrada sem céu",
      "O explorador desenha uma linha que ultrapassa as muralhas no mapa de superfície. — Se a passagem continuar, talvez possamos sair da cidade sem atravessar o campo inimigo. — Maria pede que ninguém anuncie uma saída antes de conhecer seu destino.",
      [
        [
          "Confirmar caminho e destino",
          "A linha permanece pontilhada até relatório.",
          "Reconhecimento com equipe; rota só habilitada após confirmação.",
        ],
        [
          "Planejar abastecimento",
          "O plano mostra entregas possíveis, não garantidas.",
          "Somente rota aberta e capacidade; contratos/transferências reais.",
        ],
        [
          "Planejar evacuação",
          "Os responsáveis verificam vagas e passagem.",
          "EX06 se destino confirmado; abre S16, sem saída automática.",
        ],
      ],
      "Gatilho: Reconhecimento U3 confirma possível saída; destino ainda pode estar desconhecido.",
    ],
    S09: [
      "As vozes de Castelo Crag",
      "O emissário retorna de mãos vazias, mas com uma resposta: a comandante aceita ouvir uma proposta. Quendolin não fala em rendição. Fala no que pode conservar quando a guerra terminar.",
      [
        [
          "Pedir trégua local",
          "A proposta é enviada ao campo.",
          "Contrato de cessação com prazo e setor; só reduz pressão após confirmação.",
        ],
        [
          "Pedir troca de mantimentos",
          "O escrivão registra o pedido.",
          "Abre S10 se oferta recebida; sem entrega antecipada.",
        ],
        [
          "Propor reunião política",
          "O emissário aguarda horário e condições.",
          "Se aceita, abre H37/S11; sem paz automática.",
        ],
      ],
      "Gatilho: Dias 1–29; EX04, canal e interlocutora disponíveis, antes ou independente do parley histórico.",
    ],
    S10: [
      "Um pão por uma promessa",
      "O mensageiro deixa uma amostra de farinha e o preço escrito. — O inimigo não está oferecendo caridade. — O escrivão aponta o cobre necessário. A mesma carga poderia ajudar a oficina ou financiar outro acordo.",
      [
        [
          "Aceitar entregas contratadas",
          "O contrato reserva o pagamento e informa a próxima data.",
          "50 cobre/1.100 porções por entrega, equipe 100, rota válida; até 13; débito após entrega.",
        ],
        [
          "Negociar menos entregas",
          "A nova oferta segue ao interlocutor.",
          "Quantidade/preço contrapropostos; nenhuma transferência até aceite.",
        ],
        [
          "Recusar",
          "A amostra é devolvida conforme os termos.",
          "Libera reserva não comprometida; sem alteração de comida.",
        ],
      ],
      "Gatilho: Trégua vigente, EX05, oferta real; proposta de 1.100 porções/50 cobre por entrega, até 13.",
    ],
    S11: [
      "A mãe e a herdeira",
      "— Não posso voltar para Castelo Crag como se nada tivesse acontecido — diz Quendolin. — Minha mãe tomou decisões que comprometeram nossa casa. — A pergunta não é apenas como termina o cerco, mas quem terá autoridade para julgar depois.",
      [
        [
          "Oferecer mediação perante a Coroa",
          "O compromisso de mediação é registrado.",
          "Termos condicionados à aprovação real; abre H38/S12.",
        ],
        [
          "Negociar retirada sem sucessão",
          "A questão do título fica fora do acordo.",
          "Proposta limitada à cessação do cerco; exige aceite.",
        ],
        [
          "Recusar concessões políticas",
          "A conversa permanece limitada às condições militares.",
          "Não encerra outras vias humanitárias; reação diplomática.",
        ],
      ],
      "Gatilho: Canal político confirmado, Quendolin disponível e interesse sucessório revelado.",
    ],
    S12: [
      "Uma paz sem vencedores",
      "O escrivão lê as cláusulas em voz alta. A retirada, o destino dos prisioneiros, os civis e as obrigações futuras precisam estar escritos. Percival observa o portão. — Não chamarei isto de paz enquanto a cidade continuar cercada.",
      [
        [
          "Ratificar armistício",
          "O acordo entra em execução, não no Hall ainda.",
          "Confirma termos, verifica retirada/cessação; F11 apenas se cumprido.",
        ],
        [
          "Pedir garantias adicionais",
          "Os termos revisados seguem ao campo.",
          "Mantém proposta aberta; prazo fixo do auxílio não muda.",
        ],
        [
          "Rejeitar acordo",
          "A negociação é encerrada sem paz.",
          "Continua gestão e guerra; não bloqueia futuras propostas.",
        ],
      ],
      "Gatilho: EX04, armistício em negociação, termos verificáveis e contraparte.",
    ],
    S13: [
      "As portas do inimigo",
      "Um emissário traz nomes de homens que já não querem permanecer no campo. Gautier observa o relatório. — Não confundamos o descontentamento de alguns com a retirada de um exército inteiro.",
      [
        [
          "Oferecer acolhimento condicionado",
          "As condições são comunicadas.",
          "Identificação, vagas, provisões e segurança; novos moradores só após chegada confirmada.",
        ],
        [
          "Negociar retirada",
          "O pedido é encaminhado.",
          "Canal aberto; redução de pressão somente após retirada comprovada.",
        ],
        [
          "Manter distância",
          "Os portões permanecem fechados.",
          "Sem entrada ou concessão; inteligência continua conforme disponível.",
        ],
      ],
      "Gatilho: Deserção, retirada parcial ou dissensão inimiga efetivamente confirmada.",
    ],
    S14: [
      "As cozinhas de Hillmarch",
      "Uma cozinheira aponta a fila: — Se cada casa tentar cozinhar sozinha, queimaremos o que não temos. Se reunirmos as famílias, podemos usar melhor o fogo. — Outro morador pergunta de onde virá o pão.",
      [
        [
          "Centralizar preparo",
          "As filas recebem novos horários.",
          "AL06; 3.000 porções/dia nominais e 100 trabalhadores, alimento/calor reais.",
        ],
        [
          "Adaptar cultivo protegido",
          "O projeto recebe prazo e insumos, sem colheita imediata.",
          "B29; 30 madeira/40 pedra/10 metal, 5 dias/150 trabalhadores; 750 porções/dia depois, 150 água.",
        ],
        [
          "Manter distribuição atual",
          "As cozinhas mantêm a escala existente.",
          "Não acrescenta capacidade; preserva recursos de obra.",
        ],
      ],
      "Gatilho: AL06 ou proposta elegível; B06 acessível, necessidade alimentar real.",
    ],
    S15: [
      "A fé tem limites",
      "Sevros escuta os pedidos: conservar comida, proteger a água, ampliar o atendimento. — Posso fazer magia — responde. — Não posso fazer desaparecer seus custos. — Maria pede que a cidade saiba disso antes de esperar um milagre.",
      [
        [
          "Proteger abastecimento",
          "A proteção entra na escala.",
          "FE04; 8 componentes/4 magos por operação, efeito conforme receita validada.",
        ],
        [
          "Conservar comida",
          "A ordem identifica o estoque protegido.",
          "FE04; 4 componentes/3 magos; reduz perdas verificadas, não cria porções.",
        ],
        [
          "Ampliar triagem arcana",
          "A triagem recebe a capacidade autorizada.",
          "FE04; 5 componentes/3 magos; pacientes únicos e efeito configurado.",
        ],
      ],
      "Gatilho: Operação arcana possível, necessidade civil e reserva limitada.",
    ],
    S16: [
      "As portas para os inocentes",
      "As famílias recebem a notícia de que uma passagem foi confirmada. Uma mulher pergunta se poderá levar a chave de casa. Maria responde que sim. Ninguém sabe se ainda haverá uma porta para a chave quando voltarem.",
      [
        [
          "Retirar vulneráveis primeiro",
          "Os grupos recebem instruções e são contados no destino.",
          "Seleciona coortes elegíveis, capacidade, provisões; estado em trânsito até chegada.",
        ],
        [
          "Abrir saída voluntária por capacidade",
          "Os responsáveis registram quem parte e quem fica.",
          "Consentimento e capacidade real; trabalhadores que saem não permanecem na escala.",
        ],
        [
          "Adiar saída",
          "As listas ficam prontas, sem registrar chegadas.",
          "Sem evacuação; mantém consumo e risco.",
        ],
      ],
      "Gatilho: EX06, corredor confirmado e destino com capacidade; população elegível presente.",
    ],
    S17: [
      "A cidade em duas alturas",
      "Do alto de Lioncourt, Percival vê ruas que já não consegue proteger. A fortaleza não cresceu junto com a cidade. — Temos {vagas_refugio} vagas confirmadas — diz Gautier. — Não posso oferecer quatro paredes a quem não cabe nelas.",
      [
        [
          "Concentrar população em Lioncourt",
          "O castelo recebe somente os grupos que chegaram.",
          "Vagas/rota; transfere até capacidade, restante permanece registrado.",
        ],
        [
          "Preservar bairros acessíveis",
          "O mapa mantém os setores habitados e suas necessidades.",
          "Prioriza distribuição e defesa interna; sem restaurar perímetro.",
        ],
        [
          "Evacuar por corredor confirmado",
          "Os movimentos entram no registro de trânsito.",
          "EX06, destino, equipe e provisões; F08/F04 só terminal verificado.",
        ],
      ],
      "Gatilho: Perímetro comprometido e Lioncourt ou outros refúgios ainda acessíveis.",
    ],
    S18: [
      "A última madrugada",
      "O conselho abre todos os livros ao mesmo tempo. {comida} porções. {combustível} cargas. {pessoas_presentes} pessoas dentro da cidade. Nenhum relatório promete que todos chegarão ao amanhecer. Mas desta vez, o amanhecer tem uma data.",
      [
        [
          "Garantir a última distribuição",
          "As equipes executam o que ainda é possível.",
          "Plano real de alimento, calor e água; sem estoques extras.",
        ],
        [
          "Priorizar cuidado e refúgio",
          "Os responsáveis conferem os abrigos.",
          "Vagas, equipes e recursos reais.",
        ],
        [
          "Concluir a última escala de defesa",
          "Os postos recebem a última escala antes de Ches 11.",
          "Guarnição e insumos existentes; resolve noite normalmente.",
        ],
      ],
      "Gatilho: Dia 30, Ches 10; ativo; após planejamento, antes da última noite.",
    ],
    L01: [
      "A balança do pão",
      "A mulher da fila reconhece o saco que passa direto para outro posto. — Sei que eles precisam comer. Também sei que meu filho precisa. — O escriba mostra as diferenças de cobertura por grupo.",
      [
        [
          "Redistribuir dentro da meta",
          "A fila recebe a nova ordem.",
          "Muda prioridade apenas com reforma permitida ou plano compatível; não aumenta estoque.",
        ],
        [
          "Manter prioridade e explicar",
          "A resposta não altera o tamanho das porções.",
          "Preserva lei e desigualdade real; insatisfação segue fórmula.",
        ],
        [
          "Buscar fonte complementar",
          "O conselho registra a busca e seu prazo.",
          "Projeto ou contrato disponível; sem entrega instantânea.",
        ],
      ],
      "Gatilho: AL04/05 ativa; desigualdade de cobertura >0,10 por 2 noites.",
    ],
    L02: [
      "A terceira noite de fome",
      "As cozinhas medem a ração de emergência pela terceira vez. — A ordem termina esta noite — lembra a cozinheira. — A fome não termina com ela.",
      [
        [
          "Voltar à última ração válida",
          "A cozinha recebe a meta restaurada.",
          "Expiração/reforma; recalcula demanda e déficit.",
        ],
        [
          "Renovar explicitamente",
          "A renovação registra novo prazo, não apaga a fome anterior.",
          "AL03 elegível, assinatura disponível e custo de privação; mais 3 dias.",
        ],
        [
          "Abrir plano de abastecimento",
          "O conselho busca alternativas sem prolongar a lei silenciosamente.",
          "Projetos/contratos reais; expiração continua.",
        ],
      ],
      "Gatilho: AL03 perto de expirar; uma vez por vigência; fome atual visível.",
    ],
    L03: [
      "Um turno a mais",
      "Aliénor recolhe uma ferramenta que um trabalhador deixou cair. — Não me peça para escrever cento e cinquenta nomes se só cento e vinte ainda conseguem trabalhar. — O prazo da obra está aberto diante do conselho.",
      [
        [
          "Ordenar descanso",
          "A escala retira a equipe naquele dia.",
          "TR04 se elegível; −12 fadiga, produção zero na equipe.",
        ],
        [
          "Realocar aptos",
          "A previsão mostra os atrasos resultantes.",
          "Somente trabalhadores livres; efeito sobre tarefas de origem.",
        ],
        [
          "Manter turno permitido",
          "A ordem conserva o risco no relatório.",
          "TR02/03 vigente, limites de segurança de jogo e fadiga; se >80, afastamento salvo regra de emergência.",
        ],
      ],
      "Gatilho: TR02/03 e fadiga >60; equipe existente.",
    ],
    L04: [
      "O pão dos voluntários",
      "Um voluntário entrega a pá ao capataz. — Trabalhei porque me disseram que minha família teria pão. Não porque a pá fosse mais leve. — A lista de compromissos traz sua data.",
      [
        [
          "Entregar a ração acordada",
          "O compromisso é avaliado pela porção real.",
          "Estoque/cozinha; consome e comprova entrega.",
        ],
        [
          "Propor nova meta",
          "O voluntário recebe os termos.",
          "Aceite e prazo; não apaga ruptura anterior.",
        ],
        [
          "Reconhecer impossibilidade",
          "O conselho conserva a dívida moral.",
          "Marca falha quando vencer; sem promessa falsa.",
        ],
      ],
      "Gatilho: TR05 e promessa de ração ativa/próxima do prazo.",
    ],
    L05: [
      "A última cama",
      "Um ferido militar ocupa a última vaga. Ao lado da porta, um curandeiro segura a lista dos civis. — A lei diz a quem devo atender primeiro. Não diz como devo olhar para os outros.",
      [
        [
          "Reformar triagem",
          "A lista é reorganizada por gravidade.",
          "SA01 e cooldown/assinatura; mesma capacidade.",
        ],
        [
          "Ampliar atendimento",
          "A obra recebe uma previsão.",
          "B21, custos e prazo; sem vagas imediatas.",
        ],
        [
          "Manter prioridade",
          "A enfermaria preserva o regime atual.",
          "SA02 vigente; impactos reais na fila civil.",
        ],
      ],
      "Gatilho: SA02 ativa e fila civil não atendida.",
    ],
    L06: [
      "A porta da quarentena",
      "Uma pessoa bate na porta do espaço de isolamento. — Disseram que ficaríamos aqui para não adoecer os outros. Não disseram que ficaríamos sem água. — O curandeiro mostra as cotas entregues.",
      [
        [
          "Suprir instalação",
          "O próximo relatório registra a entrega.",
          "Aloca provisões, calor e equipe de fato disponíveis.",
        ],
        [
          "Rever capacidade e transferir",
          "Os pacientes são acompanhados no registro.",
          "Somente destinos e atendimento reais; sem dispersão fictícia.",
        ],
        [
          "Manter restrição e registrar carência",
          "A carência permanece visível no mapa.",
          "Sem recursos novos; consequências clínicas/sociais calculadas.",
        ],
      ],
      "Gatilho: SA04 ativa e cobertura de água/comida/calor insuficiente ou lotação.",
    ],
    L07: [
      "A mão e o juramento",
      "Um guarda pergunta se todos devem prestar juramento antes de entrar. Maria responde: — A relíquia não é uma moeda de troca. Se há vinte lugares, discutamos a necessidade, não a conveniência do juramento.",
      [
        [
          "Garantir acesso imparcial",
          "A fila é ordenada sem juramento obrigatório.",
          "FE07; triagem e elegibilidade, 20/dia.",
        ],
        [
          "Manter triagem clínica",
          "O curandeiro explica os critérios.",
          "SA05; mesma capacidade e regras, sem duplicação.",
        ],
        [
          "Limitar acesso por segurança real",
          "O acesso registra a restrição e o motivo.",
          "Somente risco/rota comprovados; não transformar fé em cura extra.",
        ],
      ],
      "Gatilho: SA05/FE07 e pedido contestado; B15 acessível.",
    ],
    L08: [
      "As portas sem nome",
      "Uma chave aparece entre as tábuas recuperadas. Aliénor a entrega a Percival. — A casa era vazia, mas tinha dono. — O livro registra o lote e os materiais. O que fazer com o nome da família?",
      [
        [
          "Preservar memória do lote",
          "O lote conserva seu nome no Livro do Cerco.",
          "Registra história e antigos moradores; nenhum material adicional.",
        ],
        [
          "Compensar/realocar conforme termos",
          "A compensação é registrada somente quando paga.",
          "Vagas e pagamento reais, obrigação AL/HA aplicável.",
        ],
        [
          "Adiar reparação",
          "O caso fica no registro.",
          "Mantém dívida ou reivindicação; sem apagar perda.",
        ],
      ],
      "Gatilho: HA04/05, demolição ou deslocamento efetivo.",
    ],
    L09: [
      "A fogueira do ferreiro",
      "O ferreiro traz um par de luvas congeladas. — Se apagar a oficina, não consertaremos nada. Se mantiver o fogo, alguém no bairro terá menos calor. — Ele não pede que Percival invente lenha.",
      [
        [
          "Redistribuir pela exposição",
          "As cargas são destinadas pelos níveis de frio.",
          "HA02 ou plano compatível; mesma oferta.",
        ],
        [
          "Priorizar instalações críticas",
          "As oficinas recebem sua cota.",
          "HA07 ou plano compatível; expõe déficit residencial.",
        ],
        [
          "Criar aquecimento coletivo",
          "A instalação terá efeito após conclusão.",
          "B25/HA03 e cobertura real; custo de obra/equipe.",
        ],
      ],
      "Gatilho: HA02/07 e desigualdade térmica >0,10 por 2 noites.",
    ],
    L10: [
      "O nome na lista",
      "Uma família apresenta um documento que contradiz parte do relatório. Damien o lê sem pressa. — Se o nome está errado, a ordem não se torna correta por ter nosso selo. — O conselho precisa decidir se revisa o caso.",
      [
        [
          "Reabrir revisão individual",
          "O processo retorna à análise.",
          "JU01 ou audiência permitida; aloca agentes e prova.",
        ],
        [
          "Manter decisão após avaliação",
          "O caso conserva a contestação no histórico.",
          "Registra fundamento e recurso possível; sem bônus de segurança automático.",
        ],
        [
          "Suspender sanção pendente",
          "A ordem suspende o que ainda pode ser suspenso.",
          "Somente efeitos ainda não executados; restituição exige bens/pagamento.",
        ],
      ],
      "Gatilho: JU02/05/07 e caso contestado com prova ou reivindicação registrada.",
    ],
    L11: [
      "O preço da restituição",
      "O proprietário não pede o grão de volta. Pede o recibo que lhe prometeram. — Entreguei o que estava no depósito. Agora, a cidade deve cumprir a parte dela. — O tesoureiro mostra o saldo.",
      [
        [
          "Pagar obrigação",
          "O recibo registra a quitação.",
          "Debita moedas/bens efetivamente devidos.",
        ],
        [
          "Renegociar",
          "O credor recebe a proposta.",
          "Exige aceite; não apaga inadimplência anterior.",
        ],
        [
          "Recusar pagamento",
          "O livro conserva a obrigação em aberto.",
          "Registra inadimplência e reação, sem ganho fictício.",
        ],
      ],
      "Gatilho: AL07/JU04/JU06, obrigação registrada e vencimento próximo.",
    ],
    L12: [
      "A praça em silêncio",
      "O arauto lê o decreto. Ninguém protesta. Ninguém aplaude. Depois que ele sai, os representantes deixam uma petição sem assinatura. — Silêncio não significa que a cidade concorda — diz Maria.",
      [
        [
          "Abrir audiência",
          "O conselho registra reivindicações concretas.",
          "AU02 ou procedimento compatível; demandas mensuráveis.",
        ],
        [
          "Divulgar informações verificadas",
          "O arauto esclarece o que pode ser confirmado.",
          "Dados verdadeiros, sem inventar entregas; lei de comunicação aplicável.",
        ],
        [
          "Manter centralização",
          "A praça permanece sem resposta material.",
          "AU vigente; efeitos de medo/legitimidade conforme regra, não remoção de insatisfação.",
        ],
      ],
      "Gatilho: AU05/06/07 ativa e medo/insatisfação altos (limiares provisórios: medo ≥45 ou insatisfação ≥80).",
    ],
    L13: [
      "O conselho dividido",
      "Os mineiros pedem descanso. A guarda pede reparos. As famílias pedem alimento. O representante do mercado pergunta qual dos três pedidos terá de voltar sem resposta.",
      [
        [
          "Negociar compromisso parcial",
          "A ata distingue o que será feito e o que ficará pendente.",
          "Metas e prazo verificáveis; alocação real.",
        ],
        [
          "Priorizar demanda crítica",
          "O conselho publica a prioridade escolhida.",
          "Planejamento real e reação por grupo.",
        ],
        [
          "Recusar novos compromissos",
          "A reunião termina sem nova obrigação.",
          "Não cria promessa, mantém petições e reação.",
        ],
      ],
      "Gatilho: AU02/03 e duas demandas incompatíveis com recursos atuais.",
    ],
    L14: [
      "O último componente",
      "Sevros mostra o conteúdo do estojo. — Isto permite uma operação, não todas. — Maria apresenta a lista dos doentes. Gautier apresenta a situação da muralha. O estojo continua do mesmo tamanho.",
      [
        [
          "Priorizar defesa",
          "A escala confirma a operação autorizada.",
          "FE05 ou reforma elegível; custo 12 componentes/6 magos se disponível.",
        ],
        [
          "Priorizar cuidado",
          "O atendimento entra na escala.",
          "FE04; 5 componentes/3 magos; triagem real.",
        ],
        [
          "Conservar reserva",
          "Sevros fecha o estojo.",
          "Sem gasto; operações ficam pendentes.",
        ],
      ],
      "Gatilho: FE04/05 e componentes insuficientes para pedidos concorrentes.",
    ],
    L15: [
      "O preço de um pacto",
      "O emissário lembra que a próxima entrega depende da contrapartida. — O pacto não é uma fonte inesgotável. — O escrivão aponta o que foi recebido, o que foi pago e o que ainda devemos.",
      [
        [
          "Cumprir termos",
          "O ledger registra os bens realmente trocados.",
          "Pagamento e entrega na mesma transação confirmada, capacidade de rota.",
        ],
        [
          "Renegociar",
          "O contrato permanece pendente de resposta.",
          "Nova proposta, aceite necessário; entrega não presumida.",
        ],
        [
          "Cancelar conforme cláusula",
          "O fornecedor recebe aviso de encerramento.",
          "Libera ou perde reservas conforme termos; registra obrigação residual.",
        ],
      ],
      "Gatilho: EX03/05 e contrato ativo com entrega/pagamento próximo.",
    ],
    L16: [
      "A cidade ou o povo",
      "Uma família está diante de um portão interno. Uma guarda mantém a passagem livre. — Se esta rua deixar de existir, ainda seremos Hillmarch? — pergunta uma criança. Nenhum oficial responde antes de consultar o mapa.",
      [
        [
          "Defender setor viável",
          "A ordem preserva a defesa possível.",
          "Efetivo/insumos reais, sem promessa de vitória.",
        ],
        [
          "Realocar para refúgio",
          "Os grupos são registrados no destino.",
          "Vagas e rota; contabiliza chegadas.",
        ],
        [
          "Evacuar por passagem confirmada",
          "O Livro do Cerco acompanha as pessoas que saem.",
          "EX06, destino, capacidade, provisões; final só se terminal.",
        ],
      ],
      "Gatilho: EX06/07 e setor crítico/perímetro comprometido.",
    ],
    F01: [
      "O leão permanece de pé",
      "O estandarte dos Evenhand volta a ser visto sem o pano de uma trégua. As cozinhas ainda têm filas, as muralhas ainda precisam de pedra, mas o portão já não separa a cidade do reino. Quando alguém pergunta pelo nome da vitória, a resposta vem dos bairros: ainda estamos aqui.",
      [],
      "Condição: Socorro ou retirada efetiva; cidade sob controle, governo ativo, sobrevivência material; legado de legitimidade preservada (referência ≥50).",
    ],
    F02: [
      "A dança dos estandartes",
      "Os estandartes deixam o campo em ordem. A carta dirigida ao rei leva dois nomes que, dias antes, estavam em lados opostos. Percival não decide sozinho o futuro de Castelo Crag. Hillmarch, porém, volta a respirar. A guerra ainda existe fora de suas muralhas.",
      [],
      "Condição: Aliança com Quendolin efetivamente cumprida, retirada verificada e juramento encaminhado; aprovação de título não presumida.",
    ],
    F03: [
      "A cidade sobreviveu ao senhor",
      "A praça recebe a notícia do fim do cerco sem a multidão que Percival imaginava. As pessoas voltam para casa e conferem os nomes que sobreviveram. O leão permaneceu no estandarte. A confiança, essa não retorna por decreto. O reino saberá que Hillmarch resistiu; os habitantes saberão como.",
      [],
      "Condição: Variante de vitória material com legitimidade ≤25 e medidas coercivas duradouras (por exemplo ≥6 dias ativos); validar limiar.",
    ],
    F04: [
      "O preço de um portão aberto",
      "O portão abre segundo condições que Percival não teria aceitado antes do inverno. Alguns moradores passam por ele; outros ficam sob novas garantias. Não há desfile. Há listas de pessoas, provisões e obrigações. A Casa Evenhand perdeu parte do que jurou defender. Os sobreviventes ainda têm futuro.",
      [],
      "Condição: Capitulação ou evacuação negociada terminal com termos cumpridos e perda de autonomia/prestígio; distinguir do armistício.",
    ],
    F05: [
      "A coroa chega tarde",
      "Quando Lioncourt deixa de responder ao conselho, o cerco termina de uma maneira que ninguém desejava. O mapa conserva o último estado confirmado. Do destino de cada pessoa, o livro registra apenas o que se sabe. O rei chegará na data anunciada. Não encontrará a cidade que Percival prometeu preservar.",
      [],
      "Condição: Queda material de Lioncourt/controle terminal antes do auxílio, sem acordo efetivo.",
    ],
    F06: [
      "Justiça sem senhor",
      "O selo é retirado da mesa de Percival. Os que permanecem no conselho não concordam sobre tudo, mas concordam que sua palavra já não basta. As cozinhas continuam a precisar de combustível. A muralha continua a precisar de reparos. Hillmarch não deixou de existir quando deixou de obedecer ao seu senhor.",
      [],
      "Condição: Ultimato não resolvido e deposição/substituição efetivamente confirmada.",
    ],
    F07: [
      "A cidade vazia",
      "O registro de distribuição tem mais espaços em branco do que nomes. As oficinas que antes marcavam as horas não respondem. Não foi uma única decisão que encerrou Hillmarch. Foi a soma de necessidades que já não puderam ser atendidas. O livro conserva as pessoas, não uma contagem inventada de perdas.",
      [],
      "Condição: Colapso de subsistência terminal confirmado, não mera barra zero; estado demográfico irreversível segundo motor.",
    ],
    F08: [
      "O reino por baixo da terra",
      "Os últimos grupos confirmados chegam a um lugar onde não se vê o céu. Alguns carregam ferramentas. Outros, chaves. Nenhuma dessas coisas é Hillmarch inteira, mas todas pertencem a ela. A cidade de pedra pode ter sido abandonada. Seu povo ainda pode contar sua história.",
      [],
      "Condição: Evacuação terminal por rota subterrânea verificada; sobreviventes com destino confirmado.",
    ],
    F09: [
      "O pão das profundezas",
      "O pão servido na última dezdia não veio da Dragon Trail. Veio das profundezas que os antigos mapas deixaram em branco. Quando o auxílio chega, os mineiros trazem consigo um conhecimento que o reino nunca esperou encontrar sob Lioncourt. Hillmarch resistiu com o trabalho de quem olhou para baixo quando todos olhavam para as muralhas.",
      [],
      "Condição: Vitória até auxílio com contribuição subterrânea substancial verificada (proposta ≥25% das porções entregues no cenário); variante.",
    ],
    F10: [
      "Um pacto de cobre",
      "O cobre de Hillmarch voltou a comprar algo que não estava escrito nas antigas tabelas da Coroa. A comunidade do subterrâneo tem seu próprio nome e suas próprias condições. Os livros do tesouro agora registram uma dívida que não termina com o cerco. A sobrevivência abriu uma relação que a casa terá de honrar.",
      [],
      "Condição: Vitória/ruptura com pacto subterrâneo efetivamente cumprido e obrigações vigentes; variante.",
    ],
    F11: [
      "A paz antes do amanhecer",
      "A primeira manhã sem o cerco não veio acompanhada de uma vitória proclamada. Vieram termos assinados, verificações e estradas que voltaram a existir. Percival conservou o que o acordo permitiu conservar. O povo não precisa esperar a chegada do rei para ouvir que as hostilidades cessaram.",
      [],
      "Condição: Armistício sem aliança, retirada/cessação confirmadas, antes ou na data do auxílio.",
    ],
    F12: [
      "O leão rompe as correntes",
      "Os postos avançados do inimigo são vistos vazios apenas depois que os batedores confirmam a retirada. O conselho não chama a notícia de vitória até conferir as rotas. Então, pela primeira vez em meses, uma carroça pode sair sem que a cidade a conte como perdida.",
      [],
      "Condição: Ruptura antecipada do bloqueio por desgaste/pressão/retirada confirmada, sem armistício como causa principal.",
    ],
    F13: [
      "A cidade sem muralhas",
      "Os soldados do rei encontram Lioncourt e uma cidade muito diferente daquela que seus mapas descreviam. Há ruas que terminam no vazio, casas que viraram calor, oficinas que esperam novas ferramentas. Os moradores que restam apontam onde reconstruir primeiro. A vitória não devolveu uma única pedra ao lugar.",
      [],
      "Condição: Socorro na data com controle/refúgio preservado e devastação estrutural (referência muralha ≤25 ou ≥40% dos lotes habitáveis inoperantes); variante.",
    ],
    F14: [
      "O preço das profundezas",
      "A última carga esperada das galerias não chegou. A passagem que deveria alimentar a cidade tornou-se parte de sua crise. O livro conserva as tentativas de reparo, as pessoas que regressaram e aquelas cujo destino permanece incerto. O subterrâneo ofereceu uma possibilidade. Hillmarch não conseguiu transformá-la em salvação.",
      [],
      "Condição: Derrota terminal com colapso/conflito/dependência subterrânea como causa material comprovada; não disparar por mera exploração.",
    ],
  };

  const laws = {
    AL01: [
      "Ração universal",
      "ration",
      "—",
      "1 porção/pessoa/dia; regime inicial.",
      "Custo/reação: Demanda máxima; não concede bônus por assinatura. Eventos: H03.",
    ],
    AL02: [
      "Racionamento reduzido",
      "ration",
      "AL01",
      "0,75 porção/pessoa/dia; reduz consumo em 25%.",
      "Custo/reação: Fome acumulada, cansaço, insatisfação; revisão 2 dias. Eventos: H03/H27.",
    ],
    AL03: [
      "Ração de emergência",
      "ration",
      "AL02",
      "0,55 porção/pessoa/dia por 3 dias; renovação expressa.",
      "Custo/reação: Privação severa; expira para último regime válido. Eventos: H42/L02.",
    ],
    AL04: [
      "Prioridade aos vulneráveis",
      "foodPriority",
      "—",
      "Distribui a mesma meta priorizando dependentes e doentes.",
      "Custo/reação: Famílias apoiam; guardas podem receber menos. Eventos: H03/L01.",
    ],
    AL05: [
      "Prioridade aos defensores",
      "foodPriority",
      "—",
      "Distribui a mesma meta priorizando efetivo ativo.",
      "Custo/reação: Melhora condições da guarda se entregue; ressentimento civil. Eventos: H03/L01.",
    ],
    AL06: [
      "Cozinhas coletivas",
      "kitchens",
      "—",
      "Centralização; capacidade inicial 3.000/dia, expansão B19 paga.",
      "Custo/reação: Filas, equipes e combustível reais; permite calor coletivo. Eventos: S14/H19.",
    ],
    AL07: [
      "Requisição compensada",
      "propertyFood",
      "—",
      "Transfere apenas bens existentes; indenização registrada.",
      "Custo/reação: Comerciantes exigem pagamento; equipe e tempo reais. Eventos: H02/H21/L11.",
    ],
    TR01: [
      "Jornada normal",
      "shift",
      "—",
      "Escala normal; −4 fadiga se comida e abrigo suficientes.",
      "Custo/reação: Capacidade nominal; protege trabalhadores. Eventos: H12.",
    ],
    TR02: [
      "Turnos estendidos",
      "shift",
      "TR01",
      "+15% capacidade máxima, +8 fadiga no turno.",
      "Custo/reação: Mineiros/milícia ressentem; revisão em 2 dias. Eventos: H12/L03.",
    ],
    TR03: [
      "Jornada de emergência",
      "shift",
      "TR02",
      "+30% capacidade máxima e +15 fadiga; vigência 1 dia.",
      "Custo/reação: Acidentes/afastamento; intervalo de 2 dias por equipe. Eventos: H33/L03.",
    ],
    TR04: [
      "Descanso obrigatório",
      "rest",
      "—",
      "Equipe selecionada descansa; −12 fadiga, produção zero.",
      "Custo/reação: Protege saúde; obra atrasa. Eventos: H30/L03.",
    ],
    TR05: [
      "Mobilização voluntária",
      "mobilization",
      "—",
      "Convoca aptos disponíveis; ração prometida só se entregue.",
      "Custo/reação: Adesão depende de confiança; reatribuição reduz outra equipe. Eventos: H19/L04.",
    ],
    TR06: [
      "Obrigação laboral",
      "mobilization",
      "TR05",
      "Designa adultos aptos, com exceções médicas, sem criar população.",
      "Custo/reação: Medo, insatisfação; revisão em 3 dias. Eventos: H12.",
    ],
    TR07: [
      "Corpo de brigadistas",
      "brigades",
      "—",
      "Reserva equipe e materiais para atendimento de incêndios.",
      "Custo/reação: Menos trabalhadores em outras tarefas; benefício se presente. Eventos: H32.",
    ],
    SA01: [
      "Triagem clínica",
      "triage",
      "—",
      "Atendimento por gravidade; 40/dia com pessoal e medicina.",
      "Custo/reação: Capacidade limitada; política inicial. Eventos: H14/H15.",
    ],
    SA02: [
      "Prioridade aos feridos militares",
      "triage",
      "—",
      "Prioridade militar dentro da mesma capacidade.",
      "Custo/reação: Civis podem ficar sem tratamento; revisão em 2 dias. Eventos: H15/L05.",
    ],
    SA03: [
      "Enfermarias de bairro",
      "healthAccess",
      "—",
      "Descentraliza atendimento e autoriza expansão paga B21.",
      "Custo/reação: Acesso depende de rota, equipe e medicina. Eventos: H15.",
    ],
    SA04: [
      "Quarentena assistida",
      "quarantine",
      "—",
      "Isola em vagas reais, com comida, água, calor e equipe.",
      "Custo/reação: Perda temporária de trabalho; reavaliar a cada 2 dias. Eventos: H14/L06.",
    ],
    SA05: [
      "Acesso à Mão de Santo Lou",
      "relicAccess",
      "—",
      "Até 20 atendimentos/dia adicionais, elegibilidade e supervisão.",
      "Custo/reação: Esperança por cura real; não duplica paciente. Eventos: H14/H24/L07.",
    ],
    SA06: [
      "Avaliação de alimento desconhecido",
      "foodSafety",
      "—",
      "Estoque suspeito indisponível até avaliação especializada.",
      "Custo/reação: Atraso no abastecimento; não libera comida por decreto. Eventos: S03/S04.",
    ],
    SA07: [
      "Ritos e saneamento funerário",
      "funeral",
      "—",
      "Despedida e destinação sanitária abstrata com recursos reais.",
      "Custo/reação: Dignidade versus combustível e trabalho. Eventos: H18.",
    ],
    HA01: [
      "Abrigos coletivos",
      "housing",
      "—",
      "Realocação com vagas, rotas e recursos confirmados.",
      "Custo/reação: Calor se entregue; lotação e privacidade. Eventos: H05/S17.",
    ],
    HA02: [
      "Combustível por necessidade",
      "heatPriority",
      "—",
      "Prioriza exposição e vulneráveis dentro da mesma oferta.",
      "Custo/reação: Bairros frios favorecidos, oficinas podem perder calor. Eventos: H04/L09.",
    ],
    HA03: [
      "Aquecimento comunitário",
      "heatEfficiency",
      "—",
      "B25 e 40 operadores; desconto proporcional à cobertura, máximo 350→280/420→340/520→400.",
      "Custo/reação: Concentração de famílias e risco sanitário. Eventos: H04/H19.",
    ],
    HA04: [
      "Desmonte de casas abandonadas",
      "salvage",
      "—",
      "100 trabalhadores/dia por lote, +350 combustível e +10 madeira, até 12 lotes.",
      "Custo/reação: Perda urbana irreversível; sem segunda demolição. Eventos: H05/H22/L08.",
    ],
    HA05: [
      "Demolição com realocação",
      "occupiedProperty",
      "HA04",
      "Conversão de imóvel ocupado exige vagas e compensação; rendimento específico.",
      "Custo/reação: Deslocamento, dívida e custo social. Eventos: H22/S17/L08.",
    ],
    HA06: [
      "Proteção de imóveis ocupados",
      "occupiedProperty",
      "—",
      "Veda desmonte coercivo de imóvel ocupado; permite consentimento/reparo.",
      "Custo/reação: Menos material de emergência; confiança por cumprimento. Eventos: H05/H33.",
    ],
    HA07: [
      "Calor para o esforço de guerra",
      "heatPriority",
      "—",
      "Prioriza cozinhas e instalações militares/produtivas.",
      "Custo/reação: Frio civil pode agravar doença; mesma oferta. Eventos: H04/H31/L09.",
    ],
    JU01: [
      "Direito de defesa e recurso",
      "justice",
      "—",
      "Julgamento individual, prova e recurso; aloca agentes/oficiais.",
      "Custo/reação: Tempo de resolução; legitimidade por aplicação. Eventos: H02/H13/H23.",
    ],
    JU02: [
      "Tribunais de emergência",
      "justice",
      "—",
      "Processo abreviado abstrato; menor tempo, maior risco de erro.",
      "Custo/reação: Contestação e perda de confiança; expira em 3 dias. Eventos: H13/H23/L10.",
    ],
    JU03: [
      "Proteção dos inocentes",
      "familyLiability",
      "—",
      "Sanções restritas aos responsáveis comprovados; acolhimento com recursos.",
      "Custo/reação: Famílias apoiam; exige provisões reais. Eventos: H07/H23.",
    ],
    JU04: [
      "Anistia e restituição",
      "amnesty",
      "—",
      "Negocia devolução e termos de responsabilidade.",
      "Custo/reação: Grãos só após restituição; guarda pode contestar. Eventos: H21/H23/L11.",
    ],
    JU05: [
      "Responsabilidade coletiva",
      "familyLiability",
      "JU02",
      "Confisco coletivo tratado como consequência abstrata; só bens existentes.",
      "Custo/reação: Medo, ressentimento, perda de legitimidade; revisão/indenização. Eventos: H07/H23/L10.",
    ],
    JU06: [
      "Auditoria e preço justo",
      "market",
      "—",
      "Audita estoques e preços com pessoal e evidência.",
      "Custo/reação: Confiança por recuperação; oferta pode cair sob regras inadequadas. Eventos: H02/H21.",
    ],
    JU07: [
      "Justiça do punho",
      "justice",
      "JU02",
      "Amplia caráter punitivo em decisões ficcionais abstratas; nenhum bônus de investigação.",
      "Custo/reação: Medo e alto custo de legitimidade; reforma não apaga dano. Eventos: H13/H45/L10.",
    ],
    AU01: [
      "Conselho de emergência",
      "governance",
      "—",
      "Autoridade básica de Percival e conselho diário.",
      "Custo/reação: Nenhum bônus; abre todas as rotas. Eventos: H01/H19.",
    ],
    AU02: [
      "Conselho de representantes",
      "governance",
      "AU01",
      "Consulta representantes; compromisso verificável por audiência.",
      "Custo/reação: Legitimidade por cumprimento; obrigações. Eventos: H28/H41/L13.",
    ],
    AU03: [
      "Comando centralizado",
      "governance",
      "AU01",
      "Prioriza coordenação de crise, sem adicionar efetivo.",
      "Custo/reação: Oficiais podem apoiar; risco de exclusão civil. Eventos: H30/H41.",
    ],
    AU04: [
      "Comunicação oficial controlada",
      "communication",
      "—",
      "Centraliza notícias sensíveis; contador de auxílio continua visível.",
      "Custo/reação: Menor exposição política, possível rumor. Eventos: H06/H26.",
    ],
    AU05: [
      "Censura de guerra",
      "communication",
      "AU04",
      "Restringe notícias no mundo narrativo, sem ocultar estado real do jogador.",
      "Custo/reação: Medo e rumores; revisão em 2 dias. Eventos: H08/L12.",
    ],
    AU06: [
      "Vigilância de emergência",
      "security",
      "—",
      "Reserva agentes existentes para investigação/segurança.",
      "Custo/reação: Custo de agentes e privacidade; não garante prova. Eventos: H02/H23/L12.",
    ],
    AU07: [
      "Lei marcial absoluta",
      "governance",
      "AU03",
      "Concentra autoridade e decisões coercivas abstratas.",
      "Custo/reação: Medo elevado, legitimidade frágil; risco de ruptura. Eventos: H28/H41/L12.",
    ],
    FE01: [
      "Vigílias públicas",
      "worship",
      "—",
      "Ritos com capacidade e tempo; sem esperança grátis diária.",
      "Custo/reação: Esperança por participação/cuidado real; custo de organização. Eventos: H10/H24.",
    ],
    FE02: [
      "Assistência religiosa voluntária",
      "religiousAid",
      "—",
      "Voluntários com escala exclusiva e recursos reais.",
      "Custo/reação: Confiança e custo logístico. Eventos: H24/H28.",
    ],
    FE03: [
      "Compromisso de fé pública",
      "worship",
      "FE01",
      "Promessas verificáveis de ajuda e ritos; não garante cura.",
      "Custo/reação: Falhas abalam fé e legitimidade. Eventos: H24/H40.",
    ],
    FE04: [
      "Reserva arcana civil",
      "arcaneReserve",
      "—",
      "Prioriza água, cura e conservação entre 20 magos ativos/10 reserva.",
      "Custo/reação: Defesa pode perder proteção; componentes reais. Eventos: H14/S15/L14.",
    ],
    FE05: [
      "Reserva arcana militar",
      "arcaneReserve",
      "—",
      "Prioriza defesa e comunicação militar dentro do mesmo efetivo.",
      "Custo/reação: Civis podem perder ajuda. Eventos: H34/S15/L14.",
    ],
    FE06: [
      "Comunicação arcana autorizada",
      "arcaneComms",
      "—",
      "3 componentes e 2 magos/dia por operação de referência.",
      "Custo/reação: Inteligência; não altera data do auxílio. Eventos: H06/H26.",
    ],
    FE07: [
      "Fé sem coerção",
      "religiousRights",
      "—",
      "Assistência independente de juramento; elegibilidade clínica permanece.",
      "Custo/reação: Confiança por aplicação; sem cura adicional. Eventos: H24/L07.",
    ],
    EX01: [
      "Expedições às galerias",
      "exploration",
      "—",
      "Autoriza B30: 30 madeira/60 pedra/20 metal, 7 dias/180 trabalhadores.",
      "Custo/reação: Possibilidade de recurso futuro; custo de oportunidade. Eventos: S01–S08.",
    ],
    EX02: [
      "Cultivo das profundezas",
      "deepCultivation",
      "EX01",
      "Coleta/cultivo condicionado; pool máximo compartilhado 33.350 porções.",
      "Custo/reação: Depende de acesso, água, transporte; sem duplicação. Eventos: S03/S04/S07.",
    ],
    EX03: [
      "Pacto comercial subterrâneo",
      "deepTrade",
      "EX01",
      "Autoriza contrato com contraparte e entregas reais.",
      "Custo/reação: Obrigações futuras; não encerra cerco automaticamente. Eventos: S05/S06/L15.",
    ],
    EX04: [
      "Mandato de negociação",
      "diplomacy",
      "—",
      "Abre proposta de trégua, paz ou troca; não garante aceitação.",
      "Custo/reação: Concessões e reações da guarda. Eventos: H36/H37/S09–S12.",
    ],
    EX05: [
      "Trocas humanitárias",
      "trade",
      "EX04",
      "Contrato exemplo 1.100 porções/50 cobre, até 13 entregas.",
      "Custo/reação: Pagamento, rota, equipe; sem suprimento fictício. Eventos: S10/L15.",
    ],
    EX06: [
      "Corredores civis",
      "evacuation",
      "—",
      "Evacuação com capacidade, provisão e registro de chegada.",
      "Custo/reação: Reduz demanda e talvez mão de obra; prestígio. Eventos: H09/S16/L16.",
    ],
    EX07: [
      "Defesa até o auxílio",
      "externalDoctrine",
      "—",
      "Prioriza resistência; paz/capitulação requer nova decisão.",
      "Custo/reação: Não proíbe negociação humanitária; relógio fixo. Eventos: H39/H44/L16.",
    ],
  };

  const nos = [
    ["Lioncourt", 46, 11],
    ["Cinturão defensivo", 18, 40],
    ["Southgate", 35, 67],
    ["Bairro dos Mineiros", 70, 33],
    ["Forjas e Fundições", 68, 59],
    ["Bairros Civis", 37, 44],
    ["Mão de Santo Lou", 36, 21],
    ["Minas e Galerias", 84, 15],
    ["Pouso do Cobre", 54, 77],
    ["Dragon Trail", 67, 94],
  ];
  CAMPANHAS.parte("cerco-de-hillmarch", {
    NOS: nos.map(([nome, x, y]) => ({ nome, x, y })),
    GEO: { largura: 1600, altura: 1000, nos: nos.map(() => ({})) },
    REGIOES: [{ nome: "Helmlands" }],
    ESTRADAS: [
      [0, 5],
      [0, 6],
      [6, 5],
      [5, 3],
      [5, 4],
      [5, 2],
      [3, 4],
      [2, 8],
      [4, 8],
    ],
    GENERAIS: { percival: { nome: "Percival Evenhand" } },
    DIFICULDADES: { recruta: null, implacavel: null },
    CARTAS: Object.fromEntries(
      Object.entries(cards)
        .filter(([id]) => !id.startsWith("F"))
        .map(([id, [titulo, texto, opts]]) => [
          id,
          {
            titulo,
            texto,
            opcoes: opts.map(([nome], i) => ({ id: "op" + (i + 1), nome })),
          },
        ]),
    ),
    CERCO: { cards, laws },
  });
})();
