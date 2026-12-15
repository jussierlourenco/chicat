# CR-02 — Plano de Prioridade: `W01-A` (*Visual Quality & Animation POC*)
- Data: `2026-12-14`
- Estado: **Aguardando aprovação expressa do responsável** (para criar os documentos `docs/design/*`, `docs/specs/*`, `docs/windows/W01-A-VISUAL-POC.md` e implementar a POC `W01-A`).

## 1. Diagnóstico Estratégico
1. **Imagem única ≠ cenário de jogo**: um fundo PNG achatado impede abrir portas/gavetas, tirar objetos de dentro, deitar a gatinha na cama ou interagir em camadas. É necessário adotar o conceito de **Interactive Dollhouse em camadas independentes** (fundo vazio → móveis com estados aberto/fechado → personagens articulados → objetos arrastáveis → iluminação/partículas).
2. **Inversão de prioridade**: congelar a expansão prematura de múltiplos cômodos e concentrar todo o esforço em **1 único quarto exemplar (`W01-A`)** até a aprovação visual e de fluidez no iPad físico (`9ª geração iPadOS 26.6.1` e `10ª geração`).
3. **Ferramentas e orçamento (`R$ 0`)**:
   - *Phaser 3* permanece o motor 2D (suporta `Spine`, sprite sheets e rigs modulares em `Container`).
   - *Spine 2D* e *TexturePacker* são ferramentas comerciais externas; na `W01-A`, o rigging modular articulado será implementado nativamente no Phaser (`R$ 0`), com contratos documentados em `SKELETAL-ANIMATION.md` e `ASSET-PIPELINE.md` para eventual importação futura de arquivos `.spine`/`.atlas` ou PNGs em camadas de Krita/Inkscape.

---

## 2. Etapa 1 — Documentação de Engenharia Gráfica e Direção Artística
Documentos a criar antes da implementação de `W01-A`:

- **`docs/design/`**:
  - `ART-BIBLE.md`: paleta pastel, traço arredondado (`#4A3728`), proporções chibi/kawaii, regras de luz e sombra.
  - `CHARACTER-BIBLE.md`: anatomia modular da gatinha original (respeitando direitos autorais) e da exploradora personalizável, expressões e poses (`idle`, `blink`, `walk`, `jump`, `sleep`, `eat/drink`, `happy`).
  - `ENVIRONMENT-DESIGN.md`: separação estrita em **5 camadas** (Parede/Piso vazios → Janela/Luz → Móveis articulados → Objetos manipuláveis → Partículas/FX).
  - `ANIMATION-BIBLE.md`: curvas de *squash & stretch*, tempos de piscar/respirar, transição entre caminhar/pular/dormir e regras de `reducedMotion`.
  - `VISUAL-REFERENCES.md`: referências aprovadas (estética mangá infantil acolhedor + jogabilidade *Avatar World* / *Toca Boca*) e limites de direitos autorais.
- **`docs/specs/`**:
  - `ASSET-PIPELINE.md`: fábrica de assets (geração/edição → recorte em camadas transparentes → otimização PNG/WebP → `manifest.json` SHA-256).
  - `SKELETAL-ANIMATION.md`: hierarquia de ossos/juntas no Phaser (`KittenRig`, `ExplorerRig`) e compatibilidade futura com `@esotericsoftware/spine-phaser`.
  - `INTERACTIVE-DOLLHOUSE.md`: evolução do GDD — brincadeira livre + descoberta contextual (ex.: abrir armário/geladeira → pegar item → soltar na cama/mesa/tigela → ouvir inglês).
  - `OBJECT-INTERACTION.md`: hitbox mínima (`>=44px`), zonas de encaixe (*snap/drop zones*), profundidade dinâmica (`z-index`), estados aberto/fechado e fallback por toque.
  - `RENDERING-ENGINE.md`: Phaser 3 `FIT`, texturas pré-cacheadas (`generateTexture` / atlas), lifecycle/context loss no WebKit iPadOS.
  - `GRAPHICS-PERFORMANCE.md`: metas no iPad físico (`60 FPS` alvo, `>= 30 FPS` piso), teto de memória de texturas e contador opcional de FPS na POC.
- **`docs/windows/W01-A-VISUAL-POC.md`**: definição normativa da janela `W01-A`, escopo, restrições e checklist `0/10`.

---

## 3. Etapa 2 — Execução da `W01-A — Visual Quality & Animation POC` (1 Quarto Exemplar)
Construir **apenas 1 cômodo** atendendo aos **10 critérios objetivos**:

| # | Critério `W01-A` | Implementação concreta |
|---|---|---|
| 1 | **Cenário ilustrado com múltiplas camadas** | Piso e parede limpos (sem móveis achatados) + tapete, janela, cama/sofá, armário/gavetas e mesa em camadas separadas com profundidade (`depth`) real |
| 2 | **Gatinha com respiração e piscar** | Rig modular articulado com respiração contínua e piscar automático natural |
| 3 | **Gatinha andando, pulando e dormindo** | Caminha até onde a criança toca/solta no quarto, pula com *squash & stretch*, e ao ser colocada na caminha/almofada entra em pose enrolada dormindo (`Zzz`) |
| 4 | **Avatar infantil animado** | Personagem personalizável com respiração, piscar, aceno, caminhada e troca simples de roupa/acessório |
| 5 | **Portas e gavetas que abrem e fecham** | Armário/gaveta reais com sprite fechado/aberto + som, revelando objetos guardados lá dentro que podem ser retirados |
| 6 | **Objetos que podem ser arrastados** | Livro, bola, travesseiro, leite/água, tigela e brinquedo arrastáveis livremente pelo quarto com física leve e encaixe na cama/mesa/chão |
| 7 | **Interações entre a gatinha e os objetos** | Soltar leite/tigela perto da gatinha faz ela caminhar e beber; soltar bola faz quicar e ela pular atrás; colocar na cama faz ela dormir |
| 8 | **Iluminação e pequenos efeitos ambientais** | Luminária clicável (luz quente ligada/desligada), cortina/janela com raios de sol e poeira/estrelinhas/corações suaves |
| 9 | **Áudio em inglês associado aos objetos** | Ao pegar/abrir/soltar cada objeto (`bed`, `pillow`, `book`, `ball`, `lamp`, `drawer`), toca SFX tátil + pronúncia em inglês (`en-US`) |
| 10 | **Teste de desempenho no iPad real** | Medidor discreto de FPS visível na POC para validar **`60 FPS` alvo / `>= 30 FPS` mínimo** nos iPads 9ª (`iPadOS 26.6.1`) e 10ª geração |

---

## 4. Decisões pendentes para iniciar
1. **Cômodo único da `W01-A`**: Quarto da Gatinha (sugerido) ou Cozinha.
2. **Autorização expressa**: criação dos 12 documentos em `docs/` e execução da POC `W01-A` (sem expandir os outros cômodos até aprovação visual no iPad).
