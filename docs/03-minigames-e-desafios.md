# 03 — Minigames e Desafios Ativos

> **Entregáveis cobertos:** 9 (Minigames e desafios) e apoio ao 20 (Variedade mecânica).

---

## 1. Filosofia de Design dos Minigames `[REQUISITO FUNDAMENTAL]`

Em **SUSventure**, os minigames traduzem a inteligência prática, social e espacial do trabalho de campo em desafios curtos (**15 a 45 segundos**), táteis e rejogáveis.

**Regras obrigatórias para todo minigame:**
1. **Zero quiz ou múltipla escolha estática:** o jogador age sobre ritmo, espaço, observação visual ou comparação lógica — nunca "leia o parágrafo e clique na letra B".
2. **Entrada e saída orgânicas:** o minigame abre diretamente sobre o contexto da cena (o quintal da casa, a mesa da cozinha, o mural da UBS) mantendo a estética pixel art.
3. **Curva de maestria real:** novatos conseguem concluir o básico sem travar a história; jogadores habilidosos conquistam **Selo Perfeito**, economizam minutos valiosos do dia e alimentam o **Ritmo da Microárea**.
4. **Falha graciosa (Fail-Forward):** falhar em um minigame não dá "Game Over" nem trava uma missão principal — gera consequência verossímil (gasta mais tempo, perde parte do combo, reduz paciência ou exige retorno no dia seguinte).

---

## 2. Classificação das Atividades: Sistema vs. Minigame vs. Evento

Para evitar sobrecarga de telas desconexas, cada atividade do ACS recebeu o formato mais adequado:

| Atividade | Classificação Escolhida | Justificativa de Game Design |
| :--- | :--- | :--- |
| **Mochila, Peso, Clima, Hidratação e Rota** | Sistema Contínuo + Planejamento Matinal | Exige decisão constante durante todo o expediente, não um evento isolado |
| **Vistoria de Quintais / Criadouros** | **Minigame Dedicado 1** (*Caça ao Foco*) | Envolve exploração visual espacial, áudio/pistas e decisão rápida |
| **Diálogos Difíceis, Fake News e Tagarelas** | **Minigame Dedicado 2** (*Sintonia do Papo*) | Transforma tensão social brasileira em gameplay tático hilário e humano |
| **Atualização Cadastral / Prontuário** | **Minigame Dedicado 3** (*Detetive do e-SUS*) | Transforma "papelada" em dedução rápida comparando ficha × casa |
| **Obstáculos de Rua (Cães, Sol, Enxurrada)** | **Minigame Dedicado 4** (*Percurso de Rua*) | Acontece em tempo real no próprio mapa sem cortar para outra tela |
| **Campanhas e Ações Coletivas na Praça** | **Minigame Dedicado 5** (*Ritmo da Praça*) | Dá escala coletiva e adrenalina às mobilizações e mutirões |
| **Preparo Matinal na Sala dos ACS** | **Minigame Dedicado 6** (*Mochila & Rota*) | Quebra-cabeça espacial rápido que define a estratégia do dia |
| **Cafezinho, Sacolas, Bateria Fraca, Sinal** | Eventos / Interações Contextuais | Funcionam melhor como micro-escolhas de 3 segundos no fluxo da rua |

---

## 3. Especificação dos 6 Minigames Dedicados

