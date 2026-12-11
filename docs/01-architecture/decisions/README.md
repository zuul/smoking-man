# Decisões de arquitetura (ADR)

Uma decisão estrutural por ficheiro, numerada e **imutável depois de aceite**.

## Conteúdo aceite

Ficheiros `NNNN-titulo-curto.md`, com quatro dígitos e numeração sequencial,
a partir de `0001`. O modelo é [`0000-template.md`](0000-template.md) — copiar,
nunca editar no sítio.

## O que é (e o que não é) um ADR

Um ADR regista uma decisão **que restringe o que se pode fazer a seguir** e cuja
alternativa era defensável: escolher um CMS headless, versionar por
snapshot, alojar em servidor próprio em vez de num VPS. Se a decisão é óbvia ou
reversível sem custo, não é um ADR — é uma linha no documento de design.

## Regras

1. **Um ADR aceite nunca é editado in-place.** Se a decisão for superada,
   cria-se um ADR novo com `Substitui: NNNN` e o antigo passa a
   `Estado: Substituído por NNNN`. O texto original fica.
2. A numeração **não se reutiliza**, mesmo que um ADR seja rejeitado.
3. Um ADR rejeitado fica no repositório, com `Estado: Rejeitado` e a razão. Saber
   o que foi ponderado e descartado vale tanto como saber o que foi escolhido.
4. O contexto é a parte mais importante e a que costuma faltar: **explicar o que
   doía**, com números, antes de explicar o que se decidiu.

## Índice

| # | Título | Estado | Data |
|---|---|---|---|
| [0001](0001-script-generated-animation-with-expressions.md) | A animação é gerada por um script .jsx, com o movimento em expressões | Aceite, implementado na v0.2.0 | 2026-12-11 |
| [0002](0002-validation-in-simulated-after-effects.md) | Os scripts validam-se num After Effects simulado, em Node | Aceite, implementado na v0.1.0 | 2026-12-11 |
