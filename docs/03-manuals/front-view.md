# Smoking Man — Front view

Boneco a fumar, de frente: manual para gerar a animação e continuar no After Effects.

**Data de criação:** 2026-12-11 · **Responsável:** Salustiano Silva · **Estado:** Em vigor (v0.3.0) · **Última atualização:** 2026-12-12

## 1. A animação

O mesmo boneco da Right view, agora de frente: preto com contorno branco. O braço direito — à esquerda de quem vê — leva o cigarro ao canto da boca, fica um momento a fumar e afasta-o. A brasa aviva enquanto fuma, sai fumo da ponta do cigarro e, ao afastá-lo, uma baforada para o lado. O movimento repete-se a cada 6 segundos, com os mesmos tempos das outras vistas.

| ![Parado](front-view-screenshots/pose-1.png) | ![Leva à boca](front-view-screenshots/pose-2.png) | ![Fuma](front-view-screenshots/pose-3.png) | ![Afasta e solta o fumo](front-view-screenshots/pose-4.png) |
|:---:|:---:|:---:|:---:|
| **Parado** · 0,5 s | **Leva à boca** · 1,7 s | **Fuma** · 2,8 s | **Afasta e solta o fumo** · 4,2 s |

De frente, o braço que leva o cigarro à boca aponta para quem vê, e por isso encurta no ecrã. O cotovelo e a mão passam da pose de repouso para a pose da boca, cada um no seu arco, e o filtro cai sempre exatamente nos lábios. Tudo é gerado por um script: as formas são shape layers e o movimento é feito por expressões, sem plugins.

## 2. O pacote de entrega

| Ficheiro | Para quê |
|---|---|
| `smoking-man-front-view.jsx` | O script que cria a composição no After Effects. |
| `pre-visualizacao.html` | A animação a correr no browser, sem internet, com um cursor para percorrer os frames. Usa as mesmas formas e expressões que o script. |
| `LEIA-ME.pdf` | Este manual e, em anexo, o manual comum às quatro vistas, «Trabalhar no After Effects». |

## 3. Gerar a composição

1. Abrir o After Effects (versão 2019 ou mais recente) com um projeto, novo ou existente.
2. **File › Scripts › Run Script File…** e escolher `smoking-man-front-view.jsx`.
3. É criada a composição **Smoking Man - Front view** (1920×1080, 25 fps, 12 s), que abre logo no viewer.

Pode correr-se as vezes que for preciso: de cada vez cria uma composição nova e não mexe nas anteriores. Tudo o que o script faz desfaz-se com um único Undo. As duas vistas podem viver no mesmo projeto.

> O script põe o motor de expressões do projeto em **JavaScript** (**File › Project Settings › Expressions**), que as expressões exigem. Se o projeto já tiver expressões antigas, feitas para o motor ExtendScript, é mais seguro correr o script num projeto novo e importar depois a composição.

## 4. A composição

Camadas, de cima para baixo:

| Camada | O que tem |
|---|---|
| Fumo da boca | A baforada: 7 círculos que saem da boca para o lado oposto ao cigarro quando este se afasta. Tem Gaussian Blur. |
| Fumo do cigarro | 18 círculos que sobem continuamente da ponta do cigarro. Tem Gaussian Blur. |
| Cigarro | Brasa, filtro, papel, contorno e brilho. Segue os dedos por expressão. |
| Braço direito | Ombro, cotovelo e mão num só caminho, calculado por expressão a partir das duas poses (repouso e boca). |
| Braço esquerdo | À direita de quem vê. Estático. |
| Corpo | Cabeça, tronco e pernas. Estático. |

### O contorno

Nas camadas do boneco, cada forma está desenhada duas vezes: por baixo, no grupo **Contorno**, branca e mais larga; por cima, no grupo **Preenchimento**, preta. Assim as partes que se tocam fundem-se numa só silhueta, sem riscos nas articulações. Para mudar a espessura do contorno no After Effects, muda-se a largura dos traços dos grupos **Contorno**.

### Mover ou escalar o boneco

As seis camadas estão no centro da composição e partilham as mesmas coordenadas. Para mudar o boneco de sítio ou de tamanho, cria-se um Null, ligam-se as seis camadas a ele (*parent*) e mexe-se só no Null. Se uma camada for movida sozinha, as peças deixam de encaixar.

## 5. O ciclo

| Tempo | O que acontece |
|---|---|
| 0 – 1,2 s | Parado, com o braço caído e o cigarro à altura da anca. |
| 1,2 – 2,2 s | Leva o cigarro à boca; o cotovelo sobe e vem para a frente. |
| 2,2 – 3,4 s | Fuma; a brasa aviva. |
| 3,4 – 4,4 s | Afasta o cigarro; a baforada começa aos 3,7 s. |
| 4,4 – 6 s | Parado. |

