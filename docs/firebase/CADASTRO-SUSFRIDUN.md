# Cadastro inicial da Casa Susfridun — Dragon Coast

## O que entra no Atlas

- Casa canônica `susfridun` na região Dragon Coast, com histórico inicial e brasão PNG oficial.
- Lema: **Our Fist Is Your Instrument**.
- Pasta visual: https://drive.google.com/drive/folders/1glQEIhE2R9rtiyOUmwGFeBQXKBTOdNSQ?usp=sharing
- O kit de marketing identifica o jogador como Davi Vieira. Não colocar o e-mail nem credenciais no arquivo público de Nobreza.
- Suserania, governante, cidade, fortaleza e atributos **não definidos**. A ausência de dados não deve ser preenchida automaticamente com Grandragon.
- Catálogo da Teia e inventário de brasões atualizados para 173 Casas.

## Operação manual do Firebase Auth / Firestore

**O merge de código não cria um usuário no Firebase.** O provisionamento é uma operação administrativa única em produção e exige credenciais ADC autorizadas para o projeto `cormyr`.

Arquivo: `scripts/firebase/manual-onboard-susfridun.ts`

O operador deve executar com `bun scripts/firebase/manual-onboard-susfridun.ts --execute-manual` após configurar, por canal seguro, as seguintes variáveis de ambiente:

| Variável | Conteúdo necessário |
|---|---|
| `GOOGLE_CLOUD_PROJECT` | `cormyr` |
| `CORMYR_MANUAL_APPROVAL` | `SUSFRIDUN_2026_11_30` |
| `CORMYR_NARRATOR_UID` | UID do Narrador efetivamente habilitado no Firebase |
| `CORMYR_ONBOARD_EMAIL` | E-mail confirmado pelo Narrador, nunca salvo em GitHub |
| `CORMYR_ONBOARD_NAME` | Nome de apresentação do jogador |
| `CORMYR_ONBOARD_INITIAL_PASSWORD` | Senha temporária forte, distribuída ao jogador em canal privado |

**Não colocar senha em linha de comando, arquivos versionados, mensagens de PR, logs de CI ou capturas de tela.** Preferir gerenciador de segredos e sessão protegida de operador. A execução é deliberadamente *não automática*: uma CI que roda em PR não deve ter acesso ao segredo de cadastro.

### Regras de execução

1. Verifica unicidade da fonte migrada, raízes completas, runtime operacional ativo/reconciliado e UID do Narrador ativo.
2. Verifica que a Casa `susfridun`, sua ficha e a conta Auth não existem; aborta diante de duplicidade (não sequestra contas existentes).
3. Cria identidade no Firebase Auth inicialmente desabilitada, sem publicar a senha.
4. Em uma transação cria a nova Casa operacional da temporada 2, ficha em rascunho, vínculo exclusivo da conta com Susfridun e auditoria.
5. Habilita Auth apenas após gravação do escopo; exige troca de senha na primeira entrada.
6. Em falha de transação, exclui/desabilita a identidade nova. Em falha de ativação de Auth, a conta fica indisponível até reconciliação manual; não tentar criar novamente com outro e-mail.

### Limites intencionais

- A ficha é **draft**; sem orçamento atribuído (`budget:null`), compra, construção, exército ou unidade.
- Recursos base/permanentes estão zerados somente como estrutura de rascunho da ficha, **não como rolagens de atributos nem como saldo operacional aprovado**.
- `attrHouseIds:[]`: não libera ao jogador edição de atributos antes do preenchimento pelo Narrador.
- **Não cria ou ativa economia e tesouro no `campaignCloudRuntime`**. A ativação dependerá da revisão e aprovação de ficha existentes no produto.
- Não modifica nenhuma Casa já registrada, qualquer jogo anterior ou documentos imutáveis de terceiros.
- Adiciona documento novo à fonte operacional da temporada 2. O Narrador deve revisar posteriormente divergências entre inventário migrado e Casas novas.

### Critérios de homologação

Depois da execução, confirmar pela conta administradora:
- Auth tem exatamente um usuário com o e-mail pretendido, inicialmente com troca de senha obrigatória.
- `campaignCloudRuntime/<snapshot>/accountAccess/<uid>` possui `profile:'jogador'`, somente Susfridun nos IDs de membro/edição e **nenhum** ID de edição de atributos.
- `migrationDomainStage/<snapshot>/houses/sha256('house:susfridun')` existe e tem `season:2`, `active:true`.
- `migrationNobleHouseStage/<snapshot>/sheets/sha256('noble-sheet:susfridun')` possui `phase:'draft'`, `budget:null`, sem posses, construções e unidades.
- Jogador consegue iniciar sessão, trocar senha e acessar apenas sua Casa.
- Narrador vê a Casa na Nobreza, Dragon Coast, Conselho e Teia.
- Nenhuma compra, tesouro operacional, recurso ou unidade foi criada automaticamente.

**Status de implantação:** até o operador executar e confirmar a transação, somente o cadastro público e o código de provisionamento estarão preparados; a conta ainda não existe.
