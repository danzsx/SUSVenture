# 01 — Visão Geral, Pilares de Game Design e Estratégia Anti-Repetitividade

> **Entregáveis cobertos:** 1 (Visão geral e identidade), 2 (Pilares fundamentais de game design) e 20 (Estratégias para garantir variedade, diversão e evitar repetitividade).

---

## 1. Identidade e Pitch do Jogo

### 1.1 High Concept
**SUSventure** é um RPG 2D pixel art de cotidiano, exploração urbana, gestão tática e relações humanas no qual você controla **Alex**, um jovem meio atrapalhado e endividado com a faculdade que, por um equívoco cômico em um concurso público, vira **Agente Comunitário de Saúde (ACS)** no município brasileiro de **Serra Clara**.

Entre boletos vencendo, protetor solar, cachorros bravos, cafezinhos na copa da UBS, vizinhos tagarelas, fake news de grupo de família e crises sanitárias reais, Alex precisa passar no estágio probatório — e o jogador descobre como é viciante, engraçado e comovente tentar manter um bairro inteiro de pé.

### 1.2 Público-Alvo e Acessibilidade Temática `[REQUISITO FUNDAMENTAL]`
- **Público:** fãs de RPGs 2D indie, pixel art detalhada, jogos de rotina/gerenciamento (*Stardew Valley*, *Graveyard Keeper*, *Travellers Rest*) e produções brasileiras contemporâneas.
- **Compreensão universal:** o jogador **não precisa saber o que é um ACS ou como funciona o SUS** antes de jogar. A profissão é apresentada pela prática — na primeira semana de trabalho do próprio Alex, que também não entende direito o que está fazendo ali.

### 1.3 O que SUSventure É vs. O que NÃO É `[REQUISITO FUNDAMENTAL]`

| SUSventure **É** | SUSventure **NÃO É** |
| :--- | :--- |
| Um **jogo de RPG e gestão tática** guiado por ritmo, observação e escolhas. | Um simulador burocrático de preenchimento literal de formulários. |
| Um retrato bem-humorado, humano e honesto do **cotidiano brasileiro de bairro**. | Um treinamento institucional, cartilha educativa ou jogo de "conscientização". |
| Uma experiência com **gameplay ativo, risco, falha recuperável e domínio mecânico**. | Uma visual novel disfarçada de RPG onde o jogador só aperta "avançar". |
| Crítico das faltas, filas, sobrecargas e contradições reais do sistema público — e afetivo com quem o faz acontecer. | Propaganda institucional, panfleto partidário ou idealização romântica da profissão. |

---

## 2. Síntese Crítica das Referências `[REQUISITO FUNDAMENTAL]`

As referências visuais e estruturais servem como **barra de qualidade e lições de design**, nunca como molde para copiar fantasia medieval ou fazendinha:

1. **Graveyard Keeper**
   - *O que absorver:* sistemas fortemente interconectados (o que você faz de manhã altera o que acontece à tarde), humor cotidiano levemente ácido diante de situações absurdas e sensação contínua de progresso por múltiplos fios.
   - *O que evitar:* grind excessivo de crafting sem propósito narrativo e bloqueios opacos sem explicação em tela.
2. **Stardew Valley**
   - *O que absorver:* a magia de transformar um bairro em segunda casa, rotinas confiáveis dos moradores, evolução visível de locais comunitários, equilíbrio entre trabalho e vida pessoal e ciclo de estações marcando a passagem do tempo.
   - *O que evitar:* repetitividade mecânica no mid-game onde cada dia parece idêntico ao anterior.
3. **Travellers Rest**
   - *O que absorver:* padrão visual de pixel art 3/4 rica em detalhes, densidade de objetos que contam histórias em interiores, iluminação quente aconchegante, sombras suaves, HUD compacta e prompts claros no mundo.
   - *O que evitar:* sensação de ficar preso sempre dentro do mesmo prédio; em SUSventure, a rua, o quintal e a praça são tão vivos quanto os interiores da UBS.

---

## 3. Cinco Pilares Fundamentais de Game Design

1. **Território Vivo e Legível `[REQUISITO FUNDAMENTAL]`**
   - O bairro não é um cenário estático esperando Alex passar. Moradores têm horários, atravessam ruas para comprar pão, recolhem roupa do varal quando fecha o tempo e comentam o que aconteceu no quarteirão vizinho. Pistas visuais no ambiente substituem texto expositivo sempre que possível.
2. **Jogo Ativo, Nunca Burocracia `[REQUISITO FUNDAMENTAL]`**
   - Preparar a bolsa é um quebra-cabeça espacial com trade-off de peso; lidar com sol de 38°C exige jogar com sombras e hidratação; conversar com um morador teimoso ou tagarela é um duelo rítmico de leitura social (*Sintonia do Papo*); vistoriar um quintal é um desafio de percepção ativa. O jogador melhora por habilidade real.
