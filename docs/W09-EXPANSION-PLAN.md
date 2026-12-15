# W09 — Plano de Expansão Opcional (`FR-014`, `FR-015`, `FR-016`)

- **Data:** `2026-12-15`
- **Janela:** `W09` (documental — sem implementação de código para `FR-014..FR-016` sem autorização expressa de CR)
- **Pré-requisito de execução:** conclusão do piloto físico `W08` com a criança nos iPads 9ª (`iPadOS 26.6.1`) e 10ª geração (`D02` + `T-IPAD01..03`).

---

## 1. Priorização recomendada pós-MVP

| Prioridade | Requisito | Escopo proposto | Custo | Risco principal |
|---|---|---|---|---|
| **1 (Alta)** | `FR-014` — Mundo 2 (*My Garden* / *My School*) + Reforço Escolar | Novo pacote `v2`/`v3` com 20 missões em jardim/escola + cadastro local de palavras da escola no Painel dos Pais (PIN) | `R$ 0` (local-first) | Direitos autorais de novos sprites e revisão pedagógica (`D03`/`D06`) |
| **2 (Média)** | `FR-016` — Prática oral opcional (*Repeat with Kitty*) | Reconhecimento local opcional via Web Speech / on-device no iPad para repetir palavras, **sem** nota punitiva e **sem** upload de áudio | `R$ 0` | Variabilidade do reconhecimento infantil em inglês (`en-US` vs sotaque) |
| **3 (Baixa)** | `FR-015` — Sync opcional multi-iPad (9ª ↔ 10ª gen) | Backup criptografado ou sync Supabase com Auth do responsável + RLS estrita por `owner_uid` | `R$ 0` (Free tier) | Superfície de privacidade infantil e manutenção de chaves/RLS |

---

## 2. Revisão de Privacidade, Segurança e Direitos

1. **Privacidade infantil (LGPD Art. 14 / COPPA-aligned):**
   - **Proibido** gravar, armazenar ou enviar voz, foto ou vídeo da criança para nuvem/servidores.
   - Em `FR-016` (prática oral), o áudio deve ser processado apenas localmente em memória volátil ou permanecer desativado se o Safari/iPadOS exigir rede para reconhecimento.
   - Em `FR-015` (sync opcional), **nenhum PII infantil** (nome completo, escola, idade exata, foto) pode ser enviado; sincronizar apenas `profileId` pseudônimo, progresso de maestria e lista de figurinhas sob RLS (`auth.uid() = owner_id`).
2. **Direitos autorais (`D03`):**
   - Manter personagem original (gatinha e exploradora autorais do projeto) enquanto não houver licença formal da Kodansha para *Chi's Sweet Home*.
3. **Orçamento (`NFR-009`):**
   - Permanecer em `R$ 0`: áudios `en-US` pré-gerados/locução local ou `speechSynthesis`, hospedagem Vercel Hobby, assets estáticos em `public/packs/`.

---

## 3. Novos testes planejados (para futura CR de implementação)

- **`T-W09-01` (`FR-014`):** Cadastro de 5 palavras escolares no Painel dos Pais gera revisão priorizada na fila `listDue` sem quebrar pacotes `v1`/`v2`.
- **`T-W09-02` (`FR-015`):** RLS bloqueia leitura/escrita cross-user (anon/outro `uid` recebe `0` linhas / `403`), e falha de rede cai graciosamente em IndexedDB local.
- **`T-W09-03` (`FR-016`):** Prática oral opcional permite pular livremente (`skip`) sem penalizar maestria ou bloquear missão; zero requisições de áudio externas.

---

## 4. Decisões pendentes para abrir implementação pós-`W09`
1. Resultado do piloto `W08` no iPad físico (`D02` — nível inicial real da criança).
2. Aprovação de **CR específica** escolhendo qual bloco iniciar primeiro (`FR-014` Mundo 2 + reforço escolar é o mais seguro e offline-first).
