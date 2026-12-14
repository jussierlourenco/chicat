# Relatório de Qualificação e Prontidão de Release (`W07`)
- UTC: `2026-12-14T15:31:43Z`
- Branch / Commit base avaliado: `main` / `2396f2ec81007184df0550c526d8f049c1fb78f6`
- Estado do portão `W07`: **PARCIAL** (qualificação automatizada **PASS**; validações em aparelho físico `D01`, aprovações humanas `D02`/`D03` final/`D06` e URL/deploy privado `D05` **PENDENTES** antes de iniciar `W08`).

## 1. Resumo Executivo de Release
O build estático do *Little English Adventure* (`out/`, Next.js `16.5.1`) passou integralmente em todas as verificações automatizadas de código, arquitetura, catálogo, testes unitários, export estático e E2E multi-engine (`webkit-ipad` + `chromium-ipad`). Não há falha técnica automatizada nem bloqueador de código aberto.

Entretanto, em conformidade estrita com `AGENTS.md` e `docs/specs/QA-IPAD.md`:
> "CI simulada não prova iPad físico."

Logo, o app está **qualificado para instalação/teste piloto em iPad físico**, porém **NÃO está declarado pronto para publicação pública nem teve `W08` iniciado**, pois o iPad físico (`D01`), a observação lúdica da criança (`D02`), a arte/locução final ou liberação expressa do pacote sintético provisório para piloto (`D03`/`D06`) e a URL/controle de acesso do host (`D05`) não foram fornecidos.

## 2. Inspeção de Bundle, Rede, Privacidade e Orçamento (`NFR-003`, `NFR-005`, `NFR-009`, `T-SEC03`)

| Item auditado | Medição real observada | Limite / Regra | Estado |
|---|---|---|---|
| `out/` total (build estático + 2 packs) | `2.560.704` bytes (`2,44 MiB` / `2,9M` em disco) | `<= 60 MB` (`NFR-003`) | **PASS** |
| `out/_next/` (runtime JS/CSS + Phaser) | `1.935.055` bytes (`2,0M` em disco) | — | **PASS** |
| `out/packs/v1/` e `out/packs/v2/` | `230.690` bytes cada (`461.380` bytes total) | `<= 60 MB` (`NFR-003`) | **PASS** |
| `out/icons/` | `8.312` bytes | — | **PASS** |
| URLs HTTP/HTTPS em `out/` | `27` strings apenas de docs/polyfill em libs (`nextjs.org`, `react.dev`, `phaser.io`, `core-js`, `w3.org`), `0` URLs em assets/código da aplicação | Zero chamadas externas (`NFR-005`, `BR-005`) | **PASS** |
| Domínios rastreadores/cloud/LLM em `out/` | `0` ocorrências (`google-analytics`, `googletagmanager`, `mixpanel`, `amplitude`, `segment.io`, `sentry.io`, `facebook.net`, `doubleclick`, `openai.com`, `api.anthropic`) | Zero trackers/ads/cloud (`BR-005`, `NFR-005`) | **PASS** |
| Tráfego E2E + Cookies + Erros JS (`T-SEC03`) | `100%` mesma origem (`http://127.0.0.1:4174`), `0` cookies, `0` `pageerror` | Zero PII/cookies/terceiros | **PASS** |
| Orçamento financeiro (`D05`, `NFR-009`) | `R$ 0` no artefato estático local; sem provisionamento de cloud/SaaS pago | Limite `R$ 0` (`D05`) | **PASS** (host/URL `D05` pendente) |

## 3. Desempenho Emulado vs Físico (`T-PERF01`, `NFR-002`)
Medições coletadas em `tests/e2e/w07-release-qa.spec.ts` servindo `out/` localmente via `npx serve out -l 4174`:

| Motor emulado (Linux Playwright) | Cold Start Online (`<= 5000 ms`) | Cold Start Offline SW (`<= 3000 ms`) | Latência toque → estado (`<= 150 ms`) | Hardware físico iPad (`D01`) |
|---|---|---|---|---|
| `webkit-ipad` (Device `iPad (gen 7)`) | `153 ms` (**PASS** emulado) | `80 ms` (**PASS** emulado) | `116 ms` (**PASS** emulado) | **NÃO EXECUTADO** (`D01` ausente) |
| `chromium-ipad` (Device `iPad (gen 7)`) | `117 ms` (**PASS** emulado) | `62 ms` (**PASS** emulado) | `136 ms` (**PASS** emulado) | **NÃO EXECUTADO** (`D01` ausente) |

## 4. Matriz de Testes de Qualificação (`QA-IPAD.md` + `LEARNING-ENGINE.md`)

