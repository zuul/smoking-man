# 0001 — A animação é gerada por um script .jsx, com o movimento em expressões

**Data de criação:** 2026-12-11 · **Responsável:** Salustiano Silva · **Estado:** Aceite, implementado na v0.2.0 · **Última atualização:** 2026-12-11

## 1. Contexto

A animação pedida é um boneco a fumar: um braço que leva o cigarro à boca e o
afasta, em ciclo, para continuar a ser trabalhada no After Effects por quem
anima. Vai haver mais do que uma vista do mesmo boneco (de perfil, de frente),
com o mesmo estilo e o mesmo ciclo.

Feita à mão, cada vista são dezenas de keyframes em posição e rotação de
três segmentos do braço, mais o cigarro e o fumo, a acertar entre si à vista.
Qualquer mudança de tempo ou de medida obriga a refazer as curvas, e nada se
aproveita de uma vista para a outra. Era preciso uma forma de descrever o
movimento uma vez e regenerá-lo sempre que mudasse.

## 2. Decisão

**Cada vista é um script ExtendScript (`.jsx`) que cria a composição inteira
com shape layers, e todo o movimento é feito por expressões que partilham um
bloco comum, montado a partir de parâmetros no topo do script.**

Sem keyframes, sem plugins e sem ficheiros de imagem: o `.jsx` sozinho chega.
O braço é um caminho calculado por cinemática inversa; o detalhe está na
[visão geral](../overview.md).

## 3. Alternativas consideradas

| Alternativa | Porque foi posta de lado |
|---|---|
| Animar à mão, com keyframes | Não se reaproveita entre vistas e cada mudança de tempo ou medida obriga a refazer as curvas. |
| Script que cria keyframes em vez de expressões | Dava curvas editáveis à mão, mas perdia a ligação aos parâmetros: depois do primeiro retoque, voltar a correr o script apaga o retoque. As expressões convertem-se em keyframes no AE quando for preciso (Convert Expression to Keyframes). |
| Rig com o Duik ou outra ferramenta de rigging | Acrescenta uma dependência que quem recebe o projeto tem de ter instalada, para um braço de dois segmentos que a lei dos cossenos resolve numa linha. |
| Animação para a web (SVG/CSS ou Lottie), sem After Effects | O destino é o After Effects, onde a animação continua a ser trabalhada. |

## 4. Consequências

**O que isto passa a permitir:** afinar tempos, posições, medidas e cores
mudando um número e voltando a correr o script; criar vistas novas
reaproveitando a biblioteca de expressões e os construtores; validar o
movimento fora do After Effects (ADR 0002).

**O que isto passa a custar:** exige After Effects 2019 (16.0) ou mais
recente — `createPath` nas expressões e o motor de expressões JavaScript, que
o script ativa no projeto. Mexer no movimento diretamente no After Effects
obriga a editar dezenas de expressões; o caminho certo é o script. Quem anima
tem de saber que as camadas do boneco partilham as mesmas coordenadas e só se
movem em conjunto.

**O que fica por decidir:** se, depois de entregue, uma vista passa a ser
trabalhada só no After Effects (expressões convertidas em keyframes), e nesse
caso como se regista o corte com o script.

## 5. Verificação

O `npm run check` falha se um script deixar de criar exatamente uma
composição, deixar o Undo aberto ou não puser o motor de expressões em
JavaScript.