3. **Poucos Sistemas, Profundamente Conectados `[SUGESTÃO CRIATIVA]`**
   - Em vez de 25 mecânicas isoladas, cinco engrenagens centrais conversam o tempo todo: **Clima/Corpo ↔ Mochila/Rota ↔ Visitas/Minigames ↔ Rede Comunitária ↔ Equipe UBS & Vida Pessoal**.
4. **Humanidade Sem Caricatura `[REQUISITO FUNDAMENTAL]`**
   - Humor de esquina, absurdos cotidianos, drama familiar, frustração e impotência dividem espaço sem discursos moralizantes. Nem todo problema tem solução ao alcance de um ACS — e aceitar esse limite faz parte do amadurecimento de Alex.
5. **Ritmo, Feedback e Maestria Satisfatória `[REQUISITO FUNDAMENTAL]`**
   - Encadear ações bem feitas cria fluxo (**Ritmo da Microárea**), dispara micro-recompensas audiovisuais prazerosas (carimbo firme, som tátil, música ganhando percussão sutil) e produz transformações reais visíveis no bairro e no Modo Arcade.

---

## 4. Separação Explícita: Requisitos Fundamentais vs. Sugestões Criativas

| Tema | `[REQUISITO FUNDAMENTAL]` (Obrigatório do Projeto) | `[SUGESTÃO CRIATIVA]` (Proposta deste Planejamento) |
| :--- | :--- | :--- |
| **Stack** | Phaser, TypeScript, Vite, Tiled, JSON, Zod, Vitest, Playwright | UI híbrida (Phaser para mundo + DOM pixel-styled sem framework para Tablet/Mochila/Diálogo) |
| **Protagonista** | Alex, jovem atrapalhado e esquecido, concurso cômico, faculdade para pagar, período probatório | Moradia inicial numa kitnet alugada no Jardim Esperança; faculdade noturna de Enfermagem/Gestão |
| **Cenário** | Cidade brasileira com UBS, microárea, bairros distintos, praça, comércios, horta, casas com quintais | Município fictício **Serra Clara** com 6 núcleos modulares interligados por transições Tiled |
| **Ciclo Diário** | Início na UBS (café, bolsa, protetor, clima) → Campo → Retorno UBS (tablet, enfermeira) → Vida pessoal | Relógio jogável das 07h00 às 23h30 (18–25 min/dia real) + penalidade leve de "Sono do Alex" pós-00h |
| **Dificuldades** | Sol, calor, frio, chuva, peso da bolsa, cães, rudes/tagarelas/fake news, metas, escassez, exaustão | Barras compactas de **Stamina, Térmica/Hidratação e Ânimo** + mecânica de *Pulo de Sombra* e *Sintonia do Papo* |
| **Campanha** | Modo História >= 24h sem filler, epidemias (dengue/COVID-like), escolhas, arcos e drama/humor | **Prólogo + 4 Atos de 16 dias** (64 dias / 4 Estações Brasileiras) + modo livre pós-probatório |
| **Arcade** | Modo focado em gameplay, estratégia, metas, combos, recordes, rejogabilidade e valor próprio | **Plantão Turbo** com 4 submodos incluindo *Semana de Crise* (draft de perks entre dias) e *Seed Diária* |
| **Arte & IA** | Pixel art de alta qualidade (ref. *Travellers Rest*), produção/validação autônoma por IA | Resolução base `480×270`, **Paleta Brasil Solar (56 cores)**, NPCs *paper-doll* e 8 **Golden Scenes** |

---

## 5. Decisões de Design de Alto Nível (DDRs)

### DDR-01 — Estrutura Temporal da Campanha Principal (24h+)
- **Alternativas avaliadas:**
  - *A) Calendário longo (4 estações × 28 dias = 112 dias, estilo Stardew Valley):* oferece liberdade ampla, mas força repetição ou dias vazios para atingir o clímax narrativo sem inflar custos de conteúdo.
  - *B) Capítulos lineares sem relógio de dias:* elimina pressão de calendário, mas enfraquece a rotina semanal, salário mensal, previsão do tempo e prazo real do estágio probatório.
  - *C) 4 Estações Brasileiras Condensadas × 16 dias úteis/jogáveis (64 dias totais + pós-jogo livre):* cada dia dura ~20–24 minutos reais (incluindo explorações, minigames e vida noturna), totalizando **24 a 28 horas** de campanha densa.
