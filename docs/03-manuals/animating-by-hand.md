# Smoking Man — Animar à mão no After Effects

Como fazer a mesma animação sem o script, só com o que vem no After Effects: shape layers, parenting, keyframes e efeitos. Os passos são os da Right view; no fim, como chegar às outras vistas.

**Data de criação:** 2026-12-12 · **Responsável:** Salustiano Silva · **Estado:** Em vigor · **Última atualização:** 2026-12-12

## 1. Script ou à mão

O script calcula onde está a mão: dá-lhe uma trajetória, e o cotovelo ajusta-se sozinho (cinemática inversa). O fumo também é calculado, por isso o loop fecha sem emenda.

À mão, anima-se ao contrário: roda-se o ombro, depois o cotovelo e depois o pulso, com keyframes (cinemática direta). É o método clássico da animação por recortes. Este manual dá as medidas e os ângulos tirados do script, para as poses principais ficarem iguais às dele.

| | À mão | Com o script |
|---|---|---|
| Mudar os tempos | Arrastar keyframes: fácil e visual | Mudar o parâmetro e correr outra vez |
| Mudar as medidas | Refazer as poses | Mudar o parâmetro e correr outra vez |
| Filtro nos lábios | Exato nas poses, com os ângulos da secção 3.5 | Exato sempre |
| Cotovelo | Roda-se peça a peça | Ajusta-se sozinho |
| Loop do fumo | Quase exato com partículas; exato só com fumo feito à mão | Exato |
| Outras vistas | Duplicar, espelhar, reordenar | Um script por vista |
| Afinar no After Effects | Natural: keyframes e curvas | Difícil: está nas expressões |

Para aprender a animar no After Effects, vale a pena fazer à mão. Para ter o resultado depressa, o script é mais rápido, e o acabamento faz-se depois no After Effects, como diz o manual [Trabalhar no After Effects](working-in-after-effects.md).

## 2. Antes de começar

### Referência para decalcar

As capturas das poses de cada manual (por exemplo, [`right-view-screenshots/`](right-view-screenshots/)) são recortes de 560×900 da composição, à escala real. Importadas e postas nestas posições, coincidem píxel a píxel com a composição:

| Vista | Position da captura |
|---|---|
| Right view | 1020, 520 |
| Left view | 900, 520 |
| Front view | 960, 520 |
| Back view | 960, 520 |

Convertem-se em **Guide Layer** (**Layer › Guide Layer**): servem de referência e não saem no render. Na Right view, mostram o boneco aos 0,5 s (parado), 1,7 s (a meio do caminho para a boca), 2,8 s (a fumar) e 4,2 s (quase a pousar).

![A captura da pose dos 0,5 s posta na composição de 1920×1080, com a Position no centro dela, em (1020, 520).](animating-by-hand-screenshots/tracing.png)

### Medidas da Right view

Em coordenadas da composição. O script mede em píxeis a partir do centro; no After Effects, soma-se (960, 540).

| O quê | Valor |
|---|---|
| Composição | 1920×1080, 25 fps, fundo #292E36; ciclo de 6 s (a do script tem 12 s, dois ciclos) |
| Espessuras | Membros 44 px; contorno branco 6 px |
| Cabeça | Ø124, centro em (972, 245) |
| Tronco | 110×270, Roundness 48, centro em (960, 468) |
| Pernas | (945, 570) → (922, 924) → (956, 924) e (975, 570) → (1000, 924) → (1036, 924) |
| Braço parado | (952, 362) → (915, 478) → (908, 592); mão Ø54 em (908, 592) |
| Braço que fuma, em repouso | Ombro (960, 360) → cotovelo (978, 499) → mão (1139, 462); mão Ø54 |
| Cigarro, em repouso | Do filtro (1114, 454) à ponta (1187, 393): 95 px a −40° |
| Cigarro | 10 px de grossura; filtro de 18 px; brasa de 10 px |
| Cores | Corpo #000000, contorno #FFFFFF, papel #F5F5ED, filtro #D9914D, brasa #BF380F (acesa #FFB32E), fumo #E6E6E6 |

![O braço em repouso, com cinco pontos numerados (ombro, cotovelo, centro da mão, filtro e ponta) e as coordenadas de cada um.](animating-by-hand-screenshots/rest-pose.png)

Nas outras vistas, as medidas estão no topo do `.jsx` de cada uma, na secção «Parâmetros».

## 3. Passo a passo, na Right view

### 3.1. Composição

