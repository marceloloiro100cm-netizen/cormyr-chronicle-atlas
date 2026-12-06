# Vassalagem — fonte única (2/12/2026)

## Regra
A **única fonte** de "quem é vassalo de quem" entre Casas é o campo `hierarchy`
de `public/cormyr/data.js` (o mesmo acervo público já validado em
[VALIDACAO-VASSALAGEM-173](./VALIDACAO-VASSALAGEM-173.md)).

| Antes | Agora |
| --- | --- |
| Acervo (`data.js`) + cópia manual em `cloud-relations-catalog.mjs` | Cópia **gerada**: `node scripts/firebase/generate-relations-catalog.mjs`. Um teste falha se o catálogo não bater com `data.js`. O gerador recusa suserano inexistente e ciclos. |
| Pactos da Teia com tipo `vassalage` | **Não podem mais ser criados** (servidor responde `vassalage_uses_catalog`). Os antigos continuam legíveis e podem ser encerrados; não aparecem no mapa e são listados como divergência quando contradizem o acervo. |
| Ficha operacional (`houseEconomies.state.vassals`), mostrada à parte em "Fontes oficiais" | A ficha guarda só os **efeitos de regra** (Poder 20/10/5, penalidade de Influência, lealdade, mini-ficha). **Quem** é vassalo vem do acervo: "Anexar Casa Existente" só oferece as Casas que o acervo aponta como vassalas, e o servidor recusa as outras (`vassal_not_in_archive`), inclusive na aprovação de propostas antigas. Fichas antigas que divergem aparecem na aba **Mesa diplomática → Vassalagem** para o Narrador encerrar na Nobreza. |
| Vassalos menores criados na ficha ("Criar Casa Vassala") | Não são Casas do acervo e continuam existindo só na ficha da suserana. Para virar Casa oficial, entram em `data.js`. |

## Como alterar uma vassalagem
1. Edite `hierarchy.parent` (e, se for o caso, `formerParent` e `note`) da Casa em `public/cormyr/data.js`.
2. Rode `node scripts/firebase/generate-relations-catalog.mjs`.
3. Rode `node --test src/server/firebase/cloud-relations-catalog.test.mjs` (os totais esperados do teste mudam quando a contagem muda).
4. Se a Casa tem ficha operacional, ajuste a vassalagem no módulo Nobreza. A aba Vassalagem mostra o que ainda não confere.

O mesmo comando também regenera `VALIDACAO-VASSALAGEM-173.csv` e
[VALIDACAO-HISTORIAS-VASSALAGEM.md](./VALIDACAO-HISTORIAS-VASSALAGEM.md). Os testes falham se algum deles ficar desatualizado.

As histórias em `public/cormyr/histories/*.json` são texto narrativo e não são fonte para a Teia, nem são reescritas automaticamente.
O relatório lista as que citam o suserano anterior ou divergem do acervo, para o Narrador decidir.

## Jogadores e Redação
- Em **Relações Diplomáticas**, a Casa em foco mostra o suserano e os vassalos do acervo (dados já públicos no Atlas).
- O jogador pode **Contestar** um vínculo: isso preenche uma proposta do tipo *Corrigir um registro* para o Narrador. Não altera nada.
- Novos tipos de proposta: *Propor casamento*, *Juramento de vassalagem* e *Corrigir um registro*. Novos tipos de comunicado: *Casamento* e *Vassalagem*.
- O endereço `?area=teia` mantém o jogador em Relações Diplomáticas ao recarregar a página.

## Narrador
- Em **Visão compartilhada**, uma proposta de aliança, comércio, trégua ou casamento tem o botão **Registrar como pacto proposto**. Ele preenche o formulário privado com status *Proposto*, e o Narrador revisa e salva. Propostas de vassalagem e de correção levam direto à aba Vassalagem.
- A aba "Fontes oficiais" passou a se chamar **Espionagem** e trata só disso.
