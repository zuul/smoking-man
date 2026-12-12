# Validar os scripts e gerar os pacotes

**Data de criação:** 2026-12-11 · **Responsável:** Salustiano Silva · **Estado:** Em vigor · **Última atualização:** 2026-12-11

Para **usar** uma vista no After Effects não é preciso nada disto: basta o
`.jsx` (ou o pacote de entrega) e o After Effects 2019 ou mais recente — ver o
manual da vista em [`docs/03-manuals/`](../03-manuals/README.md).

Este guia é para quem **altera** os scripts: validar fora do After Effects e
gerar o pacote de entrega (script, pré-visualização e manual em PDF).

## Pré-requisitos

| O quê | Versão | Para quê |
|---|---|---|
| Node | 22.12 ou mais recente | Validação e build |
| Chromium ou Google Chrome | qualquer recente | Capturas das poses e PDF do manual (só o build) |

O build procura o browser no PATH (`chromium`, `chromium-browser`,
`google-chrome`, `google-chrome-stable`). Se estiver noutro sítio, indica-se o
caminho na variável `CHROME`.

## Obter o projeto

```bash
git clone https://github.com/zuul/smoking-man.git
cd smoking-man
git config core.hooksPath .githooks   # para quem vai fazer commits
```

Sem Git: Code › Download ZIP em <https://github.com/zuul/smoking-man>. O hook
e as regras de contribuição estão no [`CONTRIBUTING.md`](../../CONTRIBUTING.md).

## Passos

### 1. Instalar as dependências

```bash
npm ci
```

**Verificação:** termina com `found 0 vulnerabilities` e cria
`node_modules/`. Seguro repetir.

### 2. Validar os scripts

```bash
npm run check
```

**Verificação:** uma linha `✔` por script, com o número de expressões e de
avaliações; termina com código 0. Um `✘` diz o ficheiro e o problema. Seguro
repetir; só lê `src/`.

### 3. Gerar o pacote de uma vista

```bash
npm run build -- right-view
```

**Verificação:** quatro linhas `✔` (validação, pré-visualização, poses,
manual) e, em `dist/right-view/`, o `.jsx`, o `pre-visualizacao.html` e o
`LEIA-ME.pdf`, que acaba com o manual comum «Trabalhar no After Effects» em
anexo. Abrir a pré-visualização no browser e as poses em
`docs/03-manuals/right-view-screenshots/`. Seguro repetir: reescreve tudo.

As poses do manual ficam versionadas; se mudarem, o `git status` mostra-o, e
entram no mesmo commit que a alteração que as mudou.

### 4. Copiar o pacote para entregar

```bash
npm run build -- right-view --destino <pasta>
```

**Verificação:** a última linha diz `✔ pacote copiado para <pasta>`, e a
pasta tem os três ficheiros. Seguro repetir: substitui os três ficheiros e
não mexe em mais nada da pasta.

### 5. Gerar a visualização das quatro vistas

```bash
npm run overview
npm run overview -- --destino <pasta>   # e copia-a para <pasta>
```

**Verificação:** `✔ 4 vistas validadas` e `dist/vistas.html`, que se abre no
browser: as quatro vistas a tocar sincronizadas, com as fases do ciclo por
baixo e os detalhes de cada uma no botão **i**. Num ecrã estreito fica uma
vista de cada vez, escolhida nos separadores. Falha se as
vistas não tiverem todas o mesmo ciclo. Seguro repetir: reescreve a página.

**No GitHub Pages:** a mesma página é o site do projeto,
<https://zuul.github.io/smoking-man/>. Publica-se sozinha quando se envia uma
tag de versão para o GitHub, pelo workflow
[`pages.yml`](../../.github/workflows/pages.yml), que corre o `npm run check`
e o `npm run overview`. Uma vez por repositório: Settings › Pages › Source =
GitHub Actions e, em Settings › Environments › github-pages, permitir as tags
`v*`.

### 6. Gerar as figuras do manual «Animar à mão»

```bash
npm run figures
```

**Verificação:** uma linha `✔` por figura, em
`docs/03-manuals/animating-by-hand-screenshots/`. As figuras saem da cena da
Right view, com as formas e as expressões do script: quando o script muda,
geram-se outra vez e entram no mesmo commit. Seguro repetir: reescreve as
figuras.