**Composition › New Composition**: 1920×1080, 25 fps e 6 s, que é um ciclo, com a Background Color #292E36. Importam-se as capturas da Right view e convertem-se em Guide Layer (secção 2).

### 3.2. Corpo e braço parado

Duas shape layers: **Corpo** e, por baixo, **Braço esquerdo**. Cada uma leva dois grupos:

- **Membros:** as pernas (ou o braço), desenhadas com a Pen tool em caminhos abertos, só com Stroke preto de 44 px e Line Cap e Line Join redondos.
- **Formas:** a cabeça (Ellipse) e o tronco (Rectangle com Roundness), ou a mão do braço parado, só com Fill preto.

O contorno faz-se com **Layer › Layer Styles › Stroke** em cada uma das duas camadas: Size 6, Position Outside, cor branca. Rodeia a camada inteira, por isso as partes que se tocam fundem-se numa só silhueta, como no script.

![O Corpo em três passos: as pernas em caminhos abertos com Stroke, a cabeça e o tronco com Fill, e a camada inteira com o Layer Style Stroke.](animating-by-hand-screenshots/body-groups.png)

### 3.3. Braço que fuma

Desenha-se já na pose de repouso, com os pontos da secção 2, em três shape layers com Stroke preto de 44 px e pontas redondas. A âncora de cada uma muda-se com a **Pan Behind tool** (Y):

| Camada | Desenho | Âncora | Parent |
|---|---|---|---|
| Braço | Do ombro ao cotovelo | Ombro (960, 360) | — |
| Antebraço | Do cotovelo à mão | Cotovelo (978, 499) | Braço |
| Mão | Círculo Ø54, com Fill preto | Centro (1139, 462) | Antebraço |

![As três camadas do braço, com a âncora no ombro, no cotovelo e no centro da mão, e a ordem das camadas na timeline, com o parent de cada uma.](animating-by-hand-screenshots/fk-chain.png)

O contorno do braço não se faz com Layer Style: o contorno de cada peça riscaria a peça vizinha no cotovelo. Faz-se como no script, com uma cópia branca por baixo:

1. Duplicam-se as três camadas (**Edit › Duplicate**), e as cópias ganham nomes que as distingam: **Braço contorno**, **Antebraço contorno** e **Mão contorno**.
2. Nas cópias, o Stroke passa a branco de 56 px (44 + 2 × 6); na mão, o Fill passa a branco e o círculo a Ø66.
3. As três cópias vão para baixo das três pretas, ainda por cima do Corpo.
4. Cada cópia passa a ter parent na sua gémea preta. Assim segue tudo o que se animar na preta.

Isto faz-se antes de animar: as cópias não levam keyframes.

![À esquerda, um Layer Style em cada peça: o contorno de cada uma risca a de baixo, no cotovelo e no pulso. À direita, as cópias brancas por baixo: uma só silhueta.](animating-by-hand-screenshots/white-copies.png)

### 3.4. Cigarro

Uma shape layer **Cigarro**, por cima do braço, desenhada na pose de repouso, do filtro (1114, 454) à ponta (1187, 393). Leva quatro grupos, todos com 10 px de grossura e pontas retas (Butt Cap), por esta ordem, de cima para baixo:

| Grupo | O que é | Stroke |
|---|---|---|
| Brasa | Os 10 px da ponta | #BF380F |
| Filtro | Os 18 px do lado do filtro | #D9914D |
| Papel | O cigarro inteiro | #F5F5ED |
| Contorno | O cigarro inteiro, mais 2 px em cada ponta | Preto, de 15 px |

![O cigarro na horizontal, com as medidas do papel, do filtro e da brasa, o contorno preto e o ponto onde os dedos o seguram.](animating-by-hand-screenshots/cigarette.png)

O Cigarro tem parent na **Mão** preta: segue o braço sem keyframes próprios.

### 3.5. Poses e keyframes

Só se animam as rotações das três camadas pretas: as cópias brancas e o cigarro seguem-nas. Com o braço desenhado em repouso, as rotações de cada pose são estas:

| Pose | Instantes | Braço | Antebraço | Mão |
|---|---|---|---|---|
| Repouso | 0 s, 1,2 s, 4,4 s e 6 s | 0° | 0° | 0° |
| A meio | 1,7 s e 3,9 s | −9,2° | −26,6° | 59,8° |
| Na boca | 2,2 s e 3,4 s | −36,2° | −48,8° | 133,1° |

Os ângulos vêm da geometria do script. Na boca, o filtro fica nos lábios, em (1023, 274), com o cigarro a 8°. A pose a meio dá à mão o arco para a frente, e coincide com a captura dos 1,7 s.

