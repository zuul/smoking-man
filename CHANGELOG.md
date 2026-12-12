# Changelog

Todas as alterações relevantes deste projeto ficam registadas neste ficheiro.

O formato segue o [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/) e
o projeto adere ao [Versionamento Semântico](https://semver.org/lang/pt-BR/).

<!-- Se o versionamento NÃO for semântico (ex.: snapshots congelados), dizê-lo
     aqui, no topo, e apontar para o ADR que o decidiu. -->

## [Não publicado]

---

## [0.7.0] — 2026-12-12

### Adicionado
- **Trabalhar no After Effects:** um manual comum às quatro vistas sobre o
  que esperar da composição gerada — o que já vem feito, o que se muda no
  After Effects, o que só se muda no script e por que ordem trabalhar para
  não perder o acabamento quando o script volta a correr. O README e o
  manual de cada vista apontam para ele, e o `LEIA-ME.pdf` de cada pacote
  traz-o em anexo.
- **Animar à mão no After Effects:** um manual para fazer a mesma animação
  sem o script — shape layers, parenting e keyframes —, com as medidas, as
  cores e os ângulos de cada pose tirados do script, dois caminhos para o
  fumo, como chegar às outras vistas e ligações para a ajuda oficial do
  After Effects e para o Duik.
- **Figuras no «Animar à mão»:** dez — onde pôr a captura para decalcar,
  os pontos do braço em repouso, os grupos do corpo, as três camadas do
  braço com as âncoras, porque é que o contorno do braço se faz com cópias
  brancas por baixo, as medidas do cigarro, as três poses com a rotação de
  cada camada, a aceleração do Easy Ease ao lado da do script, a timeline
  do ciclo inteiro, e o caminho do fumo e da baforada. São geradas a partir
  do script (`npm run figures`), por isso acompanham-no quando os
  parâmetros mudam.
- Plano de aceitação: três casos para confirmar no After Effects o que o
  manual novo diz (a composição dentro de outra, a troca da fonte depois
  de voltar a correr o script e a conversão de expressões em keyframes).

### Corrigido
- O README dizia que, depois de gerada, a composição se trabalha «como em
  qualquer outra»; passa a dizer o que se faz no After Effects e o que se
  faz no script.
- Os manuais diziam que as 87 expressões de cada vista partilham um bloco
  comum; são 51 — as de tamanho e opacidade do fumo do cigarro não o levam.

---

## [0.6.0] — 2026-12-11

### Adicionado
- **Visualização das quatro vistas** (`npm run overview`): uma página com as
  quatro a tocar sincronizadas, com as fases do ciclo por baixo (clicar numa
  fase salta para ela) e, no botão **i** de cada vista, os detalhes —
  composição, script, braço, o que fica atrás do corpo, camadas e validação.
  Adapta-se ao ecrã: quatro lado a lado, duas a duas, ou uma de cada vez, com
  separadores, num telemóvel.
- **Site do projeto** (<https://zuul.github.io/smoking-man/>): a mesma
  página, com links para o código e os manuais e uma explicação de como
  funciona, publicada no GitHub Pages a cada versão.

---

## [0.5.0] — 2026-12-11

### Adicionado
- **Back view:** o boneco de costas. A mão desaparece atrás da cabeça, a
  ponta acesa espreita ao lado e o fumo sobe por trás dela. Validado fora do
  After Effects; ainda não foi corrido no After Effects.
- Manual da Back view.

---

## [0.4.0] — 2026-12-11

### Adicionado
- **Left view:** o boneco de perfil virado para a esquerda — a vista oposta
  à Right view, com o mesmo movimento. O braço que fuma fica do lado de lá,
  atrás do corpo. Validado fora do After Effects; ainda não foi corrido no
  After Effects.
- Manual da Left view.

---

## [0.3.0] — 2026-12-11

### Adicionado
- **Front view:** script para o After Effects que cria a composição do boneco
  de frente a fumar, sincronizada com a Right view (mesmo ciclo de 6 s). O
  braço direito leva o cigarro ao canto da boca, com o cotovelo a vir para a
  frente; a baforada sai para o lado. Validado fora do After Effects; ainda
  não foi corrido no After Effects.
- Manual da Front view.

### Alterado
- `npm run check` valida também braços feitos por poses, sem comprimentos
  fixos: a verificação dos comprimentos só se aplica quando o rig os fixa.

---

## [0.2.0] — 2026-12-11

### Adicionado
- **Right view:** script para o After Effects que cria a composição do boneco
  de perfil, virado para a direita, a fumar. O braço direito leva o cigarro à
  boca e afasta-o num ciclo de 6 s; a brasa aviva enquanto fuma, sai fumo da
  ponta e, ao afastar, uma baforada pela boca. Validado fora do After
  Effects; ainda não foi corrido no After Effects.
- Manual da Right view.

---

## [0.1.0] — 2026-12-11

### Adicionado
- Pré-visualização de cada vista no browser, gerada a partir do próprio script.
- `npm run check`: valida os scripts fora do After Effects.
- `npm run build`: gera o pacote de entrega de uma vista (script,
  pré-visualização e manual em PDF).
- Estrutura do repositório: documentação, convenções e regras de
  contribuição. Cada commit mantém o seu autor; só os créditos automáticos de
  ferramentas (assistentes de IA, bots) são recusados, pelo hook de autoria.
- Como obter o projeto (clonar do GitHub ou descarregar o ZIP), no README e
  no guia de instalação.

<!--
Regras deste ficheiro:

- A entrada escreve-se **no mesmo commit** que a alteração, não numa passagem
  posterior. Reconstruir um changelog a posteriori custa um dia e produz datas
  aproximadas.
- Escrever para quem usa, não para quem programa: o que passou a ser possível,
  não que classe mudou.
- Uma release cria uma tag **e** uma nota em `docs/06-releases/vX.Y.Z.md`.
- Datas em ISO (YYYY-MM-DD).
-->
