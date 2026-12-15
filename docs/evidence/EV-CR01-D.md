# EV-CR01-D — Meu Cantinho & Álbum Interativo (`/collection/`)

- **Data/Hora (UTC):** 2026-12-15T11:08:48Z
- **Escopo:** CR-01 Fase D — Transformação da rota `/collection/` em quarto decorável interativo no padrão Avatar World.

## Entregas implementadas
- `src/game/DecorScene.ts`: cena Phaser 3 em camadas (`shell-s01.jpg`, janela, tapete, cama, guarda-roupa abre/fecha, abajur com modo noite, gatinha com sono na cama, exploradora com caminhada ao toque e catálogo dos 20 itens `sticker-M01`..`sticker-M20` arrastáveis com pronúncia `en-US` ao toque e persistência local de posição).
- `src/components/DecorStage.tsx`: wrapper React com importação dinâmica de Phaser e tratamento de `webglcontextlost`.
- `src/adapters/idb.ts` e `src/application/appService.ts`: suporte aditivo a `avatarId` em `updateSettingsAndLevel` e método `setAvatarId`.
- `src/app/collection/page.tsx`: integração de `DecorStage`, seletor de estilo da personagem (`kitten-sage`, `explorer-sky`, `star-peach`) e preservação integral dos badges/botões do álbum (`btn-equip-*`, `equipped-badge-*`).
- `tests/e2e/w06-parents-collection.spec.ts`: extensão do teste `FR-008` verificando renderização do canvas `DecorStage`, persistência de item equipado, persistência do estilo selecionado e ausência de `pageerror`.

## Evidências pós-edição
- `pnpm lint`: passou (0 erros).
- `pnpm lint:arch`: passou (`32 source files checked, 0 violations`).
- `pnpm typecheck`: passou (`tsc --noEmit`).
- `pnpm validate:content`: passou (`2 packs, 130 assets SHA-256 verified, 50 words / 20 missions / 60 steps verified`).
- `pnpm test`: passou (`8 files, 74/74 tests`).
- `pnpm build`: passou (`9/9` páginas estáticas).
- `pnpm test:e2e`: passou (`24/24` testes em `webkit-ipad` e `chromium-ipad`, `1.5m`, zero erros).
