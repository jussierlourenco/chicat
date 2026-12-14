# Matriz de rastreabilidade inicial
Todos os caminhos abaixo são planejados; nenhuma implementação/teste de app executado. Status inicial não iniciado para todos. Ao implementar, substituir caminho provável por caminho real e anexar EV-xxx com comando/resultado. Requisitos estáveis.

| ID | Janela | Área provável | Teste(s) | Evidência | Estado |
|---|---|---|---|---|---|
| FR-001 | W01 W02 W08 | src/app/page.tsx, public/manifest.webmanifest | T-IPAD01 T-OFF01 | EV-W01-001 + EV-W02-001 (shell instalável/onboarding WebKit PASS; iPad físico W08 pendente) | parcial |
| FR-002 | W04 W05 | src/game/M09Scene.ts, src/components/KitchenStage.tsx | T-GAME01 T-UI01 | EV-W04-001 (cena S03 M09 Phaser WebKit PASS; 5 cenas W05 pendentes) | parcial |
| FR-003 | W04 W05 | src/content/m09Slice.ts, src/app/play/page.tsx | T-GAME01 T-CONT01 | EV-W04-001 (M09 3 etapas + replay PASS; 20 missões W05 pendentes) | parcial |
| FR-004 | W04 W05 | src/game/M09Scene.ts, src/app/play/page.tsx | T-GAME01 T-UI01 | EV-W04-001 (G03 toque/hotspot + fallback DOM PASS; G01/02/04/05 W05 pendentes) | parcial |
| FR-005 | W03 | src/domain/diagnostic/diagnostic.ts, src/app/play/page.tsx | T-GAME02 | EV-W03-001 + EV-W04-001 (diagnóstico 10 itens unitário + UI E2E WebKit PASS) | feito |
| FR-006 | W01 W04 W05 | src/adapters/audio.ts, src/app/play/page.tsx | T-IPAD03 T-OFF01 | EV-W01-001 + EV-W04-001 (áudio por gesto/mute/replay/offline WebKit PASS; iPad físico e catálogo W05 pendentes) | parcial |
| FR-007 | W03 | src/domain/learning/engine.ts, src/domain/learning/clock.ts, src/adapters/idb.ts | T-LE01..06 T-DATA01 | EV-W03-001 (T-LE01..06 + IDB mastery/listDue PASS) | feito |
| FR-008 | W04 W06 | src/adapters/idb.ts, src/app/collection/page.tsx | T-GAME01 T-DATA01 | EV-W04-001 (sticker-M09 único em replay PASS; álbum/decoração W06 pendente) | parcial |
| FR-009 | W01 W02 W04 | src/application/appService.ts, src/adapters/idb.ts, src/app/play/page.tsx | T-DATA01 T-UPD01 | EV-W02-001 + EV-W04-001 (checkpoint/pause/retomada offline em M09 PASS; iPad físico pendente) | feito |
| FR-010 | W06 | app/parents | T-PARENT01 T-SEC01 | pendente | não iniciado |
| FR-011 | W02 W06 | src/app/parents/settings/page.tsx, src/adapters/idb.ts | T-UI01 T-GAME03 | EV-W02-001 (persistência e UI adultos PASS; integração gameplay W06 pendente) | parcial |
| FR-012 | W02 W06 | src/adapters/backup.ts, src/app/parents/backup/page.tsx | T-DATA02 T-DATA03 T-SEC02 | EV-W02-001 (export/import/checksum/exclusão dupla PASS; revisão final W06 pendente) | parcial |
| FR-013 | W01 W02 W07 | public/sw.js, src/adapters/packCache.ts | T-OFF01..03 T-UPD01 | EV-W02-001 (T-OFF02..03 + T-UPD01 PASS; pacote 20 missões W05/W07 pendente) | parcial |
| FR-014 | W09 | futuro | a definir após CR | pendente | não iniciado |
| FR-015 | W09 | futuro | RLS/sync a definir | pendente | não iniciado |
| FR-016 | W09 | futuro | revisão de privacidade/POC | pendente | não iniciado |
| BR-001 | W04 W05 W07 | src/app/play/page.tsx, src/content/m09Slice.ts | T-GAME03 T-CONT01 | EV-W04-001 (sem penalidades/cronômetro, gata bebe água PASS; 20 missões W05/W07 pendentes) | parcial |
| BR-002 | W03 W04 | src/domain/learning/engine.ts, src/app/play/page.tsx | T-GAME03 T-LE05 | EV-W03-001 + EV-W04-001 (aviso de pausa + teto sessão integrados; UI completa revisão W05 pendente) | parcial |
| BR-003 | W03 | src/domain/learning/engine.ts | T-LE01..06 | EV-W03-001 (domínio apenas 1ª tentativa sem pista; assistido=prática PASS) | feito |
| BR-004 | W02 W04 | src/adapters/idb.ts, src/app/play/page.tsx | T-DATA01 T-GAME01 | EV-W02-001 + EV-W04-001 (commit atômico antes do feedback + reward único no replay M09 PASS) | feito |
| BR-005 | W02 W07 | scripts/check-arch.mjs, src/app/ | T-SEC03 | EV-W02-001 (T-SEC03 same-origin e zero PII PASS; auditoria final W07 pendente) | parcial |
| BR-006 | W05 W07 | pack | T-CONT01 T-ART01 | pendente | não iniciado |
| BR-007 | W02 W03 | src/app/play/page.tsx, src/app/parents/settings/page.tsx, src/domain/diagnostic/diagnostic.ts | T-GAME02 T-IPAD03 | EV-W02-001 + EV-W03-001 (pausa background + ajuste nível sem apagar histórico PASS) | feito |
| BR-008 | W06 | parents (PIN em src/adapters/pinCrypto.ts) | T-SEC01 T-DATA02 | EV-W02-001 (gate PIN/cooldown/backup PASS; painel W06 pendente) | parcial |
| BR-009 | W04 W05 | src/app/play/page.tsx, src/components/KitchenStage.tsx | T-UI01 T-GAME02 | EV-W04-001 (sem cronômetro/fala obrigatória, fallback toque PASS; 5 mecânicas W05 pendentes) | parcial |
| NFR-001 | W01 W07 | PWA (src/, poc/) | T-IPAD01..03 | EV-W01-001 + EV-W02-001 (WebKit iPad emulado PASS; iPad físico pendente) | parcial |
| NFR-002 | W01 W07 | runtime (POC: poc/src/game/PocScene.ts) | T-PERF01 | EV-W01-001 (WebKit: 352.5ms/258.0ms/125ms/66fps; iPad físico pendente) | parcial |
| NFR-003 | W01 W02 W07 | src/adapters/packCache.ts | T-OFF01..03 | EV-W02-001 (T-OFF02..03 PASS; catálogo 20 missões W05/W07 pendente) | parcial |
| NFR-004 | W01 W02 W07 | src/adapters/idb.ts, src/adapters/backup.ts | T-DATA01..03 | EV-W02-001 (T-DATA01..03 + migração v1→v2 + abort + restore PASS; W07 físico pendente) | parcial |
| NFR-005 | W02 W07 | network (T-SEC03) | T-SEC01..03 | EV-W02-001 (T-SEC03 zero chamadas externas PASS; T-SEC01..02 completo W07 pendente) | parcial |
| NFR-006 | W04 W07 | src/app/play/page.tsx, src/components/KitchenStage.tsx | T-UI01 | EV-W04-001 (alvos >=44px, reflow portrait/landscape, reducedMotion, aria-live WebKit PASS; VoiceOver físico W07 pendente) | parcial |
| NFR-007 | W02 W07 | CI (.github/workflows/ci.yml, package.json) | T-CI01 | EV-W02-001 (T-CI01 lint/arch/typecheck/test/build/e2e PASS; suíte completa W07 pendente) | parcial |
| NFR-008 | W02 W07 | public/sw.js, src/adapters/packCache.ts | T-UPD01 | EV-W02-001 (T-UPD01 ativação apenas entre missões PASS; release real W07 pendente) | parcial |
| NFR-009 | W00 W07 | operação | revisão orçamento e tráfego T-SEC03 | EV-DOC-003 + EV-W02-001 (D05 R$ 0 + T-SEC03 zero tráfego externo; URL/host W07 pendentes) | parcial |
