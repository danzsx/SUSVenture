# 02 — Sistemas Centrais, Ciclos de Gameplay, Dificuldades e Progressão

> **Entregáveis cobertos:** 3 (Proposta criativa para os sistemas de gameplay), 4 (Ciclos principais e secundários) e 8 (Progressão e dificuldade).

---

## 1. Arquitetura de Sistemas Interconectados

O design de **SUSventure** evita mecânicas isoladas. Todas as ações do jogador atravessam um circuito único de causa e consequência entre corpo, mochila, clima, comunidade, UBS e vida pessoal:

```mermaid
flowchart LR
  Clima["Clima & Ciclo Solar"] --> Corpo["Corpo do Alex (Stamina / Calor / Ânimo)"]
  Mochila["Mochila Tática (Grade & Peso)"] --> Corpo
  Corpo --> Campo["Trabalho em Campo (Velocidade / Percepção)"]
  Campo --> Minigames["Vistoria, Sintonia do Papo & Prontuário"]
  Minigames --> Ritmo["Ritmo da Microárea (Combo x1.0 a x3.0)"]
  Minigames --> Rede["Vínculos, Adesão & Fofoca do Bairro"]
  Rede --> Bairro["Saúde e Visual do Bairro"]
  Campo --> UBS["Retorno à UBS (Sincronização & Repasse)"]
  Ritmo --> UBS
  UBS --> Probatorio["Desempenho Probatório & Equipe"]
  UBS --> Salario["Salário & Vida Pessoal (Faculdade / Boletos / Lazer)"]
  Salario --> Mochila
  Salario --> Corpo
  Bairro --> Clima
```

---

## 2. Ciclos de Gameplay (Micro, Meso e Macro)

### 2.1 Micro-Loop (30 segundos a 3 minutos)
O batimento imediato durante o trabalho em campo:
1. **Aproximar e Ler o Ambiente:** observar se a janela está aberta, varal estendido, cachorro no portão, sombra de árvore na calçada ou recipientes no quintal.
2. **Interagir / Jogar:** conduzir o encontro (*Sintonia do Papo*, *Vistoria de Quintal*, *Detetive do e-SUS* ou ajuda contextual).
3. **Registrar no Tablet:** confirmar a ficha antes de seguir (consumindo pequena fração de bateria).
4. **Manter o Fluxo:** concluir sem deixar a paciência ou o tempo estourar alimenta o **Ritmo da Microárea**, acelerando levemente a passada e destacando dicas sutis na quadra seguinte.

### 2.2 Meso-Loop — O Ciclo Diário Completo (`[REQUISITO FUNDAMENTAL]`)
Um dia útil padrão dura das **07h00 às 23h30** no relógio do jogo (~18 a 25 minutos reais, pausável em menus/diálogos e ajustável nas opções de acessibilidade).

| Fase do Dia | Horário | Local Principal | Ações do Jogador | Impacto Sistêmico |
| :--- | :--- | :--- | :--- | :--- |
| **1. Despertar & Manhã** | 07h00–07h45 | Kitnet do Alex / Rua | Acordar, checar previsão do tempo no celular, comer algo rápido ou passar na Padaria do Seu Zeca | Define buff inicial de energia e informa se vai chover ou fazer calor extremo |
| **2. Início do Expediente** | 07h45–08h45 | UBS Jardim Esperança | Tomar café na copa, conversar com colegas, participar da roda rápida com Lúcia, checar mural da microárea, **passar protetor solar**, **montar Mochila Tática** | Prepara resistência UV, define o loadout de itens vs. peso e revela prioridades do dia |
| **3. Trabalho em Campo** | 08h45–15h15 | Microárea / Bairros | Visitar residências, atualizar cadastros, vistoriar quintais, convidar para ações coletivas, lidar com cães/sol/chuva, pausa de almoço/hidratação | Gera produção, pistas clínicas, vínculos e desgaste físico/térmico |
| **4. Retorno à UBS** | 15h15–16h45 | UBS Jardim Esperança | Sincronizar produção do tablet no Wi-Fi/estação, repassar alertas graves para a enfermeira, interagir na copa, ver retorno de casos anteriores | Converte campo em pontuação probatória, destrava encaminhamentos e novos eventos |
| **5. Vida Pessoal & Noite** | 16h45–23h30 | Faculdade / Bairro / Kitnet | Ir à faculdade (aulas/estudo), pagar boletos, comprar itens/equipamentos, passear na Praça, visitar amigos fora de turno, cozinhar/dormir | Evolui atributos teóricos, sustenta Ânimo, administra finanças e constrói amizades |