- **Opção recomendada:** **Alternativa C** `[SUGESTÃO CRIATIVA]`. Garante densidade equivalente a um livro/série bem editado: todo dia tem progresso palpável, boletos caem a cada 16 dias (4 ciclos salariais claros) e cada estação traz clima e crise própria.

### DDR-02 — Escala de Impacto do Jogador na Saúde Comunitária
- **Alternativas avaliadas:**
  - *A) Realismo punitivo total:* quase nada muda no bairro apesar do esforço; cria impotência mecânica e afasta jogadores.
  - *B) Otimismo utópico:* Alex resolve todas as mazelas sociais com 3 visitas; trai o compromisso de não idealizar a profissão.
  - *C) Impacto Comunitário Realista com Limites Estruturais:* ações do jogador transformam casas, quintais, vínculos, aderência a tratamentos e espaços coletivos (como a Horta Comunitária), mas problemas estruturais maiores (falta de especialista na rede, demora de exame, enchente urbana) permanecem como tensão real que exige apoio da equipe e resiliência emocional.
- **Opção recomendada:** **Alternativa C** `[SUGESTÃO CRIATIVA]`. Preserva a satisfação de jogo sem mentir sobre os limites reais do cargo.

---

## 6. Estratégias para Garantir Variedade, Diversão e Evitar Repetitividade (Entregável 20)

O maior risco de um RPG baseado em rotina profissional é o jogador sentir que "está trabalhando de verdade" no Dia 15. Para impedir que isso ocorra, o design adota cinco travas estruturais:

### 6.1 Matriz Combinatória de 5 Camadas
Nenhuma visita de campo é apenas "chegar e clicar":

```
Visita = (Clima Ativo) × (Janela de Horário/Rotina) × (Perfil/Humor do Morador) × (Estado Clínico/Sanitário) × (Modificador do Dia)
```

- *Exemplo prático:* Visitar a casa do **Seu Valdir** numa terça ensolarada de manhã (ele está no portão de bom humor, mas o sol frita sua stamina) é completamente diferente de visitá-lo numa quinta chuvosa às 15h (ele está dentro de casa ouvindo rádio, mais aberto a conversar, porém a chuva encharca o quintal e revela 4 focos ocultos sob lonas).

### 6.2 Evolução Estrutural das Visitas ao Longo dos 4 Atos
O que o jogador faz na rua muda de natureza conforme a campanha avança, evitando repetir o mesmo loop por 24h:
- **Ato I (Descoberta):** aprender rotas, cadastrar famílias, lidar com cães e primeiras vistorias de quintal.
- **Ato II (Investigação & Contradição):** fichas desatualizadas, contradições entre o que o morador diz e o que há na mesa/geladeira (*Detetive do e-SUS*), combate a boatos no zap do bairro.
- **Ato III (Crise & Triagem sob Pressão):** surto de dengue e síndrome respiratória — estoque escasso na UBS força escolhas difíceis entre atender rápido ou aprofundar poucos casos críticos.
- **Ato IV (Mobilização & Colheita):** mutirões na praça, articulação entre moradores que antes não se falavam e resolução dos arcos familiares de longo prazo.

### 6.3 Regra do "Nenhum Dia Igual"
O gerenciador diário garante que **todo dia útil da campanha** contenha pelo menos **um elemento novo inédito** (novo desbloqueio de diálogo/arco, mudança climática marcante, imprevisto na UBS, evento na praça/horta ou oportunidade noturna na faculdade/lazer).

### 6.4 Automação Orgânica de Atritos Antigos
Conforme Alex evolui e ganha confiança da comunidade:
- Moradores com vínculo nível 3+ passam a **avisar no celular/recado** quando estarão em casa (eliminando viagens perdidas no late-game).
- Upgrades reais (mochila maior, tênis confortável, powerbank, bicicleta dobrável no Ato III) encurtam o atrito de deslocamento antigo para liberar tempo para os novos desafios sociais e de crise.
- Visitas rotineiras de famílias já estabilizadas podem ser resolvidas em **visita expressa tática** (15s) caso não haja alerta sanitário ativo.

### 6.5 Alternância Deliberada de Ritmo ("Onda de Tensão")
Dentro de cada semana (5 dias úteis + fim de semana):
- **Segunda/Terça:** planejamento, demandas da Lúcia e exploração de novidades.
- **Quarta:** pico tático ou imprevisto comunitário (ex.: chuva forte, falta de insumo, surto pontual).
- **Quinta:** desdobramento narrativo forte ou aula/prova importante à noite.
- **Sexta:** fechamento da meta semanal, feedback na copa e pastel pós-expediente.
- **Sábado/Domingo:** ritmo livre — Horta Comunitária, Praça, lazer, estudos ou descanso sem relógio rígido de expediente.
