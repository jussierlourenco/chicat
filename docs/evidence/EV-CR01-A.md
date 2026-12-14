# Evidência CR-01 Fase A — Protótipo Vivo estilo *Avatar World* (`EV-CR01-A`)
- UTC: `2026-12-14T21:05:42Z`
- Branch base: `main` (`45059695408ff78f8ab0ae7b76bc66a4dd2ff122`)

## 1. Escopo implementado (`CR-01 Fase A`)
- **Ilustrações 2D acolhedoras (geradas e otimizadas offline)**:
  - `public/art/home-hero.png` (`1200x675`, `552K` total em `public/art/`) para a Tela Inicial.
  - `public/packs/v1/backgrounds/room-s01..s05.png` e `v2` (`1024x768`, PNG 256 cores via `ffmpeg palettegen`, `2,1M` por pack).
- **Sistema modular de animação 2D estilo *Avatar World*** (`src/game/AvatarWorldRigs.ts`, `src/game/HouseScene.ts`, `src/components/HouseStage.tsx`):
  - `KittenRig` (respiração idle, rabinho balançando, piscar automático, expressão feliz `^ ^`, squash-and-stretch ao tocar/brincar, deslocamento até o item e partículas de coração/estrela/gotinha).
  - `ExplorerRig` (avatar personalizável com 3 opções de vestido — sálvia, céu azul e pêssego — ao lado da gatinha, com aceno e comemoração).
  - Objetos arrastáveis e tocáveis (`bowl`, `water`, `apple`, `ball`, `window`, `table`) com texturas GPU pré-cacheadas (`generateTexture`) para 60fps.
  - Suporte integral a `reducedMotion`.
- **Áudio e Fala Offline (`src/adapters/audio.ts`, `src/app/play/page.tsx`)**:
  - `speakEnglish` via `window.speechSynthesis` (`en-US`) integrado ao gesto de áudio no iPadOS Safari + 5 SFX musicais suaves (`sfx-happy`, `sfx-hint`, `sfx-meow`, `sfx-pop`, `sfx-drink`).
- **UI de Jogo (`src/app/page.tsx`, `src/app/play/page.tsx`, `public/sw.js`)**:
  - Tela inicial ilustrada estilo livro/jogo (*Let's Play!*, *Meu Cantinho & Álbum*, *Pais (PIN)*).
  - Palco da casinha ampliado (`lg:col-span-8`) e `SHELL_CACHE` atualizado (`lea-shell-v2`) incluindo `/art/home-hero.png`.

## 2. Resultados reais de verificação (`task-734`, após última edição)
- `pnpm lint`: **PASS** (exit `0`)
- `pnpm lint:arch`: **PASS** (`27` arquivos `src/`, `0` violações)
- `pnpm typecheck`: **PASS** (exit `0`)
- `pnpm validate:content`: **PASS** (`2` packs, `130` assets SHA-256 verificados, `50` palavras / `20` missões / `60` steps)
- `pnpm test`: **PASS** (`8` arquivos, `74/74` testes em `405ms`)
- `pnpm build`: **PASS** (Next.js `16.5.1` export estático `8/8` páginas em `out/`)
- `pnpm test:e2e`: **PASS** (`22/22` em `1.3m` — `11` `webkit-ipad` + `11` `chromium-ipad`)
  - `webkit-ipad`: `onlineColdMs=140`, `offlineColdMs=71`, `tapMs=133`
  - `chromium-ipad`: `onlineColdMs=76`, `offlineColdMs=58`, `tapMs=132`

## 3. Próximo passo
Validar visualmente a nova experiência em `https://chicat-lili.vercel.app/` nos iPads físicos (9ª gen `iPadOS 26.6.1` e 10ª gen) antes de avançar para a Fase B/C do CR-01.
