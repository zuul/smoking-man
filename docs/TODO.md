# Pendentes da documentação

Lista viva do que falta escrever, rever ou retificar. Não substitui as issues do
repositório: aqui fica o que é **sobre a documentação**, não sobre o produto.

Cada item diz o que está feito, o que falta e — quando existir — o que o
bloqueia.

## 01 — Aceitação no After Effects

- [ ] Correr o [plano de aceitação](05-testing/plans/after-effects-acceptance.md)
  nas quatro vistas e registar o resultado. **Bloqueado por:** acesso a um
  After Effects.
- [ ] Depois disso, tirar «ainda não foi corrido no After Effects» dos
  manuais, do README e da secção «Como funciona» da visualização.

## 02 — Vistas

- [x] Right, Left, Front e Back view: manuais, capturas e entrada no README
  (2026-12-11).
- [ ] Guia «como acrescentar uma vista» em `04-guides/`, a partir do que as
  vistas têm em comum (parâmetros, biblioteca, construtores, `view.json`) e
  do que as distingue (cinemática inversa ou poses; o que fica atrás do
  corpo).
- [ ] Avaliar se a repetição dos construtores e da biblioteca entre os
  quatro scripts justifica um ficheiro partilhado (`#include`), sabendo que o
  pacote deixaria de ser um `.jsx` sozinho
  ([ADR 0001](01-architecture/decisions/0001-script-generated-animation-with-expressions.md)).
