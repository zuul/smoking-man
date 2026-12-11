# Documentação do smoking-man

Toda a documentação do projeto vive nesta pasta. Cada sub-pasta tem o seu
próprio `README.md` a descrever o que lá pertence e o conteúdo aceite — em caso
de dúvida sobre onde colocar algo, consulta primeiro esse README.

## Documentos na raiz

| Ficheiro | Conteúdo |
|----------|----------|
| [TODO.md](TODO.md) | Pendentes da documentação |

## Estrutura

| Pasta | Conteúdo |
|-------|----------|
| [01-architecture/](01-architecture/) | Como os scripts estão construídos e as decisões de fundo (ADRs) |
| [02-installation/](02-installation/) | Validar os scripts e gerar os pacotes de entrega |
| [03-manuals/](03-manuals/) | O manual de cada vista, para quem anima no After Effects |
| [04-guides/](04-guides/) | Guias passo a passo curtos («como fazer X») |
| [05-testing/](05-testing/) | Planos de teste, incluindo a aceitação no After Effects real |
| [06-releases/](06-releases/) | Notas de versão, uma por release |

## Convenções gerais

- **Pastas e nomes de ficheiro em inglês; conteúdo dos documentos em português.**
- Nomes de ficheiro em `kebab-case`, sem acentos nem espaços:
  `after-effects-acceptance.md`.
- Documentos datados levam **prefixo** ISO: `2026-03-02-nome.md`. Prefixo,
  não sufixo — é o que ordena cronologicamente.
- Cada sub-pasta tem um `README.md`. Ao criar uma pasta nova, cria também o
  respetivo README com a descrição e o conteúdo aceite.
- Todo o documento abre com o bloco de metadados:
  `**Data de criação:** … · **Responsável:** … · **Estado:** … · **Última atualização:** …`
- **Nunca reescrever um documento para apagar história** — acrescenta, não
  sobrescrevas. Uma decisão superada risca-se e data-se.
- Referências cruzadas sempre em caminho relativo.
- Todos os scripts levam um cabeçalho de comentário: o que faz, pré-requisitos,
  e se é seguro correr repetidamente. Os que o build ou a validação chamam
  vivem em `scripts/`, na raiz.
- Ficheiros cujo nome começa por `template-` são **modelos a copiar**, nunca a
  editar no sítio.
