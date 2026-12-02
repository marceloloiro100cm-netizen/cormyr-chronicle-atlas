# Casa Susfridun — implantação P0 reconciliada

## Cadastro público

A Casa Susfridun está adicionada ao acervo de **Dragon Coast** e ao catálogo da **Teia de Relações**, com lema **Our Fist Is Your Instrument** e brasão oficial local em `public/cormyr/assets/dragoncoast-susfridun.png`.

- Governante, sede e atributos: a definir manualmente pelo Narrador.
- Suserania: **Grandragon**, confirmada por decisão do Narrador em 01/12/2026 (1522 CV).
- Não criar compras, exército, unidades ou recursos narrativos presumidos.
- A antiga PR #765 continha um script de escrita na camada histórica. **Esse script não foi integrado**, pois a PR #766 já introduziu um fluxo operacional transacional para novas Casas.

## Cadastro Firebase autenticado (pendente de execução)

O Narrador deve usar **Conselho → + Nova Casa Nobre** na versão atual do site. Antes de confirmar, verificar se `susfridun` já existe em `operationalHouses` e se o e-mail já existe no Firebase Auth. A API atual `POST /api/firebase-house-create` recusa duplicidades e exige token Firebase de Narrador; não criar bypass, senha em GitHub nem conta fictícia.

Parâmetros previstos: `houseId=susfridun`, região `Dragon Coast`, `requirePasswordChange=true`, `canEditAttributes=false`, recursos iniciais em zero e tesouro zero. Isso prepara a Casa para preenchimento pelo Narrador, sem atribuir recursos ou bens. O backend operacional atual usa `phase:'active'` na ficha estrutural; **isso não equivale a aprovação de atributos, compras ou liberação geral da campanha**.

O provisionamento **não acontece no merge** e exige sessão administrativa verdadeira. Não há evidência nesta alteração de que a conta Firebase já tenha sido criada. Não executar o método legado da PR #765 em paralelo com a API atual.

## Homologação e aceite

1. Confirmar existência de uma única Casa e usuário, com associação exclusiva `memberHouseIds=['susfridun']`, `editHouseIds=['susfridun']`, `attrHouseIds=[]` e troca de senha obrigatória.
2. Com Narrador, confirmar visibilidade da Casa na Nobreza, região, Conselho e Teia; preencher os atributos manualmente.
3. Com Jogador, confirmar login, leitura somente da própria Casa, negativa da Casa alheia e indisponibilidade de ações não autorizadas.
4. Com Editor-Chefe, confirmar apenas a projeção diplomática pública, sem dados privados ou capacidade de escrever.
5. Confirmar build, testes, segurança anônima e a revisão do `main` servindo no Firebase App Hosting.

**Nenhuma conta ou recurso de campanha deve ser criado automaticamente por CI de pull request.**
