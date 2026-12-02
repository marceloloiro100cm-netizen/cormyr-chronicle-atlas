# Avaliação e implementação do relatório de repaginada

Comparação com main f47b0735, não apenas com as telas do relatório.

| Proposta | Decisão e implementação |
| --- | --- |
| Quatro áreas principais | Implementada: Mesa diplomática, Pactos e favores, Entidades e Chancelaria, com subseções. Histórico, fontes, prazos e divulgação permanecem disponíveis. |
| Símbolos SVG | 42 arquivos importados e XML verificado. Aplicação seletiva nos perfis, tipos de entidade e pactos/favores. Evita decorar cada aresta em grafos densos. Brasões circulares existentes preservados. |
| Melhor leitura de conexões | Distribuição política em colunas com espaço para rótulos e agrupamento por polaridade. Enquadramento inicial para conjuntos densos; intensidade varia a espessura. Sem inferir hostilidade ou aliança pela vassalagem. |
| Zoom/pan/pinça e dossiê | Já implementados na versão atual, preservados. Roda só é capturada após ativação; clique externo/Esc libera. Hierarquia mantém expansão, setores, zoom de ramo e tela cheia. |
| Acesso de jogadores e editor | Já disponível no código e coberto por testes. Nenhuma permissão ampliada. Não se presume homologação com contas reais a partir de testes locais. |
| Lista para celular | Alternância Mapa/Lista na visão compartilhada; comunicados e propostas seguem disponíveis. |
| Radar editorial | Filtro por tipo de comunicado e copiar pauta com referência. Somente dados autorizados pelo endpoint da redação; não cria nem publica matérias automaticamente. |
| Exportar carta diplomática | SVG autossuficiente do recorte visível nos mapas político, hierárquico e compartilhado, com data do HUB. Exportação política marcada como reservada ao Narrador. Imagens são incorporadas; falhas são informadas e preservam os nomes. Não exporta um mapa completo quando há paginação/filtros ou ramos fechados. |
| Missivas → consequências | Integração já existe. Preservado fluxo de revisão, justificativa, versão e histórico; não acrescentada aplicação cega de +1/−1. |
| Nova coleção de visibilidade e camada secreta | Não adotada. O sistema usa registros privados e comunicados aprovados separados, com autorização no servidor. Não converter dados privados em públicos por filtro de interface. |
| Persistir arraste no Firestore | Não adotado: posições são preferência de visualização, não estado político. Evita conflito entre sessões e gravações por gesto. |
| Novas dívidas de sangue e efeitos automáticos | Não adotados como regras novas. Os símbolos não inventam uma categoria econômica/narrativa; dívidas e promessas usam símbolo genérico. |
| Foco em dois saltos, PNG e pauta criada na edição | Fora desta alteração. A hierarquia já expande ramos; relações privadas de entidades vizinhas não são obtidas a partir de um foco parcial. SVG preserva qualidade e a pauta copiada mantém o trabalho na edição existente. |

## Validação

- 75 testes de componentes/modelos da teia, navegação, geometria, exportação, escopo de audiência e acesso.
- 77 testes do servidor de relações, compartilhamento, catálogo, sinais e boundary de produção.
- TypeScript e build Node de produção.
- Não foi possível completar inspeção visual em navegador nesta execução: Chromium local não disponível e navegador remoto não alcança o servidor local. Os testes DOM não substituem essa inspeção nem login real de cada perfil.