> **Regra do Esquecimento / Sono do Alex `[SUGESTÃO CRIATIVA]`:** Ficar acordado após `00h00` derruba automaticamente para `01h00` com perda de descanso: Alex acorda com o debuff leve **"Dormiu em cima do caderno"** (-15% stamina máxima até o primeiro café da UBS e maior chance de esquecer um item secundário caso não confira a prancheta). Nunca há morte ou perda irreversível.

### 2.3 Macro-Loop (Semanal, Mensal e por Ato)
- **Ciclo Semanal (5 dias úteis + fim de semana):**
  - Segunda a Sexta: metas equilibradas de visitas + casos prioritários + imprevistos de equipe.
  - Sábado e Domingo: sem ponto na UBS; foco em vida pessoal, compras, Horta Comunitária, eventos culturais na Praça, estudo para provas e encontros sociais que não cabem na semana.
- **Ciclo Mensal (a cada 16 dias = 1 Estação):**
  - **Dia 5 de cada ciclo:** cai o salário do Alex + eventual bônus de campanha; vencem aluguel da kitnet e mensalidade da faculdade.
  - **Dia 16 de cada ciclo:** **Avaliação Parcial do Período Probatório** com Lúcia e Silvio, fechando o Ato com balanço qualitativo e quantitativo.

---

## 3. Estado do Protagonista: Os 3 Medidores + Mochila Tática

Para evitar poluição de HUD, Alex possui apenas **3 medidores claros** + **status contextuais**:

1. **Fôlego (Stamina — 0 a 100):** gasto ao caminhar carregando peso, subir ladeiras, fazer vistorias rápidas e ajudar moradores; recuperado com café, marmita, lanche, bancos de praça e sono. Se chegar a 0, Alex entra em *Exaustão* (caminha devagar e precisa descansar — não dá game over instantâneo).
2. **Equilíbrio Térmico / Hidratação (0 a 100):** cai sob sol forte sem protetor/boné ou em ondas de calor; cai mais devagar sob sombras de árvores/marquises (**"Pulo de Sombra"**) e é restaurado com garrafa d'água, filtro de barro dos moradores ou bebedouro da UBS. Protetor solar dura 4h de jogo e reduz em 60% o dano UV.
3. **Ânimo (Moral/Saúde Emocional — 0 a 100):** cai após encontros hostis mal resolvidos, casos graves sem resposta rápida da rede, noites mal dormidas ou acúmulo de frustrações; sobe com vínculos fortalecidos, elogios genuínos, lazer na lanchonete/praça e pequenas vitórias do cotidiano. Ânimo baixo reduz a paciência inicial em *Sintonia do Papo*; Ânimo alto garante +1 ação empática bônus por conversa.

### Sistema de Mochila Tática em Grade `[SUGESTÃO CRIATIVA]`
- Grade inicial **`4×3` (12 células)** na bolsa padrão do município (expansível até `6×4` com mochila ergonômica comprada com o próprio salário).
- Cada item ocupa espaço real (`1×1`, `1×2`, `2×1`, `2×2`) e possui **peso em gramas**:
  - *Exemplos:* Tablet e-SUS (`1×2`, 450g), Garrafa d'Água (`1×2`, 600g), Prancheta de Papel (`1×2`, 300g — backup caso o 4G/bateria caia!), Kit Larvicida (`2×1`, 500g), Panfletos Temáticos (`1×1`, 150g), Protetor Solar (`1×1`, 200g), Capa de Chuva (`2×1`, 350g), Biscoito/Petisco p/ Cães (`1×1`, 150g), Marmita (`2×1`, 550g), Powerbank (`1×1`, 250g).
