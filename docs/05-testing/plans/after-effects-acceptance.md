# Aceitação no After Effects

**Data de criação:** 2026-12-11 · **Responsável:** Salustiano Silva · **Estado:** Por correr · **Última atualização:** 2026-12-12

O `npm run check` valida os scripts fora do After Effects
([ADR 0002](../../01-architecture/decisions/0002-validation-in-simulated-after-effects.md)).
Este plano é o que falta: correr cada vista no After Effects real e confirmar
que o resultado é o da pré-visualização.

## Quando se corre

Uma vez por vista, na primeira entrega, e outra vez sempre que uma versão
mexa na API do After Effects que o script usa (propriedades, efeitos, motor
de expressões).

## Preparação

- After Effects 2019 (16.0) ou mais recente, com um **projeto novo**.
- O pacote da vista, gerado com `npm run build -- <vista>`.
- A pré-visualização (`pre-visualizacao.html`) aberta no browser, ao lado.

## Casos

| # | Passo | Critério de passagem |
|---|---|---|
| 1 | File › Scripts › Run Script File… e escolher o `.jsx` | Sem mensagens de erro; a composição abre no viewer |
| 2 | Ver as definições da composição | Nome, 1920×1080, 25 fps e 12 s, como no manual |
| 3 | File › Project Settings › Expressions | Motor em JavaScript |
| 4 | Ver a lista de camadas | As do manual, pela mesma ordem e com os acentos certos |
| 5 | Percorrer o ciclo (0 a 6 s) | Sem avisos de expressão (barra amarela); o movimento coincide com a pré-visualização |
| 6 | Ir aos instantes das poses do manual | O enquadramento coincide com as capturas do manual |
| 7 | Ver as camadas de fumo | Têm Gaussian Blur; o fumo é suave, não em pontos |
| 8 | Edit › Undo uma vez | Desaparece tudo o que o script criou |
| 9 | Render de um ciclo (6 s) em loop | Sem salto na emenda |
| 10 | Pôr a composição dentro de outra e escalá-la a 200 %, com **Collapse Transformations** ligado | O fundo fica transparente e as formas continuam nítidas |
| 11 | Correr o script outra vez e trocar a fonte dessa camada: arrastar para cima dela, com Alt (Option no Mac), a composição nova do painel Project | A camada mantém a posição, a escala e os efeitos |
| 12 | **Convert Expression to Keyframes** no caminho do braço que fuma | Um keyframe por frame, e a expressão fica desligada |

Os casos 10 a 12 confirmam o manual comum, «Trabalhar no After Effects», e
bastam numa das vistas.

## Resultados

Uma linha por corrida. Ao fechar uma vista, a frase «ainda não foi corrido no
After Effects» sai do manual dessa vista e das notas de versão seguintes; com
as quatro fechadas, sai também do manual comum
(`docs/03-manuals/working-in-after-effects.md`, secção 7) e da secção «Como
funciona» da visualização (`scripts/lib/overview-template.html`).

| Data | Vista e versão | After Effects | Resultado | Notas |
|---|---|---|---|---|
| | | | | |
