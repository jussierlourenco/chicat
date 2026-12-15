# 03 — App Flow
```mermaid
flowchart TD
 A[Launch] --> B{Perfil existe?}
 B -- Não --> C[Onboarding adulto / PIN / conteúdo]
 B -- Sim --> D{Pacote íntegro?}
 C --> D
 D -- Não --> E[Baixar / recuperar / tentar novamente]
 E --> D
 D -- Sim --> F[Home / Continue]
 F --> G[Mapa / My Home]
 G --> H[Escolher missão ou revisão]
 H --> I[Introdução + áudio]
 I --> J[Interação]
 J --> K{Resposta confirmada?}
 K -- Erro --> L[Pista gentil / retry]
 L --> J
 K -- Sim --> M[Transação local + feedback]
 M --> N{Missão completa?}
 N -- Não --> J
 N -- Sim --> O[Recompensa / resumo]
 O --> F
 F --> P[Área adulta / PIN]
 P --> Q[Dashboard / ajustes / backup]
```
## Estados e transições
| Origem | Ação/validação | Sucesso/persistência | Erro/recuperação |
|---|---|---|---|
| Boot | abrir IDB, ler schema e pack | menu ou retomar checkpoint | recuperação; não sobrescrever dados |
| Onboarding | adulto define PIN e apelido opcional; selecionar nível | perfil criado; oferta de diagnóstico opcional | validação inline; cancelar sem perfil parcial |
| Download | confirmar Wi-Fi; verificar hashes | ready somente quando todos ativos | progresso, cancelar, retry, manter versão antiga |
| Home | Continue ou Play | checkpoint ou mapa | sem checkpoint: mapa; pack ausente: download |
| Mapa | toque em cômodo | cena com hotspots e narrador | mundo futuro bloqueado de modo neutro, sem compra |
| Cena | tocar objeto/hotspot | inicia missão ou interação decorativa | hit-area alternativa em DOM |
| Missão | ouvir, replay, escolher; validar resposta | atomicamente evento + cursor + domínio; depois feedback | falha de gravação: retry, sem marcar concluído; erro pedagógico: pista |
| Pausa | toque Pause, background, troca de orientação | checkpoint já salvo por resposta; áudio para | se interrupção antes de commit, repetir item sem contar |
| Resultado | último item confirmado | completion + reward na mesma transação | retry idempotente; sem recompensa duplicada |
| Álbum | selecionar prêmio existente | decoração salva | estado vazio com convite sem pressão |
| Adulto | PIN | dashboard/ajustes | 5 erros: atraso local 30s; voltar; reset por recuperação documentada |
| Backup | exportar / importar após preview | troca transacional validada | versão inválida/corrompida: preservar dados; não importar código |
| Update | versão nova disponível | ativar só ao final de missão com aprovação adulta | falha: manter pack/cache anterior |
| Exclusão | confirmação dupla adulta | apagar dados e reiniciar onboarding | cancelar preserva tudo |

Estado da missão: idle → intro → active → evaluating → persisted → feedback → next/completed; paused sobre active, erro de storage sobre evaluating. IDs determinísticos de tentativa por run/item/ordinal; bloquear duplo toque durante persistência. Se reabrir após commit antes de feedback, renderizar próximo estado sem repetir recompensa. Sem sessão cronometrada em background; tempo ativo acumulado por intervalos monotônicos com checkpoint.

## Rotas propostas
`/` boot/home; `/play/` shell React+Phaser com estado de cena em domínio (não depender de URL dinâmica no export estático); `/collection/`; `/parents/` gate PIN; `/parents/settings/`, `/parents/backup/`. Navegação criança sempre com Home/Pause; botão voltar do browser preserva estado. Nenhuma rota infantil abre internet externa. Acesso direto a rota adulta exige gate em toda sessão, não só no menu. PIN expira ao sair, após 5 minutos inativo ou ocultar app; não é proteção contra acesso ao armazenamento pelo dono do dispositivo.

## CR-05 · cidade

A entrada principal abre a cidade. O capítulo apresenta a história e oferece pista falada ou ajuda escrita. A criança escolhe o objeto, caminho e som. O checkpoint local permite retomar. O editor guarda uma pista de cor para outra pessoa resolver. O palco permite tocar, inverter e desfazer notas.
