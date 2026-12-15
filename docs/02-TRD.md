# 02 — TRD | Technical Requirements
Proposta v0.1. Arquitetura local-first, web app estático versionado, single-player. Sem backend de usuário no MVP. A hospedagem entrega somente código e conteúdo genérico; nenhum progresso enviado. Supabase planejado apenas para expansão aprovada.

## Arquitetura
```mermaid
flowchart TD
  A[iPad Home Screen / Safari] --> B[React UI + Phaser scene]
  B --> C[Game application services]
  C --> D[Learning engine pure TypeScript]
  C --> E[IndexedDB repository]
  C --> F[Audio adapter]
  B --> G[Service worker + cache versionado]
  G --> H[Static content on HTTPS host]
  E --> I[Backup local export/import]
```
Camadas: apresentação React (menus, botões acessíveis, painel), Phaser (cenário/animações/hotspots), aplicação (orquestra comandos), domínio (avaliação, progresso, regras), adapters (IDB, áudio, cache, relógio). Phaser não escreve direto no banco nem define regra pedagógica. React não mantém estado duplicado de progresso. Data contracts em 05.

## Stack e trade-offs
| Componente | Proposta | Motivo/alternativas |
|---|---|---|
| Shell | Next.js + React + TypeScript, export estático | familiar; Vite mais simples, alternativa se POC justificar; não usar SSR/API no MVP |
| Jogo | Phaser, versão estável compatível fixada em W01 | motor 2D e toque; DOM/SVG como alternativa para cenas simples, Unity/Godot export web mais pesados |
| UI | Tailwind CSS ou CSS tokens | manter DOM acessível; sem texto crítico só no canvas |
| Persistência | IndexedDB via wrapper fino | transações e offline; localStorage insuficiente para eventos |
| PWA | manifest + SW explícito, precache de versões | sem exigir App Store; nativo Swift se limitações no aparelho bloquearem |
| Áudio | arquivos MP3 pré-gerados e revisados, HTMLAudio/Web Audio conforme POC | previsível, offline; TTS em runtime e reconhecimento ficam fora |
| Hospedagem | Vercel estática HTTPS, projeto isolado | sem backend; host estático equivalente possível |
| Testes | Vitest, Playwright (WebKit + Chromium), axe e iPad manual | emulação não substitui aparelho |
| Dependências | Node LTS suportado e pnpm, lockfile | fixar versões exatas aprovadas em W01; não declarar latest sem validar |

## NFRs (metas a validar, não benchmarks medidos)
| ID | Atributo | Critério |
|---|---|---|
| NFR-001 | compatibilidade | PWA instalada no iPad alvo, retrato/paisagem, safe areas e toque; matriz registrada |
| NFR-002 | desempenho | cold start online p95 ≤5s em Wi-Fi doméstico após shell disponível no servidor, offline p95 ≤3s, 10 execuções por cenário (p95 empírico); resposta visual ≤150ms em 20 toques; alvo 30fps ou mais em cena típica |
| NFR-003 | offline | pacote MVP ≤60MB alvo; após baixar e validar, 20 missões sem rede e reinício; indicador somente após integridade |
| NFR-004 | durabilidade | zero perda de respostas confirmadas nos testes de interrupção/atualização; backup exportável; avisar que navegador pode remover dados |
| NFR-005 | privacidade | zero chamadas externas no gameplay, sem tracker, sem PII, sem microfone, sem segredos client; host pode ter logs operacionais, minimizar/revisar retenção |
| NFR-006 | acessibilidade | alvos ≥44x44 CSS px, contraste texto normal ≥4.5:1, foco visível, reduzir movimento, alternativas a gesto e áudio, VoiceOver nas rotas essenciais |
| NFR-007 | qualidade | build/lint/typecheck/unit/E2E; nenhum bloqueador de segurança, perda de dados ou fluxo principal |
| NFR-008 | atualização | versão atual permanece jogável até pacote novo íntegro; ativação entre missões após confirmação; rollback mantém dados |
| NFR-009 | custo/operação | nenhuma API paga por jogada; limite de gasto adulto antes de hospedar; sem serviço de usuário na fase inicial |

## Offline e ciclo de vida
Manifest id/start_url/scope estáveis, display standalone, ícones 192/512 e apple-touch-icon, HTTPS. SW serve shell exportado e assets por hash; navegação fallback ao shell, não cachear erros. Download do pack em cache staging, conferir tamanho/hash e referências, marcar ready em IDB só ao finalizar; se falhar conservar pack anterior. Não excluir cache ativo de sessão. Atualizações do SW não forçam reload durante missão. Após reinício validar cache e IDB; se faltar recurso, exibir estado incompleto, oferecer baixar quando online e recuperar backup. Solicitar persistent storage se suportado, nunca assumir garantia. Sem rede inicialmente exige pré-download. Backup fora da origem é recuperação contra eviction.

## Desempenho e acessibilidade
Logical canvas 1024×768 landscape com FIT; portrait reflow de controles e cena sem esticar. Limitar atlas/densidade, destruir scenes e listeners, pause em visibilitychange, no loop quando oculto. Preload de áudio essencial após gesto de usuário; mute e texto disponível. Não exigir fullscreen API. Testar perda de contexto WebGL e fallback; se não for viável, tela de recuperação com retorno seguro.

## Ambientes, operação e segurança
Local (fixtures), preview privado sem dados reais, produção familiar somente autorizada. CI: pnpm install --frozen-lockfile; lint; typecheck; test; build; test:e2e; validate:content (scripts a definir W01). CSP allowlist mesma origem, no eval quando viável; sanitize conteúdo, bloquear uploads executáveis, sem secrets no bundle. Sem cookies/identificadores analíticos; erros locais redigidos, diagnóstico exportável pelo adulto. Host logs e acesso revisados antes de publicar. Rollback de build: versão estática anterior + cache versionado, sem desfazer schema destrutivamente; backup pré-migração e migração aditiva. Não prometer restore automático se dados removidos pelo OS.

## Referências verificadas (14/12/2026)
- Apple: https://support.apple.com/en-ca/guide/ipad/ipad8f1f7a29/ipados — instalar web app via Safari.
- WebKit: https://webkit.org/blog/14403/updates-to-storage-policy/ — persistência e eviction não são garantidas.
- Phaser: https://phaser.io/oss/docs/phaser/concepts/scale-manager e https://phaser.io/oss/docs/phaser/concepts/input — escala e entrada; versão exata será validada na POC.

## CR-05 · extensão local

A rota estática `/adventure/` usa React, SVG e recursos locais. `src/domain/cityAdventure.ts` contém as transições puras. Sons do palco são sintetizados por Web Audio. O service worker precacheia HTML e referências de scripts e estilos das rotas. Validar instalação e navegação offline no build final.
