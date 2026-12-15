# EV-CR03-FR014 — Reforço Escolar Personalizado (`/parents/` → `/play/`)

- **Data/Hora (UTC):** 2026-12-15T18:49:39Z
- **Escopo:** CR-03 (`FR-014`) — Cadastro de palavras da escola no Painel dos Pais (protegido por PIN) e prática rápida em `/play/`.

## Entregas implementadas
- `src/domain/types.ts`: `SchoolWordRecord` e chave `'schoolWords'` em `MetadataRecord`.
- `src/application/appService.ts`: `getSchoolWords`, `addSchoolWord`, `removeSchoolWord` e `markSchoolWordPracticed` persistidos em `IDB_STORES.metadata` (`'schoolWords'`), incluídos automaticamente no backup JSON e na exclusão dupla.
- `src/app/parents/page.tsx`: seção *Reforço Escolar (Palavras da Escola)* com formulário, pronúncia `en-US` e remoção.
- `src/app/play/page.tsx`: botão *Palavras da Escola* e painel `school-practice-panel` com múltipla escolha, áudio `en-US` e celebração da gatinha.
- `tests/unit/schoolWords.test.ts` e `tests/e2e/fr014-school-words.spec.ts`: cobertura unitária e E2E completa.

## Evidências pós-edição
- `pnpm lint`: passou (0 erros).
- `pnpm lint:arch`: passou (`32 source files checked, 0 violations`).
- `pnpm typecheck`: passou (`tsc --noEmit`).
- `pnpm validate:content`: passou (`2 packs, 130 assets SHA-256 verified, 50 words / 20 missions / 60 steps verified`).
- `pnpm test`: passou (`9 files, 75/75 tests`).
- `pnpm build`: passou (`9/9` páginas estáticas).
- `pnpm test:e2e`: passou (`26/26` testes em `webkit-ipad` e `chromium-ipad`, `1.8m`, zero falhas).
