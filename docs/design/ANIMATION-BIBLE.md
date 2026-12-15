# Animation Bible — Movimento e Vida Contínua (`CR-02 / W01-A`)

## 1. Princípios de Movimento (*Avatar World* Style)
- **Vida contínua**: mesmo sem toque, personagens piscam a cada `2.8–4.0s` e respiram em ciclo senoidal (`1.3–1.5s`, `scaleY 1.0 → 1.04`).
- **Squash & Stretch**: todo toque, salto ou soltura de objeto aplica compressão rápida (`90–110ms`, `scaleX 1.15 / scaleY 0.86`) antes de retornar a `1.0`.
- **Feedback imediato (`<= 150ms`)**: o início do arraste eleva o objeto (`scale 1.14`, `depth 35`) e exibe sombra suave; ao soltar em uma zona válida (*cama*, *gaveta*, *gatinha*, *chão*), executa encaixe suave (`Back.easeOut`).

## 2. Transições da Gatinha
- `idle ↔ walk`: deslocamento interpolado (`Sine.easeInOut`, ~`350–600ms` conforme distância) com leve quique vertical de passos.
- `walk → sleep`: ao soltar a gatinha sobre a cama (`bed`), ela assume postura enrolada e emite partículas `Zzz` a cada `1.8s`; tocar nela acorda com salto alegre (`happy`).
- `reducedMotion = true`: desativa tweens contínuos de respiração/poeira e substitui saltos longos por mudança instantânea de pose e partículas estáticas breves.
