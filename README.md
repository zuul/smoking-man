# Smoking Man

> Animações de um boneco a fumar para After Effects, geradas por script: formas e movimento por expressões, sem plugins.

Um boneco simples, preto com contorno branco, que leva o cigarro à boca, fuma
e afasta-o, em ciclo. Cada vista — de cada lado, de frente e de costas — é um
script `.jsx` que, corrido no After Effects, cria a composição completa, já
animada. Daí em diante, o acabamento faz-se no After Effects e o movimento
afina-se no script.

| ![Right view](docs/03-manuals/right-view-screenshots/pose-3.png) | ![Left view](docs/03-manuals/left-view-screenshots/pose-3.png) | ![Front view](docs/03-manuals/front-view-screenshots/pose-3.png) | ![Back view](docs/03-manuals/back-view-screenshots/pose-3.png) |
|:---:|:---:|:---:|:---:|
| Right view | Left view | Front view | Back view |

**Ver a animação:** <https://zuul.github.io/smoking-man/> — as quatro
vistas a tocar no browser, com os detalhes de cada uma e uma explicação de
como funciona.

## Porquê

Animar um braço à mão, keyframe a keyframe, é trabalho que não se reaproveita:
mudar o tempo de uma fumaça ou o tamanho do boneco obriga a refazer as curvas.
Aqui, o movimento é descrito uma vez, em parâmetros (tempos, posições,
medidas, cores), e o script gera tudo a partir deles. Mudar um parâmetro e
voltar a correr o script dá uma composição nova, coerente, em segundos.

E porque o After Effects não corre em todo o lado, cada script valida-se fora
dele: um After Effects simulado corre o `.jsx`, avalia todas as expressões em
todos os frames e gera uma pré-visualização no browser com as mesmas
expressões.

## Vistas

Os nomes são os das vistas ortográficas de um programa 3D: dizem que lado do
boneco está virado para a câmara. As quatro têm o mesmo ciclo de 6 s e podem
cortar-se umas para as outras a meio.

| Vista | O que se vê | Script | Manual | Estado |
|---|---|---|---|---|
| Right view | De perfil, virado para a direita; o braço que fuma do lado de cá | [`src/right-view/`](src/right-view/) | [`right-view.md`](docs/03-manuals/right-view.md) | ✅ desde a v0.2.0 |
| Left view | De perfil, virado para a esquerda; o braço que fuma do lado de lá | [`src/left-view/`](src/left-view/) | [`left-view.md`](docs/03-manuals/left-view.md) | ✅ desde a v0.4.0 |
| Front view | De frente; o cigarro ao canto da boca | [`src/front-view/`](src/front-view/) | [`front-view.md`](docs/03-manuals/front-view.md) | ✅ desde a v0.3.0 |
| Back view | De costas; a mão desaparece atrás da cabeça | [`src/back-view/`](src/back-view/) | [`back-view.md`](docs/03-manuals/back-view.md) | ✅ desde a v0.5.0 |

Todas validadas fora do After Effects; nenhuma corrida ainda no After Effects
— ver o [plano de aceitação](docs/05-testing/plans/after-effects-acceptance.md).

## Usar

**Obter:** `git clone https://github.com/zuul/smoking-man.git` ou, sem Git,
Code › Download ZIP na página do repositório. Para usar só uma vista basta o
`.jsx` dela, em `src/<vista>/`.

**No After Effects (2019 ou mais recente):** File › Scripts › Run Script File…
e escolher o `.jsx` da vista. O manual de cada vista explica o que fica na
composição e como afinar.

**O que esperar:** a composição chega pronta e em ciclo contínuo, sem nada
para animar. No After Effects faz-se o acabamento e a integração (enquadrar,
cores, cenário, som, render). O movimento (tempos, trajetória da mão,
cigarro, fumo) muda-se nos parâmetros do script, e voltar a correr o script
cria uma composição nova, sem os retoques da anterior. O que se muda onde, e
por que ordem trabalhar para não perder o acabamento, está no manual
[Trabalhar no After Effects](docs/03-manuals/working-in-after-effects.md),
comum às quatro vistas.

**Sem o script:** para fazer a mesma animação à mão no After Effects,
keyframe a keyframe, com as medidas e os ângulos do script, ver o manual
[Animar à mão no After Effects](docs/03-manuals/animating-by-hand.md).

**Validar e gerar o pacote de entrega** (script, pré-visualização e manual em
PDF), com Node 22.12+ e o Chromium ou o Chrome instalados:

```bash
npm ci
npm run check                                   # valida todos os scripts
npm run build -- right-view                     # gera dist/right-view/
npm run build -- right-view --destino <pasta>   # e copia o pacote para <pasta>
npm run overview                                # gera dist/vistas.html: as quatro lado a lado
npm run figures                                 # gera as figuras do manual «Animar à mão»
```

A `vistas.html` mostra as quatro vistas sincronizadas, com as fases do ciclo e
os detalhes de cada vista (composição, camadas, o que fica atrás do corpo)
no botão **i**. Adapta-se ao ecrã: quatro lado a lado, duas a duas, ou uma de
cada vez, com separadores, num telemóvel. Funciona no browser, sem internet.
É também o site do projeto, <https://zuul.github.io/smoking-man/>, que o
GitHub Actions publica a cada versão.

Passo a passo, com a verificação de cada passo, em
[`docs/02-installation/`](docs/02-installation/README.md).

## Stack

- **Scripts:** ExtendScript (JavaScript ES3) para After Effects; expressões no
  motor JavaScript do AE.
- **Validação e build:** Node (sem framework), com `acorn`, `marked` e
  `puppeteer-core` como dependências de desenvolvimento.
- **Pré-visualização, capturas e PDF:** o Chromium ou o Chrome instalado.
- **Dependências externas:** nenhuma na animação — sem plugins nem ficheiros de
  imagem.

Decisões e racional em [`docs/01-architecture/`](docs/01-architecture/README.md).

## Documentação

| Documento | Conteúdo |
|---|---|
| [`docs/README.md`](docs/README.md) | Índice-mestre da documentação |
| [`docs/01-architecture/`](docs/01-architecture/README.md) | Como os scripts estão construídos, ADRs |
| [`docs/02-installation/`](docs/02-installation/README.md) | Como validar e gerar os pacotes |
| [`docs/03-manuals/`](docs/03-manuals/README.md) | Manual de cada vista, para quem anima |
| [`working-in-after-effects.md`](docs/03-manuals/working-in-after-effects.md) | O que esperar no After Effects: o que se muda lá, o que só no script e por que ordem |
| [`animating-by-hand.md`](docs/03-manuals/animating-by-hand.md) | Fazer a mesma animação à mão no After Effects, sem o script |
| [`CONTRIBUTING.md`](CONTRIBUTING.md) | Regras canónicas do projeto |
| [`CHANGELOG.md`](CHANGELOG.md) | O que mudou, versão a versão |

## Princípios

1. **Tudo sai do script.** Nada se faz à mão no projeto do After Effects que
   o script não volte a gerar; o que se afina, afina-se nos parâmetros.
2. **Só shape layers e expressões.** Sem plugins, sem imagens, sem
   dependências: o `.jsx` sozinho chega.
3. **Nada se entrega sem passar no validador** (`npm run check`).
4. **Honestidade sobre o que foi testado.** O que só foi validado fora do
   After Effects di-lo, no manual e nas notas de versão.

## Autor

Salustiano Silva. Licença [MIT](LICENSE). Regras de contribuição e autoria em
[`CONTRIBUTING.md`](CONTRIBUTING.md); autoria e titularidade em
[`AUTHORS`](AUTHORS).
