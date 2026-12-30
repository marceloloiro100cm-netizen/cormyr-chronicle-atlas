# Guerras Cormyrianas no Atlas

O jogo aparece no menu, abaixo de "Notebook LM", e abre em `/guerras-cormyrianas`. Por decisão do proprietário (30/12/2026), só joga quem já tem acesso ativo ao site.

## Ligar e desligar

As chaves ficam em `apphosting.yaml` e só o valor exato `"true"` liga.

| Chave | O que faz | Valor |
|---|---|---|
| `CORMYR_FIREBASE_GAME_ENABLED` | Tudo: item do menu, página, arquivos e conta do jogador | `"true"` |
| `CORMYR_FIREBASE_GAME_RANKING_ENABLED` | Hall dos Comandantes: resultados de todos os que jogam | `"true"` |
| `CORMYR_FIREBASE_GAME_PUBLIC_ENABLED` | Abre o jogo a quem não tem acesso ao site | `"false"` |

**Para tirar o jogo do ar:** troque o valor de `CORMYR_FIREBASE_GAME_ENABLED` para `"false"` e publique. O item some do menu, `/jogo` responde 503 e o resto do site não muda. Os salvos ficam guardados.

Não há segredo novo, índice novo, regra nova nem passo no Console do Firebase.

## Quem entra

1. Sem sessão, a página manda para `/auth?next=/guerras-cormyrianas`, a mesma tela de login do Conselho.
2. `POST /api/firebase-game-session` confere o token com a mesma função do Conselho: conta não desativada, ficha de acesso ativa, senha já trocada. Só então entrega um cookie de sessão do Firebase, HttpOnly, Secure, SameSite=Strict, com `Path=/jogo` e uma hora de validade. A página renova o cookie a cada 20 minutos. Se a conta de serviço não puder criar esse tipo de cookie (`firebaseauth.users.createSession`), o servidor usa o token do login no lugar, com os mesmos limites, e avisa no log.
3. Cada arquivo de `/jogo/` exige esse cookie. A decisão fica na memória por 5 segundos, porque uma tela pede centenas de arquivos: é o tempo máximo que uma conta desativada ainda recebe arquivos. A API da conta confere em toda chamada.
4. Os arquivos saem com `Cache-Control: private, no-cache`: o CDN não guarda, e o navegador pergunta de novo antes de usar a cópia dele.
5. Conta sem acesso vê uma recusa e nada é gravado. O login com o Google cria um usuário no Firebase Authentication, como já acontecia em `/auth`, sem permissão nenhuma.

Sair da conta em qualquer tela do site apaga o cookie do jogo.

## Atualizar o jogo

Um comando, com o Node 24, na raiz do site:

```
npm run jogo -- <pasta do repositório do jogo>
```

Ele copia para `game-build/` só o que o navegador usa, deixa de fora arte sem uso, confere peso e conteúdo proibido, gera `src/server/firebase/game-contract.mjs`, roda os testes que importam e diz o que mudou. Depois é só o commit dos dois. Com `--check` ele confere e não grava. `--deny <arquivo>` recebe uma lista de termos reservados, que não pode ficar no repositório.

Se aparecer `ATENÇÃO, saiu de...`, alguma campanha, general, escolha ou conquista sumiu. Salvos antigos podem depender dela: veja no guia do jogo quando subir a `versao` da campanha.

### Campanha nova

Nada muda no site. Basta a pasta em `campanhas/` do jogo e a linha em `campanhas/indice.js`, como explica `docs/COMO-CRIAR-CAMPANHA.md` de lá. O comando acima tira dos dados dela generais, dificuldades, escolhas, tropas únicas e conquistas, e o servidor passa a aceitar salvos, resultados e histórico.

O `conquistas.js` da campanha é opcional. Ele serve para frases melhores no histórico, conquistas visíveis já no título e limites mais apertados contra resultado inventado. O que ele não diz sai dos dados da campanha.

O repositório do site é público: quem o clona leva o jogo junto. O proprietário aceitou isso; o acesso protege o jogo hospedado aqui.

## Dados do jogador

| Coleção | Conteúdo |
|---|---|
| `gameProfiles/{uid}` | apelido, consentimento, patente (calculada), conquistas, índice dos salvos |
| `gameProfiles/{uid}/saves` | até 4 vagas por campanha, 200 KB cada, e 1 cópia anterior quando outro aparelho grava por cima |
| `gameProfiles/{uid}/history` | uma linha por campanha terminada, até 500 |
| `gameNicknames` | reserva do apelido |
| `gameRankings` | classificação, só com a chave ligada, apelido e consentimento |

E-mail, nome e foto do Google nunca são gravados. A pessoa apaga tudo em "Sua conta". Para tirar alguém da classificação, ponha `rankBloqueado: true` no perfil dela.

Salvos usam versão: se outro aparelho gravou depois, o servidor responde 409 e o jogador escolhe.

## Hall dos Comandantes

`POST /api/firebase-game` com `acao: hall` devolve os resultados de todas as contas ativas que já jogaram (`game-hall.mjs`). Não há coleção nova: lê `gameProfiles` e `history`, com um retrato de um minuto por instância.

- **Aparece:** nome de jogador do cadastro do site (ou da conta, para o Narrador; na falta, o apelido), patente, conquistas e resultados. Com `hallOculto`, a linha sai sem nome. Nunca saem uid nem e-mail.
- **Decisões de uma pessoa:** só com `publico: true`. As porcentagens usam a primeira campanha encerrada de cada um, sobre o total de comandantes que terminaram a campanha, e só aparecem a partir de 3 deles.
- **Abas:** Carreira, Escolhas (o fluxo por ato; tocar num caminho cinza revela só aquele), Comandantes (com a comparação) e Conquistas. Não há outra tela de patente ou conquistas.
- **Registro antigo:** tem só marcas; a decisão conta quando toda opção daquela carta deixa marca própria. O resto fica em branco.
- **Tirar alguém:** `rankBloqueado: true` no perfil. **Desligar o Hall:** a chave acima em `"false"`; o histórico pessoal continua.

## O que o servidor garante, e o que não

O navegador manda só o resumo da campanha. O servidor recusa números impossíveis e escolhas que se excluem, e calcula conquistas, patente e pontos. Para a classificação, ele também precisa ter visto a partida começar pelo menos 12 minutos antes.

Isso não prova que a partida foi jogada: quem mexe no próprio navegador ainda pode inventar um resultado plausível. A classificação é diversão, sem prêmio.

Pontos: (1000 + até 600 pela rapidez + até 400 por poucas baixas, menos 40 por derrota) vezes 1, 1,5 ou 2,2, conforme a dificuldade.
