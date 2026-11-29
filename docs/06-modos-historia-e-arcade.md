# 06 — Modo História e Modo Arcade (*Plantão Turbo*)

> **Entregável coberto:** 10 (Modo História e Modo Arcade).

---

## 1. Visão Comparativa dos Dois Modos `[REQUISITO FUNDAMENTAL]`

Ambos os modos compartilham **exatamente o mesmo motor** (`src/core/`, mapas Tiled, física leve, minigames e sistema de clima/mochila), garantindo economia de código e coerência de domínio — mas entregam **fantasias de jogo complementares**:

| Dimensão | Modo História (Campanha) | Modo Arcade (*Plantão Turbo*) |
| :--- | :--- | :--- |
| **Fantasia Central** | Viver o amadurecimento de Alex e da comunidade ao longo de 1 ano | Testar domínio tático, velocidade de decisão, combo e estratégia sob pressão |
| **Duração da Sessão** | Livre por dia (~20 min/dia) rumo a 24–28h de história | Runs curtas e intensas de **8 a 15 min** (ou 5 dias em *Semana de Crise*) |
| **Narrativa & Diálogos** | Arcos longos, escolhas com peso, família, faculdade e vida pessoal | Diálogos reduzidos a balões táticos/chamadas rápidas de 1 linha |
| **Estrutura de Desafio** | Progressão orgânica de conhecimento do bairro e crises da história | Metas progressivas, sementes aleatórias/diárias, modificadores e multiplicador |
| **Objetivo de Sucesso** | Cuidar bem das pessoas, passar no probatório e evoluir vínculos | Maximizar pontuação, manter **Ritmo da Microárea** alto e bater Ranks `C → S+` |
| **Acesso Inicial** | Disponível desde o início | Primeiro mapa disponível desde o início; novos cenários desbloqueados jogando qualquer um dos modos |

---

## 2. Design Próprio do Modo Arcade: *"Plantão Turbo"* `[SUGESTÃO CRIATIVA]`

Para que o Modo Arcade **não seja apenas o Modo História sem diálogos**, ele introduz mecânicas exclusivas de run, draft de vantagens e pressão espacial contínua:

### 2.1 Os 4 Submodos de Arcade

1. **Expediente Relâmpago (1 Turno — 8 min reais)**
   - Alex larga na UBS com 45s de preparo de mochila e entra em um bairro sorteado com **10 a 14 demandas dinâmicas** (visitas, vistorias, fichas com contradição, entregas de receita).
   - O objetivo é fechar o maior **Score de Impacto** antes do sinal das 17h00 na UBS (sincronizar tarde demais zera bônus de pontualidade!).

2. **Semana de Crise (5 Dias Roguelite Tático — ~25–35 min por run)**
   - Uma mini-campanha puramente sistêmica de segunda a sexta onde a pressão sanitária cresce a cada dia (dia 1 calmo → dia 3 onda de calor + surto → dia 5 emergência dupla).
   - **Draft de Vantagens entre dias ("Melhoria de Turno"):** ao fim de cada dia, o jogador escolhe **1 entre 3 cartas táticas** daquela run (ex.: *"Tênis Turbinado: +15% velocidade na chuva"*, *"Lábia de Ouro: +1 redirecionamento grátis no Papo"*, *"Mochila Leve: ignora peso de 2 itens"*, *"Café Duplo: dobra ganho de Ritmo nas primeiras 3 visitas"*).
   - Se focos de dengue ou casos críticos forem ignorados no Dia 2, eles **multiplicam** o caos do Dia 3 — gerando tomada de risco real!

3. **Plantão Caótico / Seed Diária**
   - Gera uma **Seed determinística compartilhável** (ex.: `SERRA-2026-1129`) com 2 a 3 **Modificadores de Plantão** sorteados:
     - *Exemplos:* `"Calor de 41°C"` (sem nuvens, só sombras contam), `"Dia de Chuva Torrencial"`, `"Bairro dos Tagarelas"` (todos os moradores têm barra dupla de tagarelice), `"Wi-Fi Intermitente"` (tablet cai aleatoriamente), `"Invasão dos Caramelos"` (cães extras nas esquinas).

4. **Maratona de Mutirão (Foco no Minigame da Praça)**
   - Modo infinito por ondas na Praça das Mangueiras usando a mecânica de *Ritmo da Praça*: ondas cada vez mais rápidas com idosos, crianças, falta momentânea de água no galão e boatos surgindo na fila até o tumulto estourar.

---

## 3. Sistema de Pontuação, Combos e Ranks

### Fórmula Base de Pontuação
$$\text{Score} = \sum (\text{Pontos da Ação} \times \text{Multiplicador Ritmo}) + \text{Bônus de Encerramento}$$

- **Multiplicador *Ritmo da Microárea* (`x1.0` a `x3.0`):**
  - Sobe `+0.25` a cada vistoria limpa, visita concluída sem estourar paciência ou atualização exata de prontuário.
  - Sobe `+0.10` extra por navegar pela sequência ótima da rota marcada.
  - Cai `-0.50` se Alex sofrer insolação, apanhar de cachorro no portão ou errar dado crítico no tablet.
- **Medalhas de Fim de Run (Bônus Fixos):**
  - *Sombra & Água Fresca:* completou o turno sem cair abaixo de 25% de Hidratação (`+500 pts`).
  - *Zero Ficha Errada:* 100% de precisão no *Detetive do e-SUS* (`+750 pts`).
  - *Quintal Zerado:* nenhum foco de mosquito ignorado nos quintais visitados (`+600 pts`).
  - *Pontualidade Britânica (à Brasileira):* voltou e sincronizou na UBS antes dos últimos 15s (`+400 pts`).

### Tabela de Ranks
| Rank | Título | Critério Típico (Expediente Relâmpago) |
| :--- | :--- | :--- |
| **C** | *Estagiário Perdido* | Cumpriu o mínimo sem sincronizar tudo ou estourando tempo |
| **B** | *Agente Firmeza* | Meta batida com boa precisão |
| **A** | *Referência da Quadra* | Meta batida + controle climático + poucos erros |
| **S** | *Lenda da Microárea* | Alta pontuação, combo sustentado e pelo menos 2 medalhas |
| **S+** | *Agente Padrão Ouro* | Run quase perfeita sob modificadores ativos |

---

## 4. Meta-Progressão Saudável & Integração com Modo História

- **Zero prática manipulativa `[REQUISITO FUNDAMENTAL]`:** não existem energia de espera real, missões diárias punitivas por ausência ou recompensas aleatórias estilo loot box. A *Seed Diária* serve apenas para variedade e comparação justa de estratégias.
- **Desbloqueios cruzados:**
  - Concluir áreas no **Modo História** (Alto da Vista, Vila do Córrego, Conjunto Parque das Flores) libera os mapas correspondentes no Arcade (mas o jogador também pode desbloquear um mapa no Arcade acumulando Ranks `A+` nos mapas já abertos, para quem quiser ir direto ao Arcade!).
  - Ranks no Arcade liberam **itens cosméticos para Alex** usáveis também no Modo História (colete retrô, boné da praça, mochila estampada, crachá dourado) e **desafios opcionais** no mural da UBS.
- **Recordes locais:** salvos em arquivo JSON local validado por Zod (`bestScore`, `bestRank`, `bestTime`, `seedHistory`) com visualização limpa no quadro de recordes do menu Arcade.