![As três poses do braço: em repouso, como se desenha, com as âncoras; a meio e na boca, com a rotação de cada camada.](animating-by-hand-screenshots/three-poses.png)

- **Copiar, não refazer:** cria-se cada pose uma vez e copiam-se os keyframes para os outros instantes. Com valores iguais aos 2,2 s e aos 3,4 s, o filtro não sai dos lábios durante a fumaça.
- **Aceleração:** **Easy Ease** (F9) nos keyframes de repouso e da boca. Nos da pose a meio, Auto Bezier (**Animation › Keyframe Interpolation**, Temporal Interpolation), para o braço não parar a meio. Depois, afinam-se as curvas no Graph Editor até o arranque e a travagem ficarem suaves.
- **Sem pose a meio:** a mão vai mais a direito, mas o movimento fica mais simples de afinar. Nesse caso, Easy Ease com Influence de 67 % (**Animation › Keyframe Velocity**) dá a mesma velocidade máxima do script.

![A posição e a velocidade de um movimento: com Influence de 67 %, o Easy Ease chega à velocidade máxima do script; com os 33 % por omissão, fica-se pela metade.](animating-by-hand-screenshots/easing.png)

### 3.6. Brasa

- **Cor:** keyframes no Stroke Color do grupo Brasa: #BF380F aos 2,3 s, #FFB32E aos 2,7 s e aos 3,4 s, e #BF380F aos 4,0 s.
- **Brilho:** um grupo **Brilho** por baixo dos outros, no Cigarro, com um círculo na ponta e Fill #FFB32E. Nos mesmos instantes que a cor, o círculo cresce de Ø12 a Ø24 e a Opacity do grupo sobe de 0 a 45 %, e depois voltam ao início.

### 3.7. Fumo do cigarro

**Com partículas, o mais rápido.** Num sólido do tamanho da composição (**Layer › New › Solid**), aplica-se **Effect › Simulation › CC Particle Systems II**, que vem com o After Effects:

- **Producer › Position** segue a ponta do cigarro, com keyframes nos mesmos instantes e com a mesma aceleração do braço: (1187, 393) em repouso, (1181, 327) a meio e (1117, 287) na boca. Com o efeito selecionado, o caminho vê-se no Composition panel.
- **Physics › Gravity** negativa, para o fumo subir, e **Velocity** baixa.
- **Particle › Particle Type** Faded Sphere, **Birth Size** pequeno, **Death Size** maior, **Max Opacity** baixa, e **Birth Color** e **Death Color** #E6E6E6.
- **Longevity (sec)** 3.
- Por cima, **Effect › Blur & Sharpen › Gaussian Blur**, com Blurriness 7.

A camada começa uns 3 s antes do 0 s (arrasta-se para a esquerda na timeline), para o fumo já lá estar no primeiro frame. As partículas não se repetem exatamente de ciclo para ciclo, por isso o loop quase não se nota, mas não fecha exato.

**À mão, fiel ao script.** Círculos com Fill #E6E6E6, cada um com keyframes de Position, Scale e Opacity: nasce onde a ponta está nesse instante, sobe uns 170 px em 3 s, desvia-se uns 40 px para a direita, cresce de Ø9 a Ø49, e a opacidade sobe a perto de 30 % e desce até desaparecer. No script são 18, um a nascer a cada 0,17 s; à mão, seis, um a cada 0,5 s, já se leem como fumo. Os que ainda estão no ar aos 6 s repetem-se no início, 6 s antes, para o loop fechar. Por cima, Gaussian Blur 7.

### 3.8. Baforada

Uma shape layer com sete círculos, Fill #E6E6E6, e Gaussian Blur 7:

- nascem nos lábios, em (1023, 274), a partir dos 3,7 s, com 2 frames entre cada um;
- andam uns 130 px para a frente e um pouco para cima, cada vez mais devagar: o do meio acaba perto de (1147, 206), e os outros abrem em leque, até 15° para cada lado;
- crescem de Ø14 a Ø74;
- a opacidade sobe a 45 % em 4 frames e depois desce até desaparecer.

No script, cada um dura 2,2 s. À mão, encurtam-se um pouco, para todos acabarem antes dos 6 s e o loop não os cortar.

![À esquerda, o caminho da Producer Position atrás da ponta do cigarro; à direita, os sete círculos da baforada em leque a partir dos lábios.](animating-by-hand-screenshots/smoke-and-puff.png)

### 3.9. Loop e render

