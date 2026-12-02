# Fontes únicas (2/12/2026)

Cada fato abaixo tem **um** lugar onde é decidido. Os demais módulos leem dele
ou são conferidos contra ele; nenhum guarda uma cópia editável à mão.

| Fato | Fonte única | Quem lê | Proteção |
| --- | --- | --- | --- |
| Quem é vassalo de quem (entre Casas) | `hierarchy` em `public/cormyr/data.js` | Teia, Nobreza, Atlas, jogadores | Catálogo gerado; servidor recusa pacto `vassalage` e vínculo na ficha fora do acervo. Ver [VASSALAGEM-FONTE-UNICA](./teia-relacoes/VASSALAGEM-FONTE-UNICA.md). |
| Casamento entre Casas | `src/lib/relations/documentary-marriages.ts` | Teia (mapa e painel da Casa) | Servidor recusa pacto `political_marriage` (`marriage_uses_catalog`); pactos antigos fora do catálogo aparecem como "precisam de decisão". |
| Lista de regiões | `regions[].name` em `data.js` → `CORMYR_REGIONS` (catálogo gerado) | Criação de Casa (app e CLI) | Teste falha se houver lista escrita à mão. |
| Região → grupo de narração | `scripts/firebase/narration-groups.mjs` | Missivas, Conselho, criação de Casa, CLI | Teste confere cada Casa de `NARRATION_GROUPS` com a região do acervo. |
| Dados públicos da Casa (nome, região, brasão, cores, sede, titular) | `data.js`, lido por `src/lib/public-archive.ts` | Atlas/Nobreza e batalha | Um download, uma interpretação, uma validação de brasão (sem `..`). |
| Chave e identificador de nome de Casa | `scripts/firebase/house-name-key.mjs` | Atlas, Teia, gerador, criação de Casa | Mesmo nome sempre gera a mesma chave/ID. |
| Formato de ID de documento, SHA-256 e UUID | `scripts/firebase/validators.mjs` (`DOC_ID`, `HEX64`, `UUID`) | ~80 serviços Firebase e telas | Nenhum módulo redeclara a expressão. |
| JSON canônico (hash da batalha e da ficha) | `scripts/firebase/canonical-json.mjs` | Replay da batalha (navegador e servidor), ficha/construção, Teia | Mesma serialização nos dois lados; cada chamador mantém seu código de erro. |

## Ficam separados de propósito
- **Ficha da Nobreza:** guarda os *efeitos de regra* da vassalagem (Poder, Influência, lealdade, mini-ficha) e os vassalos menores criados nela, que não são Casas do acervo.
- **`NARRATION_GROUPS.houseIds`:** é a lista de Casas em jogo e também funciona como permissão; não é derivável do acervo. O teste garante que concorda com a região.
- **Parentesco de personagens** (`spouse` em `character-core.mjs`): é por pessoa, não por Casa; não é unificável com o catálogo de casamentos entre Casas.
- **Valores de regra por região** (`src/lib/house/regions.ts`) e **desenho do mapa** (`src/lib/espionage/cormyr-map.ts`): dados próprios de cada módulo, chaveados pelo nome da região.
- **Mês da ficha × calendário:** cópia sincronizada por ação explícita (`sync_calendar`), porque o livro de cada mês depende dela.

## Como alterar
- Vassalagem ou região: edite `data.js` e rode `node scripts/firebase/generate-relations-catalog.mjs`.
- Casamento entre Casas: edite `documentary-marriages.ts` (e a auditoria em `docs/teia-relacoes/VALIDACAO-CASAMENTOS.md`).
