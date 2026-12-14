# Matriz de rastreabilidade inicial
Todos os caminhos abaixo são planejados; nenhuma implementação/teste de app executado. Status inicial não iniciado para todos. Ao implementar, substituir caminho provável por caminho real e anexar EV-xxx com comando/resultado. Requisitos estáveis.

| ID | Janela | Área provável | Teste(s) | Evidência | Estado |
|---|---|---|---|---|---|
| FR-001 | W01 W02 W08 | app/, public/manifest (POC: poc/src/app, poc/public/manifest.webmanifest) | T-IPAD01 T-OFF01 | EV-W01-001 (POC WebKit/Chromium PASS; app W02 e iPad físico pendentes) | parcial |
| FR-002 | W04 W05 | src/game/scenes | T-GAME01 T-UI01 | pendente | não iniciado |
| FR-003 | W04 W05 | src/game/mission | T-GAME01 T-CONT01 | pendente | não iniciado |
| FR-004 | W04 W05 | src/game/mechanics | T-GAME01 T-UI01 | pendente | não iniciado |
| FR-005 | W03 | src/domain/diagnostic | T-GAME02 | pendente | não iniciado |
| FR-006 | W01 W04 W05 | src/adapters/audio (POC: poc/src/adapters/audio.ts) | T-IPAD03 T-OFF01 | EV-W01-001 (POC áudio por gesto/mute/replay WebKit PASS; iPad físico pendente) | parcial |
| FR-007 | W03 | src/domain/learning | T-LE01..06 T-DATA01 | pendente | não iniciado |
| FR-008 | W04 W06 | src/domain/rewards | T-GAME01 T-DATA01 | pendente | não iniciado |
| FR-009 | W01 W02 W04 | src/application/run (POC: poc/src/adapters/idb.ts) | T-DATA01 T-UPD01 | EV-W01-001 (POC IDB atômico/idempotente + Vitest/WebKit PASS; W02+ pendente) | parcial |
| FR-010 | W06 | app/parents | T-PARENT01 T-SEC01 | pendente | não iniciado |
| FR-011 | W02 W06 | src/settings | T-UI01 T-GAME03 | pendente | não iniciado |
| FR-012 | W02 W06 | src/adapters/backup | T-DATA02 T-DATA03 T-SEC02 | pendente | não iniciado |
| FR-013 | W01 W02 W07 | public/sw, src/content (POC: poc/public/sw.js, poc/src/adapters/packCache.ts) | T-OFF01..03 T-UPD01 | EV-W01-001 (POC SHA-256 staging + offline reload WebKit PASS; W02+ pendente) | parcial |
| FR-014 | W09 | futuro | a definir após CR | pendente | não iniciado |
| FR-015 | W09 | futuro | RLS/sync a definir | pendente | não iniciado |
| FR-016 | W09 | futuro | revisão de privacidade/POC | pendente | não iniciado |
| BR-001 | W04 W05 W07 | gameplay | T-GAME03 T-CONT01 | pendente | não iniciado |
| BR-002 | W03 W04 | sessão | T-GAME03 T-LE05 | pendente | não iniciado |
| BR-003 | W03 | learning | T-LE01..06 | pendente | não iniciado |
| BR-004 | W02 W04 | transações | T-DATA01 T-GAME01 | pendente | não iniciado |
| BR-005 | W02 W07 | app/assets | T-SEC03 | pendente | não iniciado |
| BR-006 | W05 W07 | pack | T-CONT01 T-ART01 | pendente | não iniciado |
| BR-007 | W02 W03 | sessão/diagnóstico | T-GAME02 T-IPAD03 | pendente | não iniciado |
| BR-008 | W06 | parents | T-SEC01 T-DATA02 | pendente | não iniciado |
| BR-009 | W04 W05 | mechanics | T-UI01 T-GAME02 | pendente | não iniciado |
| NFR-001 | W01 W07 | PWA (POC: poc/) | T-IPAD01..03 | EV-W01-001 (WebKit iPad emulado PASS; iPad físico pendente) | parcial |
| NFR-002 | W01 W07 | runtime (POC: poc/src/game/PocScene.ts) | T-PERF01 | EV-W01-001 (WebKit: 352.5ms/258.0ms/125ms/66fps; iPad físico pendente) | parcial |
| NFR-003 | W01 W02 W07 | cache (POC: poc/src/adapters/packCache.ts) | T-OFF01..03 | EV-W01-001 (POC SHA-256 + offline WebKit PASS; catálogo 20 missões pendente) | parcial |
| NFR-004 | W01 W02 W07 | IDB (POC: poc/src/adapters/idb.ts) | T-DATA01..03 | EV-W01-001 (POC v1→v2 + abort + retry PASS; backup adulto em W02/W06) | parcial |
| NFR-005 | W02 W07 | network | T-SEC01..03 | pendente | não iniciado |
| NFR-006 | W04 W07 | UI | T-UI01 | pendente | não iniciado |
| NFR-007 | W02 W07 | CI | T-CI01 | pendente | não iniciado |
| NFR-008 | W02 W07 | SW/pack | T-UPD01 | pendente | não iniciado |
| NFR-009 | W00 W07 | operação | revisão orçamento e tráfego T-SEC03 | EV-DOC-003 + D05 custo R$ 0 aprovado (URL/host pendentes) | parcial |
