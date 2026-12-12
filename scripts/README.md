# scripts

Automações **chamadas pelo build, pelo CI/CD ou pelo deploy**. Tudo o que aqui
está é executado por uma máquina, não por uma pessoa a seguir um guia.

Os scripts `.jsx` das vistas não vivem aqui: estão em `src/<vista>/`.

## Regras

Todo o script leva um cabeçalho de comentário com:

1. **O que faz**, numa frase.
2. **Pré-requisitos** — acessos, variáveis de ambiente, estado esperado.
3. **Contra que ambiente pode correr** — e, se puder tocar em produção, dizê-lo
   na primeira linha, em maiúsculas.
4. **Se é seguro correr repetidamente** (idempotência).

```bash
#!/usr/bin/env bash
# build-assets.sh — compila os assets de produção para public/build/.
#
# Pré-requisitos: node 20+, `npm ci` corrido.
# Ambientes: qualquer (não toca em dados).
# Idempotente: sim — reconstrói do zero em cada corrida.
set -euo pipefail
```

## Índice

| Script | O que faz | Chamado por |
|---|---|---|
| [`check.js`](check.js) | Valida todos os `.jsx` de `src/` no After Effects simulado | `npm run check`; à mão antes de cada commit |
| [`build.js`](build.js) | Gera o pacote de uma vista em `dist/<vista>/` (e, com `--destino`, copia-o) | `npm run build -- <vista>` |
| [`figures.js`](figures.js) | Gera as figuras do manual «Animar à mão no After Effects», a partir da cena da Right view | `npm run figures` |
| [`overview.js`](overview.js) | Gera `dist/vistas.html`, com as vistas lado a lado e sincronizadas (e, com `--destino`, copia-a) | `npm run overview`; o workflow `pages.yml`, a cada versão |
| [`lib/ae-sim.js`](lib/ae-sim.js) | O After Effects simulado: corre o `.jsx`, valida e devolve a cena | `check.js`, `build.js`, `overview.js`, `figures.js` |
| [`lib/render.js`](lib/render.js) | Desenha uma cena como SVG; embutido nas duas páginas e corrido em Node pelas figuras | `build.js`, `overview.js`, `figures.js` |
| [`lib/preview-template.html`](lib/preview-template.html) | A pré-visualização de uma vista, onde o build embute a cena | `build.js` |
| [`lib/overview-template.html`](lib/overview-template.html) | A visualização das quatro vistas, com legenda, detalhes de cada uma e «Como funciona»; é também o site do projeto | `overview.js` |
| [`lib/chrome.js`](lib/chrome.js) | Encontra o Chromium ou o Chrome instalado, para o puppeteer-core | `build.js`, `figures.js` |
| [`lib/manual.css`](lib/manual.css) | O aspeto do manual em PDF | `build.js` |
