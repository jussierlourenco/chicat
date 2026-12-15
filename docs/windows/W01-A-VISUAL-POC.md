# WINDOW W01-A — Visual Quality & Animation POC
Status: **FEITO** (`CR-02`, aprovada no iPad físico pelo responsável em `2026-12-15`: *"tudo certo, proximo"*).

## Objetivo
Validar qualidade gráfica, separação em 5 camadas (*Interactive Dollhouse*), animação modular (respirar, piscar, andar, pular, dormir), portas/gavetas que abrem, objetos arrastáveis, iluminação, áudio `en-US` por objeto e desempenho (`60 FPS` alvo / `>= 30 FPS` piso) em **1 quarto exemplar (Quarto da Gatinha)**.

## Escopo
- Rota dedicada `/poc-visual/` (`src/app/poc-visual/page.tsx`, `src/components/VisualPocStage.tsx`, `src/game/VisualPocScene.ts`, `src/game/AvatarWorldRigs.ts`, `public/art/poc-w01a-shell.png`).
- Link discreto de acesso na Home (`/`).
- Sem expandir outros cômodos até aprovação visual no iPad físico (`9ª gen iPadOS 26.6.1` e `10ª gen`).

## Checklist de Aprovação (`0/10` → `10/10`)
1. Cenário ilustrado com múltiplas camadas independentes (casca vazia + móveis + personagens + props + luz/FX)
2. Gatinha com respiração e piscar contínuos
3. Gatinha andando, pulando e dormindo (`Zzz` na cama)
4. Avatar infantil animado (respirar, piscar, andar, acenar, trocar roupa)
5. Portas e gavetas que abrem e fecham revelando itens internos
6. Objetos que podem ser arrastados livremente (`book`, `ball`, `pillow`, `milk`, `shirt`)
7. Interações entre a gatinha e os objetos (cama→dormir, leite→beber, bola→pular/brincar)
8. Iluminação e efeitos ambientais (abajur clicável + janela/cortina + poeira/estrelas/corações)
9. Áudio em inglês (`en-US`) + SFX associado a cada objeto e móvel
10. Medidor de FPS visível para teste no iPad real (`60 FPS` alvo / `>= 30 FPS` piso)
