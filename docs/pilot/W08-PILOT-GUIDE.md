# Guia de Piloto Familiar no iPad — Janela `W08`
- Baseline exato do app: branch `main`, commit código/testes `27b6ffe7495a4bedab079eb8a850bd29e2dbcc5b` (`EV-W07-001`)
- Aparelhos registrados (`D01`):
  - **iPad do responsável**: iPad **9ª geração**, iPadOS **`26.6.1`**
  - **iPad da criança**: iPad **10ª geração**, iPadOS `[preencher após checar em Ajustes → Geral → Sobre]`
- Política do piloto (`D03`, `D04`, `D05`, `D06`): local-first em IndexedDB sem conta, custo `R$ 0`, zero gravação de áudio/foto da criança, zero analytics/trackers, uso autorizado de mascote e áudios sintéticos provisórios durante o piloto.

---

## Parte A — Publicação privada em HTTPS a custo `R$ 0` (`D05`)

> **Por que HTTPS é obrigatório no iPad?**
> O app usa `navigator.serviceWorker` (modo avião / offline) e `crypto.subtle` (hash do PIN adulto em `pinCrypto.ts`, verificação SHA-256 dos packs em `packCache.ts` e checksum de backup em `backup.ts`). No Safari do iPadOS, essas APIs **não funcionam em `http://<IP-local>`**; elas exigem HTTPS.
> Além disso, [next.config.ts](../../next.config.ts) usa rotas absolutas na raiz (`/sw.js`, `/packs/v1/...`, `/icons/...`) sem `basePath`, então escolha um host na raiz (`/`), **não** GitHub Pages em `/chicat/`.

