# ChiCat | A cidade debaixo do sofá

Proposta CR-05 · 15/12/2026 · decisão do responsável pendente · planejamento documental. Motivação trazida pela família — o jogo parece simples e falta um objetivo. Nenhuma mudança no aplicativo foi autorizada.

**E se, debaixo do sofá, existisse uma cidade inteira feita das coisas que somem dentro de casa?** Uma meia vira um trem. Uma xícara vira um barco. Uma colher toca o sino da estação. A gatinha cabe nos túneis e a criança enxerga o mapa inteiro. Separadas, nenhuma tem todas as pistas. Juntas, elas descobrem para onde foram os objetos e decidem o que construir com eles.

O objetivo da primeira temporada é reunir a banda da cidade para o primeiro show no jardim. Cada bairro recupera um som. A criança escolhe os instrumentos, a ordem de entrada e a iluminação. Pode reger quantas versões quiser e criar enigmas para outra pessoa resolver no mesmo iPad. Nada expira.

**Decisão de produto.** Comparar três caminhos antes de gastar com mais cenários.

| Caminho | O que a criança decide | Onde o interesse pode acabar | Escolha |
|---|---|---|---|
| Mais missões e figurinhas | Ordem das atividades | Ao descobrir o padrão dos botões | Manter como conteúdo opcional |
| Casa de bonecas livre | O que inventar com objetos | Pode ignorar completamente o inglês | Preservar como modo livre |
| Mistério cooperativo + teatro de objetos | Que pista seguir, que solução testar e que desafio criar | Se uma única rota for aceita, volta a parecer prova | Testar primeiro em uma única sala |

## O que vale preservar e o que atrapalha

O código em 05746fa já inclui 20 missões em cinco ambientes, 10 atividades adicionais no jardim, álbum, decoração, roupas, revisão e reforço escolar. O plano W09 e o README descrevem etapas anteriores. A matriz e a CR-04 documentam avanços posteriores. A versão instalada nos iPads ainda precisa de conferência.

| Observação verificável | Consequência possível | Decisão proposta |
|---|---|---|
| A opção certa vem primeiro nas 54 etapas de escolha da casa, nas 10 do jardim e nos 50 modelos de revisão. Seis etapas de ordenação ficam fora dessa contagem. | É possível acertar por posição. O histórico por si só não demonstra compreensão. | Variar posições entre desafios, manter a ordem ao repetir áudio ou retomar a mesma tentativa. Preservar o histórico e conferir o desempenho em contextos novos. |
| Em HouseScene, cama, livro e travesseiro compartilham o identificador table. M01 associa pillow a water-bowl. | O toque coerente pode falhar e outro objeto pode valer como acerto. | Dar identidade própria a cada objeto. Testar alvo e alternativas na cena e por botão. |
| Na tela de revisão o manipulador muda mensagem e índice sem registrar a tentativa no motor. No jardim, o acerto chama completeGardenMission. | Concluir uma atividade e demonstrar domínio são eventos diferentes. | Registrar prática elegível pelo mesmo motor. Separar conclusão, exposição, ajuda e acerto independente. |
| O jardim mostra a tradução junto com o pedido e revela o alvo após erro. A revisão exibe o identificador do contexto. | A interface pode entregar a solução e expõe termos técnicos. | Narrar o pedido, oferecer texto acessível e ajuda PT sempre disponível. Ocultar identificadores. Marcar ajuda que entrega a solução. |

Evidência local em [EV-CR05-001](evidence/EV-CR05-001.md). São riscos do desenho atual. Não há evidência de que a criança tenha usado os atalhos.

## O que aproveitar do mercado

As páginas oficiais descrevem funções. Não demonstram qual produto ensina mais. As adaptações abaixo são hipóteses para o ChiCat.

