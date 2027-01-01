# Hillmarch — OST / V2.3 (pré-homologação)

Base: 7ad1f4f. 15 gravações numeradas no acervo oficial; originais preservados.
Derivados: MP3 estéreo 96 kb/s, 44,1 kHz; 15 faixas, 35.585.385 bytes, cerca de 49m25s.
O orçamento separado da OST é de 40 MiB, sem alterar os limites de 45 MiB do jogo base, 10 MiB das demais mídias de Hillmarch e 3 MiB por arquivo. O pacote contém exatamente 01–15.mp3 e index.json. Sem pacote completo, a trilha existente é a reserva.

## Importação verificada

- SHA-256 do ZIP e de cada faixa conferidos pelo GitHub Actions.
- Importação no commit 3ac87f7; manifesto canônico 09999e849462, 933 arquivos.
- Testes específicos do importador e de Hillmarch aprovados após separar os orçamentos.
- Rotina temporária de transferência removida.

## Antes da homologação

1. Conferir CI completo da PR #840; não integrar se houver falha.
2. Testar troca de estados, carregamento sob demanda, erro de rede, pausa/mudo, transições, salvamento, Hall e dispositivos reais.
3. Após integração, verificar o rollout efetivamente publicado no Firebase App Hosting.

Não declara homologação em produção e não substitui escuta humana.