| Teste | Cobertura executada (`EV-W07-001` e anteriores) | Estado | Lacuna honesta |
|---|---|---|---|
| `T-LE01..06` | `tests/unit/learningEngine.test.ts` (12 testes PASS) | **PASS** | — |
| `T-CONT01` | `validate:content` (50/20/60, 124 assets SHA-256) + `mvpCatalog.test.ts` | **PARCIAL** | Revisão pedagógica humana de inglês (`D06`) pendente |
| `T-ART01` | Proveniência sintética SHA-256 (`validate:content`) | **PARCIAL** | Aprovação visual final / licença Chi (`D03`) pendente |
| `T-CI01` | `lint`, `lint:arch`, `typecheck`, `validate:content`, `vitest`, `build`, `playwright` (`22/22`) | **PASS** | — |
| `T-OFF01` | `w07-release-qa.spec.ts` #1 offline após SW + `w05-catalog.spec.ts` 20 missões | **PARCIAL** | Modo avião / kill&reopen em iPadOS físico (`D01`) pendente |
| `T-OFF02`, `T-OFF03` | `packCache.test.ts` + `w02-shell.spec.ts` #3 (cache ausente + recuperação) | **PASS** | Falta simulação de cota/espaço em Safari físico |
| `T-UPD01` | `w02-shell.spec.ts` #3 + `w07-release-qa.spec.ts` #3 (`v1→v2` na fronteira + rollback via backup) | **PASS** | Rollback de schema IDB usa migração aditiva + restore JSON verificado |
| `T-DATA01..03` | `idbAndBackup.test.ts` (13 testes) + `w02-shell.spec.ts` #2 + `w04-m09.spec.ts` | **PASS** | Eviction real prolongado no Safari iPadOS (`D01`) não testado |
| `T-GAME01..03` | `w04-m09.spec.ts` + `w05-catalog.spec.ts` (20 missões/5 cenas/5 mecânicas) + `diagnostic.test.ts` | **PASS** | — |
| `T-PARENT01` | `dashboard.test.ts` (4 testes) + `w06-parents-collection.spec.ts` #1 | **PASS** | — |
| `T-SEC01..03` | `w02-shell.spec.ts` #1/#2 + `w06-parents-collection.spec.ts` #1 + `w07-release-qa.spec.ts` #1 | **PASS** | — |
| `T-UI01` | `w07-release-qa.spec.ts` #2 (`1024x768` & `768x1024`, 6 rotas, `lang`, `<h1>`, `aria-live`, `Tab`, `>=44px`, overflow `0`) | **PARCIAL** | VoiceOver e Zoom nativos do iPadOS (`D01`) não executados |
| `T-IPAD01..03` | `w04-m09.spec.ts` + `w07-release-qa.spec.ts` #1/#3 (viewport/audio/pause em WebKit Linux) | **NÃO EXECUTADO (físico)** | Requer iPad real (`D01`) para standalone A2HS, safe-area real e WebAudio hardware |
| `T-PERF01` | `w07-release-qa.spec.ts` #1 (1 execução por engine Linux) | **PARCIAL** | Faltam 10 cold starts online/offline e hardware real no iPad (`D01`) |

## 5. Plano de Rollback Verificado (`W07`)
1. **Rollback de pacote de conteúdo (`v2` → `v1`)**: `public/packs/v1/` e `public/packs/v2/` permanecem íntegros no repositório e build estático; enquanto `v2` está apenas em `staging`, `v1` segue ativo sem impacto em execução pausada (`T-UPD01`).
2. **Rollback de schema/dados IndexedDB**: migrações mantêm compatibilidade aditiva em `src/adapters/idb.ts`; antes de qualquer alteração/reset, o adulto exporta backup JSON validado por SHA-256 em `/parents/backup/` e restaura atomicamente em dispositivo limpo com novo PIN (`T-DATA02`, `T-DATA03`), validado ponta a ponta em `w07-release-qa.spec.ts` #3.
3. **Rollback de código**: revert seletivo de commits no branch `main` sem nunca usar `git reset --hard` nem apagar dados locais sem dupla confirmação.

## 6. Pré-requisitos e status após confirmação do responsável (2026-12-14)
1. **`D01` (parcialmente registrado)**: iPad do responsável **9ª geração (iPadOS `26.6.1`)** e iPad da criança **10ª geração** (versão exata do iPadOS da criança a confirmar no aparelho). Falta executar o checklist manual presencial ([W08-PILOT-GUIDE.md](../pilot/W08-PILOT-GUIDE.md)) para `T-IPAD01..03`, `T-OFF01`, `T-DATA02` e `T-PERF01`.
2. **`D05` (decidido)**: publicação privada a custo `R$ 0` via hospedagem estática gratuita com **HTTPS** (Vercel Hobby ou Cloudflare Pages), obrigatória no iPadOS Safari para `Service Worker` e `crypto.subtle` (PIN/SHA-256). Como `vercel`/`wrangler` não estão autenticados localmente, o responsável conecta o repositório conforme o guia `W08`.
3. **`D03` / `D06` / `W08` (autorizado para piloto)**: uso do mascote e áudios sintéticos provisórios autorizado para o piloto familiar `W08`, mantendo `D02` (observação lúdica inicial) e eventual pacote final para registro durante/após o piloto.
