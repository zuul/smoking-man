# Contribuir para o smoking-man

Este documento é a **redação canónica das regras deste projeto**. Aplica-se a
qualquer contribuição — scripts, ferramentas, documentação, capturas,
mensagens de commit, issues e pull requests — feita por pessoas ou com
assistência de ferramentas de IA.

Descreve **a realidade atual do projeto**, não um estado ideal. Se algo aqui
divergir do que encontrares no repositório, o repositório manda: corrige este
ficheiro no mesmo commit.

> **Língua:** conteúdo em **português (PT-PT)** — documentação, comentários,
> commits, interface. Identificadores de código em inglês. Ver §4.

## 📑 Índice

1. [Começar por aqui](#1-começar-por-aqui)
2. [Autoria](#2-autoria)
3. [O que nunca entra no repositório](#3-o-que-nunca-entra-no-repositório)
4. [Língua e convenções de código](#4-língua-e-convenções-de-código)
5. [Branches e commits](#5-branches-e-commits)
6. [Documentação: onde escrever o quê](#6-documentação-onde-escrever-o-quê)
7. [Qualidade e verificação](#7-qualidade-e-verificação)
8. [Checklist antes de submeter](#8-checklist-antes-de-submeter)

---

## 1. Começar por aqui

Antes de mexer em qualquer coisa, lê por esta ordem:

```
README.md          → propósito e ponto de entrada
docs/README.md     → índice da documentação
CONTRIBUTING.md    → este ficheiro: as regras
```

## 2. Autoria

**Fonte canónica desta regra neste repositório.** Qualquer outra referência
(a checklist da §8, o modelo de pull request, o [`AUTHORS`](AUTHORS)) resume-a
e aponta para aqui.

- **O projeto é de Salustiano Silva**, autor e titular — ver
  [`AUTHORS`](AUTHORS).
- **Cada commit tem como autor quem o escreveu.** Um pull request mantém o
  autor dos seus commits, e quem contribuir com algo que se use passa a
  constar da tabela de contribuidores do `AUTHORS`. Uma co-autoria real,
  entre pessoas que escreveram juntas a alteração, declara-se com
  `Co-Authored-By:`.
- **Ferramentas não são autores.** Não se acrescentam `Co-Authored-By:` de
  assistentes de IA, bots ou outras ferramentas, nem rodapés
  `🤖 Generated with …` (ou variantes), em commits, corpos de PR, comentários
  ou documentos — a contrariar os defaults de várias ferramentas, que os
  acrescentam sozinhas.
- Ao contribuir, a contribuição fica sob a mesma licença do projeto, a
  [MIT](LICENSE).

O hook `.githooks/commit-msg` recusa os créditos automáticos de ferramentas.
Ativar uma vez por clone:

```bash
git config core.hooksPath .githooks
```

## 3. O que nunca entra no repositório

- **Segredos.** Chaves de API, passwords, salts: variável de ambiente ou
  ficheiro fora do versionamento. Nunca em ficheiro, commit, log ou documento.
- **Nomes e dados pessoais de terceiros.** O repositório é público e os
  pacotes de entrega vão para terceiros: o nome de quem recebe um pacote, ou
  de qualquer pessoa que não seja autora ou contribuidora, não entra em
  documentos, capturas, commits ou issues.
- **Ficheiros gerados** que o runtime não precise. O [`.gitignore`](.gitignore)
  tem o porquê de cada exclusão em comentário — não contornar com `git add -f`.

**Verificação antes de cada commit:** rever o diff a pensar *«isto podia ser
publicado amanhã?»*.

Se algum segredo ou dado real entrar por engano, o commit **não se corrige por
cima**: reescreve-se o histórico antes de qualquer push (e, se já houve push,
purga-se o histórico remoto e rodam-se as credenciais expostas).

## 4. Língua e convenções de código

- Manuais, documentação, commits e issues em **PT-PT**; vírgula decimal no que
  quem anima lê (`1,2 s`), ISO (`YYYY-MM-DD`) no que é técnico. Os nomes de
  menus e propriedades do After Effects escrevem-se como aparecem na versão
  inglesa (**File › Scripts › Run Script File…**).
- **Identificadores de código em inglês**; comentários e textos em PT-PT.
- Formatação conforme o [`.editorconfig`](.editorconfig).
- Nomes de ficheiro e de pasta: inglês, `kebab-case`, sem acentos nem espaços.

### 4.1. Scripts do After Effects (`src/<vista>/*.jsx`)

- **ExtendScript é ES3.** Nada de `let`/`const`, arrow functions, template
  strings, `forEach`/`map`, `JSON` ou vírgulas finais. O `npm run check`
  recusa o que não for ES3.
- **UTF-8 com BOM**, para o After Effects ler os acentos; nas strings que vão
  para a interface do AE (nomes de camadas), os acentos escrevem-se também em
  `\u` (`"Bra\u00e7o direito"`), que funciona com ou sem BOM.
- **Exceção declarada à regra dos identificadores em inglês:** nos `.jsx`, os
  parâmetros e as funções estão em português. São a interface de quem anima —
  editam-se no topo do script e aparecem no manual com estes nomes. O resto do
  código (`scripts/`) segue a regra geral.
- **Parâmetros no topo**, numa secção «Parâmetros»; nada de números mágicos
  espalhados pelo resto do script.
- **Expressões puras:** só usam `time`, `createPath` e o bloco comum que o
  script lhes antepõe. Sintaxe compatível com ES5, para correrem nos dois
  motores de expressões.
- **Cada vista tem o seu `view.json`** — ordem, nome e resumo (para a
  visualização das quatro), título, script, manual, instantes das poses e
  recorte —, que o `npm run build` e o `npm run overview` leem.

### 4.2. Ferramentas (`scripts/`)

- Node 22.12+, CommonJS, sem framework. Identificadores em inglês, comentários
  em PT-PT, cabeçalho conforme o [`scripts/README.md`](scripts/README.md).
- Uma `matchName` nova só entra na lista do `scripts/lib/ae-sim.js` depois de
  confirmada na documentação do After Effects.

## 5. Branches e commits

- Trabalha em branch; `main` está protegida por convenção.
  Nomes: `feat/assunto`, `fix/assunto`, `docs/assunto`, `chore/assunto`.
- Uma alteração coerente por commit. «Estado atual do trabalho» não é um commit.
- *Conventional Commits*, assunto em português, até ~72 caracteres:

  ```
  feat: acrescentar a Front view
  fix: corrigir o arco do cotovelo a meio da subida
  docs: registar ADR 0003 sobre o fumo por partículas
  ```

  Prefixos: `feat`, `fix`, `docs`, `refactor`, `style`, `chore`, `build`,
  `test`, `perf`.
- O corpo explica **porquê**, não *o quê* — o diff já diz o quê.
- Sem créditos automáticos de ferramentas (§2).

## 6. Documentação: onde escrever o quê

A documentação faz parte da alteração, não é um passo seguinte opcional. O
índice é [`docs/README.md`](docs/README.md) — consulta-o antes de assumir onde
algo deve ser documentado.

- **Nunca apagar história.** Uma decisão superada fica riscada (`~~texto~~`)
  com nota «**Superado em `<data>`**: …», ou recebe um aditamento datado no fim.
  Um ADR aceite nunca é editado in-place: cria-se um novo com `Substitui: NNNN`
  e o antigo passa a `Estado: Substituído por NNNN`.
- Todo o documento novo abre com o bloco de metadados: `Data de criação` ·
  `Responsável` · `Estado` · `Última atualização`.
- Cada pasta de `docs/` tem o seu `README.md`-índice: acrescentaste um ficheiro,
  acrescentas a linha no índice.
- Referências cruzadas **sempre em caminho relativo**.
- **Script, manual e capturas andam juntos.** Mudar parâmetros, camadas ou
  tempos de uma vista obriga a rever o manual dela
  (`docs/03-manuals/<vista>.md`) e a regenerar as capturas com
  `npm run build -- <vista>`, no mesmo commit.

## 7. Qualidade e verificação

Não há CI. A rede de segurança é esta, e é toda:

1. **`npm run check`** antes de cada commit que toque em `src/` ou `scripts/`.
   Corre cada `.jsx` num After Effects simulado: sintaxe ES3, `matchName`s
   conhecidas, Undo fechado, todas as expressões avaliadas em todos os frames
   (sintaxe ES5, tipo e intervalo do valor) e, nos rigs de braço com cigarro,
   os segmentos sem deformar e o filtro nos lábios.
2. **`npm run build -- <vista>`** e olhar para as poses
   (`docs/03-manuals/<vista>-screenshots/`) e para a pré-visualização: o
   validador não vê se o boneco está bonito.
3. **O After Effects real.** O simulador não apanha um conhecimento errado da
   API do AE nem diferenças de renderização. Um script só passa a «testado no
   After Effects» depois de o
   [plano de aceitação](docs/05-testing/plans/after-effects-acceptance.md)
   ter sido corrido e registado; até lá, o manual e as notas de versão dizem
   «validado fora do After Effects».

## 8. Checklist antes de submeter

- [ ] `npm run check` passa.
- [ ] Se mudou o aspeto ou o movimento: `npm run build -- <vista>` corrido e
      poses vistas (§7).
- [ ] Documentação atualizada (manual, ADR, índice da pasta).
- [ ] Entrada no [`CHANGELOG.md`](CHANGELOG.md), no mesmo commit.
- [ ] Mensagem de commit no formato correto (§5).
- [ ] **Sem créditos automáticos de ferramentas** (§2).
- [ ] Sem segredos e sem nomes de terceiros (§3).
- [ ] `git diff --stat` mostra apenas os ficheiros que pretendias alterar.
