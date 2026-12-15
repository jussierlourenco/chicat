# Asset Pipeline — Fábrica de Recursos Gráficos (`CR-02 / W01-A`)

## 1. Fluxo Padrão de Produção
1. **Direção (`ART-BIBLE.md`)** → definição de paleta `#4A3728` / pastel e escala lógica `1024x768`.
2. **Separação em camadas**:
   - Fundos (`backgrounds/`): apenas casca vazia (parede + piso).
   - Móveis e objetos (`sprites/` ou texturas pré-cacheadas `generateTexture`): cada item independente com fundo transparente.
3. **Otimização para iPadOS offline (`NFR-003`)**:
   - PNG quantizado (256 cores via `ffmpeg palettegen`) ou WebP leve, respeitando teto de `60 MB` por pack.
4. **Registro e Integridade (`T-CONT01`)**:
   - Todo arquivo em `public/packs/<ver>/` recebe `sha256`, `bytes` e `provenanceId` validados por `pnpm validate:content`.
