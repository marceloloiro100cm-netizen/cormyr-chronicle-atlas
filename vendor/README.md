# SheetJS Community Edition

O pacote de planilhas (xlsx 0.20.3) fica neste repositório. O build do App Hosting
não baixa nada de fora do registro do npm: o npm 12 recusa por padrão dependências
baixadas de um endereço (`EALLOWREMOTE`), e o CDN da SheetJS fica fora do caminho.

- [Pacote original](https://cdn.sheetjs.com/xlsx-0.20.3/xlsx-0.20.3.tgz)
- O arquivo é idêntico ao original. O npm valida o SHA-512 registrado em `package-lock.json`.
- A licença Apache 2.0 está em `package/LICENSE` no pacote. As licenças de distribuição estão em `package/dist/LICENSE`.

Na atualização, confira a integridade do novo pacote e atualize a referência local em ambos os manifestos.