- **Trade-off estratégico:** levar tudo de uma vez deixa a bolsa pesada (`> 3,5 kg` na fase inicial aumenta gasto de Fôlego em +25%). Deixar a capa de chuva para trás libera espaço para mais larvicida — até desabar um pé d'água às 14h.

---

## 4. Matriz Completa: Dificuldades Reais Convertidas em Gameplay `[REQUISITO FUNDAMENTAL]`

Todos os desafios previstos para a profissão foram convertidos em **mecânicas ativas com contramedida clara e recompensa para quem domina**:

| Categoria | Dificuldade Real | Mecânica no Jogo | Contramedida / Habilidade do Jogador | Recompensa ao Dominar |
| :--- | :--- | :--- | :--- | :--- |
| **Ambiental** | Exposição ao sol | Medidor UV/Térmico sobe em áreas descobertas das 10h às 16h | Aplicar protetor na UBS, usar boné UV e traçar rota usando sombras de árvores/marquises | Bônus *"Na Sombra"* reduz gasto de água e mantém Ritmo da Microárea |
| **Ambiental** | Calor extremo | Eventos de onda de calor dobram consumo de hidratação e cansam cães | Carregar garrafa térmica, usar filtros de barro de casas amigas (requer Vínculo ≥ 1) | Moradores oferecem água gelada/suco, recuperando Fôlego + Ânimo grátis |
| **Ambiental** | Frio | Manhãs frias reduzem mobilidade inicial; moradores relutam em abrir portões | Vestir agasalho (ocupa slot de equipamento), tomar café quente, visitar mais tarde | Interiores acolhedores rendem conversas mais longas e receptivas |
| **Ambiental** | Chuva & mudanças climáticas | Reduz velocidade em poças, molha fichas de papel sem capa, mas mantém mais gente em casa! | Checar previsão, levar capa/guarda-chuva, explorar janelas pós-chuva para achar criadouros | Alta taxa de moradores em casa; bônus de detecção de água parada |
| **Ambiental** | Cansaço físico | Fôlego cai proporcionalmente à distância, ladeiras e ações de vistoria | Gerenciar pausas em bancos da praça, comer marmita/pão de queijo, evoluir *Fôlego de Rua* | Mantém velocidade cheia até o fim do expediente |
| **Ambiental** | Peso da bolsa | Exceder limite de carga aplica penalidade gradual de stamina e corrida | Otimizar loadout matinal na UBS conforme a demanda daquela microárea | Bônus *"Mochila Enxuta"*: +10% velocidade de deslocamento |
| **Ambiental** | Acidentes e imprevistos | Tropeço em calçada quebrada, queda de sinal 4G, bateria do tablet acabando | Olhar piso irregular, carregar prancheta backup ou powerbank | Zero perda de produção mesmo quando a tecnologia falha |
| **Morador** | Rudes / hostis | Escudo de paciência curto e respostas secas no início de *Sintonia do Papo* | Escolher abordagem calma, validar irritação sem confronto direto, construir histórico | Quebrar o gelo rende grande salto de respeito e desbloqueia ajuda mútua |
| **Morador** | Confusos | Dados informados divergem dos remédios/cartão visíveis na sala | Cruzar fala com pistas do ambiente no minigame *Detetive do e-SUS* | Encaminhamento certo evita complicação clínica futura |
| **Morador** | Não atendem / ausentes | Casas vazias em certos turnos desperdiçam caminhada | Aprender horários reais da família, perguntar a vizinhos, deixar recado na caixa de correio | Próxima visita em horário compatível recebe bônus de confiança |
| **Morador** | Acreditam em fake news | Bolhas de *Desinformação* bloqueiam adesão no diálogo | Usar vínculo construído + analogia prática simples ou material visual (não sermão!) | Morador vira aliado e ajuda a desmentir boatos na mesma rua |
| **Morador** | Teimosos / descuidados | Vínculo alto ≠ obediência automática; recusam consulta ou medicação | Progresso gradual em múltiplos encontros + envolver familiar ou médico da UBS | Mudança orgânica de hábito visível no interior da casa e na saúde do NPC |
| **Morador** | Excessivamente comunicativos | Tagarelice consome o relógio do turno rapidamente se deixada solta | Usar o comando *"Redirecionar na Pausa"* no timing certo de *Sintonia do Papo* | Sai da casa no horário certo **sem** magoar o morador (+Vínculo!) |
| **Morador** | Quintais descuidados & resistência | Recusam entrada ou minimizam água parada em pneus/vasos | Diplomacia no portão + ajudar fisicamente a virar/organizar sem julgar | Quintal evolui visualmente (menos entulho, mais plantas seguras) |
| **Morador** | Cachorros bravos & obstáculos | Zona de alerta sonora/visual no portão; avança se invadir correndo | Andar devagar fora do cone, chamar o dono ou usar petisco/amizade com o cão | Cães recorrentes passam a abanar o rabo para Alex (deixando de bloquear!) |
| **Profissional** | Metas de visitas vs. qualidade | Secretaria cobra número bruto de fichas; Lúcia cobra qualidade clínica | Equilibrar visitas expressas em casos estáveis para investir tempo nos casos complexos | Passar no probatório mantendo respeito tanto da equipe quanto da comunidade |
| **Profissional** | Demandas concorrentes | Duas emergências em pontas opostas no mesmo turno | Avaliar gravidade no tablet e traçar rota inteligente | Minimiza atrasos e evita agravamento de casos sensíveis |
| **Profissional** | Conflitos internos na equipe | Tensões entre Lúcia (cuidado), Silvio (metas) e colegas cansados | Ouvir os dois lados, ajudar colegas na UBS quando possível, não fofocar destrutivamente | Copa harmônica dá buffs de grupo durante campanhas |
| **Profissional** | Limitação de recursos | Falta larvicida, panfleto ou vaga de exame na semana | Racionar mochila, pedir remanejamento a Tereza, articular solução comunitária | Ensina planejamento sob escassez real sem travar a progressão |
| **Profissional** | Frustração e desgaste emocional | Casos sem solução imediata drenam Ânimo | Equilibrar trabalho com faculdade/amigos/lazer; conversar com Tereza ou Marina | Constrói resiliência narrativa e previne esgotamento mecânico |

