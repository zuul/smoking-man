# Visão geral: como um script de vista está construído

**Data de criação:** 2026-12-11 · **Responsável:** Salustiano Silva · **Estado:** Em vigor · **Última atualização:** 2026-12-11

Cada vista do boneco é **um único ficheiro `.jsx`**, sem dependências, que
cria uma composição no After Effects já animada. Este documento descreve as
peças que todas as vistas partilham. As decisões de fundo estão nos ADRs
[0001](decisions/0001-script-generated-animation-with-expressions.md) e
[0002](decisions/0002-validation-in-simulated-after-effects.md).

## 1. Organização do repositório

```
src/<vista>/
├── smoking-man-<vista>.jsx   o script: é o que se entrega e o que corre no AE
└── view.json                 ordem, nome, resumo, título, script, manual, poses e recorte
scripts/
├── check.js                  valida todos os .jsx (npm run check)
├── build.js                  gera o pacote de uma vista (npm run build)
├── overview.js               gera a visualização das quatro (npm run overview)
└── lib/
    ├── ae-sim.js             o After Effects simulado
    ├── render.js             desenha uma cena como SVG, no browser
    ├── preview-template.html a pré-visualização de uma vista
    ├── overview-template.html a visualização das quatro vistas
    └── manual.css            o aspeto do manual em PDF
docs/03-manuals/<vista>.md    o manual da vista, que dá o LEIA-ME.pdf
dist/<vista>/                 o pacote gerado (fora do Git)
dist/vistas.html              a visualização das quatro (fora do Git)
.github/workflows/pages.yml   publica a visualização no GitHub Pages, a cada versão
```

## 2. Anatomia de um `.jsx`

Por ordem, dentro de uma função que não deixa nada no espaço global:

1. **Parâmetros** — composição, cores, espessuras, tempos do ciclo,
   geometria. Em píxeis a partir do centro da composição, com o y a crescer
   para baixo. É a única parte que se edita para afinar.
2. **Biblioteca das expressões** (`LIB`) — um bloco de JavaScript montado a
   partir dos parâmetros, que o script antepõe a **todas** as expressões.
   Tem o ciclo, a aceleração, a trajetória da mão, a cinemática inversa e a
   posição do cigarro. Como todas as expressões partilham o mesmo bloco, o
   braço, o cigarro e o fumo calculam exatamente o mesmo movimento.
3. **Construtores** — pequenas funções sobre a API do AE (`grupo`, `caminho`,
   `circulo`, `traco`, `preenchimento`, `silhueta`…), sempre por `matchName`,
   que não depende da língua do After Effects.
4. **Camadas**, criadas de trás para a frente (no AE, a camada nova fica no
   topo), tudo dentro de um só grupo de Undo.

## 3. Peças comuns às vistas

### 3.1. Silhueta com contorno

Cada forma do boneco desenha-se duas vezes na mesma camada: um grupo
«Contorno», branco e mais largo, por baixo, e um grupo «Preenchimento», preto,
por cima. As partes que se tocam fundem-se numa só silhueta, sem riscos nas
articulações. Os membros são traços com pontas redondas (o grupo «Membros»);
a cabeça, o tronco e as mãos são formas cheias (o grupo «Formas»).

### 3.2. Braço por cinemática inversa

O braço que fuma é um só caminho de três pontos — ombro, cotovelo, mão —
calculado por expressão. A expressão recebe a posição da mão (uma trajetória
entre o repouso e a boca, com aceleração e um ligeiro arco) e calcula o
cotovelo pela lei dos cossenos, com os comprimentos do braço e do antebraço
fixos. Um só caminho, em vez de três camadas ligadas por *parent*, evita
costuras no cotovelo.

#### 3.2.1. De frente: braço por poses

Na Front view, o braço que leva o cigarro à boca aponta para quem vê, e por
isso encurta no ecrã: com comprimentos fixos, a cinemática inversa abria o
cotovelo para o lado, como uma asa. Ali, o caminho continua a ser um só
(ombro, cotovelo, mão), mas o cotovelo e a mão **interpolam entre duas
poses** — repouso e boca —, cada um no seu arco, com a mesma aceleração. A
mão continua presa aos dedos que seguram o cigarro, e o filtro continua a cair
exatamente nos lábios. Os comprimentos variam de propósito: é o encurtamento.

### 3.3. Cigarro, brasa e fumo

O cigarro segue os dedos e roda entre o ângulo de repouso e o da boca; o
filtro fica exatamente nos lábios durante a fumaça. A brasa aviva por
expressão enquanto fuma. O fumo são círculos com Gaussian Blur: os da ponta
nascem onde a ponta estava no instante em que nasceram (por isso deixam
rasto quando a mão se mexe); os da baforada saem dos lábios depois de o
cigarro se afastar.

### 3.4. Ciclo fechado

Todo o movimento é função de `time` com período igual ao ciclo, sem
keyframes. A composição pode ter qualquer duração, e um múltiplo do ciclo
dá um loop sem emenda.

### 3.5. As quatro vistas

Os nomes são os das vistas ortográficas de um programa 3D: dizem que lado do
boneco está virado para a câmara.

| Vista | Braço que fuma | O que fica atrás do corpo |
|---|---|---|
| Right view | Cinemática inversa | O braço esquerdo |
| Left view | Cinemática inversa, espelhada (`LADO_COTOVELO = -1`) | O braço direito e o cigarro |
| Front view | Poses (§3.2.1) | Nada |
| Back view | Poses, espelhadas | Os dois braços, o cigarro e o fumo |

A Left view e a Back view são as opostas da Right view e da Front view: a
mesma geometria com o x de sinal trocado e os ângulos em 180° menos o ângulo,
e outra ordem das camadas — o que está do lado de lá do boneco fica em
camadas por baixo do corpo. Cada script continua autónomo
([ADR 0001](decisions/0001-script-generated-animation-with-expressions.md)):
os construtores e a biblioteca das expressões repetem-se em cada `.jsx`, e uma
mudança que deva valer para duas vistas faz-se nos dois scripts.

## 4. Validação e pacote

O `npm run check` corre cada `.jsx` contra uma imitação mínima da API do AE
(`scripts/lib/ae-sim.js`), que recusa `matchName`s fora de uma lista fechada
e avalia todas as expressões em todos os frames. O `npm run build` reutiliza a
mesma cena para a pré-visualização (as expressões são avaliadas no browser,
pelo `scripts/lib/render.js`), captura as poses do manual e converte o manual
em PDF. O `npm run overview` junta as cenas de todas as vistas numa só página,
sincronizadas pelo ciclo, que o simulador lê da biblioteca das expressões; a
cada versão, o workflow `.github/workflows/pages.yml` publica-a no GitHub
Pages, como site do projeto. Ver o
[ADR 0002](decisions/0002-validation-in-simulated-after-effects.md) para o que
esta validação garante e o que não garante.
