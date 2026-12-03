# Medalhões circulares na Teia de Relações

O mapa do Narrador usa as artes `Token_*.png` da pasta compartilhada pelo Narrador: https://drive.google.com/drive/folders/1B6ToR_DOCCVNsTicSscnKfw84NP8ncAn

- Inventário verificado: 172 PNGs, já circulares e com borda heráldica. Os arquivos oficiais originais não são substituídos.
- Exibição em miniaturas públicas de até 320 px; apenas as Casas na página do mapa solicitam suas imagens, evitando carregar mais de 170 PNGs originais de 1–2 MB.
- Os nomes `Greenhorns/Greenhorn`, `Darendaal/Darendall`, `Braelbane/Brealbane` e `Dauntinghorn/Dautinghorn` foram reconciliados. `Montgomery` e `Wintersun` não têm arquivo com correspondência segura e usam a bandeira local no círculo.
- A prévia usa o endpoint público do Atlas (320 px), com tentativa alternativa pelo thumbnail direto do Drive. Para Casas com token cadastrado, nunca troca por bandeira: a identidade do token permanece no SVG e a exportação solicita a versão de até 1024 px. Se o token não puder ser incorporado, o download é interrompido. Casas sem token cadastrado mantêm a arte local dentro da moldura circular.
- Dependência: a pasta e arquivos devem continuar acessíveis publicamente por link. Para tornar a Teia autossuficiente, será possível migrar as miniaturas otimizadas para `public/` em uma etapa posterior, sem alterar a identidade original.
- Escopo exclusivamente visual da Teia; nenhuma alteração em permissões, Firebase, Missivas, relações, vínculos feudais ou economia.
