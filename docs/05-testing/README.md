# 05-testing — Testes

Planos de teste que se passam à mão — sobretudo a aceitação no After Effects
real, que a validação automática não substitui.

## Conteúdo aceite

- [plans/](plans/) — planos de teste em `.md`: o que se testa, como, e qual é
  o critério de passagem, com a tabela de resultados de cada corrida.

## Não pertence aqui

- A validação automática dos scripts (`npm run check`) → [`scripts/`](../../scripts/README.md).

## Regras

- Nome com prefixo de data quando o documento for de uma campanha concreta.
- Resultados de uma corrida ficam registados com data — nunca por cima do
  resultado anterior.

## Índice

| Plano | Quando se corre |
|---|---|
| [plans/after-effects-acceptance.md](plans/after-effects-acceptance.md) | Uma vez por vista, na primeira entrega no After Effects real |
| `npm run check` (em [`scripts/`](../../scripts/README.md)) | Antes de cada commit que toque em `src/` ou `scripts/` |