### 3.1 Vistoria de Quintal — *"Caça ao Foco"*
- **Gatilho no mundo:** autorizado pelo morador (ou durante vistoria externa em mutirões/surto de dengue), a câmera foca no quintal/corredor de serviço.
- **Controles & Loop (20–35s):**
  - O jogador move Alex (ou o cursor/lupa tática em áreas apertadas) enquanto observa **pistas visuais e sonoras**: reflexo sutil de água parada, zumbido direcional, gotas em calha, pratinho de planta escondido atrás de vassoura ou pneu empilhado.
  - Ao interagir em cima de um ponto suspeito, escolhe rapidamente a ação contextual entre 3 opções físicas:
    1. **Virar / Esvaziar** (balde, garrafa, pratinho — grátis, 1,5s).
    2. **Aplicar Larvicida / Tampar** (caixa d'água destampada, ralo — consome 1 dose da mochila).
    3. **Marcar para Mutirão / Entulho** (entulho pesado fora do alcance imediato — registra foto no tablet).
- **Pressão & Variações:**
  - *Tempo de tolerância do morador* (moradores resistentes reclamam se você demorar demais ou mexer em objetos pessoais sem foco).
  - *Distrações reais:* cachorro curioso, sombra de muro escuro (exige lanterna/aproximação), focos falsos (pote seco ou tigela de água limpa recém-trocada do cão — punir se jogar larvicida na tigela do cachorro!).
- **Novato vs. Mestre:** o mestre reconhece de longe os recipientes de risco, evita desperdiçar larvicida em água fácil de virar e zera o quintal em menos de 18s para ganhar **Combo +0.5** e respeito imediato.
- **Modo Arcade:** aparece em versão turbo com 2 quintais geminados e contagem regressiva de focos ativos.

---

### 3.2 Gestão Tática de Conversa — *"Sintonia do Papo"*
- **Gatilho no mundo:** encontros-chave com moradores rudes, teimosos, confusos, excessivamente comunicativos ou adeptos de fake news (não interrompe conversas triviais rápidas de "bom dia").
- **Controles & Loop (25–45s):**
  - Na tela aparece o retrato expressivo do morador, um **termômetro duplo de Sintonia (Vínculo × Paciência)** e um **Ponteiro de Ritmo** enquanto falas curtas rolam em sequência.
  - Cada fala do morador pertence a um estado reconhecível por cor/ícone sutil:
    - *Desabafo / Dor* → pede **Validar** (acolhe e sobe Vínculo).
    - *Tagarelice em Loop* (ex.: história do cunhado da vizinha) → quando surge uma micro-respiração (*"Pausa de Saída"*), apertar **Redirecionar no Timing** puxa o assunto de volta sem cortar com grosseria!
    - *Fake News / Mito* → usar **Mostrar Analogia / Pista** (consome 1 argumento/evidência coletada na casa ou folheto certo — confrontar sem antes ter validado o morador derruba Paciência!).
    - *Encerramento Seguro* → quando a meta da visita é cumprida, apertar **Despedir com Jeito** antes de o relógio passar do limite.
- **Novato vs. Mestre:** o novato tenta "corrigir" o morador logo na primeira fala e perde paciência; o mestre primeiro valida a pessoa, acerta o timing da pausa no papo furado e só apresenta o fato quando a Sintonia está aberta.
- **Consequência de falha:** o morador encerra a conversa irritado ou Alex perde 45 minutos extras no relógio preso no portão ouvindo história de pescaria (hilário, humano e realista!).
- **Modo Arcade:** duelos rápidos de 20s com perfis aleatórios e multiplicador de precisão.

---

### 3.3 Conferência de Prontuário — *"Detetive do e-SUS"*
- **Gatilho no mundo:** ao entrar numa residência para atualização cadastral ou revisão de acompanhamento (gestante, hipertenso, criança, acamado).
- **Controles & Loop (20–30s):**
  - Tela dividida estilo *Papers, Please* acolhedor: à esquerda, a **Ficha Atual no Tablet**; à direita, **Objetos/Evidências da Mesa** coletados na conversa/olhar pelo cômodo (cartela de remédio vencida, cartão de vacina com dose em atraso, nome de novo morador na casa, receita repetida).
  - O jogador arrasta/clica para **Atualizar Campos Divergentes**, **Anexar Alerta Clínico** (ex.: falta de acompanhamento de pressão) e **Carimbar Sincronização**.
- **Novato vs. Mestre:** novatos corrigem só o óbvio (endereço/telefone); mestres cruzam detalhes sutis (ex.: cartela de losartana intacta há 2 meses apesar de o morador dizer "tô tomando certinho") e enviam alerta preciso para a Enfermeira Lúcia.
- **Modo Arcade:** rodadas de conferência rápida na mesa da UBS com filas acumulando.

---

### 3.4 Percurso de Rua — *"Sobrevivência do Quarteirão"*
- **Gatilho no mundo:** **contínuo durante o deslocamento** pelos bairros (sem corte de cena!).
- **Desafios integrados ao mapa:**
  - **Cachorros no Portão / Rua:** exibem anel de percepção no chão. Passar correndo dispara latido e perseguição curta (drena Ânimo/Fôlego); andar devagar pela calçada oposta, usar muro como cobertura ou jogar **Biscoito/Petisco** acalma o cão.
  - **Pulo de Sombra (Calorão):** sob sol forte, copas de árvores e marquises projetam sombras reais (que mudam de ângulo conforme a hora do dia!). Costurar o caminho pelas sombras preserva Hidratação e Ritmo.
  - **Poças, Obras e Ladeira:** na chuva, pisar em poça funda enlameia e reduz velocidade (sem tênis impermeável); vielas estreitas do Alto da Vista funcionam como atalhos de risco/recompensa.
- **Modo Arcade:** perigos dobrados, cães patrulhando esquinas e zonas de calor dinâmicas exigindo rotas criativas.

---

### 3.5 Ação Coletiva — *"Ritmo da Praça"*
- **Gatilho no mundo:** campanhas de vacinação, Dia D contra Dengue, feira de saúde na Praça das Mangueiras e mutirões comunitários (e submodo próprio no Arcade).
- **Controles & Loop (40–60s):**
  - Cenário top-down ativo com 3 a 4 estações na praça: *Mesa de Recepção/Cadastro*, *Bebedouro/Sombra*, *Estação da Enfermeira/Vacina* e *Caixa de Folhetos/Kits*.
  - Moradores chegam em ondas com balões claros (idoso cansado precisando de cadeira/prioridade, criança assustada que pede distração rápida, morador com dúvida de fake news, fila bagunçando).
  - O jogador move Alex entre estações organizando fila, entregando kits, reabastecendo água e mantendo a calma da praça antes de o medidor de **Tumulto** subir.
- **Novato vs. Mestre:** o mestre prioriza idosos/gestantes automaticamente para multiplicar bônus de ordem e resolve dúvidas no meio do caminho sem deixar a mesa da enfermeira travar.

---

### 3.6 Planejamento Matinal — *"Mochila & Rota"*
- **Gatilho no mundo:** toda manhã na Sala dos ACS da UBS antes de sair a campo.
- **Controles & Loop (15–30s):**
  - À esquerda, a **Grade da Mochila** (`4×3` inicial) com rotação livre de peças (`R` ou clique direito) mostrando peso total em tempo real; à direita, o **Mural do Bairro** onde Lúcia marcou 2–3 visitas obrigatórias e 3–4 opcionais.
  - O jogador escolhe o kit do dia (ex.: prevê chuva + foco de dengue → capa + larvicida + água, deixando panfleto extra fora) e traça até 4 alfinetes de rota no mapa.
- **Bônus de Planejamento:** cumprir as visitas na ordem da rota traçada ou com mochila abaixo do limite de peso ideal concede bônus passivo de **Planejamento Limpo** no retorno à UBS.

---

## 4. Interações e Eventos Contextuais (Micro-Escolhas de 3s)

Para dar sabor de cotidiano brasileiro sem virar minigame pesado:
- **Cafezinho ou Bolo Oferecido:** aceitar custa `+10 min` no relógio, mas recupera `+12 Fôlego`, `+8 Ânimo` e `+Vínculo`. Recusar com educação economiza tempo para quem está atrasado.
- **Sinal 4G Caiu na Viela:** se trouxe a *Prancheta de Papel*, registra sem perder nada; se não trouxe, precisa voltar até a esquina ou anotar de memória (arriscando pequeno erro no retorno).
- **Sacolas da Dona Nair na Ladeira:** ajudar a carregar até o portão gasta `-10 Fôlego`, mas cria memória afetiva e libera fofoca útil sobre os vizinhos.
- **Vira-Lata Caramelo:** cachorro recorrente que aparece nos momentos mais aleatórios — fazer carinho nele recupera `+3 Ânimo` e às vezes revela um foco de água atrás do muro onde ele estava farejando.
- **Falta de Energia / Geladeira da Sala de Vacina:** evento raro de emergência na UBS que exige corrida cooperativa entre Alex, Bruno e Lúcia para transferir doses para caixas térmicas antes de perder a temperatura.
