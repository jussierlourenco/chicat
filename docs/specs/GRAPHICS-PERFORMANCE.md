# Graphics Performance Spec (`CR-02 / W01-A`)

## 1. Metas no iPad Físico (`D01`)
- **Meta de FPS**: **`60 FPS`** estáveis em operação normal; **`>= 30 FPS`** como piso mínimo em cenas com múltiplas partículas e arraste simultâneo.
- **Latência tátil**: resposta visual inicial (`squash` / elevação) **`<= 150 ms`**.
- **Orçamento de texturas por quarto**: `<= 4 MB` descomprimidos em VRAM lógica (background `1024x768` + atlas/texturas pré-cacheadas).

## 2. Instrumentação da POC (`W01-A`)
- A rota `/poc-visual/` exibe um medidor discreto de FPS em tempo real (`game.loop.actualFps`) para validação direta no iPad **9ª geração (`iPadOS 26.6.1`)** e **10ª geração**.
