# Protocolo de encerramento de ciclo — finalizar-prompt (adaptado)
Fonte: skill `finalizar-prompt`, enviada pelo responsável em `SKILL(1).md`, originalmente escrita para Salus. Complementa, não substitui, o protocolo de janelas e handoff. Não copiar caminhos absolutos, ferramentas específicas ou scripts de outro projeto. Aplicar somente na janela autorizada; tarefa identificada pelo ID da janela/CR.

## 1. Testes e build
- Registrar baseline e scripts reais do `package.json`. No futuro app pnpm, scripts planejados: `pnpm lint`, `pnpm lint:arch` (enforcement arquitetural a definir em W01), `pnpm typecheck`, `pnpm test`, `pnpm build`, `pnpm test:e2e`, `pnpm validate:content`. Confirmar sua existência e adequação antes de execução. Não instalar ferramentas por conta própria; eventual mudança exige aprovação.
- Executar todos os checks aplicáveis da janela, incluindo teste manual no iPad quando exigido. Guardar saída, código de retorno, UTC e requisito. Não declarar sucesso por mera compilação. Falha: corrigir dentro do escopo e repetir; caso não seja possível, bloquear e não avançar para commit/push. Script obrigatório ausente: registrar lacuna e obter decisão, nunca marcar PASS.
- Janelas documentais W00/W09: validar links, IDs, conteúdo e consistência. Não executar build inexistente.

## 2. Atualizar documentação
Atualizar PRD/TRD, App Flow, UI/UX, data schema, plano, specs, ADRs, matriz, readiness/auditoria quando afetados. Manter `docs/07-TRACEABILITY.md` com requisitos, caminhos reais, testes e evidência. Nova variável: `.env.example` apenas nome e valor fictício, se aplicável; nenhum segredo. Relatório de QA para regressões. Gravar handoff preliminar mesmo em bloqueio.

## 3. Commit seletivo (somente autorizado)
Revisar `git status --short`, `git diff`, `git diff --cached`, segredos e arquivos alheios. Usar `git add -- <arquivos específicos>` somente após autorização pertinente; nunca `git add -A`. Revisar diff staged. Mensagem convencional em português, descrevendo o que e por quê, ex.: `feat: preservar progresso ao fechar o jogo`. Obter autorização expressa antes de commit, regra de AGENTS mais restritiva que a skill original. Se autorizada, executar commit e obter hash real via `git rev-parse HEAD`. Se não houver repositório, não inicializar sem aprovação.

## 4. Push opcional
Perguntar se pode enviar o commit, confirmando remoto/branch. Só após autorização expressa executar `git push` para destino confirmado. Nunca usar `--force` ou `--no-verify` sem autorização expressa; nunca fazer merge/deploy implicitamente. Falha de push: registrar, não inventar sucesso.

## Saída e Gate 2
Atualizar handoff final com data/hora UTC, modelo, janela, baseline, resultados dos testes, arquivos modificados, decisões, evidências, riscos, hash/branch real ou “não executado”, status do push e próximo passo. Se hash ainda pendente por autorização, indicar isso. Handoff local não implica novo commit automático; registrar evidência do último commit e estado posterior. Se necessário, commit documental adicional com autorização. Encerrar como feita somente se critérios técnicos da janela passaram e documentação/handoff completos, explicitando status Git independente. Não iniciar a próxima janela sem aprovação. Nenhum teste de aplicação ou comando Git foi executado ao adaptar este protocolo.
