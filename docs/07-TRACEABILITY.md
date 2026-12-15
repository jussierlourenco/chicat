# Matriz de rastreabilidade inicial
Todos os caminhos abaixo são planejados; nenhuma implementação/teste de app executado. Status inicial não iniciado para todos. Ao implementar, substituir caminho provável por caminho real e anexar EV-xxx com comando/resultado. Requisitos estáveis.

| ID | Janela | Área provável | Teste(s) | Evidência | Estado |
|---|---|---|---|---|---|
| FR-001 | W01 W02 W08 | src/app/page.tsx, public/manifest.webmanifest | T-IPAD01 T-OFF01 | EV-W01-001 + EV-W02-001 (shell instalável/onboarding WebKit PASS; iPad físico W08 pendente) | parcial |
| FR-002 | W04 W05 | src/game/HouseScene.ts, src/components/HouseStage.tsx, src/app/play/page.tsx | T-GAME01 T-UI01 | EV-W04-001 + EV-W05-001 (5 cômodos S01..S05 + mapa My Home PASS em WebKit) | feito |
| FR-003 | W04 W05 | src/content/mvpCatalog.ts, src/app/play/page.tsx | T-GAME01 T-CONT01 | EV-W05-001 (20 missões M01..M20, 60 steps, replay e 50 templates revisão PASS) | feito |
| FR-004 | W04 W05 | src/game/mechanics/mechanicMeta.ts, src/game/HouseScene.ts, src/app/play/page.tsx | T-GAME01 T-UI01 | EV-W05-001 (5 mecânicas G01..G05, G04 por blocos sem teclado + fallback DOM PASS) | feito |
| FR-005 | W03 | src/domain/diagnostic/diagnostic.ts, src/app/play/page.tsx | T-GAME02 | EV-W03-001 + EV-W04-001 (diagnóstico 10 itens unitário + UI E2E WebKit PASS) | feito |
| FR-006 | W01 W04 W05 | src/adapters/audio.ts, public/packs/v1/audio/ | T-IPAD03 T-OFF01 | EV-W04-001 + EV-W05-001 (50 áudios sintéticos + replay/mute WebKit PASS; locução final D06 e iPad físico pendentes) | parcial |
| FR-007 | W03 | src/domain/learning/engine.ts, src/domain/learning/clock.ts, src/adapters/idb.ts | T-LE01..06 T-DATA01 | EV-W03-001 (T-LE01..06 + IDB mastery/listDue PASS) | feito |
| FR-008 | W04 W06 | src/adapters/idb.ts, src/app/collection/page.tsx | T-GAME01 T-DATA01 | EV-W04-001 + EV-W05-001 + EV-W06-001 (20 figurinhas únicas + decoração persistida PASS) | feito |
| FR-009 | W01 W02 W04 | src/application/appService.ts, src/adapters/idb.ts, src/app/play/page.tsx | T-DATA01 T-UPD01 | EV-W02-001 + EV-W04-001 (checkpoint/pause/retomada offline em M09 PASS; iPad físico pendente) | feito |
| FR-010 | W06 | src/domain/learning/dashboard.ts, src/app/parents/page.tsx | T-PARENT01 T-SEC01 | EV-W06-001 (painel vazio vs populado, métricas de eventos e tempo ativo PASS) | feito |
| FR-011 | W02 W06 | src/app/parents/settings/page.tsx, src/app/play/page.tsx, src/adapters/idb.ts | T-UI01 T-GAME03 | EV-W02-001 + EV-W06-001 (som, pistas, duração, reducedMotion persistidos e aplicados PASS) | feito |
| FR-012 | W02 W06 | src/adapters/backup.ts, src/app/parents/backup/page.tsx | T-DATA02 T-DATA03 T-SEC02 | EV-W02-001 + EV-W06-001 (export/import/checksum/exclusão dupla e recuperação PASS) | feito |
| FR-013 | W01 W02 W07 | public/sw.js, src/adapters/packCache.ts | T-OFF01..03 T-UPD01 | EV-W02-001 + EV-W05-001 + EV-W07-001 (SW offline play, cache recovery e v1→v2 WebKit/Chromium PASS; iPad físico pendente) | parcial |
| FR-014 | W09 CR-03 | src/app/parents/page.tsx, src/app/play/page.tsx, src/application/appService.ts | T-W09-01 (unit + E2E) | EV-W09-001 + EV-CR03-FR014 (reforço escolar em /parents/ e prática em /play/ PASS; Mundo 2 completo aguarda pós-W08) | parcial |
| FR-015 | W09 | docs/W09-EXPANSION-PLAN.md (futuro: Supabase RLS) | T-W09-02 | EV-W09-001 (threat model RLS/custo documentado; implementação aguarda CR) | planejado (W09) |
| FR-016 | W09 | docs/W09-EXPANSION-PLAN.md (futuro: prática oral opcional local) | T-W09-03 | EV-W09-001 (restrição zero upload de voz documentada; implementação aguarda CR) | planejado (W09) |
| BR-001 | W04 W05 W07 | src/app/play/page.tsx, src/content/mvpCatalog.ts | T-GAME03 T-CONT01 | EV-W05-001 + EV-W07-001 (20 missões sem penalidade/cronômetro, pausa/ajuda PASS; revisão pedagógica D06 pendente) | parcial |
| BR-002 | W03 W04 | src/domain/learning/engine.ts, src/app/play/page.tsx | T-GAME03 T-LE05 | EV-W03-001 + EV-W05-001 (sessão, pausa e revisão até 8 itens integrados) | feito |
| BR-003 | W03 | src/domain/learning/engine.ts | T-LE01..06 | EV-W03-001 (domínio apenas 1ª tentativa sem pista; assistido=prática PASS) | feito |
| BR-004 | W02 W04 | src/adapters/idb.ts, src/app/play/page.tsx | T-DATA01 T-GAME01 | EV-W02-001 + EV-W04-001 (commit atômico antes do feedback + reward único no replay M09 PASS) | feito |
| BR-005 | W02 W07 | scripts/check-arch.mjs, out/, tests/e2e/w07-release-qa.spec.ts | T-SEC03 | EV-W02-001 + EV-W07-001 (100% same-origin, 0 cookies, 0 trackers/URLs de app em out/ PASS) | feito |
| BR-006 | W05 W07 | scripts/validate-content.mjs, src/content/mvpCatalog.ts | T-CONT01 T-ART01 | EV-W05-001 + EV-W07-001 (T-CONT01/T-ART01 sintéticos SHA-256 124/124 PASS; aprovação humana D03/D06 pendente) | parcial |
| BR-007 | W02 W03 | src/app/play/page.tsx, src/app/parents/settings/page.tsx, src/domain/diagnostic/diagnostic.ts | T-GAME02 T-IPAD03 | EV-W02-001 + EV-W03-001 (pausa background + ajuste nível sem apagar histórico PASS) | feito |
| BR-008 | W06 | src/adapters/pinCrypto.ts, src/components/PinGatePanel.tsx, src/app/parents/ | T-SEC01 T-DATA02 | EV-W02-001 + EV-W06-001 (gate PIN, cooldown 30s após 5 erros, expiração e exclusão dupla PASS) | feito |
| BR-009 | W04 W05 | src/app/play/page.tsx, src/game/mechanics/mechanicMeta.ts | T-UI01 T-GAME02 | EV-W05-001 (5 mecânicas sem cronômetro/teclado/fala obrigatória PASS) | feito |
| NFR-001 | W01 W07 | public/manifest.webmanifest, public/sw.js, tests/e2e/w07-release-qa.spec.ts | T-IPAD01..03 | EV-W01-001 + EV-W07-001 (WebKit iPad emulado PASS; instalação/standalone/áudio físico D01 pendente) | parcial |
| NFR-002 | W01 W07 | tests/e2e/w07-release-qa.spec.ts, out/ | T-PERF01 | EV-W01-001 + EV-W07-001 (WebKit: 153ms/80ms/116ms; Chromium: 117ms/62ms/136ms; 10 runs iPad físico pendentes) | parcial |
| NFR-003 | W01 W02 W07 | out/, public/sw.js, src/adapters/packCache.ts | T-OFF01..03 | EV-W02-001 + EV-W07-001 (out=2.560.704 B / packs=461.380 B <= 60 MB + SW offline play PASS; iPad físico pendente) | parcial |
| NFR-004 | W01 W02 W07 | src/adapters/idb.ts, src/adapters/backup.ts | T-DATA01..03 | EV-W02-001 + EV-W07-001 (T-DATA01..03 + migração v1→v2 + abort + restore JSON PASS; eviction Safari físico pendente) | parcial |
| NFR-005 | W02 W07 | src/adapters/pinCrypto.ts, src/adapters/backup.ts, out/ | T-SEC01..03 | EV-W02-001 + EV-W07-001 (PIN gate/cooldown, validação estrita backup, 0 cookies/trackers/externos PASS) | feito |
| NFR-006 | W04 W07 | src/app/, src/components/, tests/e2e/w07-release-qa.spec.ts | T-UI01 | EV-W04-001 + EV-W07-001 (6 rotas 1024x768 & 768x1024, >=44px, Tab, lang, aria-live PASS; VoiceOver físico pendente) | parcial |
| NFR-007 | W02 W07 | .github/workflows/ci.yml, package.json | T-CI01 | EV-W02-001 + EV-W07-001 (lint, lint:arch, typecheck, validate:content, 74 unit, build, 22 E2E PASS) | feito |
| NFR-008 | W02 W07 | public/sw.js, src/adapters/packCache.ts, tests/e2e/w07-release-qa.spec.ts | T-UPD01 | EV-W02-001 + EV-W07-001 (v1→v2 staging/ativação na fronteira + rollback via backup PASS) | feito |
| NFR-009 | W00 W07 | out/, operação | revisão orçamento e tráfego T-SEC03 | EV-DOC-003 + EV-W07-001 (D05 R$ 0 + 0 tráfego externo PASS; URL/host privado D05 pendente de deploy) | parcial |
