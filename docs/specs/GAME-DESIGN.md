# Game Design Document (GDD)
## Fantasia e experiência
A jogadora encontra uma gatinha curiosa e constrói vínculo por pequenas aventuras domésticas. A gata expressa emoções por animação e miado, sem falar como assistente livre. Narrador usa frases simples. O objetivo não é terminar rapidamente: explorar, ouvir, experimentar e descobrir. A gata está bem mesmo quando a criança não joga.

## Loop principal
Home → escolher aventura/revisão → explorar cômodo → escutar objetivo → ação significativa → feedback → próxima etapa → figurinha/decoração → voltar. Cada missão dura 1–3 min; 3–5 por sessão. Cada cena possui atividades decorativas não avaliadas para brincar sem obrigação. Nenhum prêmio aleatório, compra, timer competitivo ou streak.

## Cenários MVP
S01 Bedroom: acordar, brinquedos, roupa. S02 Living room: móveis, cores e ações. S03 Kitchen: alimentos, água, objetos. S04 Bathroom: higiene e objetos (sem imagens íntimas). S05 Garden: animais, natureza e ações. Cada cena tem quatro missões. História: manhã em casa, ajudar a gatinha, preparar lanche, cuidar de si e terminar no jardim. Disponibilizar todos os cômodos, sugerir ordem por dificuldade; retorno livre.

## Mecânicas
| ID | Nome | Regra | Fallback acessível |
|---|---|---|---|
| G01 | Listen & Tap | ouvir instrução e escolher dentre 2–4 objetos | labels + VoiceOver, repetição |
| G02 | Find It | encontrar hotspot na cena por descrição | lista de objetos selecionáveis |
| G03 | Help the Kitten | mover item para destino contextual | selecionar item e tocar destino |
| G04 | Put in Order | montar sequência de palavras/objetos (2–4) | toque sequencial + desfazer |
| G05 | Story Choice | micro-história em 2–4 quadros, escolher ação | leitura/narração e opção por botão |

## Progressão
Nível intro: duas escolhas e demonstração; basic: 3 escolhas, instrução curta; advanced: 3–4, frase e contexto diferente. Sem aumentar velocidade. Diagnóstico opcional usa 10 itens com palavras comuns e diferentes habilidades; 0–3 escolhas independentes → intro, 4–7 → basic, 8–10 → advanced (heurística de UX, não nível CEFR). Adulto pode alterar. Após erros consecutivos, reduzir opções, oferecer pista; não mostrar percentual à criança. Desbloqueio: uma figurinha por missão, album e decoração disponíveis no início, novos mundos futuros sem travar aprendizado. Nunca trocar prêmio por vantagem acadêmica.

## Missão exemplar M09 — Water for the kitten
Cozinha, gata junto a tigela; narrador “Give the kitten some water.” Opções water, milk, juice; aceitar água. Etapa 2 “Find the bowl.”; etapa 3 “Put the bowl on the table.” (target table, ação em destino). Primeira resposta errada: “Try again!” + replay; segunda: destacar pista; terceira: demonstrar, seguir sem pontuar domínio. Feedback: gata bebe água; reward sticker M09 ao terminar (mesmo com ajuda); prática assistida registrada. Se fechar após etapa 2, retomar etapa 3 sem duplicar registros.

## Critério de diversão (piloto)
Responsável observa 3 sessões sem induzir resposta; anota se inicia, entende gesto, pede replay, encontra saída e deseja jogar de novo. Registrar observações sem vídeo/voz/foto por padrão. Ajustar UI e narrativa antes de expandir currículo. Não usar retenção diária como métrica de pressão.
