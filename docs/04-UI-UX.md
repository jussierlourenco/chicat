# 04 — UI/UX Brief
Atmosfera: mangá infantil acolhedor, aventura cotidiana, gestos e expressões da gatinha; arte original provisória até aprovação de direitos. Não copiar páginas, logo ou personagem sem permissão adequada. Nome de produto neutro até decisão adulta. Aprovar storyboard e character sheet antes de produção de assets.

## Design tokens (proposta)
| Token | Valor | Uso |
|---|---|---|
| paper | #FFF8EE | fundo |
| ink | #3C3433 | texto principal |
| primary | #895447 | CTA com texto branco |
| sage | #D5E9D4 | área de natureza |
| sky | #D7EAF4 | painel e céu |
| peach | #F6D6C8 | destaque suave |
| gold | #EBC56D | estrelas, decoração |
| focus | #245B91 | outline |
Tipografia: fonte arredondada legível com licença (ex.: Nunito), fallback system-ui, embarcada offline; não depender de fonte remota. Títulos 28–36px, instrução 24–32px, corpo 18–22px, painel adulto 16px; ajuste de texto e reflow. Espaçamento 8/12/16/24/32px; raio 16–24px; alvos mínimos 44px, preferencial 56–72px; contraste verificado por combinação, não usar cor isoladamente.

## Telas e componentes
| Tela | Layout/comportamento |
|---|---|
| Onboarding adulto | cartão central, PT-BR, passo a passo, sem dados pessoais obrigatórios |
| Home | gatinha animada, grande Play/Continue, mapa, coleção, botão discreto Parents |
| Mapa | 5 cômodos ilustrados, nomes com áudio opcional, estados aberto/concluído sem cadeado coercivo |
| Cena | fundo ilustrado 4:3, hotspots grandes, HUD com voltar, replay, pausa; sem contadores ansiosos |
| Missão | uma instrução, 2–4 opções, áudio, botão de ajuda; ação por toque/arraste alternativo; texto e ícone |
| Feedback | animação curta e mensagem positiva; erro: “Try again” + pista, sem vermelho agressivo |
| Resultado | estrela/figurinha, palavras praticadas, voltar ou próxima missão manual |
| Coleção | álbum em páginas e casa decorável, itens ganhos; nenhuma moeda comprável |
| Dashboard | PT-BR, métricas com denominador, período e explicação; zero/sem dados distintos |
| Ajustes/backup | ações adultas claramente rotuladas e confirmação para destrutivas |

## Wireframes textuais
Paisagem 4:3: topo 12% [Home | nome da missão | ouvir | Pause]; área central 65% [cenário + gatinha + objeto]; base 23% [2–4 opções grandes / ajuda]. Retrato: topo, cena proporcional, instrução, opções em grade 2x2 e navegação fixa respeitando safe area. Home landscape: esquerda mapa e botões; direita mascote. Retrato: empilhado. Painel adulto: cards acima da lista de revisões; nenhum scroll horizontal.

## Estados e acessibilidade
Loading com texto e progresso real; erro de áudio permite texto/retry; offline ready/incompleto distinguíveis; botão disabled com explicação; feedback em live region moderada; VoiceOver com descrição de objetos; foco após mudança de tela; reduz movimento e desativa partículas; sem flashes; legendas; controle separado de música/voz/efeitos. Alternativa de selecionar e tocar destino ao drag. Não bloquear orientação. Usar pointer events, impedir dupla confirmação, não bloquear zoom fora do canvas. Pistas PT-BR acessíveis, não sempre traduzir a resposta antes de tentativa. A criança pode sair a qualquer momento.

## CR-05 · cenas

Cenas vetoriais com objetos selecionáveis por toque ou teclado e botões alternativos. A preferência de movimento reduzido desativa animações da cidade. A opção de som permite jogar com ajuda escrita.
