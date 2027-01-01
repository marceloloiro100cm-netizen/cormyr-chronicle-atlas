# Hillmarch — OST / V2.3 (pré-homologação)

Base: 7ad1f4f. 15 gravações I numeradas no acervo oficial. Originais preservados.
Derivados: MP3 estéreo 96 kb/s, 44,1 kHz; 15 faixas, 35.585.385 bytes, cerca de 49m25s.
O orçamento separado da OST é de 40 MiB, sem alterar os limites de 45 MiB do jogo base, 10 MiB das demais mídias de Hillmarch e 3 MiB por arquivo. O pacote deve conter exatamente 01–15.mp3 e index.json. Sem pacote completo, a trilha existente é a reserva.

## Antes de integrar
1. Em checkout limpo desta branch, copiar as 15 faixas otimizadas e index.json para game-build/campanhas/cerco-de-hillmarch/media/ost/.
2. Copiar game-build para um diretório externo ao repositório; executar npm run jogo -- <diretório externo> para regenerar manifesto canônico e contrato. Conferir o diff e rodar a suíte de testes, inclusive os testes de Hillmarch.
3. Conferir a duração e os SHA-256 com a validação dos derivados. Testar troca de estados, carregamento sob demanda, erro de rede, pausa/mudo, transições, salvamento, Hall e dispositivos reais.
4. Só então retirar o rascunho, integrar e verificar a versão efetivamente publicada no Firebase App Hosting.

O código desta revisão prepara a seleção contextual e o orçamento do pacote. Não declara a OST instalada, não declara homologação em produção e não substitui escuta humana. O manifesto do rascunho tem tamanho ajustado e identificador provisório; deve ser regenerado no checkout completo.
