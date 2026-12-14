# Matriz de rastreabilidade inicial
Todos os caminhos abaixo são planejados; nenhuma implementação/teste de app executado. Status inicial não iniciado para todos. Ao implementar, substituir caminho provável por caminho real e anexar EV-xxx com comando/resultado. Requisitos estáveis.

| ID | Janela | Área provável | Teste(s) | Evidência | Estado |
|---|---|---|---|---|---|
| FR-001 | W01 W02 W08 | src/app/page.tsx, public/manifest.webmanifest | T-IPAD01 T-OFF01 | EV-W01-001 + EV-W02-001 (shell instalável/onboarding WebKit PASS; iPad físico W08 pendente) | parcial |
| FR-002 | W04 W05 | src/game/scenes | T-GAME01 T-UI01 | pendente | não iniciado |
| FR-003 | W04 W05 | src/game/mission | T-GAME01 T-CONT01 | pendente | não iniciado |
| FR-004 | W04 W05 | src/game/mechanics | T-GAME01 T-UI01 | pendente | não iniciado |
| FR-005 | W03 | src/domain/diagnostic/diagnostic.ts | T-GAME02 | EV-W03-001 (diagnóstico 10 itens + andaime 1/2/3 erros unitário PASS; UI W04 pendente) | feito |
| FR-006 | W01 W04 W05 | src/adapters/audio (POC: poc/src/adapters/audio.ts) | T-IPAD03 T-OFF01 | EV-W01-001 (POC áudio por gesto/mute/replay WebKit PASS; iPad físico pendente) | parcial |
| FR-007 | W03 | src/domain/learning/engine.ts, src/domain/learning/clock.ts, src/adapters/idb.ts | T-LE01..06 T-DATA01 | EV-W03-001 (T-LE01..06 + IDB mastery/listDue PASS) | feito |
| FR-008 | W04 W06 | src/domain/rewards | T-GAME01 T-DATA01 | pendente | não iniciado |
| FR-009 | W01 W02 W04 | src/application/appService.ts, src/adapters/idb.ts | T-DATA01 T-UPD01 | EV-W02-001 (checkpoint/pause/resume IDB PASS; gameplay W04 pendente) | parcial |
| FR-010 | W06 | app/parents | T-PARENT01 T-SEC01 | pendente | não iniciado |
| FR-011 | W02 W06 | src/app/parents/settings/page.tsx, src/adapters/idb.ts | T-UI01 T-GAME03 | EV-W02-001 (persistência e UI adultos PASS; integração gameplay W06 pendente) | parcial |
| FR-012 | W02 W06 | src/adapters/backup.ts, src/app/parents/backup/page.tsx | T-DATA02 T-DATA03 T-SEC02 | EV-W02-001 (export/import/checksum/exclusão dupla PASS; revisão final W06 pendente) | parcial |
| FR-013 | W01 W02 W07 | public/sw.js, src/adapters/packCache.ts | T-OFF01..03 T-UPD01 | EV-W02-001 (T-OFF02..03 + T-UPD01 PASS; pacote 20 missões W05/W07 pendente) | parcial |
| FR-014 | W09 | futuro | a definir após CR | pendente | não iniciado |
| FR-015 | W09 | futuro | RLS/sync a definir | pendente | não iniciado |
| FR-016 | W09 | futuro | revisão de privacidade/POC | pendente | não iniciado |
| BR-001 | W04 W05 W07 | gameplay | T-GAME03 T-CONT01 | pendente | não iniciado |
| BR-002 | W03 W04 | src/domain/learning/engine.ts (buildSessionPlan) | T-GAME03 T-LE05 | EV-W03-001 (teto 3–5 novas, <=8 revisões, pausa 15/20 min unitário PASS; UI W04 pendente) | parcial |
| BR-003 | W03 | src/domain/learning/engine.ts | T-LE01..06 | EV-W03-001 (domínio apenas 1ª tentativa sem pista; assistido=prática PASS) | feito |
| BR-004 | W02 W04 | src/adapters/idb.ts | T-DATA01 T-GAME01 | EV-W02-001 + EV-W03-001 (transação atômica + mastery + reward único PASS; W04 gameplay pendente) | parcial |
| BR-005 | W02 W07 | scripts/check-arch.mjs, src/app/ | T-SEC03 | EV-W02-001 (T-SEC03 same-origin e zero PII PASS; auditoria final W07 pendente) | parcial |
| BR-006 | W05 W07 | pack | T-CONT01 T-ART01 | pendente | não iniciado |
| BR-007 | W02 W03 | src/app/play/page.tsx, src/app/parents/settings/page.tsx, src/domain/diagnostic/diagnostic.ts | T-GAME02 T-IPAD03 | EV-W02-001 + EV-W03-001 (pausa background + ajuste nível sem apagar histórico PASS) | feito |
| BR-008 | W06 | parents (PIN em src/adapters/pinCrypto.ts) | T-SEC01 T-DATA02 | EV-W02-001 (gate PIN/cooldown/backup PASS; painel W06 pendente) | parcial |
| BR-009 | W04 W05 | mechanics | T-UI01 T-GAME02 | pendente | não iniciado |
| NFR-001 | W01 W07 | PWA (src/, poc/) | T-IPAD01..03 | EV-W01-001 + EV-W02-001 (WebKit iPad emulado PASS; iPad físico pendente) | parcial |
| NFR-002 | W01 W07 | runtime (POC: poc/src/game/PocScene.ts) | T-PERF01 | EV-W01-001 (WebKit: 352.5ms/258.0ms/125ms/66fps; iPad físico pendente) | parcial |
| NFR-003 | W01 W02 W07 | src/adapters/packCache.ts | T-OFF01..03 | EV-W02-001 (T-OFF02..03 PASS; catálogo 20 missões W05/W07 pendente) | parcial |
| NFR-004 | W01 W02 W07 | src/adapters/idb.ts, src/adapters/backup.ts | T-DATA01..03 | EV-W02-001 (T-DATA01..03 + migração v1→v2 + abort + restore PASS; W07 físico pendente) | parcial |
| NFR-005 | W02 W07 | network (T-SEC03) | T-SEC01..03 | EV-W02-001 (T-SEC03 zero chamadas externas PASS; T-SEC01..02 completo W07 pendente) | parcial |
| NFR-006 | W04 W07 | UI | T-UI01 | pendente | não iniciado |
| NFR-007 | W02 W07 | CI (.github/workflows/ci.yml, package.json) | T-CI01 | EV-W02-001 (T-CI01 lint/arch/typecheck/test/build/e2e PASS; suíte completa W07 pendente) | parcial |
| NFR-008 | W02 W07 | public/sw.js, src/adapters/packCache.ts | T-UPD01 | EV-W02-001 (T-UPD01 ativação apenas entre missões PASS; release real W07 pendente) | parcial |
| NFR-009 | W00 W07 | operação | revisão orçamento e tráfego T-SEC03 | EV-DOC-003 + EV-W02-001 (D05 R$ 0 + T-SEC03 zero tráfego externo; URL/host W07 pendentes) | parcial |
