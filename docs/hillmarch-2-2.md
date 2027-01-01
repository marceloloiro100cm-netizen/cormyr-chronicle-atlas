# Hillmarch 2.2 • revisão de jogo após o PR 833

Pacote 0b6cc5017f2a, 917 arquivos. A versão de resultado 4 separa as estatísticas das regras anteriores. O histórico continua disponível. A partida local preserva o esquema 3 com campos aditivos. A migração estima a produção subterrânea anterior descontando as compras registradas.

## O que mudou

- R01. O recibo guarda o número de beneficiários no ato da entrega. As famílias ou os mineiros recebem a fração proporcional da distribuição do bairro. Um grupo vazio não cumpre a meta.
- R02–R03. O pedido de passagem aguarda a trégua e a rota completa. A saída reserva capacidade até o destino. O acordo requer mandato, garantias, contrassinatura e verificação por batedores. A capitulação passa pela entrega das chaves.
- R04. Hospital e enfermarias operam pelas rotas a partir de cada instalação. A relíquia atende até vinte pacientes com supervisão. Os pacientes saem da fila antes do atendimento seguinte.
- R05–R06. As cargas usam capacidade residual e ficam pendentes na origem. A transferência de moradores exige reserva integral. A evacuação tem prioridade sobre cargas subterrâneas pendentes.
- R07–R09. O desmonte exige HA04 e um lote disponível. A conversão indenizada exige vagas e transferência. Crises antecedem o calendário. H24 requer atendimento pela relíquia. A recusa de L11 preserva o débito. A suíte verifica os requisitos e débitos das 254 opções, sem certificar a equivalência literária de cada resposta.
- R10–R11. Ausência e roubo atingem a guarnição. As perdas consideram doença, sede, frio e fome. Magos e agentes reservados reduzem o pessoal disponível. A coleta simples rende até 750 porções, EX02 permite 1.450 e a extração acumulada tem teto de 33.350. As compras têm conta separada.
- R12. O resumo terminal é persistido com a partida antes do envio. A retomada usa o mesmo identificador. Falha de gravação mantém a opção de tentar novamente.
- R13–R15. Quatro faixas instrumentais originais de 120 segundos geradas com Sound cobrem combate, fome, luto e alívio. Carregamento sob demanda, transição com redução de volume e intervalo mínimo entre trocas. A música anterior permanece em gestão e exploração. O Hall recebe os legados, a narrativa combina consequências e a árvore mostra relações de pré-requisito e contadores.

## Reprodução local

Em Bash na raiz do projeto com dependências instaladas, execute os comandos abaixo.

```sh
node --test scripts/hillmarch*.test.mjs scripts/import-game-build.test.mjs src/server/firebase/game-{files,account-service}.test.mjs
node scripts/hillmarch-qa.mjs
node scripts/hillmarch-profiles.mjs --detalhes
```

94 testes aprovados. As dez partidas gravadas e quatro rotas dirigidas cobrem os 14 finais. Nas 500 partidas de escolhas automáticas, oito finais surgiram. F07 apareceu em 240 partidas. O perfil novato mantém a escala inicial sem usar as dicas. As simulações não estimam a taxa de derrota de jogadores reais.

| Perfil | Finais em 30 partidas | Média de mortos | Dia médio de F07 |
|---|---|---:|---:|
| MilitarAgrícola | F07 × 3, F01 × 27 | 159 | 18 |
| AutoritárioAgrícola | F07 × 3, F13 × 27 | 160 | 18 |
| Militar | F07 × 30 | 163 | 25 |
| Subterrâneo | F07 × 17, F05 × 9, F13 × 4 | 166 | 24 |
| Diplomacia | F02 × 30 | 110 | — |
| Humanitário | F07 × 3, F13 × 27 | 90 | 19 |
| Autoritário | F07 × 30 | 163 | 25 |
| Misto | F07 × 10, F05 × 20 | 203 | 28 |
| Novato | F07 × 30 | 63 | 13 |
| Recuperação | F13 × 27, F05 × 3 | 120 | — |

## Ainda em avaliação

Os perfis militar e autoritário sem cultivo, o misto e o novato precisam de alternativas de abastecimento mais claras. A distribuição interna das coortes e a mão de obra ainda usam aproximações. A chegada confirmada ocorre na mesma noite da partida do grupo. As negociações usam condições simuladas. Ainda faltam escuta humana prolongada, variações independentes para os outros estados, validação artística, teste em dispositivos físicos, retomada entre contas autorizadas e conferência da versão servida em produção.
