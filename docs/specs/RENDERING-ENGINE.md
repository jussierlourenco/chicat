# Rendering Engine Spec (`CR-02 / W01-A`)

## 1. Motor e Configuração
- Motor: **Phaser 3** (`Phaser.AUTO`) integrado ao React via `HouseStage` / `VisualPocStage` com `Phaser.Scale.FIT` (`1024 × 768`).
- `webglcontextlost`: interceptado via `e.preventDefault()`, exibindo overlay amigável de recuperação sem perda de estado.
- `visibilitychange`: pausa o `game.loop` (`sleep()`/`wake()`) e interrompe áudios ativos ao ir para background no iPadOS (`BR-007`).
