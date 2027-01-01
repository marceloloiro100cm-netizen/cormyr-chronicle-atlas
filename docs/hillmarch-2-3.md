# Hillmarch V2.3 — primeiro lote de fechamento

Base: PR #834, bf4edad5. Revisão das ações C01–C20 da auditoria V2.2.
Não publicar sem CI e homologação. A revisão ainda é parcial.

## Implementação
- C01: escala recomendada optativa e busca intensiva finita (16.500 porções adicionais, +20 trabalhadores e 5 combustível por noite, até 550 extras). Não altera automaticamente leis ou turno. Salvos anteriores não recebem novas reservas.
- C02: previsão separa estoque central, local, cargas pendentes, consumo de referência e autonomia sem entradas; não extrapola depósitos únicos.
- C03–C04: busca de rotas por capacidade residual, remessas divididas entre caminhos, transferência indivisível, transporte de carvão, madeira, pedra e metal. Registro de produção e recebimento; conservação da fila por recurso em cada noite. Poços e demais origens ainda exigem revisão.
- C05: limiar de revolta calculado sobre coortes presentes e população atual.
- C07: recibos reais por grupo para alimentos; prioridades AL04/AL05; proteção da relíquia por guarnição dos segmentos de Lioncourt; FE03 aplica reação uma vez por resolução da promessa. Triagem individual por paciente ainda não concluída.
- C11: F10 exige pacto vigente e três entregas completas (1.500 porções), não apenas compras.
- C12: previsão e resolução tratam falhas sem aplicar a noite; versionamento de resultado 5 para novas partidas; legado de salvamento preservado.
- C14: H04 usa óbitos registrados por frio; evita autonomia infinita no censo zero. Revisão literária completa pendente.
- C15: camada de saúde apresenta pacientes reais do setor; orientação econômica acessível.
- C17: restaura mix anterior ao dessilenciar na mesma sessão; toque final depende do tipo de desfecho. Trilha do Suno não incorporada.
- C19: Hall separa comparativo V5 do histórico V4, V3 e anterior.

## Verificação direta do motor
As 10 gravações de referência reproduziram os respectivos finais. Antes da busca intensiva, 300 simulações com as sementes originais reproduziram exatamente a distribuição anterior. Com a busca intensiva e AL02, perfil orientado: 27 F13 e 3 F07 em 30 simulações; não é taxa de sucesso humana. Perfis militar e autoritário sem cultivo continuam problemáticos. Novos testes de regressão cobrem orientação, reserva, rotas, recibos, coortes e entregas.

## Pendências de fechamento
C01: equilibrar todas as estratégias, inclusive militar, autoritária e subterrânea; C03: todos os reservatórios e rotas; C06: coortes de saúde e pessoal; C07: triagem individual; C08: trânsito em múltiplas noites; C09: estado adversário e confirmação de retirada; C10: fila narrativa persistente; C12: migração e contas reais; C13: arte dinâmica; C14: revisão de todas as cartas; C15: UX e acessibilidade; C16: MP3 originais no Drive e carregamento; C17: ambientes e camadas; C18: orçamento de mídia; C19: validação do Hall; C20: homologação física/audiovisual.

O manifesto conserva a lista e os tamanhos verificados. Seu identificador de cache foi atualizado a partir do blob da revisão; regenerar o hash canônico do importador em checkout completo antes de publicação.
