# Readiness — Gate 1 de projeto
Estado: **planejamento aprovado em princípio pelo responsável; implementação ainda bloqueada pelos gates específicos**. Greenfield assumido; não foi fornecido repositório, iPad ou acervo gráfico. Não houve inspeção de código.

| Artefato | Estado | Lacuna de validação |
|---|---|---|
| PRD | rascunho completo | confirmar nível inicial e escopo |
| TRD | rascunho completo | POC no iPad, versões fixadas |
| App Flow | rascunho completo | observar uso pela criança |
| UI/UX | rascunho completo | aprovar identidade, protótipo, legibilidade |
| Data schema | rascunho completo | política de backup e teste de migração |
| Plano | rascunho completo | aprovar fases e recursos |

## Decisões pendentes
- D01: **parcialmente respondida pelo responsável (2026-12-14)**:
  - iPad do responsável: **9ª geração ("nona geração") com iPadOS `26.6.1`**;
  - iPad da criança: **10ª geração** (versão exata do iPadOS do aparelho da criança pendente de leitura no menu Ajustes → Geral → Sobre durante a instalação).
  - POC automatizada WebKit/Chromium executada em `W01`..`W07`; execução física (`T-IPAD01..03`, `T-OFF01`, `T-PERF01`) autorizada para o piloto `W08` assim que publicado em HTTPS.
- D02: confirmar inglês inicial por observação lúdica durante o piloto `W08` (não presumir Pre-A1 pelo ano escolar) e preferências de atividade.
- D03: aprovar estilo; Chi de Chi's Sweet Home é referência desejada. Uso de personagem/arte de terceiros exige avaliação de direitos e autorização adequada; **aprovado uso de mascote original provisório na POC/MVP e no piloto familiar `W08` (2026-12-14)** até eventual arte final licenciada. Não publicar material sem licença. Não copiar imagens de mangá nem extrair sprites.
- D04: **aprovado** local-first IndexedDB, exportação/importação e ausência de conta no MVP (2026-12-14); Supabase fica em etapa futura opcional.
- D05: **aprovado e publicado em HTTPS a R$ 0** em `https://chicat-lili.vercel.app/` (2026-12-14, Vercel Hobby). Smoke remoto `EV-W08-001` verificou HTTP/2 200 com HSTS, SW offline, `0` cookies e `0` requisições de terceiros em WebKit/Chromium. Observação: no momento a URL responde `200 OK` sem barreira de login (adequado se mantida privada por link não listado + zero PII; se o responsável desejar login prévio, ativar *Deployment Protection / Vercel Authentication* após instalar ou testar compatibilidade offline).
- D06: **aprovado uso dos áudios sintéticos provisórios no piloto familiar `W08` (2026-12-14)**; revisão curricular final, locução licenciada en-US e avaliação pós-4 semanas permanecem abertos após o piloto.
- D07: resolvida quanto à fonte. Skill `finalizar-prompt` recebida e adaptada ao projeto em [FINALIZAR-PROMPT](specs/FINALIZAR-PROMPT.md). Aprovação geral não equivale a autorização de commit/push/deploy nem a validação de comandos inexistentes.

## Gate 1 checklist
- [x] Objetivos e IDs definidos
- [x] Critérios de aceite e plano de testes definidos
- [x] Impactos dados/segurança/compatibilidade avaliados no papel
- [x] Rollback e proibições definidos
- [x] Dependências, baseline e suíte automatizada verificados (`pnpm` + Git inicializados, `EV-W01-001`..`EV-W07-001` em Playwright WebKit/Chromium PASS; validação física em iPad 9ª/10ª gen em curso em `W08`)
- [x] Aprovação humana para piloto `W08` (`ADR-001..006`, `D01` parcial, `D03`/`D06` provisórios no piloto, `D04`, `D05` HTTPS gratuito privado aprovados em 2026-12-14; pendentes observação `D02`, versão iPadOS do iPad 10ª gen, testes físicos no aparelho e eventual CR `W09`)

POCs prioritárias: POC-01 instalar e iniciar áudio por gesto; POC-02 cache completo e relançamento avião; POC-03 persistir resposta, fechar/reabrir, migrar sem perda; POC-04 escala/toque/reduced motion no iPad. Executadas janelas `W00` (`EV-DOC-003`), `W01` (`EV-W01-001`), `W02` (`EV-W02-001`), `W03` (`EV-W03-001`), `W04` (`EV-W04-001`), `W05` (`EV-W05-001`), `W06` (`EV-W06-001`), `W07` (`EV-W07-001`, commit `27b6ffe`) e aberta `W08` (`EV-W08-001` — guia de deploy HTTPS gratuito e ficha de piloto/smoke físico em `docs/pilot/W08-PILOT-GUIDE.md`).