O ciclo repete-se indefinidamente, por isso a composição pode ter qualquer duração. Para um loop sem emenda (vídeo ou GIF), a duração deve ser um múltiplo de 6 s. Os tempos são os das outras vistas: estão todas sincronizadas e podem cortar-se uma para a outra a meio do ciclo.

## 6. Afinar

### Pelo script (recomendado)

Tempos, posições, medidas e cores estão no topo do `.jsx`, na secção «Parâmetros». Abre-se num editor de texto, muda-se o valor e volta-se a correr o script. É o caminho certo para mexer no movimento: 51 das 87 expressões levam cada uma a sua cópia de um bloco comum (o ciclo, a aceleração e as poses do braço), e mudá-lo à mão no After Effects obrigaria a editá-las uma a uma.

| Parâmetro | O que controla |
|---|---|
| `CICLO`, `SOBE`, `CHEGA`, `SAI`, `POUSA` | Os tempos do ciclo, em segundos. |
| `REPOUSO` | Onde os dedos seguram o cigarro entre fumaças. |
| `LABIOS` | Onde fica o filtro enquanto fuma (o canto da boca). |
| `ARCO` | Quanto o caminho da mão curva para fora. |
| `OMBRO` | Ponto do ombro direito. |
| `COTOVELO_REPOUSO`, `COTOVELO_BOCA` | Onde fica o cotovelo em repouso e a fumar. Mais perto do ombro, o braço parece apontar mais para quem vê. |
| `ARCO_COTOVELO` | Quanto o cotovelo abre para fora a meio do caminho. |
| `MAO` | Raio da mão e quanto fica abaixo do cigarro. |
| `ANG_REPOUSO`, `ANG_BOCA` | Inclinação do cigarro em repouso e na boca, em graus (180 = para a esquerda). |
| `CIGARRO` | Comprimento, grossura, filtro e brasa. |
| `FUMO` | Número de partículas, duração, baforadas, desfoque, deriva do fumo da ponta, e a origem e o ângulo da baforada. |
| `COR` | Cores, em RGB de 0 a 1, como no After Effects. |
| `TRACO`, `CONTORNO` | Espessura dos membros e do contorno branco. |
| `CABECA`, `TRONCO`, `PERNAS`, `BRACO_ESQ` | Geometria do corpo. |
| `COMP` | Nome, tamanho, fps e duração da composição. |

As posições são em píxeis a partir do centro da composição, com o y a crescer para baixo; o lado direito do boneco fica à esquerda de quem vê. Se a cabeça mudar, convém acertar também `LABIOS` e a origem da baforada (`FUMO.origem`); se o tronco mudar, `OMBRO` e `BRACO_ESQ`.

### Diretamente no After Effects

- As cores e espessuras são valores fixos nos Fill e Stroke de cada grupo e mudam-se diretamente. A exceção é a brasa: a cor dela vem de uma expressão, que tem as duas cores (apagada e acesa) escritas na última linha.
- Para animar à mão em vez de por expressão, seleciona-se a propriedade e usa-se **Animation › Keyframe Assistant › Convert Expression to Keyframes**. Fica um keyframe por frame e a expressão é desligada. É útil sobretudo para retoques pontuais.
- O que se pode mudar no After Effects sem perder o trabalho quando o script volta a correr, o que só se muda no script e por que ordem trabalhar: [Trabalhar no After Effects](working-in-after-effects.md), o manual comum às quatro vistas.

## 7. Estado e limitações

- O script foi validado fora do After Effects: a sintaxe, as 87 expressões avaliadas em todos os frames e o filtro do cigarro a chegar exatamente aos lábios. **Ainda não foi corrido no After Effects.** Se der erro, a mensagem (com o número da linha) deve ser enviada ao autor.
- Se o After Effects não conseguir aplicar o Gaussian Blur, o script continua e o fumo fica só mais nítido. Nesse caso, basta aplicá-lo à mão às duas camadas de fumo (Blurriness 7).
- A pré-visualização é uma aproximação: o desfoque e o anti-aliasing podem diferir um pouco dos do After Effects.
- No primeiro instante da baforada, o fumo ainda passa por cima da cara antes de sair para o lado.

## 8. Ideias para dar seguimento

- Fumo mais realista: trocar as camadas de fumo por partículas, ou por Fractal Noise com Turbulent Displace.
- Mais vida no corpo: os ombros a subir ao inspirar e a cabeça a inclinar-se ligeiramente na baforada.
- Uma cara simples (olhos que se fecham a meio da fumaça), que de frente ajuda a ler o gesto.
