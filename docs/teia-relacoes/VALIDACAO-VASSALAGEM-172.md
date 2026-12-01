> **Registro histórico (172 Casas):** este documento retrata a base anterior à inclusão de Susfridun. Para os dados atuais de 173 Casas, consulte [VALIDACAO-VASSALAGEM-173.md](./VALIDACAO-VASSALAGEM-173.md) e o CSV correspondente. Os números abaixo não são a contagem atual de produção.

# Validação das vassalagens — Cormyr (1522 CV)

Fonte canônica: `public/cormyr/data.js`, corrigida conforme as determinações do Narrador em 30 de novembro de 2026.

## Indicadores

| Indicador | Resultado |
|---|---:|
| Registros de Casas | 172 |
| Casas existentes | 170 |
| Casas extintas: Marliir e Obarskyr | 2 |
| Conexões mapeadas entre Casas existentes | 166 |
| Vínculos atuais/documentados ou regionais | 162 |
| Vínculos apenas históricos (não confirmados em 1522) | 4 |
| Casas existentes com ao menos uma conexão cartográfica | 170 |
| Casas com ao menos uma conexão atual/regional identificada | 166 |
| Casas sem nenhuma conexão cartográfica | 0 |
| Suseranos não localizados, auto-vassalagens ou ciclos | 0 |

### Sucessão de Marliir em Helmlands

Evenhand é a Casa Maior de Helmlands. Aunkspear, Axehand, Darendaal, Darstan, Dracohorn, Emmarask, Huntingdown, Longbrooke, Redbow e Skatterhawk são agora suas vassalas diretas. A antiga lealdade a **Marliir**, Casa extinta, permanece registrada como histórico por meio de `formerParent`, nunca como segunda suserania atual.

Montgomery é vassala direta de **Iverson** em Veilstone. Obarskyr é extinta.

### Pendência histórica de Drauthglas

Os vínculos das Casas **Arcantlet, Haldoneir, Melliholli e Tathcrown** com Drauthglas estão classificados como **históricos**. O cadastro não comprova a validade atual dessas quatro relações em 1522. Drauthglas e três das quatro Casas não possuem outra ligação atual/regional confirmada; Tathcrown possui outra conexão corrente por ser suserana de terceiros. Portanto, o resultado de **170/170 conectadas** refere-se à rede cartográfica completa, **não à confirmação de 170/170 vassalagens atuais**.

### Casas da Coroa e casas sem suserano superior

Phelles é a Casa da Coroa. Von der Harten, Erdusking e Drauthglas não possuem suserano superior especificado, mas têm vínculos como suseranas documentais ou históricas. A ausência de um suserano acima de uma Casa não equivale, por si, a isolamento.

### Segurança e fonte

As Casas extintas não podem receber novos atos diplomáticos; são retidas para consultas históricas. A projeção documental não altera automaticamente pactos, opiniões, tesouro, espionagem ou estágio de fichas Firebase.

O CSV correspondente contém as **172 linhas**, com suserano atual (somente comprovado no cadastro como vigente/regional), suserano histórico e notas. Os testes comparam o catálogo derivado à fonte e verificam a separação entre conexões vigentes e históricas.
