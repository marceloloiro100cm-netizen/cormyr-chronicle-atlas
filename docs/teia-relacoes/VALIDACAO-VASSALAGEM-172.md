# Validação completa de vassalagens — Cormyr, 1522 CV

Fonte de verdade: `public/cormyr/data.js`; hierarquia autoritativa revisada pelo Narrador em 30 de novembro de 2026.

## Resumo auditado

| Métrica | Quantidade |
|---|---:|
| Casas no acervo completo | 172 |
| Casas existentes | 170 |
| Casas extintas (Marliir, Obarskyr) | 2 |
| Vínculos vigentes de vassalagem | 166 |
| Casas existentes com pelo menos uma ligação | 170 |
| Casas existentes isoladas | 0 |
| Vínculos documentados | 152 |
| Vínculos regionais | 10 |
| Registros de classificação histórica | 6 |
| Referências inválidas, autociclos ou suseranos extintos vigentes | 0 |

### Sucessão em Helmlands

**Evenhand** é a Casa Maior de Helmlands e agora detém a suserania das antigas vassalas de **Marliir**: Aunkspear, Axehand, Darendaal, Darstan, Dracohorn, Emmarask, Huntingdown, Longbrooke, Redbow e Skatterhawk. Os antigos vínculos com Marliir permanecem documentados em `formerParent`, sem vínculo político operacional com a Casa extinta.

**Montgomery** é vassala direta de **Iverson** em Veilstone, conforme determinação do Narrador. **Obarskyr** e **Marliir** são extintas e não contam como Casas existentes na rede vigente, embora integrem o arquivo histórico de 172 registros.

### Casas sem suserano próprio

**Phelles** (Casa da Coroa), **Von der Harten**, **Erdusking** e **Drauthglas** não possuem um suserano acima de si no catálogo, mas **possuem vassalos**, de forma que nenhuma Casa existente está isolada. Essa distinção impede inferir uma falsa ausência de conexões.

### Garantias de integridade

- Verificação de ID/nome/região/suserania contra a fonte pública canônica.
- Nenhum ciclo ou suserano inexistente.
- Casas extintas não aparecem nas conexões atuais.
- Nenhuma alteração automática de pactos, disposições políticas, recursos ou contas de jogadores.
- Testes de autorização recusam novas operações diplomáticas envolvendo Casas extintas.

O CSV `VALIDACAO-VASSALAGEM-172.csv` contém os 172 registros e as relações anteriores/atuais para consulta linha a linha.

A documentação acima valida **o catálogo da Teia**, não os registros econômicos ou a reconciliação privada de cada Casa operacional no Firebase.
