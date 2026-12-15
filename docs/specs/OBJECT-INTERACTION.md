# Object Interaction Spec (`CR-02 / W01-A`)

## 1. Contrato de Objetos Interativos
Todo objeto manipulável define:
- `id` e `wordEn` / `labelPt` (ligados ao vocabulário e áudio `en-US`)
- `homeX`, `homeY` e `layerDepth`
- `draggable: boolean` (hitbox `>= 64 × 64` em lógica `1024x768`)
- `containers`: suporte a móveis com estado `open | closed` (ex.: `drawer`, `closet`) que ocultam/revelam itens internos.

## 2. Zonas de Encaixe (*Drop Zones*) e Acessibilidade
- **Cama (`bedZone`)**: soltar `kitten` inicia modo `sleep` (`Zzz`); soltar `pillow` ou `book` acomoda sobre a cama.
- **Gatinha (`kittenZone`)**: soltar `milk`/`bowl` dispara animação de beber; soltar `ball` faz a bola quicar e a gatinha pular.
- **Exploradora (`explorerZone`)**: soltar `shirt` alterna a cor do vestido do avatar e comemora.
- **Fallback acessível**: tocar rapidamente em qualquer objeto sem arrastar executa sua ação principal + fala em inglês (`en-US`).