---

## 5. Progressão, Economia e Dificuldade (Entregável 8)

### 5.1 Os 4 Pilares de Competência do Alex (Níveis 1 a 10)
Evoluem organicamente pelo uso em campo + bônus de estudo na faculdade noturna:
- **Olho Clínico:** amplia brilho sutil de pistas ambientais e destaca contradições em prontuários.
- **Jogo de Cintura:** reduz custo de erro social, amplia janela de timing para *Redirecionar na Pausa* e acalma moradores desconfiados mais rápido.
- **Fôlego de Rua:** reduz dreno de stamina em caminhadas/ladeiras e reduz penalidade de peso da bolsa.
- **Organização:** acelera sincronização do tablet, libera mais marcadores de rota no mapa e dá previsão de janelas de rotina no tablet.

> **Princípio de Maestria `[REQUISITO FUNDAMENTAL]`:** os atributos suavizam o atrito, **mas nunca jogam pelo usuário**. Um jogador experiente consegue fazer runs excelentes mesmo no Nível 1 porque aprendeu os horários das famílias, as sombras da rua e os padrões de fala.

### 5.2 Equipamentos, Qualidade de Vida e Desbloqueios
- **Equipamentos de Campo (compráveis ou ganhos em marcos):**
  - *Boné Aba Larga UV* (-35% ganho térmico solar)
  - *Mochila Ergonômica 5×3 e 6×4* (+espaço e -20% peso sentido)
  - *Tênis Impermeável com Amortecimento* (anula lentidão em poças de chuva)
  - *Powerbank 10.000mAh* (impede tablet de zerar bateria em turnos longos)
  - *Garrafa Térmica 1L* (3 doses de hidratação gelada em vez de 1)
  - *Bicicleta Dobrável* (desbloqueada no Ato III para cruzamentos longos da Avenida Brasilinha; não entra dentro de quintais/vielas apertadas, mantendo o jogo a pé nos quarteirões!).
