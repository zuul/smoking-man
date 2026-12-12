# Smoking Man — Trabalhar no After Effects

O que esperar da composição que o script cria, em qualquer das quatro vistas: o que já vem feito, o que se muda no After Effects, o que só se muda no script e por que ordem trabalhar.

**Data de criação:** 2026-12-12 · **Responsável:** Salustiano Silva · **Estado:** Em vigor · **Última atualização:** 2026-12-12

## 1. Em resumo

- **Não é preciso animar nada.** A composição chega pronta, em ciclo contínuo, e pode ir logo para render.
- **No After Effects faz-se o acabamento e a integração:** enquadrar, cores, cenário, som e render.
- **O movimento muda-se no script:** os tempos, a trajetória da mão, o braço, o cigarro e o fumo.
- **Voltar a correr o script cria uma composição nova**, sem os retoques feitos na anterior. Por isso, o acabamento faz-se por fora da composição gerada (secção 5).

O manual de cada vista descreve as camadas, o ciclo e os parâmetros dela. Este junta o que é comum às quatro.

## 2. O que o script cria

Não se importa nenhum ficheiro: o script corre-se em **File › Scripts › Run Script File…**, e a composição que cria abre logo no viewer.

- **Composição:** 1920×1080, 25 fps e 12 s, ou seja, dois ciclos de 6 s.
- **Camadas:** seis shape layers, todas no centro da composição e com as mesmas coordenadas.
- **Movimento:** 87 expressões e nenhum keyframe. Tudo é calculado a partir do tempo da composição.
- **Projeto:** o motor de expressões passa a JavaScript (**File › Project Settings › Expressions**). Se o projeto já tiver expressões antigas, feitas para o motor ExtendScript, é mais seguro correr o script num projeto novo e importar depois a composição.

Tudo o que o script faz desfaz-se com um único Undo. Pode correr-se as vezes que for preciso: cada corrida cria uma composição nova e não mexe nas anteriores.

## 3. O que se muda no After Effects

| O quê | Como |
|---|---|
| Sítio e tamanho | As seis camadas mexem-se sempre juntas: na composição de cena (secção 5) ou, dentro da composição gerada, com um Null pai das seis. Uma camada movida sozinha desencaixa as peças. |
| Cores e espessuras | São valores fixos nos Fill e Stroke de cada grupo (no boneco, os grupos **Preenchimento** e **Contorno**). O mesmo valor repete-se em vários sítios — a cor do contorno em 9, a do fumo em 25 —, por isso uma mudança de fundo é mais rápida no script. Para o fumo, um efeito **Fill** (**Effect › Generate › Fill**) em cada camada de fumo muda a cor de uma vez. A cor da brasa vem de uma expressão. |
| Fundo | É a **Background Color** da composição (**Composition › Composition Settings**), não uma camada. Dentro de outra composição, ou num render com canal alfa, fica transparente. |
| Desfoque do fumo | O **Gaussian Blur** das duas camadas de fumo. |
| Duração e frame rate | Quaisquer, em **Composition › Composition Settings**: o ciclo repete-se sozinho e o movimento é calculado a cada frame. Para um loop sem emenda, a duração deve ser um múltiplo de 6 s. |
| Ritmo | Na composição de cena. Deslizar a camada da composição gerada desfasa o ciclo, por exemplo para acertar a baforada com o som; **Layer › Time › Time Stretch** abranda-o ou acelera-o, com o fumo. Dentro da composição gerada, deslizar as camadas não desfasa o ciclo, porque as expressões usam o tempo da composição. |
| O resto | Cenário, texto, efeitos, adjustment layers e som juntam-se como em qualquer composição. |

As quatro vistas têm o mesmo ciclo e estão sincronizadas: pode cortar-se de uma para outra a meio do ciclo.

## 4. O que só se muda no script

O movimento: os tempos do ciclo, a trajetória da mão, as medidas do braço, a inclinação do cigarro, o momento em que a brasa aviva e o fumo. Estes valores não estão em propriedades que se editem no After Effects. Estão escritos dentro das expressões, e 51 das 87 levam cada uma a sua cópia deles. Mudar o ciclo no After Effects obrigaria a editar essas 51 expressões uma a uma, sem errar nenhuma.

O caminho é o script. Abre-se o `.jsx` num editor de texto, muda-se o valor na secção «Parâmetros», no topo, e volta-se a correr o script. O manual de cada vista diz o que controla cada parâmetro.

A cabeça, o tronco, as pernas e o braço parado são formas fixas e editam-se à mão, mas o braço que fuma, o cigarro e o fumo não os acompanham: a posição do ombro e a dos lábios também estão dentro das expressões. Com uma cabeça maior desenhada à mão, o cigarro deixa de chegar à boca.

## 5. Ordem de trabalho

Voltar a correr o script cria uma composição nova, e o que se mudou à mão na anterior não passa para ela. Para não perder o acabamento:

1. **Acertar primeiro o movimento, no script**, voltando a correr o script até o resultado servir.
2. **Fazer o acabamento numa composição de cena**, com a composição gerada lá dentro como uma camada: enquadramento, ritmo, cenário, efeitos e som. Na composição gerada mexe-se o menos possível; o que lá se mudar e for para ficar muda-se também no script.
3. **Se o script voltar a correr, trocar só a fonte dessa camada:** seleciona-se a camada na timeline e arrasta-se para cima dela, com Alt (Option no Mac), a composição nova do painel Project. A camada mantém a posição, a escala e os efeitos.

Para escalar o boneco acima de 100 % na composição de cena, liga-se o interruptor **Collapse Transformations** dessa camada: as formas são vetoriais e continuam nítidas.

## 6. Animar à mão

Para animar uma propriedade à mão em vez de a deixar à expressão, seleciona-se e usa-se **Animation › Keyframe Assistant › Convert Expression to Keyframes**. Fica um keyframe por frame (25 por segundo) e a expressão é desligada.

Serve para retoques pontuais, não para reanimar o braço. Cada membro está desenhado duas vezes, nos grupos **Preenchimento** e **Contorno**, e um retoque num tem de se repetir no outro. E a ligação ao script perde-se: se o script voltar a correr, os retoques não passam para a composição nova.

Para fazer a animação inteira à mão, sem o script, o repositório do projeto tem um manual próprio: «Animar à mão no After Effects».

## 7. Estado

Os scripts foram validados fora do After Effects: a sintaxe e as 87 expressões de cada vista, avaliadas em todos os frames. **Ainda não foram corridos no After Effects.** O que este manual diz do After Effects é o comportamento habitual do programa, por confirmar com estes scripts. Se alguma coisa não corresponder, ou se o script der erro, a mensagem (com o número da linha) deve ser enviada ao autor.
