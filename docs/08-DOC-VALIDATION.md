# Verificação documental — EV-DOC-001
Executada no ambiente de geração em 2026-12-14T10:21:57.519198+00:00.

- Método: Python 3, expressões regulares para IDs em PRD/TRD e matriz, vocabulário e missões, existência de links Markdown relativos e arquivos de janelas. Assertivas concluídas sem exceção.
- 34 IDs FR/BR/NFR presentes na matriz; ausentes: [].
- 50 palavras distintas, 20 missões, 50 alvos cobertos; 10 janelas; links relativos inválidos: [].
- Não verifica qualidade pedagógica, direitos, implementação ou iPad. Nenhum build, lint ou teste de app foi executado (não existe código).

## Orçamento de contexto
Bytes UTF-8 do conjunto fixo (AGENTS, README, readiness, PRD, TRD, matriz, ADR) + janela. Usamos 1 byte/token como estimativa conservadora para tokenizadores byte-based; não é contagem real do modelo. Não inclui specs adicionais, histórico, ferramentas, wrappers ou repositório, que devem ser medidos na sessão. Se tokenizer disponível, substituir por contagem real. Teto 80k ou menor limite efetivo; alvo 60–70k, reserva 10–20k. Carregar somente specs necessárias; dividir se exceder orçamento.

| Janela | Bytes do conjunto | Estimativa conservadora tokens |
|---|---:|---:|
| W00 | 27,092 | 27,092 |
| W01 | 27,169 | 27,169 |
| W02 | 27,113 | 27,113 |
| W03 | 27,041 | 27,041 |
| W04 | 27,095 | 27,095 |
| W05 | 27,224 | 27,224 |
| W06 | 27,105 | 27,105 |
| W07 | 27,128 | 27,128 |
| W08 | 27,174 | 27,174 |
| W09 | 26,996 | 26,996 |

## EV-DOC-002 — atualização 0.2
UTC: 2026-12-14T10:30:16.787028+00:00. Verificação de existência dos links relativos Markdown por Python concluída sem exceção (0 inválidos). A skill exata foi adaptada e referenciada no README, AGENTS, plano e readiness. Os arquivos de requisitos, catálogo, matriz e janelas não foram modificados; EV-DOC-001 permanece histórico. Orçamento atualizado estimado em bytes para o conjunto anterior acrescido do protocolo adaptado; não inclui specs adicionais nem ferramentas/contexto.

| Janela | Bytes do conjunto | Estimativa conservadora tokens |
|---|---:|---:|
| W00 | 31,601 | 31,601 |
| W01 | 31,678 | 31,678 |
| W02 | 31,622 | 31,622 |
| W03 | 31,550 | 31,550 |
| W04 | 31,604 | 31,604 |
| W05 | 31,733 | 31,733 |
| W06 | 31,614 | 31,614 |
| W07 | 31,637 | 31,637 |
| W08 | 31,683 | 31,683 |
| W09 | 31,505 | 31,505 |

## EV-DOC-003 — auditoria W00
UTC: 2026-12-14T10:49:49Z. Auditoria de prontidão da janela W00 executada em modo somente leitura sobre o pacote existente.

- Baseline real: diretório `/home/jls/Documentos/PROJETOS/chicat` sem repositório Git (`fatal: not a git repository`), sem `package.json`, `lockfile`, código de aplicação ou assets. Ferramentas no host: `node v24.15.0`, `Python 3.12.3`, `git version 2.43.0`; `pnpm` ausente (`comando não encontrado`).
- Links relativos Markdown (raiz + `docs/`): 10 verificados por Python 3, 0 quebrados.
- Rastreabilidade: 34 IDs em PRD (`FR-001..016`, `BR-001..009`) e TRD (`NFR-001..009`) = 34 IDs em `docs/07-TRACEABILITY.md`; ausentes: `[]`, extras: `[]`.
- Catálogo MVP (`docs/specs/MVP-CONTENT.md`): 50 palavras (`W001..W050`), 20 missões (`M01..M20`), 3 steps por missão (60 ocorrências de alvo), 50 alvos únicos cobertos (10 repetidos em 2 missões), 4 missões por cena (`S01..S05`), 5 mecânicas (`G01:4, G02:5, G03:5, G04:2, G05:4`).
- Testes referenciados na matriz: 28 IDs expandidos (`23` em `docs/specs/QA-IPAD.md` + `T-LE02..06` em `docs/specs/LEARNING-ENGINE.md`); nenhum não definido.
- Orçamento de contexto da sessão W00: 24 arquivos carregados (raiz, `00..08`, `ADR-001`, `handoffs/*`, `W00.md` e 8 `specs/*`, excluindo `W01..W09`), totalizando `80,992` bytes UTF-8. Tokenizer nativo não exposto na sessão; estimativa realista ~20k–24k tokens (~3,4–4 bytes/token), abaixo do teto de 80k e alvo 60–70k (na métrica conservadora 1 byte/token de EV-DOC-001/002, ultrapassa em 992 bytes por inclusão integral das 8 specs).
- Testes de app/dispositivo (`T-IPAD*`, `T-PERF*`, `T-OFF*`, `T-UPD*`, `T-DATA*`, `T-GAME*`, `T-UI*`, `T-PARENT*`, `T-SEC*`, `T-CONT01`, `T-ART01`, `T-CI01`, `T-LE01..06`): NÃO EXECUTADOS (sem código, `package.json`, assets ou iPad nesta fase).

