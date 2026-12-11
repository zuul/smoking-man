# 0002 — Os scripts validam-se num After Effects simulado, em Node

**Data de criação:** 2026-12-11 · **Responsável:** Salustiano Silva · **Estado:** Aceite, implementado na v0.1.0 · **Última atualização:** 2026-12-11

## 1. Contexto

Os scripts são escritos numa máquina Linux, onde o After Effects não corre.
Sem validação, cada erro — uma vírgula fora do ES3, uma `matchName` com uma
gralha, uma expressão que dá `NaN` a meio do ciclo — só aparecia quando
alguém corresse o script no After Effects, longe de quem o escreveu. Um
script com 87 expressões avaliadas em 301 frames tem mais de 26 000 sítios
onde um valor pode sair errado.

## 2. Decisão

**Cada `.jsx` corre, antes de ser entregue, numa imitação mínima da API do
After Effects (`scripts/lib/ae-sim.js`) que valida a sintaxe, as
`matchName`s e todas as expressões em todos os frames; a mesma cena alimenta
a pré-visualização no browser.**

Concretamente, o `npm run check` falha se:

- o script não for ES3 válido (o `acorn` com `ecmaVersion: 3`);
- usar uma `matchName` fora da lista fechada do simulador;
- não fechar o grupo de Undo, não ativar o motor de expressões JavaScript ou
  não criar exatamente uma composição;
- alguma expressão não for ES5 válido, ou der, em algum frame, um valor do
  tipo errado ou fora do intervalo (cores entre 0 e 1, opacidade entre 0 e
  100, posições finitas…);
- num rig de braço com cigarro, os segmentos do braço mudarem de comprimento
  ou o filtro não chegar aos lábios a meio da fumaça.

Cada expressão corre no seu próprio contexto, como no After Effects: uma
expressão que dependa de uma variável definida noutra falha aqui também.

## 3. Alternativas consideradas

| Alternativa | Porque foi posta de lado |
|---|---|
| Testar só no After Effects | Não há After Effects na máquina onde os scripts são escritos; cada ciclo de correção passava por outra pessoa. |
| Não validar e confiar na revisão | Não apanha um `NaN` que só aparece a meio do ciclo, nem uma gralha numa `matchName`. |
| Gerar o `.jsx` a partir de outra linguagem, com testes nessa linguagem | Testava o gerador, não o script que corre no AE, e acrescentava um passo de build ao que hoje é um ficheiro que se abre e lê. |

## 4. Consequências

**O que isto passa a permitir:** escrever e corrigir scripts sem o After
Effects; ver o movimento no browser antes de entregar; gerar as capturas do
manual a partir do próprio script.

**O que isto passa a custar:** a lista de `matchName`s e o comportamento dos
shape layers no simulador são o que sabemos da API do After Effects, e podem
estar errados sem que o simulador dê sinal. A pré-visualização aproxima o
desfoque e o anti-aliasing. Cada propriedade nova que um script use obriga a
acrescentá-la à lista do simulador.

**O que fica por decidir:** quando um script for corrido no After Effects
real, registar o resultado e, se houver diferenças, corrigir o simulador no
mesmo commit que corrige o script.

## 5. Verificação

A validação não substitui o After Effects. Enquanto um script não tiver sido
corrido no After Effects real, o manual e as notas de versão dessa vista
dizem-no. O plano dessa verificação está em
[`docs/05-testing/plans/`](../../05-testing/plans/README.md).

## Aditamento — 2026-12-11

Com a Front view, o braço passou a poder ser feito por poses, sem
comprimentos fixos (ver a [visão geral, §3.2.1](../overview.md)). A
verificação de que os segmentos não mudam de comprimento corre agora só
quando o rig os fixa (`L1` e `L2`, na cinemática inversa); a do filtro nos
lábios corre sempre. A decisão não muda.
