# 01 — PRD | Product Requirements Document
Status: proposta v0.1. Produto: Little English Adventure. Usuários: criança 7–8 anos (jogadora), responsável (configura e acompanha), mantenedor (agente/desenvolvedor). Problema: criar contato regular, afetivo e contextualizado com inglês, sem transformar o jogo em prova escolar. Objetivo: aprender vocabulário e frases por exploração, narrativa, áudio, repetição e recuperação ativa.

## Escopo
MVP: um mundo My Home, 5 cenas, 50 palavras-alvo, 20 missões, 5 mecânicas reutilizáveis, perfil local, avatar configurável sem foto, mapa, casa, álbum, recompensas, motor pedagógico determinístico, painel local, backup, PWA offline. Sessões de 15–20 min sugeridas, encerramento natural; retorno livre. Inglês inicial, suporte PT-BR gradual. Expansão: sete outros mundos, reforço escolar e sincronização opcional; conversação automatizada só após avaliação separada. Fora: multiplayer, anúncios, loja real, ranking, streak punitivo, feed, chat, microfone/câmera, geolocalização, conta infantil, LLM e publicação em App Store.

## Requisitos funcionais
| ID | Requisito | Aceite resumido | Prioridade |
|---|---|---|---|
| FR-001 | Instalar e abrir PWA no iPad; onboarding do adulto | ícone e modo standalone; adulto cria perfil local | MVP |
| FR-002 | Explorar mapa/cenas da casa com gata e avatar | cinco cenas acessíveis, hotspots e retorno | MVP |
| FR-003 | Selecionar e concluir missões com instrução falada em inglês | 20 missões versionadas, replay e feedback | MVP |
| FR-004 | Mecânicas ouvir/tocar, procurar, arrastar ou tocar, ordenar, história | cinco tipos jogáveis, alternativa sem arraste | MVP |
| FR-005 | Diagnóstico lúdico e dificuldade adaptativa | 10 itens opcionais; níveis alteram pistas, sem rótulo negativo | MVP |
| FR-006 | Áudio de palavra/frase, repetição e ajuda PT | replay ilimitado, controle de volume e texto; offline | MVP |
| FR-007 | Registrar respostas e programar revisão | algoritmo de specs/LEARNING-ENGINE.md, testes de datas | MVP |
| FR-008 | Recompensas e coleção | uma recompensa por missão; reaproveitar sem duplicação | MVP |
| FR-009 | Pausar e retomar no ponto salvo | fechamento no meio restaura missão e estado confirmado | MVP |
| FR-010 | Painel dos pais com PIN local | métricas calculadas de eventos, sem notas inventadas | MVP |
| FR-011 | Configurar som, pistas, duração sugerida e acessibilidade | configuração persistida; sair/pausar sempre possível | MVP |
| FR-012 | Exportar/restaurar backup e excluir perfil | validação integral, confirmação e sem perda em importação inválida | MVP |
| FR-013 | Baixar pacote de conteúdo e atualizar com segurança | indicador real de offline e versão; conservar progresso | MVP |
| FR-014 | Cadastrar vocabulário escolar e novos mundos | catálogo revisado, sem dados da escola | futuro |
| FR-015 | Sincronizar progresso entre dispositivos | opt-in adulto, RLS e conflitos definidos | futuro |
| FR-016 | Prática oral orientada e reconhecimento opcional | sem nota automática nem gravação no MVP; consentimento e POC futura | futuro |

## Regras de negócio
- BR-001: não penalizar erros/ausências; não há morte, fome por ausência, contagem regressiva coerciva ou perda de itens. Gata deve beber água (não ensinar leite como cuidado real).
- BR-002: cada sessão sugere revisão, descoberta, aventura e fechamento. Máximo sugerido 3–5 palavras novas; pausa após 15 min e encerramento proposto em 20; adulto pode ajustar. Sem autoplay infinito.
- BR-003: só resposta independente na primeira tentativa com pista mínima conta para domínio; respostas assistidas contam como prática; replay de áudio não penaliza.
- BR-004: progresso persistido atomicamente por resposta; reward idempotente por perfil+missão; repetir livremente sem farm de recompensas.
- BR-005: modo criança sem links, telemetria, permissões sensíveis ou entradas de texto livre. Nome/apelido opcional local; nenhum dado real em seed.
- BR-006: conteúdo novo requer revisão de inglês, adequação etária, direitos e testes de assets; catálogo versionado, IDs imutáveis.
- BR-007: sessões não avançam automaticamente em background; adulto pode ajustar nível sem apagar histórico.
- BR-008: PIN é barreira doméstica, não autenticação de segurança forte; qualquer restauração/exclusão requer confirmação adulta.
- BR-009: nenhuma atividade depende de tempo de reação, fala perfeita, leitura rápida ou reconhecimento de voz.

## Resultados esperados (hipóteses, não garantias)
Após 4 semanas de piloto, observar se a criança inicia e termina missões com autonomia crescente, se reconhece palavras novas em contextos distintos e se quer retornar sem pressão. Medir no painel palavras apresentadas, em prática, consolidadas por habilidade, revisões pendentes e tempo ativo; não inferir fluência. Critério técnico: todos os 20 roteiros publicados, zero bloqueador de segurança/dados, teste offline e restauração em iPad real. Critério pedagógico piloto: responsável revisa amostra de 10 itens em duas ocasiões e compara compreensão sem pistas; ajustar conteúdo sem cobrança por percentual.

## Restrições e dependências
PWA Safari, iPad real ainda desconhecido, licença/arte pendente, responsável revisa nível e conteúdo; orçamento inicialmente sem API paga recorrente. NFRs normativos no TRD. Decisões pendentes no readiness.

## CR-05 · Cidade debaixo do sofá

Entrada principal para cinco capítulos com pistas em inglês, escolha de caminho e som, palco musical e criação local de enigmas de cor. A aventura preserva escolhas entre visitas. Ajuda e repetição são livres. Critérios e limites em [CR-05](CR-05-AVENTURAS.md). Piloto e release seguem pendentes.
