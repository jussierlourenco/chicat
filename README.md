# Little English Adventure — documentação de desenvolvimento
**Versão 0.2 · 14/12/2026 · Greenfield · Planejamento aprovado em princípio; gates técnicos pendentes**

Jogo 2D de exploração e cuidado de uma gatinha para criança brasileira de 7–8 anos, entrando no 3º ano em 2027. O inglês é a ferramenta para completar aventuras, não um questionário isolado. Primeiro destino: iPad, instalação PWA. Nome de trabalho neutro; nome personalizado definido localmente pela família.

## Como usar
1. Leia `docs/00-READINESS.md` e os seis documentos obrigatórios na ordem 01–06.
2. Revise currículo, design do jogo, segurança e decisões em `docs/specs/` e `docs/adr/`.
3. Aprove ou altere as decisões pendentes. Nenhuma implementação está autorizada por este pacote.
4. Copie os arquivos para um repositório novo e privado; forneça ao agente `AGENTS.md` e `PROMPT-INICIAL.md`. Execute apenas uma janela por vez.
5. Mantenha `docs/07-TRACEABILITY.md` e handoffs atualizados. Leia o último handoff antes de retomar.

## Documentos normativos
| Nº | Documento | Finalidade |
|---|---|---|
| 01 | [PRD](docs/01-PRD.md) | produto, requisitos e regras |
| 02 | [TRD](docs/02-TRD.md) | arquitetura, requisitos técnicos e operação |
| 03 | [App Flow](docs/03-APP-FLOW.md) | navegação, estados, erros e retomada |
| 04 | [UI/UX Brief](docs/04-UI-UX.md) | design system e interface iPad |
| 05 | [Backend & Data Schema](docs/05-DATA-SCHEMA.md) | armazenamento, contratos, autenticação e segurança |
| 06 | [Implementation Plan](docs/06-IMPLEMENTATION-PLAN.md) | sequência, gates, testes, rollback |

Complementos: Game Design, currículo 2027, conteúdo inicial, motor pedagógico, arte, privacidade, QA/iPad, decisões arquiteturais, matriz de rastreabilidade, prompts por janela e handoff inicial.

## Proveniência e limites
A skill exata `finalizar-prompt` foi disponibilizada após a v0.1 (`SKILL(1).md`, Salus App). Ela rege o fechamento do ciclo, não o planejamento. Mantemos `prompt-windows-handoff` v3.0.0 para planejamento, seis artefatos, gates e handoff. A adaptação do fechamento ao stack deste projeto está em [FINALIZAR-PROMPT](docs/specs/FINALIZAR-PROMPT.md): validação → atualização documental → commit autorizado → push autorizado. Não executar comandos, caminhos ou alterações do Salus neste projeto.

Não há código de aplicação, ambiente provisionado, assets finais, testes executados no iPad, deploy ou autorização de direitos de personagem. O protótipo é futuro. Não incluir nome real, foto, voz ou dados escolares da criança em repositório, prompt ou conteúdo público.