- **Qualidade de Vida na Kitnet:** cafeteira decente (+buff matinal), ventilador/cortina blackout (recupera mais Ânimo e Fôlego no sono), escrivaninha organizada (estudo da faculdade rende +25%).

### 5.3 Economia Pessoal Balanceada `[SUGESTÃO CRIATIVA]`
Alex nunca vira milionário; o dinheiro traz **alívio, escolhas de prioridade e sensação de conquista realista**:
- **Receitas:** Salário base líquido (`R$ 1.850` no jogo por ciclo de 16 dias, ajustado para economia interna clara em unidades inteiras, ex.: `1850 Cr` ou `R$ 1.850`), pequeno adicional de insalubridade/campanha (`+R$ 250` quando aplicável) e bicos acadêmicos opcionais aos sábados (`+R$ 120`).
- **Despesas Fixas por Ciclo:** Aluguel da Kitnet (`R$ 650`), Mensalidade da Faculdade (`R$ 520`), Alimentação/Transporte básico (`R$ 280`).
- **Margem de Escolha (~R$ 400–650 líquidos/ciclo):** investir em equipamento de trabalho, mobiliar a kitnet, sair com colegas ou pagar conta atrasada de evento narrativo. Caso falte dinheiro para a mensalidade, existe parcelamento/negociação com pequeno impacto de estresse/Ânimo — **nunca** tela de derrota definitiva.

### 5.4 Perfis de Dificuldade e Acessibilidade
Configuráveis a qualquer momento no menu de pausa:
- **Modo Tranquilo (Foco na História):** relógio 25% mais lento, dano térmico/peso reduzido pela metade, janelas de timing generosas nos minigames.
- **Modo Padrão (Experiência Recomendada):** equilíbrio projetado entre tática, tempo e narrativa.
- **Modo Plantão Pesado (Tático):** menor tolerância de erro no tablet, sol/chuva mais severos e metas de equipe mais apertadas (ideal para segunda jornada).
- **Opções Independentes de Acessibilidade:** fonte sem efeito pixel serrilhado opcional em diálogos longos, alto contraste de pistas de criadouros, redução de tremor de tela/flashes e pausa automática durante minigames de leitura.

### 5.5 Sistema de Flow, Colecionáveis e Recompensas Não-Monetárias
- **Ritmo da Microárea (Combo `x1.0` → `x3.0`):** cresce ao concluir visitas, vistorias limpas e rotas sem falhas em sequência; além de multiplicar pontuação probatória/Arcade, adiciona camadas leves de percussão à música e reduz em até 10% o gasto de stamina por passo.
- **Caderno de Campo do Alex (Colecionável Afetivo):** guarda automaticamente **Receitas dos Moradores** (bolo de fubá da Dona Nair, chá de cidreira), **Causos do Bairro**, **Selos de Campanhas** e **Polaroids da Evolução Urbana** (antes/depois dos quintais e da Horta Comunitária).
- **Transformações Visíveis:** casas antes fechadas passam a ter flores na janela, o terreno baldio vira horta produtiva, o mural da UBS exibe fotos da comunidade e moradores cumprimentam Alex pelo nome ao passar na rua.
