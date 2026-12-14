# 06 — Implementation Plan
Greenfield; somente planejamento. Cada janela requer aprovação expressa, baseline, readiness e handoff, sem iniciar a seguinte automaticamente. W00 é auditoria; W01 POC isolada autorizada; W02–W08 incrementos; W09 expansão não aprovada. Arquivos abaixo são caminhos prováveis, não existentes nem autorização de escrita.

| Janela | Objetivo único | Dependência/gate | IDs centrais | Saída |
|---|---|---|---|---|
| W00 | auditar documentação e prontidão | aprovação para revisão | todos | readiness e decisões |
| W01 | provar PWA/Phaser no iPad | D01/D03 provisória/D04/D05; autorização POC | FR-001,006,009,013; NFR-001..004 | relatório POC e stack fixada |
| W02 | construir shell e persistência local | W01 aprovado | FR-001,009,011,012,013 | base instalável, repo e testes |
| W03 | implementar motor pedagógico determinístico | W02 aprovado | FR-005,007; BR-003/004 | redutor, revisão e fixtures |
| W04 | entregar vertical slice M09 | W03 + arte provisória aprovada | FR-002..004,006,008,009 | uma missão completa offline |
| W05 | completar catálogo de 20 missões e cinco mecânicas | W04 + arte/áudio aprovados | FR-002..004,006,008 | 50 palavras, 20 missões |
| W06 | entregar painel dos pais e coleção | W05 | FR-008,010..012 | métricas, PIN, backup/restore |
| W07 | validar segurança, offline, atualização e acessibilidade | W06 | FR-001..013; NFR-001..009 | relatório QA/release readiness |
| W08 | validar piloto familiar no iPad | W07 + autorização de acesso/deploy se necessário | FR-001..013 | feedback, decisão de piloto |
| W09 | planejar expansão de mundos e sync | W08 + novo CR | FR-014..016 | novo PRD/TRD, não implementação |

## Ordem e estratégia
W00: auditar docs e decisões, não tocar código. W01: POC descartável com assets sintéticos; medir áudio, cache, retenção, toque e desempenho. Se PWA não atender, ADR compara DOM/SVG ou nativo antes de seguir. W02: CI, app estático, SW, schema e adapters, teste de backup inicial; não desenvolver gameplay. W03: funções puras, clocks e IDs, fixtures e testes. W04: ciclo completo e recompensa, validar diversão e interação. W05: expandir por conteúdo, não duplicar lógica, revisar áudio/arte; gerar packs com hash. W06: PIN doméstico, painel local, configurações, coleção e recuperação. W07: suite completa, teste físico, smoke/rollback. W08: liberar somente por aprovação do responsável, observar 3 sessões, acompanhar 4 semanas se família desejar; não prometer resultado pedagógico. W09: elaborar novas propostas, sem nuvem/IA por padrão.

## Gate de release
- Todas as FR MVP com evidência real e NFRs avaliados; qualquer meta não atingida exige decisão explícita, nunca waiver de segurança/perda de dados.
- Aprovação de conteúdo, arte e licença; iPad identificado e teste em dispositivo; backup/restore verificado; sem segredos nem dados reais nos artefatos; nenhum deploy sem autorização independente.
- Rollout: preview isolado com fixtures → teste de adulto → piloto familiar; URL estável somente após aprovação. Nunca sobrescrever origem sem backup. Rollback: manter build/pack anterior, restaurar backup quando necessário e autorizado; migração aditiva, evitar downgrade destrutivo. Parar se regressão de progresso ou segurança.

## Controle de mudanças
CR-xxx: origem; descrição; motivo; impacto em PRD/TRD/dados/arte/custo/testes; alternativas; responsável e decisão pendente/aprovada/rejeitada. Atualizar IDs sem renumerar e registrar ADR quando arquitetura muda. Não transformar feedback de piloto em alteração silenciosa.

## Encerramento de cada janela
Além dos gates e handoffs, seguir [FINALIZAR-PROMPT](specs/FINALIZAR-PROMPT.md). Validar com scripts reais, atualizar documentação e evidências, revisar staging e aguardar autorização de commit/push. Falhas bloqueiam publicação; aprovação de uma janela não autoriza operações Git remotas nem a janela seguinte.
