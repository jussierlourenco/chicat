# QA, compatibilidade iPad e instalação
Modelo/iPadOS alvo não informados. Registrar em W01: modelo, iPadOS, espaço livre, orientação, Safari, modo standalone; sem serial/Apple ID. WebKit em CI não substitui aparelho. Alvos NFR são metas provisórias. Evidência somente sintética, sem capturas contendo nome real.

| Teste | Cenário e resultado esperado |
|---|---|
| T-IPAD01 | Safari HTTPS → Compartilhar → Adicionar à Tela de Início → Abrir como app se disponível → abrir ícone; standalone e safe area |
| T-IPAD02 | girar iPad durante missão; opção e alvo alinhados, sem reset; VoiceOver e texto ampliado |
| T-IPAD03 | primeiro toque libera áudio, replay, mute, background/foreground; sem som duplicado |
| T-PERF01 | 10 cold starts online e offline, 20 toques e cena típica; medir conforme NFR-002, hardware/rede registrados |
| T-OFF01 | baixar pack, verificar integridade; modo avião, fechar/reabrir, concluir as 20 missões sem rede |
| T-OFF02 | interromper download, hash incorreto, sem espaço; pack antigo preservado; retry |
| T-OFF03 | simular cache ausente/IDB ausente separadamente; recuperação orientada; não afirmar ready |
| T-UPD01 | instalar v1, pausar missão, disponibilizar v2; não recarregar até fronteira; progresso preservado; rollback v1 compatível |
| T-DATA01 | crash/reload antes e depois de commit, duplo toque, retry mesmo ID; nenhum duplicado ou perda de resposta confirmada |
| T-DATA02 | export/import válido e inválido, checksum, versões, PIN não exportado, exclusão cancelada/confirmada |
| T-DATA03 | upgrade IDB fixture v1→v2, abort, restore de backup após limpeza simulada |
| T-GAME01 | completar 20 missões, 5 mecânicas, 5 cenas; retornar e retomar; reward único por missão |
| T-GAME02 | diagnóstico 0/3/4/7/8/10, replay, pistas, três erros, seguir sem domínio falso |
| T-GAME03 | ausência simulada 30 dias, pausar, fim de sessão; sem perda nem notificações |
| T-UI01 | teclado, VoiceOver, reduced motion, contraste, zoom/reflow, toque ≥44px; alternativa drag/áudio |
| T-PARENT01 | PIN gate, dashboard dados vazios, fixture com 10 tentativas, métricas distintas e duração correta |
| T-SEC01 | acesso direto a rota adulta, 5 erros PIN, timeout, cancelamento |
| T-SEC02 | backup com campo inesperado, script, tamanho excessivo, referências inválidas; zero alteração |
| T-SEC03 | interceptar tráfego: só mesma origem para recursos, zero PII/trackers; nenhuma permissão sensível |
| T-CONT01 | 50 IDs únicos, 20 missões, 3–4 steps, assets/hashes/referências, respostas possíveis, inglês revisado |
| T-ART01 | licença/proveniência por asset, aprovação visual, sem referência copiada não autorizada |
| T-CI01 | lint, typecheck, unit, build, E2E e validate:content no lockfile aprovado |
| T-LE01..06 | casos do motor pedagógico |

## Evidências e release
Registrar UTC, dispositivo/versão, build hash, comando, resultado PASS/FAIL, log/screenshot redigido, requisito e passos de reprodução. Teste manual: passos e resultado observado, não apenas checklist. Bloqueadores: crash, perda de progresso, acesso adulto sem PIN, rede obrigatória em pack pronto, áudio/instruções inutilizáveis, conteúdo inadequado, direitos não aprovados. Não publicar com bloqueador. CI simulada não prova iPad físico. Instalação definitiva depende de publicação autorizada: Safari, compartilhar, adicionar à tela, abrir pelo ícone, baixar conteúdo via Wi-Fi, testar modo avião e exportar primeiro backup. Referência Apple em TRD.
