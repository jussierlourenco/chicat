# Motor pedagógico — especificação determinística v1
Unidade: perfil × wordId × skill (listening, reading, recall). Recall é recuperação guiada por opções/ordenação, não produção livre. Sem LLM. Estado derivado de tentativas persistidas. Relógio e timezone injetáveis para teste; dias calendário no timezone do perfil, não somar 24h UTC. Timezone inicial do aparelho; se mudar, não reescrever dueDay/histórico; adulto confirma novo fuso. Relógio regressivo: não promover estágio, registrar diagnóstico local e manter último dia efetivo até correção.

## Algoritmo
stage 0..5; intervalos por estágio após promoção: [0,1,3,7,14,30] dias. Primeira apresentação cria stage=0, state=presented, dueDay=hoje. Uma tentativa independente correta é firstAttempt=true, assistance=none, correct=true; replay de áudio não conta ajuda. Se dueDay <= hoje e lastEvidenceDay != hoje, promove stage=min(5,stage+1), incrementa independentSuccessCount, lastEvidenceDay=hoje, dueDay=hoje+intervalo(stage). Mesmo dia/antes do vencimento: registrar prática, não promover nem adiar. Erro independente na primeira tentativa (com dueDay vencido): stage=max(0,stage-1), dueDay=amanhã, state=practicing, lastEvidenceDay=hoje. Erro antecipado/assistido: prática, não altera estágio. Resposta correta após pista/revelação: prática, não promove, mantém dueDay se existente. Se nunca houve sucesso, não considerar consolidado. State consolidated somente stage≥4 e ≥4 sucessos independentes em dias distintos e pelo menos dois contextos distintos em evidências elegíveis; obter contextIds distintos de attempts elegíveis por replay do redutor (persistir conjunto derivado ou reconstruir; não inferir de lastContextId apenas). Erro elegível pode rebaixar e retirar consolidação. Caso stage=5 continue revisões em 30 dias. Todos os IDs e versão do algoritmo estáveis; migração de engine é CR.

## Seleção de revisão
Listar mastery vencidas (dueDay<=hoje), ordenar dueDay crescente, stage crescente, wordId/skill lexical; limitar 8 itens por sessão, priorizar contexto diferente (catálogo precisa de ≥2 contextos por palavra no longo prazo, no MVP se ausente não declarar consolidação). Evitar mesma palavra em sequência quando possível sem perder ordenação principal. Se nenhuma vencida, oferecer missão nova ou exploração. Sem reprogramar palavra simplesmente por abrir app. Ajuste de dificuldade altera opções/pistas, não histórico.

## Testes de referência
- T-LE01: palavra nova, sucesso D0 → stage1, due D1; sucesso D1 → stage2, due D4; D4 → stage3, due D11; D11 → stage4, due D25; se 2 contextos, consolidada. D25 → stage5, due D55.
- T-LE02: 3 repetições no D0 não promovem nem adiam.
- T-LE03: falha em D4 com stage2 → stage1, due D5; acerto assistido não recupera estágio.
- T-LE04: dois contextos obrigatórios, sem evidência suficiente não consolidar.
- T-LE05: DST/fuso, hora regressiva, meia-noite e ordenação estável; ≤8 revisões.
- T-LE06: replay de mesmos eventos produz mesmos estados; duplicação de ID não muda domínio.