| Referência consultada em 15/12/2026 | Prática observada | Adaptação original |
|---|---|---|
| [Toca Boca World](https://www.tocaboca.com/toca-boca-world) | Criar histórias e personalizar ambientes | Cada objeto ganho permite uma brincadeira. A criança pode rearrumar a estação e encenar outra história. |
| [Teach Your Monster – Reading for Fun](https://help.teachyourmonster.org/en/articles/6003963-step-into-reading-for-fun) | Desafios na vila rendem livros para uma estante virtual | Cada capítulo vira uma página ilustrada que pode ser ouvida e reencenada com as escolhas feitas. |
| [Minecraft – Adventures in English, Cambridge](https://www.cambridgeenglish.org/learning-english/games-social/adventures-in-english/) | Usar vocabulário para resolver problemas no mundo | Uma pista falada distingue duas caixas plausíveis. A ação muda a cena. |
| [Khan Academy Kids](https://khankids.zendesk.com/hc/en-us/articles/4403657703821-Find-books-and-lessons-in-the-Khan-Kids-Library) | Biblioteca acessível pela tela inicial | Oferecer “Continuar a aventura” e “Brincar livremente” desde o início. |
| [Guia de pesquisa do Institute of Education Sciences](https://ies.ed.gov/ncee/wwc/Docs/PracticeGuide/20072004.pdf) | Distribuir a prática e recuperar conhecimentos da memória | Reencontrar palavras em outros dias e situações. Os intervalos específicos são os do motor do projeto. |
| [Scribblenauts Unlimited, Nintendo](https://www.nintendo.com/en-gb/News/2013/December/In-shops-and-on-Nintendo-eShop-now-Scribblenauts-Unlimited-840747.html) | Criar objetos para resolver problemas | Usar cartões ilustrados para experimentar usos inesperados de objetos conhecidos. |
| [Osmo Coding Awbie](https://assets.playosmo.com/static/downloads/GettingStartedWithOsmoCodingAwbie.pdf) | Blocos que comandam o personagem | A gatinha encena a frase montada e a criança pode editar e repetir. |
| [Thinkrolls Play & Code](https://apps.apple.com/us/iphone/story/id1549806433?l=pt-BR) | Construir os próprios quebra-cabeças | Inverter papéis e deixar a criança esconder a pista. |
| [British Council, information gap](https://www.teachingenglish.org.uk/professional-development/teachers/teaching-knowledge-database/d-h/what-information-gap-activity?page=1) | Participantes precisam de informação que o outro possui | A gatinha investiga onde a criança não enxerga. O narrador transmite a descoberta em inglês. |

## O primeiro caso jogável em papel • Quem roubou o barulho?

**Primeiros 30 segundos.** A gatinha bate uma colher numa xícara. “Tlim!” Uma patinha de papel surge debaixo do sofá e puxa a colher. A gata bate no ar. Silêncio. Olha para a criança e espia por baixo do sofá. Um segundo toque revela uma estação minúscula e um trem cheio de passageiros esperando o sino. A maquinista é uma ratinha de papel. Ela pegou a colher emprestada e agora não consegue alcançá-la. A criança tem de descobrir como fazer o trem partir. A introdução pode ser pulada ou revista.

**O mapa cabe numa tela.** À esquerda, duas caixas de correio fechadas, vermelha e azul. No centro, um vão com um livro, uma caixa vazia e uma bola. À direita, a estação com um gancho, uma xícara e uma lata. Acima, a gatinha pode espiar as caixas. O sino desenhado no bilhete mostra o objetivo. Um único ícone de orelha repete a pista. Sem lista de missões sobre a cena.

| Momento | Ação de quem joga | Consequência que ensina |
|---|---|---|
| Investigar | A gata espia por trás. O narrador diz “It’s in the blue box.” A criança abre a caixa escolhida. | Na vermelha há um passarinho de papel que imita a gata. “Red box!” Na azul, a colher. Nenhuma pisca antes da escolha. |
| Experimentar | A colher está do outro lado do vão. Tocar no livro ou na caixa mostra uma prévia. Combinar figura e som em “Open the book” ou “Push the box”. | O livro aberto faz uma ponte. A caixa desliza e vira um degrau. A bola cai, volta por um tubo e acerta de leve o chapéu da maquinista. Dá para desfazer, tentar e rir. |
| Dirigir | Escolher entre “Tap the cup” e “Tap the can”, com ícones narrados. | A xícara faz “tlim”, a lata faz “tum”. Ambas põem o trem em movimento. O som escolhido entra na música da cidade. |
| Descobrir um segredo | Colocar a bola no tubo de novo após a partida. | A bola reaparece como o nariz de um passageiro de papel. A descoberta é livre e não vale nota. |
| Criar | A criança esconde a colher, escolhe uma pista por cartões e entrega o iPad a um adulto ou pede que a gata execute. | Se a pista aponta para outra caixa, a gata segue literalmente o pedido e volta com o objeto inesperado. A criança pode editar a frase ou aceitar o final engraçado. |

**O que permanece.** O trem passa a circular sob o sofá. Tocar na estação toca o som escolhido. A criança pode trocar instrumento, reorganizar três batidas e assistir a uma apresentação de 10 segundos. Uma passagem com uma folha desenhada sugere o porto do jardim. Pode guardar o jogo com o caso resolvido. Não há contagem regressiva.

### Teste sem escrever código

Usar duas caixas ou copos coloridos, um livro, uma colher e um brinquedo. O adulto faz a voz do narrador. Fazer a primeira apresentação com cores conhecidas ou modelar o significado antes de começar.

1. Esconder a colher sem que a criança veja. Dar só a pista “It’s in the blue box.” Esperar a iniciativa. Se necessário, repetir, contrastar as cores e finalmente mostrar. Não pedir tradução.
2. Perguntar “Como a gatinha pode atravessar?” Aceitar uma solução inventada e encená-la. Narrar a ação em inglês. Observar se a criança tenta outra solução mesmo depois de conseguir.
3. Inverter os papéis. O adulto fecha os olhos e a criança esconde a colher. Oferecer cartões de cores e dizer as frases correspondentes. Seguir a pista escolhida mesmo que leve ao lugar errado. Fala opcional.
4. Em outro dia, trocar o lugar das caixas e esconder uma bola. Depois usar duas xícaras coloridas. Distinguir reconhecimento da cor e reconhecimento do recipiente. Se ela inventar uma quarta rodada, observar qual parte escolheu repetir.

Se a graça estiver em enganar o adulto, priorizar o criador de enigmas. Se estiver em produzir sons, priorizar a banda. Se preferir cuidar da gata e decorar, levar a oficina de objetos à casa. A primeira rodada deve descobrir qual brincadeira merece virar produto.

### Como sustentar o interesse depois da novidade

| Escala | Pergunta da criança | Resposta do jogo |
|---|---|---|
| Segundos | O que acontece se eu tocar aqui? | Objetos reagem com física simples, expressão, som e possibilidade de desfazer. |
| Minutos | Como faço o trem andar? | Uma pista necessária, duas soluções e um final que muda. |
| Próxima visita | E se eu fizer de outro jeito? | Trocar papel, objeto, posição e instrumento. Assistir à versão da gatinha. |
| Temporada | Como vai ficar o meu show? | Cada bairro adiciona uma camada musical que pode ser ligada, silenciada ou reordenada. |
| Depois do show | Consigo inventar um mistério para alguém? | Editor local com objetos e pistas narradas. Sem publicação, texto livre ou conta. |

### Progressão que muda a maneira de pensar

- **Descobrir.** Tocar, ouvir e comparar. Se box já for familiar, trabalhar red e blue. Se tudo for novo, começar com box, red e blue. Falas incidentais podem ser demonstradas sem avaliação.
- **Distinguir.** Duas caixas idênticas exceto pela cor isolam o alvo auditivo. Trocar o lado entre casos. Oferecer rótulos e padrões acessíveis vinculados às cores. Quando a pista for visualmente inacessível, usar tamanhos ou formas equivalentes.
- **Combinar.** Só depois de familiaridade, oferecer uma caixa azul, uma vermelha e uma xícara azul. “Blue box” passa a exigir dois atributos. Erro ambíguo não rebaixa automaticamente duas palavras.
- **Transferir.** Em outro dia, “Find the blue cup” no porto. Para avaliar blue, usar duas xícaras. Para avaliar cup, usar xícara e caixa da mesma cor. Mesma habilidade, contexto diferente.
- **Criar.** Montar uma pista por áudio e figuras, prever o que vai acontecer e dirigir a cena. Registrar como prática guiada. Não inferir produção oral nem fluência.

Replay ilimitado. Após erro, repetir o contraste, depois reduzir opções e oferecer demonstração. Ajuda em português sempre acessível. Separar exploração de tentativa confirmada. Respostas assistidas, escolhas criativas e falhas de gesto não contam como domínio. Respeitar o motor vigente, até oito revisões e no máximo três a cinco alvos novos por sessão. Inserir uma revisão compatível em uma pista, sem forçar fila de exercícios. Se não houver palavra adequada, seguir a história.

## Temporada • A orquestra das coisas perdidas

| Bairro | Brincadeira dominante | Inglês de exemplo | O que a criança leva para o show |
|---|---|---|---|
| Estação sob o sofá | Investigar e construir passagem | red, blue, box | Batida de xícara ou lata |
| Porto da pia | Experimentar o que flutua e transportar um passageiro | cup, water, small | Som de gotas |
| Floresta de meias | Reconstruir um caminho por sons atrás das folhas | bird, tree, yellow | Assobio de pássaro |
| Cinema do quarto | Projetar sombras, alterar tamanho e encenar finais | big, small, lamp | Luz e silhuetas |
| Palco do jardim | Reger, pausar, mudar ordem e inventar uma apresentação | jump, run, open | Espetáculo autoral reproduzível |

O show pode começar com um instrumento. Sem bloquear cômodos. No modo livre, a criança cria uma história mesmo sem aceitar o caso. Sem punição por ausência, sorteios ou autoplay infinito.

## Como produzir variedade com uma equipe pequena

Planejar peças reutilizáveis com regras escritas à mão. Cada caso declara objetivo, informação oculta, palavra avaliada, pré-requisitos, objetos possíveis, reações, soluções válidas, efeito permanente e alternativa acessível. No piloto, duas cores × dois objetos escondidos × dois lados geram oito configurações da pista, **uma única brincadeira**. Para variar a experiência, inverter quem cria a pista e mudar o problema físico. Não vender permutações como fases novas.

Limitar o primeiro protótipo digital a um recorte da sala, duas caixas, uma colher, livro, caixa móvel, dois sons, trem em camadas e três reações da gatinha. Bola, segredo e editor completo podem esperar. Animar olhar antes do salto, patas apoiadas ao empurrar, giro da capa do livro e balanço dos vagões na partida. Em movimento reduzido, substituir deslocamentos por poses e estados finais legíveis. Nenhuma troca de motor ou de identidade visual. Validar direitos e revisar falas novas como push, tap e can antes de produzir áudio.

## Ordem de entrega após autorização

| Lote | Trabalho e impacto | Critério para passar |
|---|---|---|
| P0 · confiabilidade, esforço médio | FR-003/004/005/007/014. Auditar alternativas, gestos e persistência, incluindo revisão e jardim. Cobrir a ordem das opções por execução com semente estável. | Em baterias com sementes fixas todas as posições recebem o alvo. Clicar sempre no primeiro botão não conclui tudo. Cada objeto aceita apenas a ação correta. Revisão sobrevive ao reinício e não duplica tentativa. |
| P1 · uma aventura, esforço alto | FR-002/003/004/006/008/009. Criar storyboard, a estação, duas rotas, três poses da gata, dois instrumentos e falas revisadas. Usar a sala existente. | Criança pode concluir por toque, com ajuda ou sem som. Ambos os finais funcionam. Retomar após cada etapa preserva a estação e uma única recompensa. |
| P2 · retorno, esforço médio | FR-007/008/010/012/013. Criar inversão de papéis, cena curta no porto, revisão contextual e resumo para adulto. | Mesma palavra em dois contextos reais. Painel separa ajuda e independência. Exportar e restaurar preserva escolhas. |
| P3 · expansão, esforço alto | Só após avaliar P1–P2. Completar capítulos 2–5, aproveitando o porto. | Cada capítulo oferece uma ação diferente e uma mudança persistente. Revisar vocabulário e testar individualmente antes do seguinte. |

O custo previsto é principalmente tempo de roteiro, ilustração, animação e testes. Manter a identidade original, Next/React/Phaser, IndexedDB e PWA sem nova API paga. Alternativa de menor esforço para validar o conceito antes da arte final — encenar a abertura e os dois desfechos em cartões de papel.

### Como validar com a família

Primeiro concluir a observação W08 no jogo atual com o [guia do piloto](pilot/W08-PILOT-GUIDE.md). Depois de uma eventual implementação, comparar três sessões voluntárias em dias distintos. Sugerir 1–3 minutos por tarefa, com pausa em 15 minutos e encerramento em 20, ajustáveis. A criança pode encerrar antes. Sem câmera, microfone, dados identificáveis ou telemetria.

1. **Autonomia.** Observar em silêncio e perguntar “O que você está tentando fazer?” Aceitar apontar ou demonstrar. Se precisar de explicação, revisar a abertura.
2. **Autoria.** Ao voltar, observar se procura a estação, muda uma escolha ou inventa uma brincadeira. Se apenas avança botões, dar uma função nova ao objeto antes de criar mais prêmios.
3. **Transferência.** Em outra cena, mudar posições e solicitar uma palavra conhecida. Distinguir acerto espontâneo, após replay, após pista e por demonstração. Replay sozinho não penaliza. Se falhar, simplificar a frase e conferir áudio e imagem.

**Decisão sugerida.** Expandir se em pelo menos duas das três sessões a criança identificar o objetivo sem instrução adulta, se houver ao menos uma retomada ou exploração espontânea e se reconhecer dois dos três alvos sem pista em contexto diferente. Critérios exploratórios de produto para esta família, sem inferir domínio. Se não houver oportunidade de retorno, resultado inconclusivo. Em quatro semanas, conferir uma amostra de dez itens em duas ocasiões conforme PRD. Não usar tempo de tela como medida de sucesso.

### Compatibilidade e reversão

Preservar IDs antigos e histórico. Separar escolhas de cenário das tentativas pedagógicas. Versionar capítulo, etapa, variante e final localmente. Validar backup antigo e novo com dados sintéticos. Confirmar gravação antes de mostrar a recompensa. Prever desligamento da aventura com retorno ao mapa anterior, mantendo dados e pacote compatível. Nenhuma exclusão ou migração destrutiva.

Testar em Vitest e Playwright WebKit/Chromium e nos iPads 9 e 10 em retrato e paisagem, com modo avião, interrupção, toque duplo, áudio indisponível, movimento reduzido, VoiceOver e alvos de pelo menos 44 px. Conferir abertura offline p95 até 3 s, resposta visual até 150 ms e pacote até 60 MB. Bloquear avanço se houver perda de progresso, pedido de permissão, tráfego externo ou barreira para sair. Aprovar cada lote separadamente. A primeira decisão é P0. Novos mundos, sincronização, IA e voz captada ficam fora desta proposta.

## Resultado da implementação local

A autorização de implementação foi recebida em 15/12/2026. A entrada principal abre a cidade com cinco capítulos, alternativas de rota, escolha de som, checkpoint, enigma de cores e palco musical. O código utiliza SVG e os recursos existentes. A implementação do editor cobre pistas de cor e caixas. A temporada usa a mesma estrutura de busca, escolha de caminho e som nos capítulos, com cenários e objetos distintos. A variedade de mecânicas planejada para os demais bairros ainda pode ser ampliada após o piloto.

A ordenação e os identificadores de objetos foram corrigidos. A prática do jardim e da revisão passa pelo registro pedagógico. A validação unitária passou. Build, E2E e testes físicos continuam pendentes pelos motivos de [EV-CR05-001](evidence/EV-CR05-001.md). A publicação requer autorização própria.
