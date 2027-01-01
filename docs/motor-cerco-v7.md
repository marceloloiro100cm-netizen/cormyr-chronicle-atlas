# Guerras Cormyrianas — Motor de Cerco V7

## Arquitetura e contrato

Hillmarch é o primeiro cenário do Motor de Cerco. Não é um jogo independente: mantém a interface e o kit visual comum, registro de campanha, conta e Hall. O núcleo MOTOR_CERCO em js/mecanicas.js é independente de cenário: avanço determinístico por intervalos de minutos, interrupções nos limites de hora, taxa inteira com resto, alocação exclusiva de coortes e substituição transacional de estado. O adaptador em campanhas/cerco-de-hillmarch/cerco.js fornece leis, receitas, mapa, população, custos, condições, artes e desfechos. O motor militar continua separado funcionalmente.

## Ciclo da simulação

- Relógio de 1440 minutos, velocidades 1/2/4 e pausa. Decisão obrigatória ou escala insuficiente suspende o avanço; o próximo tick continua a partir do mesmo minuto.
- Jornadas normais, estendidas e de emergência; a quantidade de pessoal determina os minutos equivalentes de trabalho. Cada atividade tem até um ciclo de 600 minutos equivalentes por dia. Progresso parcial é preservado. Instalações e alojamentos concluem conforme o trabalho acumulado, não apenas o dia.
- Cada hora processa ciclos concluídos, coleta, produção, remessas, pão, água, combustível e tratamento. Estoques centrais, locais e cargas pendentes continuam distintos. Rotas usam capacidade residual em unidades de carga, sem arredondar cada pequena remessa a uma carga inteira. Água de poços passa pela logística.
- Ações do jogador têm registro separado. O livro guarda entradas e saídas brutas conciliadas por hora, totais das jornadas anteriores e detalhe da última jornada. A hora em curso está persistida no save; nenhum ciclo deve ser recreditado na virada.
- Esperança e insatisfação reagem à cobertura acumulada em intervalos de seis horas; consequências éticas, conflitos, novas doenças, baixas, guerra, diplomacia e finais ainda fecham diariamente. Prioridades alimentares e de atendimento mantêm regras do cenário.
- Alocação por coorte usa censo atual, exclui doentes de modo conservador e reserva pessoal da guarnição. Não simula cidadãos individuais com IA nem deslocamento individual. Mapa usa artes existentes e marcadores de trabalho/obra/abandono; não possui novos sprites de todas as etapas de transformação.
- Música e ambiente do pacote existente reagem às condições, ao turno, às crises e ao encerramento. Os 15 temas do Suno dependem dos arquivos MP3 e de suas permissões de distribuição; não incluídos neste pacote.

## Persistência

Resultados novos usam versao 7. Partidas V6 em uma jornada parcialmente transcorrida encerram essa jornada pelo modelo antigo e migram no dia seguinte, preservando resultado histórico; partidas migradas não entram na amostra comparativa V7. Não se altera o manifesto de compatibilidade dos saves antigos. Contrato de resumo e limite de 200.000 bytes permanecem. O teste de perfis verifica o tamanho e a validade do save final; é necessário testar também o maior tamanho intermediário e várias contas em produção.

## Evidência e limites

O estudo de referência foi o repositório djxmaicolx/Frostpunk, sobretudo os documentos de sistemas urbanos e o modelo TestCity. Nenhum código ou asset de terceiros foi copiado. A implementação JS é original.

Verificações dirigidas executadas por meio de avaliação isolada do motor: 48 passaram antes da correção final de compatibilidade de projetos. Testes de interface, CI completo e homologação visual ainda pendentes. As 330 partidas em lote excederam a janela de execução do conector; em amostragens menores 22 partidas concluíram antes da compactação, e 11 depois da compactação inicial (79–186 KB). No teste de recuperação de madeira, o perfil novato orientado passou de F05 a F13 em duas sementes. Perfis subterrâneo e misto ainda apresentaram F05; militar e autoritário sem cultivo apresentaram F07 nos testes anteriores. Não interpretar estas amostras pequenas como aprovação de balanceamento.

## Critérios para merge

1. Build e Validate verdes, incluindo os testes de UI, Hall, manifesto e arquivo público.
2. Revalidar as 330 partidas de scripts/hillmarch-profiles.mjs e 14 finais com o relógio contínuo, migração durante o dia, contas reais, interrupções e retomada. Corrigir perfis inviáveis sem eliminar escolhas difíceis.
3. Testar tempo real em desktop e celular, foco/pausa, desempenho, cada construção e camada; conferir audio e identidade do kit oficial.
4. Conferir arquivos de áudio autorizados, orçamento de mídia, cache e integração do Suno.
5. Integrar à main somente depois dos bloqueadores, confirmar publicação real no Firebase.

Referências:
- https://github.com/djxmaicolx/Frostpunk/blob/main/docs/research/city.md
- https://github.com/djxmaicolx/Frostpunk/blob/main/FrostEditor/TestCity.swift
- https://github.com/djxmaicolx/Frostpunk/blob/main/docs/research/campaigns.md
