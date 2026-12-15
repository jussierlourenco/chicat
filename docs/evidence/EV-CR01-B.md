# Evidência CR-01 / Expansão 5 Cômodos — Interactive Dollhouse em `/play/` (`EV-CR01-B`)
- UTC: `2026-12-15T09:22:17Z`
- Baseline inicial: `main` / `2dcd23ee13e45431bed05438abdbb711f831a475`
- Pré-requisito cumprido: aprovação presencial da `W01-A` nos iPads físicos (*"tudo certo, proximo"*).

## 1. Escopo implementado
- `public/art/rooms/`: 5 cascas vazias (`shell-s01..s05.jpg`) + **19 sprites PNG transparentes** recortados (`s02-sofa`, `s02-table-box`, `s02-bookshelf`, `s02-lamp`, `s03-fridge-closed`, `s03-fridge-open`, `s03-table`, `s03-apple`, `s03-banana`, `s03-bread`, `s03-juice`, `s04-bathtub`, `s04-sink`, `s04-soap-towel`, `s04-brushes`, `s05-tree`, `s05-bench`, `s05-bush-sun`, `s05-bird-bfly`), total `5,3M` em `public/art/`.
- `src/game/HouseScene.ts`: atualizado para usar a arquitetura **Interactive Dollhouse em 5 camadas** em todos os 5 cômodos (`S01..S05`) dentro de `/play/`:
  - `S01` Quarto: cama, criado-mudo, luminária clicável, armário abre/fecha com livro e roupa, bola.
  - `S02` Sala: sofá, mesa/caixa, estante, luminária de chão clicável, tapete, bola.
  - `S03` Cozinha: **geladeira retrô menta abre/fecha** revelando maçã, banana, pão e suco arrastáveis, mesa de jantar, tigela e leite.
  - `S04` Banheiro: banheira de bolhas, pia com espelho nuvem, sabonete/toalha e copo com escovas arrastáveis.
  - `S05` Jardim: árvore florida, banco, arbusto com sol, pássaro/borboleta e bola arrastáveis.
  - Ambos personagens (`Explorer` e `Gatinha`) com respiração, piscar, locomoção por arraste ou toque no chão, e sono `Zzz` na cama/sofá.
- `docs/windows/W01-A-VISUAL-POC.md` e `docs/handoffs/2026-12-14_W01A.md`: fechados como **`FEITO`**.

## 2. Resultados reais de verificação (`task-1010`, após última edição)
- `pnpm lint`: **PASS** (`0` erros/avisos)
- `pnpm lint:arch`: **PASS** (`30` arquivos `src/`, `0` violações)
- `pnpm typecheck`: **PASS**
- `pnpm validate:content`: **PASS** (`2` packs, `130` assets SHA-256, `50/20/60`)
- `pnpm test`: **PASS** (`8` arquivos, `74/74` em `312ms`)
- `pnpm build`: **PASS** (`9/9` páginas estáticas em `out/`)
- `pnpm test:e2e`: **PASS** (`24/24` em `1.6m` — `12` `webkit-ipad` + `12` `chromium-ipad`, incluindo `w05-catalog.spec.ts` com todas as 20 missões em `S01..S05`)