### Opção 1 (Recomendada): Vercel Hobby (`R$ 0`, HTTPS + Vercel Authentication privado)
1. Acesse [vercel.com](https://vercel.com) com sua conta GitHub (`jussierlourenco`) no plano **Hobby (R$ 0)**.
2. Clique em **Add New → Project** e importe `jussierlourenco/chicat`.
3. Confirme as configurações de build:
   - **Framework Preset**: `Next.js` (ou `Other` se preferir apenas servir `out/`)
   - **Install Command**: `corepack enable && pnpm install --frozen-lockfile`
   - **Build Command**: `pnpm build`
   - **Output Directory**: `out`
   - **Variáveis de ambiente**: nenhuma necessária (zero secrets).
4. Em **Settings → Deployment Protection**: ative **Vercel Authentication** (Standard Protection / All Deployments) para manter o acesso privado apenas a quem estiver autenticado com sua conta, mantendo **R$ 0**. *(Lembrete: para baixar pacotes em modo avião no Safari standalone, teste se o Safari do iPad mantém a sessão da tela inicial ou use Preview/Bypass Token ou Opção 2).*

### Opção 2: Cloudflare Pages (`R$ 0`, HTTPS + Cloudflare Access por e-mail)
1. No painel Cloudflare → **Workers & Pages → Create → Pages → Connect to Git**, selecione `jussierlourenco/chicat`.
2. Configurações:
   - **Build command**: `corepack enable && pnpm install --frozen-lockfile && pnpm build`
   - **Build output directory**: `out`
   - **Web Analytics**: manter **desligado** (`BR-005` / zero trackers).
3. Opcionalmente ative **Cloudflare Zero Trust → Access** (plano Free até 50 usuários) exigindo código por e-mail do responsável apenas no primeiro acesso.

---

## Parte B — Checklist presencial nos 2 iPads (`T-IPAD01..03`, `T-OFF01`, `T-DATA02`, `T-GAME01`)

Execute os passos abaixo primeiro no **iPad 9ª geração (`iPadOS 26.6.1`)** e depois no **iPad 10ª geração** da criança, anotando apenas `PASS`/`FAIL` e medidas sintéticas (sem fotos, gravações ou dados pessoais):

| Passo | Teste | Procedimento exato no iPad | iPad 9ª gen (`26.6.1`) | iPad 10ª gen (`iPadOS ___`) |
|---|---|---|---|---|
| 1 | `T-IPAD01` | Abrir URL HTTPS no Safari → Compartilhar → **Adicionar à Tela de Início** → abrir pelo ícone (modo standalone, sem barra de endereço). Girar retrato ↔ paisagem e conferir safe area. | `[ ] PASS / [ ] FAIL` | `[ ] PASS / [ ] FAIL` |
| 2 | `FR-001` / `FR-013` | Criar perfil com apelido fictício (ex.: `Gatinha`) + PIN adulto de 4 dígitos. Marcar checkbox Wi-Fi e baixar pacote `v1` até ver **`Offline Ready (v1)`**. | `[ ] PASS / [ ] FAIL` | `[ ] PASS / [ ] FAIL` |
| 3 | `T-IPAD03` | Abrir `Jogar` (`/play/`), tocar **Ouvir instrução** (conferir som audível no alto-falante), testar **Silenciar / Ativar som** e voltar à tela inicial do iPad e ao app (sem áudio duplicado). | `[ ] PASS / [ ] FAIL` | `[ ] PASS / [ ] FAIL` |
| 4 | `T-GAME01` | Concluir a missão `M09` (ou outras) e conferir a figurinha única em **Álbum** (`/collection/`). | `[ ] PASS / [ ] FAIL` | `[ ] PASS / [ ] FAIL` |
| 5 | `T-OFF01` | Ligar **Modo Avião** (Wi-Fi e dados desligados), fechar o app completamente no seletor de apps, reabrir pelo ícone da Tela de Início e concluir ao menos 1 missão offline. Desligar Modo Avião depois. | `[ ] PASS / [ ] FAIL` | `[ ] PASS / [ ] FAIL` |
| 6 | `T-DATA02` | Entrar em **Pais** (`/parents/`) com PIN → **Backup** (`/parents/backup/`), exportar o arquivo JSON (`T-DATA02`), testar cancelamento da exclusão e (em aparelho de teste / antes do uso real) confirmar restauração a partir do JSON exportado. | `[ ] PASS / [ ] FAIL` | `[ ] PASS / [ ] FAIL` |
| 7 | `T-UI01` | Conferir leitura, conforto tátil e comportamento rápido com **VoiceOver** ou texto ampliado do iPadOS. | `[ ] PASS / [ ] FAIL` | `[ ] PASS / [ ] FAIL` |

---

## Parte C — Observação de 3 sessões lúdicas (`D02` / `W08`) — SEM gravações e SEM PII

Sugestão: sessões curtas (10–20 min), sem cronômetro ou cobrança. Observe em silêncio e anote apenas comportamento de uso (não escreva nome completo, voz ou foto):

- **Sessão 1 (Descoberta e `D02` nível inicial)** — Data: `____-__-__` | Duração aproximada: `___ min`
  - Nível testado (`intro` / `basic` / `advanced`): `______` | Usou Diagnóstico Lúdico? `( ) Sim ( ) Não`
  - Entendeu as instruções em inglês só ouvindo / com Ajuda PT? Notas de frustração ou facilidade: `________________________`
- **Sessão 2 (Mecânicas `G01..G05` e áudio)** — Data: `____-__-__` | Duração aproximada: `___ min`
  - Cômodos/missões jogados: `___________` | Dificuldade em alguma mecânica (ex.: blocos `G04`, toque)? `________________________`
- **Sessão 3 (Retomada, Álbum e Painel Adulto)** — Data: `____-__-__` | Duração aproximada: `___ min`
  - Voltou espontaneamente ao Álbum / Cantinho decorável? `___` | Painel `/parents/` mostrou tempo e palavras de forma clara? `___`

### Critério de avaliação após 4 semanas (sem afirmar eficácia prévia)
Ao fim de **4 semanas de uso natural**:
1. Conferir no `/parents/` (com PIN) o total de palavras apresentadas (`X/50`), consolidadas em Ouvir+Lembrar, leitura à parte e tempo ativo acumulado.
2. Exportar backup JSON atualizado em `/parents/backup/` antes de qualquer atualização.
3. Decidir explicitamente com base na observação real: **(a)** manter como está no iPad, **(b)** abrir ajuste pontual / substituição de arte e locução finais (`D03`/`D06`), ou **(c)** abrir **CR formal para `W09`** (expansão/nuvem opcional, somente mediante novo escopo aprovado).
