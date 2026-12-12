# 03-manuals — Manuais de utilizador

Manuais para quem **anima** no After Effects, não para quem altera os
scripts: um por vista, um comum às quatro e um para fazer a animação à
mão, sem o script. Os das vistas e o comum são a fonte do `LEIA-ME.pdf` do
pacote de entrega: o manual da vista, com o comum em anexo.

## Conteúdo aceite

- Um manual por vista, `<vista>.md`, em Markdown simples: o `npm run build`
  converte-o em PDF.
- Um manual comum às quatro vistas,
  [`working-in-after-effects.md`](working-in-after-effects.md): o que esperar
  da composição no After Effects. O `npm run build` junta-o, em anexo, ao PDF
  de cada vista.
- Um manual para fazer a mesma animação à mão, sem o script,
  [`animating-by-hand.md`](animating-by-hand.md). Não entra no pacote de
  entrega.
- Capturas em sub-pasta com o nome do manual, `<vista>-screenshots/`, geradas
  pelo build a partir do próprio script — não se editam à mão. As figuras do
  «Animar à mão» ficam em `animating-by-hand-screenshots/`, geradas pelo
  `npm run figures`, também a partir do script.

## Regras

- **Linguagem de quem anima.** Menus e propriedades como aparecem no After
  Effects, sem termos internos das ferramentas.
- **Mudar o script de uma vista obriga a rever o manual dela** antes de dar a
  tarefa por concluída.
- Se não tiveres a certeza de que cobriste tudo, **di-lo explicitamente** em vez
  de marcar o manual como revisto.
- **Nos manuais que vão para o PDF (os das vistas e o comum), sem links
  para outros documentos do repositório**, que no PDF ficam mortos (as
  imagens funcionam). A exceção é o link para o manual comum, que o build
  faz apontar para o anexo.
- **Links externos, só para sites oficiais** — a ajuda da Adobe, o site de
  quem faz a ferramenta —, e verificados antes de entrarem. Nada de blogs,
  vídeos de terceiros ou páginas transitórias.
- Zero dados reais nas capturas.

## Índice

| Manual | Perfil / módulo | Última revisão |
|---|---|---|
| [working-in-after-effects.md](working-in-after-effects.md) | Quem anima no After Effects · as quatro vistas | 2026-12-12 (não publicado) |
| [animating-by-hand.md](animating-by-hand.md) | Quem anima no After Effects · à mão, sem o script | 2026-12-12 (não publicado) |
| [right-view.md](right-view.md) | Quem anima no After Effects · Right view | 2026-12-12 (não publicado) |
| [left-view.md](left-view.md) | Quem anima no After Effects · Left view | 2026-12-12 (não publicado) |
| [front-view.md](front-view.md) | Quem anima no After Effects · Front view | 2026-12-12 (não publicado) |
| [back-view.md](back-view.md) | Quem anima no After Effects · Back view | 2026-12-12 (não publicado) |
