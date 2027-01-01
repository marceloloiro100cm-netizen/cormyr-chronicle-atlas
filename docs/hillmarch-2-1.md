# O Cerco de Hillmarch • estabilização 2.1

Base de comparação 9c309822. Pacote 45410f70169b. A versão 3 identifica o novo contrato de campanha. O contêiner local preserva version 1 para importação e usa schema 3 para o estado urbano. O estado anterior só permite reconstruir uma estimativa inicial das coortes e dos pacientes. O histórico anterior permanece no Hall.

## Alterações e limites

* E01–E06, E08–E10. A cidade registra o consumo de cada reserva local uma única vez. Remessas e pessoas ocupam as mesmas vias. O modelo usa 40 unidades de bens ou 12 evacuados por unidade de transporte, parâmetros provisórios. Moradores e pacientes acompanham as mudanças entre bairros. Equipes continuam agregadas. Casos novos são distribuídos a partir de uma estimativa municipal. A aba Livro exibe os custos diurnos e os saldos de fechamento.
* E07. O cadastro B01–B36 segue o documento Mapa, Bairros e Construções V1.0. B01–B18 representam instalações preexistentes, com cozinha, poços e medicina ainda operados em conjunto. B03 admite ampliação. B19–B26, B28, B31–B32 e B34–B36 têm receitas de construção e efeitos. B27, B29 e B30 usam a escala de trabalho. B33 usa a rota reconhecida. Faltam validação dos lotes, manutenção, duração e capacidade específica de cada instalação existente. A proposta de equivalência ainda precisa de aceite.
* N01–N05 e L01–L04. Foram revistos gatilhos de cura, desmonte, incêndio e julgamento, custos de H15 e S15, provas de compromissos, distribuição por prioridade, vínculos das leis e exigência de HA04. O teste dos textos identifica variáveis remanescentes. Revisão literária e conferência integral dos efeitos das escolhas seguem abertas.
* G01–G04 e F01–F02. A campanha registra rotas, origens de evacuação, retirada, trégua, controle de bairros e consequências simultâneas. Saída e chegada de cada grupo ocorrem na mesma resolução noturna. Ainda faltam incidentes durante o trajeto e confirmação independente da retirada inimiga.
* M01–M04, A01–A05, V01–V02. As áreas clicáveis aproximam os setores da arte. Os sete trechos mantêm comandos próprios. A trilha original existente toca em sequência de aproximadamente dois minutos com entradas por contexto. Faltam composições independentes, escuta prolongada, sprites adicionais e conferência artística individual. Não houve substituição da marca ou do brasão.
* P01–P02. Só avança a revisão após gravação confirmada. O salvamento inválido fica preservado. Os percentuais do cerco usam a primeira partida compatível por perfil público, versão 3 e dificuldade veterano. A validação do servidor é estrutural. Conferir duplicação e conflitos com contas reais.
* Q01–Q02. Testes dirigidos cobrem os 14 finais. Chromium 131 local, 1366 × 768 e 390 × 844, passou pelo prólogo, lei, seleção de bairros, previsão e avanço até o segundo dia com armazenamento simulado. Faltam estratégias por perfil, dispositivos físicos, rede lenta, autenticação e confirmação em produção.

## Reprodução

Na raiz do repositório, com as dependências instaladas, executar em Bash.

```sh
node --test scripts/hillmarch*.test.mjs scripts/import-game-build.test.mjs src/server/firebase/game-{files,account-service}.test.mjs
node scripts/hillmarch-qa.mjs
```

Para aceitar a publicação, conferir o contrato com os perfis autorizados, resolver os itens críticos e comparar o manifesto servido no Firebase com o pacote aprovado. O relatório de 40 ações não recebeu aceite integral.

A rodada com semente 48514 completou 500 partidas. F07 ocorreu 243 vezes, F01 121, F12 73, F11 21, F02 13, F06 11, F13 10, F09 5 e F04 3. O índice de colapso dessa estratégia automática passou de 45% para 48,6%. A distribuição não estima a dificuldade para jogadores reais. A suíte local registrou 85 testes aprovados.
