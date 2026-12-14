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
- D01: confirmar modelo do iPad e iPadOS; POC de áudio, toque, offline, retomada, atualização, memória. Não afirmar compatibilidade física antes disso (POC automatizada WebKit/Chromium executada em `W01`; aparelho físico pendente).
- D02: confirmar inglês inicial por observação lúdica (não presumir Pre-A1 pelo ano escolar) e preferências de atividade.
- D03: aprovar estilo; Chi de Chi's Sweet Home é referência desejada. Uso de personagem/arte de terceiros exige avaliação de direitos e autorização adequada; **aprovado uso de mascote original provisório na POC/MVP até liberação** (2026-12-14). Não publicar material sem licença. Não copiar imagens de mangá nem extrair sprites.
- D04: **aprovado** local-first IndexedDB, exportação/importação e ausência de conta no MVP (2026-12-14); Supabase fica em etapa futura opcional.
- D05: **aprovado** PWA privado no MVP com limite de custo R$ 0 (2026-12-14); URL exata, controle de acesso e publicação externa seguem pendentes de autorização antes de deploy.
- D06: aprovar currículo, sotaque inicial en-US, áudio licenciado, sessões sugeridas 15–20 min, sem pressão.
- D07: resolvida quanto à fonte. Skill `finalizar-prompt` recebida e adaptada ao projeto em [FINALIZAR-PROMPT](specs/FINALIZAR-PROMPT.md). Aprovação geral não equivale a autorização de commit/push/deploy nem a validação de comandos inexistentes.

## Gate 1 checklist
- [x] Objetivos e IDs definidos
- [x] Critérios de aceite e plano de testes definidos
- [x] Impactos dados/segurança/compatibilidade avaliados no papel
- [x] Rollback e proibições definidos
- [ ] Dependências, baseline e POC reais verificados (`pnpm` + Git inicializados e POC `W01` validada em Playwright WebKit/Chromium em `EV-W01-001`; falta verificação em iPad físico `D01`)
- [ ] Aprovação humana de produto/arte/arquitetura (`ADR-001..006`, `D03` provisória, `D04`, `D05` aprovados em 2026-12-14; pendentes `D01`, `D02`, `D06`, arte final e autorização de `W02`)

POCs prioritárias: POC-01 instalar e iniciar áudio por gesto; POC-02 cache completo e relançamento avião; POC-03 persistir resposta, fechar/reabrir, migrar sem perda; POC-04 escala/toque/reduced motion no iPad. W00 concluída (`EV-DOC-003`); POC `W01` (`EV-W01-001`, `parcial` aguardando iPad físico `D01`); `W02` (`EV-W02-001`, commit `811d44d`); `W03` motor pedagógico e diagnóstico concluída (`EV-W03-001`, commit/push e avanço para `W04` aguardando autorização).
