# 05 — Backend & Data Schema
MVP não possui banco remoto nem conta. Back-end lógico é um conjunto de serviços de aplicação local. Um perfil por instalação (UUID aleatório), adultos podem exportar/restaurar. PIN local não protege contra acesso físico às ferramentas do navegador; não é conta nem credencial remota. Nenhum dado real em repositório.

## Stores IndexedDB `little-english`, schemaVersion 1
Notação: UUID/string, int não negativo, instant UTC ISO, day calendário local YYYY-MM-DD, enum validado; PK e índices declarados. Todas as relações e constraints verificadas pelo repositório em transação (IDB não fornece FK). Valores inválidos são rejeitados antes de escrita.

| Store / PK | Campos adicionais | Índices e regras |
|---|---|---|
| profiles / id | nickname? (≤24 chars, opcional), avatarId, createdAt, level: intro/basic/advanced | único perfil MVP; nenhum nascimento/escola/foto |
| settings / profileId | voiceVolume, musicVolume, sfxVolume (0..1), reducedMotion bool, support: auto/pt/en, sessionMinutes 5..30, timezone IANA, pinHash, pinSalt, pinParams, updatedAt | FK profiles; PIN hash derivado PBKDF2 por Web Crypto, salt randômico, parâmetros medidos; não exportar PIN |
| packs / version | manifestHash, state: staging/ready/failed, cachedAt, byteSize, schemaVersion | só versão íntegra ready; catálogo estático não contém PII |
| sessions / id | profileId, startedAt, lastActiveAt, activeMs, endedAt?, state: active/paused/ended | [profileId, startedAt]; duração exclui background |
| runs / id | profileId, missionId, packVersion, sessionId, stepIndex, nextAttemptOrdinal, status, seed, updatedAt | [profileId,status], [profileId,missionId]; único run ativo por perfil, enforced by service |
| attempts / id | profileId, runId, sessionId, itemId, wordId, skill, selectedOptionId, correct, assistance: none/hint/reveal, firstAttempt, occurredAt, localDay, activeMs, engineVersion | [profileId,wordId,skill], [profileId,localDay]; id = runId:itemId:ordinal; immutable |
| mastery / [profileId,wordId,skill] | stage 0..5, dueDay, independentSuccessCount, lastEvidenceDay?, lastContextId?, lastAttemptAt, state: presented/practicing/consolidated | [profileId,dueDay], skill: listening/reading/recall; no speaking score |
| completions / [profileId,missionId] | completedAt, firstRunId, packVersion | mission IDs stable; first completion only |
| rewards / [profileId,rewardId] | sourceMissionId, earnedAt, equipped bool | rewardId per mission; unique, no currency |
| metadata / key | value typed (activePack, schemaVersion, engineVersion, lastBackupAt) | no arbitrary executable data |

Catálogo imutável JSON: `pack {version, schemaVersion, engineVersion, worlds[], scenes[], words[], missions[], assets[]}`; word {id, lemma, glossPt, enAudioId, imageId, tags}; mission {id, sceneId, mechanic, rewardId, steps[]}; step {id, instructionEn, instructionPt?, instructionAudioId, targetWordId, skill, options[{id, labelEn, assetId}], correctOptionIds[], contextId, hintEn?, hintPt?, ordered: bool}. Para ordenar, comparar sequência inteira; para histórias, etapas independentes; cada step um alvo lexical, outros termos contexto. `assets` contém id, path relativo, sha256, bytes, mime, provenanceId; validar ausência de referências órfãs, IDs duplicados e respostas impossíveis. Nunca renumerar IDs após liberar. `correctOptionIds` inclui sequência quando ordered.

## Contratos de aplicação (TypeScript, sem código nesta fase)
- `startRun(profileId, missionId, packVersion) -> Run | DomainError`: checar pack, perfil e run ativo; retomar se existir; seed fixado.
- `submitAttempt(runId, itemId, ordinal, optionIds, assistance, elapsedMs) -> AttemptResult | StorageError`: transação de attempts/mastery/runs/sessions/completions/rewards; rejeitar step antigo ou IDs desconhecidos; mesmos ID+payload retorna resultado armazenado ou reconstruído deterministicamente; ID com payload diferente retorna CONFLICT. Feedback só após commit. Atualizar domínio apenas em tentativa elegível (ver motor). Última etapa confirmada cria completion+reward atomicamente.
- `listDue(profileId, localDay, maxItems) -> ReviewItem[]`: ordem determinística; não grava estado. Revisões geram run de missão review com ID de catálogo estável por template e sem prêmio adicional; item possui contextId e target; gerado de dados conhecidos.
- `getDashboard(profileId, period) -> metrics`: contar distinct words; habilidade por word×skill; tempo soma sessions.activeMs, sem somar tentativas novamente; não inferir speaking.
- `exportBackup() -> JSON envelope`: version, exportedAt, checksum SHA-256 de JSON canônico, dados validados; excluir PIN/hash/salt, logs e assets; salvar pelo adulto via share/download; checksum detecta corrupção, não autenticidade.
- `importBackup(file, confirm)`: max 10 MB inicial, parse estrito, validar schema/relacionamentos/enum/limites/hash e versão; mostrar preview; preservar PIN do dispositivo ou criar novo PIN no onboarding; backup prévio e substituir somente após uma transação IDB bem-sucedida; arquivo inválido não muda nada.
- `deleteProfile(confirm)`: confirmação adulta dupla, transação limpa stores do perfil; manter pack genérico opcionalmente; orientar apagar backups externos manualmente.

## Lifecycle, migração e auditoria
IDB upgrades versionados e aditivos, fixtures v1→v2, export antes da migração arriscada, testar abort e recuperação. Não executar downgrade de schema destrutivo; build anterior deve entender schema ou mostrar tela de recuperação/export. Histórico de tentativas fica local até exclusão pelo responsável; retenção padrão até fim do uso, revisão anual sugerida; sem coleta remota. Eventos locais são a trilha de auditoria pedagógica. Sem fila/cron externos; devido calculado ao abrir, sem push.

## Expansão futura (não implementar)
Supabase Auth exclusivamente responsável + PostgreSQL: `guardians(id uuid PK references auth.users)`, `learner_profiles(id uuid PK, guardian_id uuid FK, alias, created_at)`, `attempts(id text PK, learner_id FK, payload jsonb, occurred_at)`, `completions(learner_id,mission_id PK composto)`, `rewards(learner_id,reward_id PK composto)`, `sync_devices(id uuid PK, learner_id FK, last_seen_at)`. Índices guardian_id, learner_id+occurred_at. RLS em todas tabelas: ownership via guardian_id = auth.uid(), policies SELECT/INSERT/UPDATE/DELETE explicitamente testadas; service role nunca no cliente. Event log imutável; sync por UUID idempotente, merge por conjunto de eventos, recálculo de domínio por ordem (occurred_at,id), conflitos de config por versão com confirmação. Exclusão conta remove dados associados por fluxo verificado. Contratos finais, migrations, retenção, backup, restore e DPIA/avaliação de privacidade exigem novo ADR/CR e aprovação; não provisionar agora.

## CR-05 · dados locais

A chave `cityAdventure` em metadata guarda JSON versionado com capítulo, etapa, escolhas, pista criada e notas. A leitura valida os campos conhecidos. A chave acompanha o backup e é removida na exclusão do perfil. Tentativas da cidade, jardim e revisão usam runs concluídos de prática, attempts e mastery. O checkpoint da tentativa da cidade é gravado na mesma transação. Nenhuma gravação remota foi adicionada.