Com os keyframes de repouso iguais aos 0 s e aos 6 s, a composição de 6 s fecha sobre si própria: um render dos 6 s repete-se sem emenda. Para a composição durar mais sem copiar keyframes, a única expressão que vale a pena é `loopOut("cycle")`, em cada propriedade animada.

![O ciclo de 6 s na timeline: os keyframes de cada propriedade, com o tipo de interpolação e as rotações do braço.](animating-by-hand-screenshots/timeline.png)

## 4. As outras vistas

- **Left view:** duplica-se a composição e cria-se um Null (**Layer › New › Null Object**) no centro, com Scale (−100, 100). As camadas sem parent passam a ter parent nele, e tudo fica espelhado. Depois reordenam-se as camadas: o braço que fuma, as cópias brancas dele e o cigarro vão para trás do Corpo, e o braço parado passa para a frente.
- **Front view:** é a mais difícil. O braço que leva o cigarro à boca vem na direção da câmara e encurta no ecrã, e a rotação em 2D não encurta nada. Por isso anima-se o Path do braço, com keyframes de Path e poses intermédias, porque entre keyframes os vértices andam em linha reta. A mão e o cigarro acertam-se pose a pose.
- **Back view:** faz-se a partir da Front view, como a Left a partir da Right, com os braços, o cigarro e o fumo atrás do Corpo.

Com os keyframes nos mesmos instantes, as vistas ficam sincronizadas e podem cortar-se umas para as outras.

## 5. Com o Duik

O Duik é uma ferramenta gratuita e de código aberto (licença GNU GPL v3), distribuída pela RxLaboratorio, para montar e animar personagens no After Effects. Faz cinemática inversa: anima-se um controlador e o membro roda e dobra sozinho, como no script.

- É um script, instalado como painel (ScriptUI panel). Se «sem script» tiver de ser à letra, fica de fora.
- A versão atual, Duik Ángela, precisa do After Effects 18 (2021) ou mais recente.

Com o Duik, os passos 3.3 e 3.5 mudam: o braço monta-se com a ferramenta e anima-se o controlador da mão entre as poses, em vez de rodar peça a peça. Como fazer está no guia oficial, nas ligações abaixo. O resto deste manual mantém-se.

## 6. Ligações úteis

Só sites oficiais. As páginas estão em inglês, como os nomes dos menus neste manual.

### Ajuda do After Effects (Adobe)

- [Shape layers, caminhos e grupos](https://helpx.adobe.com/after-effects/using/overview-shape-layers-paths-vector.html)
- [Stroke e Fill: Line Cap, Line Join](https://helpx.adobe.com/after-effects/using/shape-attributes-paint-operations-path.html)
- [Âncora, Pan Behind tool e parenting](https://helpx.adobe.com/after-effects/using/layer-properties.html)
- [Animar com parenting](https://helpx.adobe.com/after-effects/how-to/animating-with-parenting.html) (tutorial da Adobe)
- [Layer Styles, incluindo o Stroke](https://helpx.adobe.com/after-effects/using/blending-modes-layer-styles.html)
- [Guide Layer](https://helpx.adobe.com/after-effects/desktop/work-with-layers/create-layers/creating-layers.html)
- [Interpolação de keyframes: Linear, Bezier e Auto Bezier](https://helpx.adobe.com/after-effects/using/keyframe-interpolation.html)
- [Easy Ease, Keyframe Velocity e Graph Editor](https://helpx.adobe.com/after-effects/using/speed.html)
- [Animar caminhos com keyframes de Path](https://helpx.adobe.com/after-effects/using/animating-shape-paths-masks.html)
- [Efeitos de simulação, incluindo o CC Particle Systems II](https://helpx.adobe.com/after-effects/desktop/apply-effects-and-animation-presets/list-of-effects/simulation-effects.html)
- [Linguagem de expressões, incluindo o `loopOut`](https://helpx.adobe.com/after-effects/desktop/work-with-expressions/expression-language-reference/expression-language-reference.html)

### Duik (RxLaboratorio)

- [Página oficial e download](https://rxlaboratorio.org/rx-tool/duik/)
- [Guia do utilizador do Duik Ángela](https://duik.org/guide/Angela/index.html), gratuito
- [Instalação](https://duik.org/guide/Angela/getting-started/install.html)
- [Cinemática inversa e direta (IK e FK)](https://duik.org/guide/Angela/guide/constraints/kinematics.html)

## 7. Estado

Este manual descreve o método habitual do After Effects, com as medidas e os ângulos tirados do script. Não foi experimentado no After Effects. Se alguma coisa não corresponder, a mensagem deve ser enviada ao autor.
